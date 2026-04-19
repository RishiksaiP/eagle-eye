// Signal 614 - Shared Types
// Emergency Response Dashboard for Columbus-area Highway Camera Monitoring

// ─── Camera Types ───────────────────────────────────────────

export type CameraStatus = 'good' | 'monitoring' | 'incident_suspected' | 'incident_confirmed' | 'offline' | 'stale';

export interface Camera {
  id: string;
  name: string;
  roadway: string;
  direction: string;
  locationLabel: string;
  district: string;
  latitude: number;
  longitude: number;
  sourcePageUrl: string;
  snapshotUrl: string;
  status: CameraStatus;
  lastUpdatedAt: string;
  stale: boolean;
  tags: string[];
}

// ─── Incident Types ─────────────────────────────────────────

export type IncidentSeverity = 'low' | 'medium' | 'high' | 'critical';
export type IncidentType = 'stalled_vehicle' | 'minor_collision' | 'multi_vehicle_collision' | 'fire_risk' | 'road_blockage' | 'uncertain';
export type IncidentStatus = 'detected' | 'acknowledged' | 'dispatched' | 'escalated' | 'resolved' | 'false_alarm';
export type OperatorPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Incident {
  id: string;
  cameraId: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  incidentType: IncidentType;
  summary: string;
  confidence: number;
  createdAt: string;
  updatedAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  falseAlarm: boolean;
  dispatchState: 'none' | 'recommended' | 'dispatched' | 'en_route' | 'on_scene';
  recommendedUnits: DispatchUnit[];
  dispatchedUnits: DispatchUnit[];
  beforeSnapshotUrl?: string;
  currentSnapshotUrl: string;
  analysisReasoning: string[];
  operatorNotes: string[];
  priority: OperatorPriority;
  escalationHistory: EscalationEntry[];
}

// ─── Dispatch Types ─────────────────────────────────────────

export type UnitType = 'police' | 'fire' | 'ems' | 'tow' | 'traffic_control' | 'hazmat';

export interface DispatchUnit {
  type: UnitType;
  count: number;
  label: string;
  optional?: boolean;
}

export interface DispatchRecommendation {
  units: DispatchUnit[];
  priority: OperatorPriority;
  rationale: string;
}

export interface EscalationEntry {
  timestamp: string;
  fromSeverity: IncidentSeverity;
  toSeverity: IncidentSeverity;
  reason: string;
}

// ─── Analysis Types ─────────────────────────────────────────

export interface AnalysisResult {
  incidentDetected: boolean;
  severity: IncidentSeverity;
  incidentType: IncidentType;
  summary: string;
  confidence: number;
  recommendedUnits: DispatchUnit[];
  reasoning: string[];
  operatorPriority: OperatorPriority;
}

// ─── Operator / Audit Types ─────────────────────────────────

export type OperatorActionType =
  | 'incident_detected'
  | 'alert_acknowledged'
  | 'units_dispatched'
  | 'false_alarm_marked'
  | 'incident_resolved'
  | 'severity_escalated'
  | 'severity_overridden'
  | 'note_added'
  | 'incident_dismissed';

export interface OperatorAction {
  id: string;
  timestamp: string;
  type: OperatorActionType;
  incidentId?: string;
  cameraId?: string;
  description: string;
  operator?: string;
}

// ─── Scenario Types ─────────────────────────────────────────

export type ScenarioType = 'minor_fender_bender' | 'stalled_vehicle' | 'multi_car_crash' | 'heavy_smoke' | 'highway_pileup' | 'false_positive';

export interface Scenario {
  id: string;
  name: string;
  type: ScenarioType;
  cameraId: string;
  description: string;
  severity: IncidentSeverity;
  incidentType: IncidentType;
  delaySeconds?: number;
}

// ─── Demo Mode Types ────────────────────────────────────────

export type AppMode = 'normal' | 'demo';
export type DemoPhase = 'idle' | 'video_playing' | 'anomaly_detected' | 'incident_suspected' | 'incident_confirmed' | 'dispatch_recommended' | 'units_dispatched' | 'resolved';

export interface DemoConfig {
  cameraId: string;
  videoSource: string; // URL or blob URL for uploaded video
  triggerTimeSec: number; // seconds into video to trigger detection
  autoConfirm: boolean;
  autoConfirmDelaySec: number;
  scenarioType: ScenarioType;
  severity: IncidentSeverity;
  incidentType: IncidentType;
  confidence: number;
  reasoning: string[];
  summary: string;
  recommendedUnits: DispatchUnit[];
}

export interface DemoState {
  mode: AppMode;
  phase: DemoPhase;
  config: DemoConfig | null;
  incidentId: string | null;
  videoCurrentTime: number;
  presenterPanelOpen: boolean;
}

// ─── App Config Types ───────────────────────────────────────

export interface AppConfig {
  mode: AppMode;
  refreshIntervalMs: number;
  demoAutoPlay: boolean;
  demoSpeedMultiplier: number;
}

// ─── API Response Types ─────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
}

export interface DashboardStats {
  totalCameras: number;
  camerasGood: number;
  camerasMonitoring: number;
  camerasIncident: number;
  camerasOffline: number;
  activeIncidents: number;
  resolvedToday: number;
  falseAlarmsToday: number;
  avgResponseTimeMs: number;
}
