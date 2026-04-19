import { useStore } from '../store';
import { Shield, AlertTriangle, Gauge, MapPin, Clock, ChevronRight, Truck } from 'lucide-react';
import { clsx } from 'clsx';
import type { IncidentSeverity } from '../../../shared/types';

const severityStyles: Record<IncidentSeverity, { border: string; bg: string; text: string; glow: string }> = {
  low: { border: 'border-status-monitoring/30', bg: 'bg-status-monitoring/8', text: 'text-status-monitoring', glow: '' },
  medium: { border: 'border-status-warning/30', bg: 'bg-status-warning/8', text: 'text-status-warning', glow: '' },
  high: { border: 'border-status-warning/40', bg: 'bg-status-warning/10', text: 'text-status-warning', glow: 'pulse-warning' },
  critical: { border: 'border-status-critical/40', bg: 'bg-status-critical/10', text: 'text-status-critical', glow: 'pulse-critical' },
};

export function HeroPanel() {
  const { incidents, cameras, stats, selectIncident } = useStore();
  const activeIncidents = incidents.filter(
    (i) => i.status !== 'resolved' && i.status !== 'false_alarm'
  );

  if (activeIncidents.length === 0) {
    return <AllClearHero />;
  }

  // Show the highest-priority incident
  const priorityOrder: IncidentSeverity[] = ['critical', 'high', 'medium', 'low'];
  const topIncident = activeIncidents.sort(
    (a, b) => priorityOrder.indexOf(a.severity) - priorityOrder.indexOf(b.severity)
  )[0];
  const camera = cameras.find((c) => c.id === topIncident.cameraId);
  const style = severityStyles[topIncident.severity];
  const confidencePercent = Math.round(topIncident.confidence * 100);

  return (
    <div className={clsx('rounded-xl border overflow-hidden animate-fade-in', style.border, style.bg, style.glow)}>
      <div className="flex">
        {/* Left: Camera feed */}
        <div className="w-[360px] shrink-0 relative">
          <img
            src={`/api/cameras/${topIncident.cameraId}/snapshot?t=${Date.now()}`}
            alt="Incident camera"
            className="w-full h-full object-cover"
          />
          <div className="absolute top-2 left-2">
            <span className={clsx('px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide', style.bg, style.text, 'border', style.border)}>
              {topIncident.severity} Priority
            </span>
          </div>
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent p-3">
            <p className="text-[11px] font-medium text-white/90">{camera?.name}</p>
            <p className="text-[10px] text-white/60">{camera?.roadway} {camera?.direction}</p>
          </div>
        </div>

        {/* Right: Incident info */}
        <div className="flex-1 p-5 flex flex-col justify-between min-h-[200px]">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className={clsx('w-4 h-4', style.text)} />
              <span className={clsx('text-xs font-bold uppercase tracking-wider', style.text)}>
                {topIncident.incidentType.replace(/_/g, ' ')}
              </span>
              <span className="text-[10px] text-text-muted flex items-center gap-1 ml-auto">
                <Clock className="w-3 h-3" />
                {getTimeSince(topIncident.createdAt)}
              </span>
            </div>
            <h3 className="text-base font-semibold text-text-primary leading-snug mb-3">
              {topIncident.summary}
            </h3>
            <div className="flex items-center gap-4 text-[11px] text-text-secondary">
              <span className="flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-accent-blue" />
                Confidence: <strong className="text-text-primary">{confidencePercent}%</strong>
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-text-muted" />
                {camera?.district}
              </span>
              <span className="flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-text-muted" />
                {topIncident.recommendedUnits.length} units recommended
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-4">
            <button
              onClick={() => selectIncident(topIncident.id)}
              className={clsx(
                'px-4 py-2 rounded-lg text-sm font-semibold transition-all flex items-center gap-2',
                topIncident.severity === 'critical'
                  ? 'bg-status-critical/20 text-status-critical border border-status-critical/30 hover:bg-status-critical/30'
                  : 'bg-status-warning/20 text-status-warning border border-status-warning/30 hover:bg-status-warning/30'
              )}
            >
              Review & Respond
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className="text-[10px] text-text-dim">
              {activeIncidents.length > 1 ? `+${activeIncidents.length - 1} more incidents` : 'Only active incident'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AllClearHero() {
  const { stats } = useStore();

  return (
    <div className="rounded-xl border border-border-primary bg-bg-card overflow-hidden">
      <div className="px-6 py-5 flex items-center gap-6">
        <div className="w-12 h-12 rounded-xl bg-status-good/10 border border-status-good/20 flex items-center justify-center shrink-0">
          <Shield className="w-6 h-6 text-status-good" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-text-primary">All Systems Operational</h2>
          <p className="text-sm text-text-secondary mt-0.5">
            {stats?.totalCameras || 0} cameras monitored across Columbus metro area. AI vision analysis active. No incidents detected.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-6 text-center shrink-0">
          <MetricBlock label="Cameras Online" value={stats?.camerasGood ?? 0} color="text-status-good" />
          <MetricBlock label="Avg Response" value="—" color="text-text-muted" />
          <MetricBlock label="Resolved Today" value={stats?.resolvedToday ?? 0} color="text-text-secondary" />
        </div>
      </div>
    </div>
  );
}

function MetricBlock({ label, value, color }: { label: string; value: number | string; color: string }) {
  return (
    <div>
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      <p className="text-[10px] text-text-dim uppercase tracking-wide">{label}</p>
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
