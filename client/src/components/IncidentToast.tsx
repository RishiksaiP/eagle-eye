import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { clsx } from 'clsx';
import { AlertTriangle, Eye, X, MapPin } from 'lucide-react';

interface Toast {
  id: string;
  incidentId: string;
  summary: string;
  cameraName: string;
  severity: string;
  timestamp: number;
}

export function IncidentToast() {
  const { incidents, cameras, selectedIncidentId, selectIncident } = useStore();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());

  // Watch for new incidents that haven't been seen
  useEffect(() => {
    const active = incidents.filter(
      (i) => i.status !== 'resolved' && i.status !== 'false_alarm'
    );

    for (const incident of active) {
      if (!seenIds.has(incident.id)) {
        const camera = cameras.find((c) => c.id === incident.cameraId);
        setToasts((prev) => [
          ...prev,
          {
            id: `toast-${incident.id}`,
            incidentId: incident.id,
            summary: incident.summary,
            cameraName: camera?.name || incident.cameraId,
            severity: incident.severity,
            timestamp: Date.now(),
          },
        ]);
        setSeenIds((prev) => new Set(prev).add(incident.id));
      }
    }
  }, [incidents, cameras, seenIds]);

  // Auto-dismiss toasts after 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setToasts((prev) => prev.filter((t) => Date.now() - t.timestamp < 15_000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const dismiss = (toastId: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== toastId));
  };

  const openIncident = (incidentId: string, toastId: string) => {
    selectIncident(incidentId);
    dismiss(toastId);
  };

  // Don't show toasts if the incident is already open
  const visibleToasts = toasts.filter((t) => t.incidentId !== selectedIncidentId);

  if (visibleToasts.length === 0) return null;

  const isCrit = (sev: string) => sev === 'critical' || sev === 'high';

  return (
    <div className="fixed top-20 right-5 z-50 space-y-2 w-[360px]">
      {visibleToasts.map((toast) => (
        <div
          key={toast.id}
          className={clsx(
            'rounded-xl border-2 p-4 shadow-2xl backdrop-blur-sm animate-slide-right',
            isCrit(toast.severity)
              ? 'bg-status-critical/10 border-status-critical/30 shadow-status-critical/10'
              : 'bg-status-warning/10 border-status-warning/30 shadow-status-warning/10'
          )}
        >
          <div className="flex items-start gap-3">
            <div className={clsx(
              'shrink-0 w-8 h-8 rounded-lg flex items-center justify-center',
              isCrit(toast.severity) ? 'bg-status-critical/20' : 'bg-status-warning/20'
            )}>
              <AlertTriangle className={clsx('w-4 h-4', isCrit(toast.severity) ? 'text-status-critical' : 'text-status-warning')} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className={clsx(
                  'text-[10px] font-black uppercase tracking-widest',
                  isCrit(toast.severity) ? 'text-status-critical' : 'text-status-warning'
                )}>
                  {toast.severity} INCIDENT DETECTED
                </span>
                <button onClick={() => dismiss(toast.id)} className="shrink-0 p-0.5 rounded hover:bg-white/5 text-text-dim">
                  <X className="w-3 h-3" />
                </button>
              </div>
              <p className="text-[12px] text-text-primary font-semibold leading-snug mb-1.5 line-clamp-2">{toast.summary}</p>
              <p className="text-[10px] text-text-muted flex items-center gap-1 mb-2.5">
                <MapPin className="w-3 h-3" /> {toast.cameraName}
              </p>
              <button
                onClick={() => openIncident(toast.incidentId, toast.id)}
                className={clsx(
                  'w-full py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors',
                  isCrit(toast.severity)
                    ? 'bg-status-critical/20 text-status-critical hover:bg-status-critical/30 border border-status-critical/25'
                    : 'bg-status-warning/20 text-status-warning hover:bg-status-warning/30 border border-status-warning/25'
                )}
              >
                <Eye className="w-3.5 h-3.5" /> View Incident Details
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
