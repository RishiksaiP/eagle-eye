import { COLUMBUS_CAMERAS, type CameraManifestEntry } from '../../../shared/cameras/columbus';

// ─── Health tracking per camera ────────────────────────────

export type CameraHealthState = 'healthy' | 'degraded' | 'offline' | 'hidden';

interface CameraHealth {
  cameraId: string;
  healthState: CameraHealthState;
  consecutiveFailures: number;
  consecutiveSuccesses: number;
  lastSuccessfulFetchAt: number | null;
  lastAttemptAt: number | null;
  hiddenFromDashboard: boolean;
  validatedOnStartup: boolean;
}

interface CachedSnapshot {
  buffer: Buffer;
  contentType: string;
  fetchedAt: number;
  etag?: string;
}

const snapshotCache = new Map<string, CachedSnapshot>();
const healthMap = new Map<string, CameraHealth>();

const CACHE_TTL_MS = 20_000;
const FETCH_TIMEOUT_MS = 8_000;
const DEGRADED_THRESHOLD = 1;
const OFFLINE_THRESHOLD = 2;
const HIDDEN_THRESHOLD = 3;
const RECOVERY_SUCCESSES = 2;

// ─── Manifest lookup ───────────────────────────────────────

const manifestMap = new Map<string, CameraManifestEntry>();
for (const cam of COLUMBUS_CAMERAS) {
  manifestMap.set(cam.id, cam);
  healthMap.set(cam.id, {
    cameraId: cam.id,
    healthState: 'healthy',
    consecutiveFailures: 0,
    consecutiveSuccesses: 0,
    lastSuccessfulFetchAt: null,
    lastAttemptAt: null,
    hiddenFromDashboard: false,
    validatedOnStartup: false,
  });
}

export function getManifestEntry(cameraId: string): CameraManifestEntry | undefined {
  return manifestMap.get(cameraId);
}

export function getCameraHealth(cameraId: string): CameraHealth | undefined {
  return healthMap.get(cameraId);
}

export function getAllCameraHealth(): CameraHealth[] {
  return Array.from(healthMap.values());
}

export function getVisibleCameraIds(): string[] {
  return COLUMBUS_CAMERAS
    .filter(e => e.active)
    .sort((a, b) => a.priority - b.priority)
    .map(e => e.id)
    .filter(id => {
      const h = healthMap.get(id);
      return h && !h.hiddenFromDashboard;
    });
}

export function getHiddenCameraIds(): string[] {
  return Array.from(healthMap.values())
    .filter(h => h.hiddenFromDashboard)
    .map(h => h.cameraId);
}

// ─── Update health after fetch result ──────────────────────

function recordSuccess(cameraId: string) {
  const h = healthMap.get(cameraId);
  if (!h) return;
  h.consecutiveFailures = 0;
  h.consecutiveSuccesses += 1;
  h.lastSuccessfulFetchAt = Date.now();
  h.lastAttemptAt = Date.now();
  h.healthState = 'healthy';

  // Recovery: if hidden but now has enough successes, un-hide
  if (h.hiddenFromDashboard && h.consecutiveSuccesses >= RECOVERY_SUCCESSES) {
    h.hiddenFromDashboard = false;
    h.healthState = 'healthy';
  }
}

function recordFailure(cameraId: string) {
  const h = healthMap.get(cameraId);
  if (!h) return;
  h.consecutiveFailures += 1;
  h.consecutiveSuccesses = 0;
  h.lastAttemptAt = Date.now();

  if (h.consecutiveFailures >= HIDDEN_THRESHOLD) {
    h.healthState = 'hidden';
    h.hiddenFromDashboard = true;
  } else if (h.consecutiveFailures >= OFFLINE_THRESHOLD) {
    h.healthState = 'offline';
  } else if (h.consecutiveFailures >= DEGRADED_THRESHOLD) {
    h.healthState = 'degraded';
  }
}

// ─── Fetch snapshot from remote ────────────────────────────

export async function fetchSnapshot(cameraId: string): Promise<CachedSnapshot | null> {
  const entry = manifestMap.get(cameraId);
  if (!entry || !entry.active) return null;

  // Check cache
  const cached = snapshotCache.get(cameraId);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const url = `${entry.imageUrlBase}?t=${Date.now()}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Signal614/1.0 (Traffic Dashboard)',
        'Accept': 'image/*',
      },
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate it is actually an image (at least a few bytes)
    if (buffer.length < 100) {
      throw new Error('Response too small to be a valid image');
    }

    const contentType = response.headers.get('content-type') || 'image/jpeg';

    const snapshot: CachedSnapshot = {
      buffer,
      contentType,
      fetchedAt: Date.now(),
      etag: response.headers.get('etag') || undefined,
    };

    snapshotCache.set(cameraId, snapshot);
    recordSuccess(cameraId);
    return snapshot;
  } catch (_err) {
    recordFailure(cameraId);
    // Return stale cache if available
    if (cached) return cached;
    return null;
  }
}

// ─── Generate fallback SVG ─────────────────────────────────

export function generateFallbackSvg(cameraId: string, name: string, roadway: string, direction: string, isIncident: boolean): string {
  const bgColor = isIncident ? '#1a0a0a' : '#0a1a0a';
  const textColor = isIncident ? '#ff4444' : '#44ff44';
  const statusText = isIncident ? 'INCIDENT DETECTED' : 'NORMAL TRAFFIC';
  const now = new Date().toLocaleTimeString();

  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <rect width="640" height="360" fill="${bgColor}"/>
    <rect x="0" y="0" width="640" height="30" fill="#000" opacity="0.7"/>
    <text x="10" y="20" fill="#aaa" font-family="monospace" font-size="12">${name} — ${roadway} ${direction}</text>
    <text x="630" y="20" fill="#888" font-family="monospace" font-size="11" text-anchor="end">${now}</text>
    ${isIncident ? `
    <line x1="200" y1="200" x2="280" y2="240" stroke="#ff4444" stroke-width="3" opacity="0.6"/>
    <rect x="220" y="210" width="60" height="30" fill="#333" stroke="#ff4444" rx="3"/>
    <rect x="310" y="205" width="55" height="28" fill="#444" stroke="#ff6600" rx="3" transform="rotate(15,335,219)"/>
    <circle cx="250" cy="260" r="15" fill="#ff4444" opacity="0.3"/>
    ` : `
    <rect x="150" y="220" width="50" height="25" fill="#333" rx="3"/>
    <rect x="280" y="215" width="50" height="25" fill="#444" rx="3"/>
    <rect x="420" y="222" width="50" height="25" fill="#3a3a3a" rx="3"/>
    `}
    <line x1="0" y1="280" x2="640" y2="280" stroke="#444" stroke-width="1" stroke-dasharray="10,5"/>
    <line x1="0" y1="180" x2="640" y2="180" stroke="#333" stroke-width="1" stroke-dasharray="10,5"/>
    <rect x="0" y="330" width="640" height="30" fill="#000" opacity="0.7"/>
    <text x="320" y="350" fill="${textColor}" font-family="monospace" font-size="13" text-anchor="middle" font-weight="bold">${statusText}</text>
    <text x="10" y="350" fill="#666" font-family="monospace" font-size="10">CAM: ${cameraId.toUpperCase()}</text>
    <text x="630" y="350" fill="#666" font-family="monospace" font-size="10" text-anchor="end">EAGLE EYE</text>
  </svg>`;
}

// ─── Initial validation pass ───────────────────────────────

export async function validateAllCameras(): Promise<{ healthy: string[]; failed: string[] }> {
  const entries = COLUMBUS_CAMERAS.filter(e => e.active);
  const healthy: string[] = [];
  const failed: string[] = [];

  // Staggered validation
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const result = await fetchSnapshot(entry.id);
    const h = healthMap.get(entry.id)!;
    h.validatedOnStartup = true;
    if (result) {
      healthy.push(entry.id);
    } else {
      failed.push(entry.id);
      // Immediately hide failed cameras on startup validation
      h.hiddenFromDashboard = true;
      h.healthState = 'hidden';
    }
    // Small delay between validation fetches
    if (i < entries.length - 1) {
      await new Promise(r => setTimeout(r, 300));
    }
  }

  return { healthy, failed };
}

// ─── Background refresh ────────────────────────────────────

let refreshInterval: NodeJS.Timeout | null = null;

export function startBackgroundRefresh(intervalMs: number = 45_000) {
  stopBackgroundRefresh();

  refreshInterval = setInterval(() => {
    const entries = COLUMBUS_CAMERAS.filter(e => e.active);
    entries.forEach((entry, i) => {
      setTimeout(() => fetchSnapshot(entry.id), i * 300);
    });
  }, intervalMs);
}

export function stopBackgroundRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
}

// ─── Manual retry for hidden cameras ───────────────────────

export async function retryHiddenCamera(cameraId: string): Promise<boolean> {
  const h = healthMap.get(cameraId);
  if (!h) return false;
  // Reset and try
  h.consecutiveFailures = 0;
  h.consecutiveSuccesses = 0;
  const result = await fetchSnapshot(cameraId);
  if (result) {
    h.hiddenFromDashboard = false;
    h.healthState = 'healthy';
    return true;
  }
  return false;
}
