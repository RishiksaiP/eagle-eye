import { create } from 'zustand';
import type { Camera, Incident, OperatorAction, DashboardStats, Scenario, AppMode, DemoPhase, DemoConfig } from '../../shared/types';
import { api } from './api';

// ─── Demo Scenario Presets ──────────────────────────────────

const DEMO_PRESETS: Record<string, Partial<DemoConfig>> = {
  multi_car_crash: {
    severity: 'critical',
    incidentType: 'multi_vehicle_collision',
    confidence: 0.94,
    summary: 'Multi-vehicle collision detected — significant lane blockage, debris field across active lanes, possible occupant injuries',
    reasoning: [
      'Multiple vehicles detected in collision configuration',
      'Significant lane blockage across 2+ lanes',
      'Debris field extends across roadway surface',
      'Vehicle damage patterns suggest high-speed impact',
      'Possible occupant injury risk based on impact severity',
      'Traffic backup forming rapidly behind incident zone',
    ],
    recommendedUnits: [
      { type: 'police', count: 3, label: 'Police Cruiser' },
      { type: 'ems', count: 2, label: 'EMS Ambulance' },
      { type: 'fire', count: 1, label: 'Fire Engine' },
      { type: 'tow', count: 2, label: 'Tow Truck' },
    ],
    triggerTimeSec: 5,
    autoConfirm: true,
    autoConfirmDelaySec: 3,
  },
  minor_fender_bender: {
    severity: 'medium',
    incidentType: 'minor_collision',
    confidence: 0.87,
    summary: 'Minor two-vehicle collision — partial lane obstruction, no visible injuries',
    reasoning: [
      'Two vehicles stopped in unusual positions',
      'Partial lane blockage detected',
      'Minor debris visible on roadway',
      'No visible smoke or fire indicators',
    ],
    recommendedUnits: [
      { type: 'police', count: 1, label: 'Police Cruiser' },
      { type: 'tow', count: 1, label: 'Tow Truck' },
    ],
    triggerTimeSec: 4,
    autoConfirm: true,
    autoConfirmDelaySec: 3,
  },
  heavy_smoke: {
    severity: 'critical',
    incidentType: 'fire_risk',
    confidence: 0.91,
    summary: 'Dense smoke plume detected — possible vehicle fire, visibility severely reduced for approaching traffic',
    reasoning: [
      'Dense smoke plume detected across camera view',
      'Smoke density suggests active combustion source',
      'Visibility severely reduced for approaching traffic',
      'Immediate hazard to motorists in both directions',
    ],
    recommendedUnits: [
      { type: 'fire', count: 2, label: 'Fire Engine' },
      { type: 'police', count: 2, label: 'Police Cruiser' },
      { type: 'ems', count: 1, label: 'EMS Ambulance' },
      { type: 'hazmat', count: 1, label: 'Hazmat Unit', optional: true },
    ],
    triggerTimeSec: 3,
    autoConfirm: true,
    autoConfirmDelaySec: 2,
  },
};

interface AppStore {
  // Data
  cameras: Camera[];
  incidents: Incident[];
  auditLog: OperatorAction[];
  stats: DashboardStats | null;
  scenarios: Scenario[];

  // UI State
  selectedIncidentId: string | null;
  showDemoPanel: boolean;
  searchQuery: string;
  statusFilter: string;
  hiddenCameraCount: number;

  // Demo Mode State
  appMode: AppMode;
  demoPhase: DemoPhase;
  demoConfig: DemoConfig | null;
  demoCameraId: string | null;
  demoVideoSource: string | null;
  demoIncidentId: string | null;
  presenterPanelOpen: boolean;
  demoTimers: number[];
  autoOpenIncident: boolean;

  // Actions
  fetchCameras: () => Promise<void>;
  fetchIncidents: () => Promise<void>;
  fetchStats: () => Promise<void>;
  fetchAuditLog: () => Promise<void>;
  fetchScenarios: () => Promise<void>;
  refreshAll: () => Promise<void>;

  selectIncident: (id: string | null) => void;
  toggleDemoPanel: () => void;
  setSearchQuery: (q: string) => void;
  setStatusFilter: (f: string) => void;

  acknowledgeIncident: (id: string) => Promise<void>;
  dispatchUnits: (id: string) => Promise<void>;
  markFalseAlarm: (id: string, note?: string) => Promise<void>;
  resolveIncident: (id: string, note?: string) => Promise<void>;

  triggerScenario: (id: string) => Promise<void>;
  startAutoPlay: () => Promise<void>;
  stopAutoPlay: () => Promise<void>;
  resetDemo: () => Promise<void>;

  // Demo Mode Actions
  setAppMode: (mode: AppMode) => Promise<void>;
  setDemoCameraId: (id: string | null) => void;
  setDemoVideoSource: (source: string | null) => void;
  setPresenterPanelOpen: (open: boolean) => void;
  setAutoOpenIncident: (auto: boolean) => void;
  startDemoIncident: (presetKey?: string) => Promise<void>;
  advanceDemoPhase: () => void;
  triggerDemoDetection: () => Promise<void>;
  resetDemoState: () => Promise<void>;
  setDemoPhase: (phase: DemoPhase) => void;
}

export const useStore = create<AppStore>((set, get) => ({
  cameras: [],
  incidents: [],
  auditLog: [],
  stats: null,
  scenarios: [],
  selectedIncidentId: null,
  showDemoPanel: false,
  searchQuery: '',
  statusFilter: 'all',
  hiddenCameraCount: 0,

  // Demo Mode State
  appMode: 'normal',
  demoPhase: 'idle',
  demoConfig: null,
  demoCameraId: null,
  demoVideoSource: null,
  demoIncidentId: null,
  presenterPanelOpen: false,
  demoTimers: [],
  autoOpenIncident: false,

  fetchCameras: async () => {
    const cameras = await api.getCameras();
    set({ cameras });
  },

  fetchIncidents: async () => {
    const incidents = await api.getIncidents();
    set({ incidents });
  },

  fetchStats: async () => {
    const stats = await api.getStats();
    set({ stats });
  },

  fetchAuditLog: async () => {
    const auditLog = await api.getAuditLog();
    set({ auditLog });
  },

  fetchScenarios: async () => {
    const scenarios = await api.getScenarios();
    set({ scenarios });
  },

  refreshAll: async () => {
    await Promise.all([
      get().fetchCameras(),
      get().fetchIncidents(),
      get().fetchStats(),
      get().fetchAuditLog(),
    ]);
    // Fetch hidden camera count (non-blocking)
    try {
      const hidden = await api.getHiddenCameras();
      set({ hiddenCameraCount: hidden.count });
    } catch {}
  },

  selectIncident: (id) => set({ selectedIncidentId: id }),
  toggleDemoPanel: () => set((s) => ({ showDemoPanel: !s.showDemoPanel })),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setStatusFilter: (f) => set({ statusFilter: f }),

  acknowledgeIncident: async (id) => {
    await api.acknowledgeIncident(id);
    await get().refreshAll();
  },

  dispatchUnits: async (id) => {
    await api.dispatchUnits(id);
    await get().refreshAll();
  },

  markFalseAlarm: async (id, note) => {
    await api.markFalseAlarm(id, note);
    await get().refreshAll();
  },

  resolveIncident: async (id, note) => {
    await api.resolveIncident(id, note);
    await get().refreshAll();
  },

  triggerScenario: async (id) => {
    await api.triggerScenario(id);
    await get().refreshAll();
  },

  startAutoPlay: async () => {
    await api.startAutoPlay();
  },

  stopAutoPlay: async () => {
    await api.stopAutoPlay();
  },

  resetDemo: async () => {
    await api.resetDemo();
    set({ selectedIncidentId: null });
    await get().refreshAll();
  },

  // ─── Demo Mode Actions ──────────────────────────────────

  setAppMode: async (mode) => {
    await api.setMode(mode);
    if (mode === 'normal') {
      // Clear demo state
      get().demoTimers.forEach((t) => clearTimeout(t));
      set({
        appMode: mode,
        demoPhase: 'idle',
        demoConfig: null,
        demoCameraId: null,
        demoVideoSource: null,
        demoIncidentId: null,
        presenterPanelOpen: false,
        demoTimers: [],
        selectedIncidentId: null,
      });
    } else {
      set({ appMode: mode, presenterPanelOpen: true });
    }
    await get().refreshAll();
  },

  setDemoCameraId: (id) => set({ demoCameraId: id }),
  setDemoVideoSource: (source) => set({ demoVideoSource: source }),
  setPresenterPanelOpen: (open) => set({ presenterPanelOpen: open }),
  setAutoOpenIncident: (auto) => set({ autoOpenIncident: auto }),
  setDemoPhase: (phase) => set({ demoPhase: phase }),

  startDemoIncident: async (presetKey = 'multi_car_crash') => {
    const { demoCameraId, demoVideoSource } = get();
    if (!demoCameraId) return;

    const preset = DEMO_PRESETS[presetKey] || DEMO_PRESETS.multi_car_crash;

    const config: DemoConfig = {
      cameraId: demoCameraId,
      videoSource: demoVideoSource || '',
      triggerTimeSec: preset.triggerTimeSec || 5,
      autoConfirm: preset.autoConfirm ?? true,
      autoConfirmDelaySec: preset.autoConfirmDelaySec || 3,
      scenarioType: presetKey as any,
      severity: preset.severity || 'high',
      incidentType: preset.incidentType || 'multi_vehicle_collision',
      confidence: preset.confidence || 0.92,
      reasoning: preset.reasoning || [],
      summary: preset.summary || 'AI-detected incident',
      recommendedUnits: preset.recommendedUnits || [],
    };

    set({ demoConfig: config, demoPhase: 'video_playing' });

    // Schedule anomaly detection after triggerTimeSec
    const timer1 = window.setTimeout(() => {
      set({ demoPhase: 'anomaly_detected' });

      // After 2 seconds, move to incident_suspected
      const timer2 = window.setTimeout(() => {
        set({ demoPhase: 'incident_suspected' });

        // If auto-confirm, advance after delay
        if (config.autoConfirm) {
          const timer3 = window.setTimeout(async () => {
            await get().triggerDemoDetection();
          }, config.autoConfirmDelaySec * 1000);
          set((s) => ({ demoTimers: [...s.demoTimers, timer3] }));
        }
      }, 2000);
      set((s) => ({ demoTimers: [...s.demoTimers, timer2] }));
    }, config.triggerTimeSec * 1000);

    set((s) => ({ demoTimers: [...s.demoTimers, timer1] }));
  },

  advanceDemoPhase: () => {
    const { demoPhase } = get();
    const phases: DemoPhase[] = ['idle', 'video_playing', 'anomaly_detected', 'incident_suspected', 'incident_confirmed', 'dispatch_recommended', 'units_dispatched', 'resolved'];
    const idx = phases.indexOf(demoPhase);
    if (idx < phases.length - 1) {
      set({ demoPhase: phases[idx + 1] });
    }
  },

  triggerDemoDetection: async () => {
    const { demoConfig, demoCameraId, autoOpenIncident } = get();
    if (!demoConfig || !demoCameraId) return;

    set({ demoPhase: 'incident_confirmed' });

    try {
      const incident = await api.triggerDemoIncident({
        cameraId: demoCameraId,
        severity: demoConfig.severity,
        incidentType: demoConfig.incidentType,
        confidence: demoConfig.confidence,
        summary: demoConfig.summary,
        reasoning: demoConfig.reasoning,
        recommendedUnits: demoConfig.recommendedUnits,
      });

      const update: Partial<AppStore> = {
        demoPhase: 'dispatch_recommended' as DemoPhase,
        demoIncidentId: incident.id,
      };

      // Only auto-open if the toggle is on
      if (autoOpenIncident) {
        update.selectedIncidentId = incident.id;
      }

      set(update as any);
      await get().refreshAll();
    } catch (e) {
      console.error('Demo incident trigger failed:', e);
    }
  },

  resetDemoState: async () => {
    get().demoTimers.forEach((t) => clearTimeout(t));
    set({
      demoPhase: 'idle',
      demoConfig: null,
      demoIncidentId: null,
      demoTimers: [],
      selectedIncidentId: null,
    });
    await api.resetDemo();
    await get().refreshAll();
  },
}));
