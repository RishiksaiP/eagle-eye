import { useStore } from '../store';
import { clsx } from 'clsx';
import { AlertTriangle, AlertCircle, Info, Clock, Shield, ChevronRight } from 'lucide-react';
import type { IncidentSeverity, IncidentStatus } from '../../../shared/types';

const severityConfig: Record<IncidentSeverity, { icon: typeof AlertTriangle; color: string; bg: string; border: string }> = {
  low: { icon: Info, color: 'text-status-monitoring', bg: 'bg-status-monitoring/10', border: 'border-status-monitoring/20' },
  medium: { icon: AlertCircle, color: 'text-status-warning', bg: 'bg-status-warning/10', border: 'border-status-warning/20' },
  high: { icon: AlertTriangle, color: 'text-status-warning', bg: 'bg-status-warning/12', border: 'border-status-warning/25' },
  critical: { icon: AlertTriangle, color: 'text-status-critical', bg: 'bg-status-critical/12', border: 'border-status-critical/25' },
};

const statusLabels: Record<IncidentStatus, { text: string; color: string }> = {
  detected: { text: 'NEW', color: 'text-status-warning bg-status-warning/10' },
  acknowledged: { text: 'ACK', color: 'text-accent-blue bg-accent-blue/10' },
  dispatched: { text: 'DISPATCHED', color: 'text-status-good bg-status-good/10' },
  escalated: { text: 'ESCALATED', color: 'text-status-critical bg-status-critical/10' },
  resolved: { text: 'RESOLVED', color: 'text-text-muted bg-bg-tertiary' },
  false_alarm: { text: 'FALSE', color: 'text-text-muted bg-bg-tertiary' },
};

export function IncidentQueue() {
  const { incidents, selectedIncidentId, selectIncident, cameras } = useStore();
  const activeIncidents = incidents.filter((i) => i.status !== 'resolved' && i.status !== 'false_alarm');

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border-primary flex items-center justify-between shrink-0">
        <h2 className="text-xs font-bold text-text-muted uppercase tracking-widest flex items-center gap-2">
          Incident Queue
          {activeIncidents.length > 0 && (
            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-status-critical/15 text-status-critical rounded-full border border-status-critical/20">
              {activeIncidents.length}
            </span>
          )}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeIncidents.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <Shield className="w-8 h-8 text-text-dim mx-auto mb-2" />
            <p className="text-sm text-text-muted">All Clear</p>
            <p className="text-[10px] text-text-dim mt-1">No active incidents</p>
          </div>
        ) : (
          activeIncidents.map((incident) => {
            const camera = cameras.find((c) => c.id === incident.cameraId);
            const config = severityConfig[incident.severity];
            const statusLabel = statusLabels[incident.status];
            const Icon = config.icon;

            return (
              <button
                key={incident.id}
                onClick={() => selectIncident(incident.id)}
                className={clsx(
                  'w-full text-left px-4 py-3 border-b border-border-subtle hover:bg-bg-hover transition-all group',
                  selectedIncidentId === incident.id && 'bg-bg-hover border-l-2 border-l-accent-blue'
                )}
              >
                <div className="flex items-start gap-2.5">
                  <div className={clsx('p-1 rounded shrink-0 mt-0.5', config.bg, 'border', config.border)}>
                    <Icon className={clsx('w-3 h-3', config.color)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={clsx('text-[9px] font-bold uppercase tracking-wider', config.color)}>
                        {incident.severity}
                      </span>
                      <span className={clsx('text-[9px] font-bold px-1 py-px rounded', statusLabel.color)}>
                        {statusLabel.text}
                      </span>
                      <span className="text-[9px] text-text-dim ml-auto flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {getTimeSince(incident.createdAt)}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-primary line-clamp-1 mb-0.5">{incident.summary}</p>
                    <p className="text-[10px] text-text-dim">{camera?.name} | {camera?.roadway}</p>
                  </div>
                  <ChevronRight className="w-3 h-3 text-text-dim opacity-0 group-hover:opacity-100 transition-opacity shrink-0 mt-1" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function getTimeSince(dateStr: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 10) return 'Just now';
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  return `${Math.floor(seconds / 3600)}h ago`;
}
