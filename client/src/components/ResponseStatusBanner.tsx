import { useStore } from '../store';
import { clsx } from 'clsx';
import { AlertTriangle, Shield, Truck, CheckCircle, Clock, MapPin } from 'lucide-react';

export function ResponseStatusBanner() {
  const { incidents, cameras, selectedIncidentId } = useStore();
  const incident = incidents.find((i) => i.id === selectedIncidentId);
  if (!incident) return null;
  const camera = cameras.find((c) => c.id === incident.cameraId);
  const conf = Math.round(incident.confidence * 100);
  const totalUnits = incident.recommendedUnits.reduce((sum, u) => sum + u.count, 0);
  const isCritical = incident.severity === 'critical' || incident.severity === 'high';

  return (
    <div className={clsx(
      'border-b px-6 py-1.5 flex items-center gap-5 text-[11px] shrink-0',
      isCritical ? 'bg-status-critical/6 border-status-critical/15' : 'bg-status-warning/5 border-status-warning/15'
    )}>
      <span className={clsx('flex items-center gap-1.5 font-black uppercase tracking-widest text-[10px]',
        isCritical ? 'text-status-critical' : 'text-status-warning'
      )}>
        <AlertTriangle className="w-3.5 h-3.5" />
        ACTIVE INCIDENT
      </span>
      <span className="h-3 w-px bg-border-primary" />
      <span className="text-text-secondary font-medium">{incident.severity.toUpperCase()}</span>
      <span className="h-3 w-px bg-border-primary" />
      <span className="text-text-secondary">{conf}% confidence</span>
      <span className="h-3 w-px bg-border-primary" />
      <span className="text-text-muted flex items-center gap-1"><Truck className="w-3 h-3" /> {totalUnits} units</span>
      <span className="h-3 w-px bg-border-primary" />
      <span className="text-text-dim flex items-center gap-1"><MapPin className="w-3 h-3" /> {camera?.roadway} {camera?.direction}</span>
      <span className="ml-auto text-text-dim flex items-center gap-1"><Clock className="w-3 h-3" /> {timeSince(incident.createdAt)}</span>
    </div>
  );
}

function timeSince(dateStr: string): string {
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 10) return 'Just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}
