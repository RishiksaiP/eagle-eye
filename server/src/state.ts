import { v4 as uuid } from 'uuid';
import type {
  Camera,
  CameraStatus,
  Incident,
  IncidentStatus,
  OperatorAction,
  OperatorActionType,
  DashboardStats,
  DispatchUnit,
  AppMode,
  IncidentSeverity,
  IncidentType,
  OperatorPriority,
} from '../../shared/types';
import { CAMERAS } from './data/cameras';
import { DEMO_SCENARIOS } from './data/scenarios';
import { MockVisionAnalyzer } from './analyzers/mock';
import { getDispatchRecommendation } from './dispatch';

class AppState {
  cameras: Camera[] = [];
  incidents: Incident[] = [];
  auditLog: OperatorAction[] = [];
  mode: AppMode = 'normal';
  refreshIntervalMs = 30000;
  private analyzer = new MockVisionAnalyzer();
  private demoTimers: NodeJS.Timeout[] = [];
  private refreshTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.cameras = CAMERAS.map((c) => ({ ...c, lastUpdatedAt: new Date().toISOString() }));
  }

  // ─── Camera Operations ──────────────────────────────────

  getCameras(): Camera[] {
    return this.cameras;
  }

  getCamera(id: string): Camera | undefined {
    return this.cameras.find((c) => c.id === id);
  }

  updateCameraStatus(cameraId: string, status: CameraStatus) {
    const cam = this.cameras.find((c) => c.id === cameraId);
    if (cam) {
      cam.status = status;
      cam.lastUpdatedAt = new Date().toISOString();
    }
  }

  refreshCameras() {
    this.cameras.forEach((cam) => {
      if (cam.status !== 'offline') {
        cam.lastUpdatedAt = new Date().toISOString();
        cam.stale = false;
      }
    });
  }

  // ─── Incident Operations ────────────────────────────────

  getIncidents(): Incident[] {
    return this.incidents.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  getIncident(id: string): Incident | undefined {
    return this.incidents.find((i) => i.id === id);
  }

  getActiveIncidents(): Incident[] {
    return this.incidents.filter(
      (i) => i.status !== 'resolved' && i.status !== 'false_alarm'
    );
  }

  createIncident(cameraId: string): Incident | null {
    const camera = this.getCamera(cameraId);
    if (!camera) return null;

    // Cooldown: prevent duplicate incidents on the same camera
    const existing = this.incidents.find(
      (i) => i.cameraId === cameraId && i.status !== 'resolved' && i.status !== 'false_alarm'
    );
    if (existing) return existing;

    const scenario = this.analyzer['activeScenarios'].get(cameraId);
    if (!scenario) return null;

    const recommendation = getDispatchRecommendation(scenario.type, scenario.severity);

    const incident: Incident = {
      id: uuid(),
      cameraId,
      status: 'detected',
      severity: scenario.severity,
      incidentType: scenario.type,
      summary: scenario.description,
      confidence: 0.85 + Math.random() * 0.12,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      falseAlarm: false,
      dispatchState: 'recommended',
      recommendedUnits: recommendation.units,
      dispatchedUnits: [],
      currentSnapshotUrl: `/api/cameras/${cameraId}/snapshot`,
      analysisReasoning: this.getReasoningForType(scenario.type, camera),
      operatorNotes: [],
      priority: recommendation.priority,
      escalationHistory: [],
    };

    this.incidents.push(incident);
    this.updateCameraStatus(cameraId, 'incident_suspected');
    this.addAuditEntry('incident_detected', incident.id, cameraId, `Incident detected: ${incident.summary}`);
    return incident;
  }

  acknowledgeIncident(id: string): Incident | null {
    const incident = this.getIncident(id);
    if (!incident) return null;
    incident.status = 'acknowledged';
    incident.acknowledgedAt = new Date().toISOString();
    incident.updatedAt = new Date().toISOString();
    this.updateCameraStatus(incident.cameraId, 'incident_confirmed');
    this.addAuditEntry('alert_acknowledged', id, incident.cameraId, `Alert acknowledged for ${incident.summary}`);
    return incident;
  }

  dispatchUnits(id: string, units?: DispatchUnit[]): Incident | null {
    const incident = this.getIncident(id);
    if (!incident) return null;
    incident.status = 'dispatched';
    incident.dispatchState = 'dispatched';
    incident.dispatchedUnits = units || incident.recommendedUnits;
    incident.updatedAt = new Date().toISOString();
    const unitSummary = incident.dispatchedUnits.map((u) => `${u.count}x ${u.label}`).join(', ');
    this.addAuditEntry('units_dispatched', id, incident.cameraId, `Units dispatched: ${unitSummary}`);
    return incident;
  }

  markFalseAlarm(id: string, note?: string): Incident | null {
    const incident = this.getIncident(id);
    if (!incident) return null;
    incident.status = 'false_alarm';
    incident.falseAlarm = true;
    incident.updatedAt = new Date().toISOString();
    if (note) incident.operatorNotes.push(note);
    this.updateCameraStatus(incident.cameraId, 'good');
    this.analyzer.clearIncident(incident.cameraId);
    this.addAuditEntry('false_alarm_marked', id, incident.cameraId, `Marked false alarm${note ? `: ${note}` : ''}`);
    return incident;
  }

  resolveIncident(id: string, note?: string): Incident | null {
    const incident = this.getIncident(id);
    if (!incident) return null;
    incident.status = 'resolved';
    incident.resolvedAt = new Date().toISOString();
    incident.updatedAt = new Date().toISOString();
    incident.dispatchState = 'on_scene';
    if (note) incident.operatorNotes.push(note);
    this.updateCameraStatus(incident.cameraId, 'good');
    this.analyzer.clearIncident(incident.cameraId);
    this.addAuditEntry('incident_resolved', id, incident.cameraId, `Incident resolved${note ? `: ${note}` : ''}`);
    return incident;
  }

  addNote(id: string, note: string): Incident | null {
    const incident = this.getIncident(id);
    if (!incident) return null;
    incident.operatorNotes.push(note);
    incident.updatedAt = new Date().toISOString();
    this.addAuditEntry('note_added', id, incident.cameraId, `Note added: ${note}`);
    return incident;
  }

  // ─── Audit Log ──────────────────────────────────────────

  getAuditLog(): OperatorAction[] {
    return this.auditLog.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  private addAuditEntry(type: OperatorActionType, incidentId: string | undefined, cameraId: string | undefined, description: string) {
    this.auditLog.push({
      id: uuid(),
      timestamp: new Date().toISOString(),
      type,
      incidentId,
      cameraId,
      description,
      operator: 'Operator 1',
    });
  }

  // ─── Dashboard Stats ───────────────────────────────────

  getStats(): DashboardStats {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();

    return {
      totalCameras: this.cameras.length,
      camerasGood: this.cameras.filter((c) => c.status === 'good').length,
      camerasMonitoring: this.cameras.filter((c) => c.status === 'monitoring').length,
      camerasIncident: this.cameras.filter((c) => c.status === 'incident_suspected' || c.status === 'incident_confirmed').length,
      camerasOffline: this.cameras.filter((c) => c.status === 'offline' || c.status === 'stale').length,
      activeIncidents: this.getActiveIncidents().length,
      resolvedToday: this.incidents.filter((i) => i.status === 'resolved' && i.resolvedAt && i.resolvedAt >= todayStart).length,
      falseAlarmsToday: this.incidents.filter((i) => i.falseAlarm && i.updatedAt >= todayStart).length,
      avgResponseTimeMs: 0,
    };
  }

  // ─── Demo / Scenario Engine ─────────────────────────────

  triggerScenario(scenarioId: string): Incident | null {
    const scenario = DEMO_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) return null;

    this.analyzer.triggerIncident(
      scenario.cameraId,
      scenario.incidentType,
      scenario.severity,
      scenario.description
    );
    return this.createIncident(scenario.cameraId);
  }

  triggerScenarioByType(type: string): Incident | null {
    const scenario = DEMO_SCENARIOS.find((s) => s.type === type);
    if (!scenario) return null;
    return this.triggerScenario(scenario.id);
  }

  startDemoAutoPlay() {
    this.stopDemoAutoPlay();
    // Schedule the primary demo scenario: multi-car crash at 25 seconds
    const primary = DEMO_SCENARIOS.find((s) => s.type === 'multi_car_crash');
    if (primary) {
      const timer = setTimeout(() => {
        this.triggerScenario(primary.id);
      }, (primary.delaySeconds || 25) * 1000);
      this.demoTimers.push(timer);
    }

    // Schedule secondary scenario at 50s
    const secondary = DEMO_SCENARIOS.find((s) => s.type === 'stalled_vehicle');
    if (secondary) {
      const timer = setTimeout(() => {
        this.triggerScenario(secondary.id);
      }, (secondary.delaySeconds || 50) * 1000);
      this.demoTimers.push(timer);
    }
  }

  stopDemoAutoPlay() {
    this.demoTimers.forEach((t) => clearTimeout(t));
    this.demoTimers = [];
  }

  resetDemo() {
    this.stopDemoAutoPlay();
    this.analyzer.clearAll();
    this.incidents = [];
    this.auditLog = [];
    this.cameras = CAMERAS.map((c) => ({
      ...c,
      status: 'good' as const,
      lastUpdatedAt: new Date().toISOString(),
      stale: false,
    }));
  }

  getScenarios() {
    return DEMO_SCENARIOS;
  }

  setMode(mode: AppMode) {
    this.mode = mode;
  }

  createDemoIncident(opts: {
    cameraId: string;
    severity: IncidentSeverity;
    incidentType: IncidentType;
    confidence: number;
    summary: string;
    reasoning: string[];
    recommendedUnits: DispatchUnit[];
  }): Incident | null {
    const camera = this.getCamera(opts.cameraId);
    if (!camera) return null;

    // Clear any existing incident on this camera
    const existing = this.incidents.find(
      (i) => i.cameraId === opts.cameraId && i.status !== 'resolved' && i.status !== 'false_alarm'
    );
    if (existing) return existing;

    const recommendation = getDispatchRecommendation(opts.incidentType as any, opts.severity);

    const incident: Incident = {
      id: uuid(),
      cameraId: opts.cameraId,
      status: 'detected',
      severity: opts.severity,
      incidentType: opts.incidentType,
      summary: opts.summary,
      confidence: opts.confidence,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      falseAlarm: false,
      dispatchState: 'recommended',
      recommendedUnits: opts.recommendedUnits.length > 0 ? opts.recommendedUnits : recommendation.units,
      dispatchedUnits: [],
      currentSnapshotUrl: `/api/cameras/${opts.cameraId}/snapshot`,
      analysisReasoning: opts.reasoning,
      operatorNotes: [],
      priority: recommendation.priority,
      escalationHistory: [],
    };

    this.incidents.push(incident);
    this.updateCameraStatus(opts.cameraId, 'incident_suspected');
    this.addAuditEntry('incident_detected', incident.id, opts.cameraId, `AI detected: ${incident.summary}`);
    return incident;
  }

  // ─── Helpers ────────────────────────────────────────────

  private getReasoningForType(type: string, camera: Camera): string[] {
    const reasoningMap: Record<string, string[]> = {
      stalled_vehicle: [
        'Stationary vehicle detected on road shoulder',
        'Hazard lights appear to be active',
        'No lane obstruction currently visible',
        'Vehicle position consistent with mechanical failure',
      ],
      minor_collision: [
        'Two vehicles stopped in unusual positions',
        'Partial lane blockage detected',
        'Minor debris visible on roadway',
        'No visible smoke or fire indicators',
      ],
      multi_vehicle_collision: [
        'Multiple vehicles detected in collision configuration',
        'Significant lane blockage across multiple lanes',
        'Vehicle damage patterns suggest high impact',
        'Debris field extends across roadway',
        'Possible occupant injuries based on impact severity',
        'Traffic backup forming rapidly behind incident',
      ],
      fire_risk: [
        'Dense smoke plume detected across camera view',
        'Smoke density suggests active combustion source',
        'Visibility severely reduced for approaching traffic',
        'Immediate hazard to motorists in both directions',
      ],
      road_blockage: [
        'Anomalous object detected near travel lanes',
        'Lower confidence — may be construction equipment',
        'Recommend visual confirmation by operator',
        'Traffic flow partially disrupted',
      ],
      uncertain: [
        'Visual anomaly detected but classification uncertain',
        'May be weather-related or camera artifact',
        'Recommend operator review of live feed',
      ],
    };
    return reasoningMap[type] || reasoningMap.uncertain;
  }
}

export const appState = new AppState();
