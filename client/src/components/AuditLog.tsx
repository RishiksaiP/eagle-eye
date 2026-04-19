import { useStore } from '../store';
import { AlertTriangle, CheckCircle, Shield, Truck, Ban, MessageSquare, ArrowUpCircle, XCircle, ScrollText } from 'lucide-react';
import type { OperatorActionType } from '../../../shared/types';
import { clsx } from 'clsx';

const actionConfig: Record<OperatorActionType, { icon: typeof AlertTriangle; color: string }> = {
  incident_detected: { icon: AlertTriangle, color: 'text-status-warning' },
  alert_acknowledged: { icon: Shield, color: 'text-accent-blue' },
  units_dispatched: { icon: Truck, color: 'text-status-warning' },
  false_alarm_marked: { icon: Ban, color: 'text-text-muted' },
  incident_resolved: { icon: CheckCircle, color: 'text-status-good' },
  severity_escalated: { icon: ArrowUpCircle, color: 'text-status-critical' },
  severity_overridden: { icon: ArrowUpCircle, color: 'text-accent-purple' },
  note_added: { icon: MessageSquare, color: 'text-accent-blue' },
  incident_dismissed: { icon: XCircle, color: 'text-text-muted' },
};

export function AuditLog() {
  const { auditLog } = useStore();
  const recent = auditLog.slice(0, 10);

  return (
    <div>
      <div className="px-4 py-2.5 border-b border-border-primary">
        <h2 className="text-[10px] font-bold text-text-dim uppercase tracking-widest">Activity</h2>
      </div>
      <div className="max-h-[200px] overflow-y-auto">
        {recent.length === 0 ? (
          <div className="px-4 py-5 text-center text-[11px] text-text-dim">No activity yet</div>
        ) : (
          recent.map((entry) => {
            const config = actionConfig[entry.type] || actionConfig.incident_detected;
            const Icon = config.icon;
            return (
              <div key={entry.id} className="px-4 py-2 border-b border-border-subtle last:border-b-0 flex items-start gap-2">
                <Icon className={clsx('w-3 h-3 shrink-0 mt-px', config.color)} />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] text-text-secondary line-clamp-1">{entry.description}</p>
                  <p className="text-[9px] text-text-dim">{new Date(entry.timestamp).toLocaleTimeString()}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
