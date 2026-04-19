const BASE = '';

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'API error');
  return json.data;
}

export const api = {
  // Dashboard
  getStats: () => fetchJson<import('../../shared/types').DashboardStats>('/api/stats'),
  getMode: () => fetchJson<{ mode: string; refreshIntervalMs: number }>('/api/mode'),

  // Cameras
  getCameras: () => fetchJson<import('../../shared/types').Camera[]>('/api/cameras'),
  getCamera: (id: string) => fetchJson<import('../../shared/types').Camera>(`/api/cameras/${id}`),
  refreshCameras: () => fetchJson<import('../../shared/types').Camera[]>('/api/cameras/refresh', { method: 'POST' }),

  // Incidents
  getIncidents: () => fetchJson<import('../../shared/types').Incident[]>('/api/incidents'),
  getActiveIncidents: () => fetchJson<import('../../shared/types').Incident[]>('/api/incidents/active'),
  getIncident: (id: string) => fetchJson<import('../../shared/types').Incident>(`/api/incidents/${id}`),
  acknowledgeIncident: (id: string) => fetchJson<import('../../shared/types').Incident>(`/api/incidents/${id}/acknowledge`, { method: 'POST' }),
  dispatchUnits: (id: string) => fetchJson<import('../../shared/types').Incident>(`/api/incidents/${id}/dispatch`, { method: 'POST' }),
  markFalseAlarm: (id: string, note?: string) => fetchJson<import('../../shared/types').Incident>(`/api/incidents/${id}/false-alarm`, { method: 'POST', body: JSON.stringify({ note }) }),
  resolveIncident: (id: string, note?: string) => fetchJson<import('../../shared/types').Incident>(`/api/incidents/${id}/resolve`, { method: 'POST', body: JSON.stringify({ note }) }),
  addNote: (id: string, note: string) => fetchJson<import('../../shared/types').Incident>(`/api/incidents/${id}/note`, { method: 'POST', body: JSON.stringify({ note }) }),

  // Audit
  getAuditLog: () => fetchJson<import('../../shared/types').OperatorAction[]>('/api/audit-log'),

  // Demo
  getScenarios: () => fetchJson<import('../../shared/types').Scenario[]>('/api/scenarios'),
  triggerScenario: (id: string) => fetchJson<import('../../shared/types').Incident>(`/api/scenarios/${id}/trigger`, { method: 'POST' }),
  startAutoPlay: () => fetchJson<{ message: string }>('/api/demo/auto-play', { method: 'POST' }),
  stopAutoPlay: () => fetchJson<{ message: string }>('/api/demo/stop', { method: 'POST' }),
  resetDemo: () => fetchJson<{ message: string }>('/api/demo/reset', { method: 'POST' }),
  setMode: (mode: 'normal' | 'demo') => fetchJson<{ mode: string }>('/api/demo/mode', { method: 'POST', body: JSON.stringify({ mode }) }),
  triggerDemoIncident: (opts: {
    cameraId: string;
    severity?: string;
    incidentType?: string;
    confidence?: number;
    summary?: string;
    reasoning?: string[];
    recommendedUnits?: any[];
  }) => fetchJson<import('../../shared/types').Incident>('/api/demo/trigger-incident', { method: 'POST', body: JSON.stringify(opts) }),

  // Camera health
  getHiddenCameras: () => fetchJson<{ count: number; cameras: import('../../shared/types').Camera[] }>('/api/cameras/hidden'),
  retryCameraFeed: (id: string) => fetchJson<{ restored: boolean; cameraId: string }>(`/api/cameras/${id}/retry`, { method: 'POST' }),

  // Analyzer status
  getAnalyzerStatus: () => fetchJson<{
    activeProvider: string;
    providerName: string;
    available: boolean;
    realAIEnabled: boolean;
    demoLocked: boolean;
    model?: string;
    hasApiKey: boolean;
  }>('/api/analyzer/status'),
};
