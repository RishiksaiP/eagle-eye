import express from 'express';
import cors from 'cors';
import { appState } from './state';
import { fetchSnapshot, generateFallbackSvg, startBackgroundRefresh, validateAllCameras, getVisibleCameraIds, getHiddenCameraIds, getAllCameraHealth, retryHiddenCamera, getCameraHealth } from './services/snapshotProxy';
import { getAnalyzerFromEnv, getAnalyzerStatus } from './analyzers/factory';

const app = express();
const PORT = process.env.PORT || 3614;

app.use(cors());
app.use(express.json());

// ─── Root ─────────────────────────────────────────────────

app.get('/', (_req, res) => {
  res.json({
    name: 'Eagle Eye API',
    version: '1.0.0',
    status: 'running',
    mode: appState.mode,
    cameras: appState.getCameras().length,
    endpoints: {
      stats: '/api/stats',
      cameras: '/api/cameras',
      incidents: '/api/incidents',
      auditLog: '/api/audit-log',
      scenarios: '/api/scenarios',
    },
    frontend: 'http://localhost:5173',
  });
});

// ─── Dashboard ────────────────────────────────────────────

app.get('/api/stats', (_req, res) => {
  res.json({ success: true, data: appState.getStats() });
});

app.get('/api/mode', (_req, res) => {
  res.json({ success: true, data: { mode: appState.mode, refreshIntervalMs: appState.refreshIntervalMs } });
});

// ─── Cameras ──────────────────────────────────────────────

app.get('/api/cameras', (req, res) => {
  // Only return visible (healthy) cameras unless ?all=true
  const showAll = req.query?.all === 'true';
  if (showAll) {
    res.json({ success: true, data: appState.getCameras() });
  } else {
    const visibleIds = new Set(getVisibleCameraIds());
    const visible = appState.getCameras().filter(c => visibleIds.has(c.id));
    res.json({ success: true, data: visible });
  }
});

// Camera health/visibility endpoints
app.get('/api/cameras/health', (_req, res) => {
  res.json({ success: true, data: getAllCameraHealth() });
});

app.get('/api/cameras/hidden', (_req, res) => {
  const hiddenIds = getHiddenCameraIds();
  const hiddenCameras = hiddenIds.map(id => appState.getCamera(id)).filter(Boolean);
  res.json({ success: true, data: { count: hiddenIds.length, cameras: hiddenCameras } });
});

app.post('/api/cameras/:id/retry', async (req, res) => {
  const success = await retryHiddenCamera(req.params.id);
  res.json({ success: true, data: { restored: success, cameraId: req.params.id } });
});

app.get('/api/cameras/:id', (req, res) => {
  const camera = appState.getCamera(req.params.id);
  if (!camera) return res.status(404).json({ success: false, error: 'Camera not found' });
  res.json({ success: true, data: camera });
});

// Proxy real ODOT camera snapshot or serve fallback SVG
app.get('/api/cameras/:id/snapshot', async (req, res) => {
  const camera = appState.getCamera(req.params.id);
  if (!camera) return res.status(404).json({ success: false, error: 'Camera not found' });

  const isIncident = camera.status === 'incident_suspected' || camera.status === 'incident_confirmed';

  try {
    const snapshot = await fetchSnapshot(camera.id);
    if (snapshot) {
      // Update camera freshness
      camera.lastUpdatedAt = new Date(snapshot.fetchedAt).toISOString();
      camera.stale = false;

      res.setHeader('Content-Type', snapshot.contentType);
      res.setHeader('Cache-Control', 'public, max-age=15');
      res.setHeader('X-Snapshot-Source', 'odot-proxy');
      res.setHeader('X-Snapshot-Age', String(Date.now() - snapshot.fetchedAt));
      return res.send(snapshot.buffer);
    }
  } catch (_err) {
    // Fall through to fallback
  }

  // Mark stale based on health tracking
  const health = getCameraHealth(camera.id);
  if (health && (health.healthState === 'offline' || health.healthState === 'hidden')) {
    camera.stale = true;
  }

  // Fallback SVG
  const svg = generateFallbackSvg(camera.id, camera.name, camera.roadway, camera.direction, isIncident);
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'no-cache, no-store');
  res.setHeader('X-Snapshot-Source', 'fallback-svg');
  res.send(svg);
});

app.post('/api/cameras/refresh', (_req, res) => {
  appState.refreshCameras();
  res.json({ success: true, data: appState.getCameras() });
});

// ─── Incidents ────────────────────────────────────────────

app.get('/api/incidents', (_req, res) => {
  res.json({ success: true, data: appState.getIncidents() });
});

app.get('/api/incidents/active', (_req, res) => {
  res.json({ success: true, data: appState.getActiveIncidents() });
});

app.get('/api/incidents/:id', (req, res) => {
  const incident = appState.getIncident(req.params.id);
  if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
  res.json({ success: true, data: incident });
});

app.post('/api/incidents/:id/acknowledge', (req, res) => {
  const incident = appState.acknowledgeIncident(req.params.id);
  if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
  res.json({ success: true, data: incident });
});

app.post('/api/incidents/:id/dispatch', (req, res) => {
  const incident = appState.dispatchUnits(req.params.id, req.body.units);
  if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
  res.json({ success: true, data: incident });
});

app.post('/api/incidents/:id/false-alarm', (req, res) => {
  const incident = appState.markFalseAlarm(req.params.id, req.body.note);
  if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
  res.json({ success: true, data: incident });
});

app.post('/api/incidents/:id/resolve', (req, res) => {
  const incident = appState.resolveIncident(req.params.id, req.body.note);
  if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
  res.json({ success: true, data: incident });
});

app.post('/api/incidents/:id/note', (req, res) => {
  const note = req.body.note;
  if (!note || typeof note !== 'string') return res.status(400).json({ success: false, error: 'Note is required' });
  const incident = appState.addNote(req.params.id, note);
  if (!incident) return res.status(404).json({ success: false, error: 'Incident not found' });
  res.json({ success: true, data: incident });
});

// ─── Audit Log ────────────────────────────────────────────

app.get('/api/audit-log', (_req, res) => {
  res.json({ success: true, data: appState.getAuditLog() });
});

// ─── Demo / Scenario Engine ──────────────────────────────

app.get('/api/scenarios', (_req, res) => {
  res.json({ success: true, data: appState.getScenarios() });
});

app.post('/api/scenarios/:id/trigger', (req, res) => {
  const incident = appState.triggerScenario(req.params.id);
  if (!incident) return res.status(404).json({ success: false, error: 'Scenario not found' });
  res.json({ success: true, data: incident });
});

app.post('/api/demo/auto-play', (_req, res) => {
  appState.startDemoAutoPlay();
  res.json({ success: true, data: { message: 'Demo auto-play started' } });
});

app.post('/api/demo/stop', (_req, res) => {
  appState.stopDemoAutoPlay();
  res.json({ success: true, data: { message: 'Demo auto-play stopped' } });
});

app.post('/api/demo/reset', (_req, res) => {
  appState.resetDemo();
  res.json({ success: true, data: { message: 'Demo reset complete' } });
});

app.post('/api/demo/mode', (req, res) => {
  const { mode } = req.body;
  if (mode !== 'normal' && mode !== 'demo') {
    return res.status(400).json({ success: false, error: 'Invalid mode. Use "normal" or "demo".' });
  }
  appState.setMode(mode);
  if (mode === 'normal') {
    appState.resetDemo();
  }
  res.json({ success: true, data: { mode: appState.mode } });
});

app.post('/api/demo/trigger-incident', (req, res) => {
  const { cameraId, severity, incidentType, confidence, summary, reasoning, recommendedUnits } = req.body;
  if (!cameraId) return res.status(400).json({ success: false, error: 'cameraId is required' });
  const incident = appState.createDemoIncident({
    cameraId,
    severity: severity || 'high',
    incidentType: incidentType || 'multi_vehicle_collision',
    confidence: confidence || 0.92,
    summary: summary || 'AI-detected incident on highway camera',
    reasoning: reasoning || [],
    recommendedUnits: recommendedUnits || [],
  });
  if (!incident) return res.status(400).json({ success: false, error: 'Could not create incident' });
  res.json({ success: true, data: incident });
});

// ─── Analyzer Status ──────────────────────────────────────

app.get('/api/analyzer/status', (_req, res) => {
  res.json({ success: true, data: getAnalyzerStatus() });
});

// ─── Start Server ─────────────────────────────────────────

app.listen(PORT, async () => {
  console.log(`\n  ⚡ Eagle Eye API server running on http://localhost:${PORT}`);
  console.log(`  📡 Mode: ${appState.mode.toUpperCase()}`);
  console.log(`  📷 Cameras in manifest: ${appState.getCameras().length}`);

  // Initialize AI analyzer from environment configuration
  console.log(`\n  ─── AI Analyzer Configuration ───`);
  getAnalyzerFromEnv();
  console.log(``);

  console.log(`  🔄 Validating camera feeds...\n`);

  const { healthy, failed } = await validateAllCameras();
  console.log(`  ✅ Healthy cameras: ${healthy.length}`);
  if (failed.length > 0) {
    console.log(`  ❌ Failed/hidden cameras: ${failed.length} (${failed.join(', ')})`);
  }
  console.log(`  🔄 Starting background refresh (45s interval)\n`);
  startBackgroundRefresh(45_000);
});
