import { useState } from 'react';
import { useStore } from '../store';
import { clsx } from 'clsx';
import {
  AlertTriangle, Shield, Truck, Ban, CheckCircle, ChevronRight,
  Zap, Clock, MapPin, ArrowRight
} from 'lucide-react';
import type { IncidentSeverity, UnitType } from '../../../shared/types';

const sevStyle: Record<IncidentSeverity, { bg: string; text: string; border: string }> = {
  low: { bg: 'bg-status-monitoring/10', text: 'text-status-monitoring', border: 'border-status-monitoring/25' },
  medium: { bg: 'bg-status-warning/10', text: 'text-status-warning', border: 'border-status-warning/25' },
  high: { bg: 'bg-status-warning/15', text: 'text-status-warning', border: 'border-status-warning/30' },
  critical: { bg: 'bg-status-critical/15', text: 'text-status-critical', border: 'border-status-critical/30' },
};

const unitEmoji: Record<UnitType, string> = {
  police: '\u{1F694}', fire: '\u{1F692}', ems: '\u{1F691}', tow: '\u{1F69B}', traffic_control: '\u{1F6A7}', hazmat: '\u{2623}\u{FE0F}',
};

export function IncidentIntelPanel() {
  const { incidents, cameras, selectedIncidentId, acknowledgeIncident, dispatchUnits, markFalseAlarm, resolveIncident, selectIncident } = useStore();
  const [confirmDispatch, setConfirmDispatch] = useState(false);
  const incident = incidents.find((i) => i.id === selectedIncidentId);
  if (!incident) return null;
  const camera = cameras.find((c) => c.id === incident.cameraId);
  const sev = sevStyle[incident.severity];
  const conf = Math.round(incident.confidence * 100);

  const doDispatch = async () => { await dispatchUnits(incident.id); setConfirmDispatch(false); };

  return (
    <div className="flex flex-col h-full">
      {/* Header block */}
      <div className="px-6 py-5 border-b border-border-primary shrink-0">
        <div className="flex items-center gap-2.5 mb-3">
          <span className={clsx('px-2.5 py-1 text-[11px] font-bold rounded-lg border tracking-wider uppercase', sev.bg, sev.text, sev.border)}>
            {incident.severity}
          </span>
          <span className={clsx('px-2.5 py-1 text-[11px] font-bold rounded-lg border tracking-wider uppercase',
            incident.status === 'dispatched' ? 'bg-status-good/12 text-status-good border-status-good/20' :
            incident.status === 'acknowledged' ? 'bg-accent-blue/12 text-accent-blue border-accent-blue/20' :
            'bg-status-warning/12 text-status-warning border-status-warning/20'
          )}>
            {incident.status.replace('_', ' ')}
          </span>
          <span className="ml-auto text-[11px] text-text-dim flex items-center gap-1">
            <Clock className="w-3 h-3" /> {timeSince(incident.createdAt)}
          </span>
        </div>

        <h2 className="text-[15px] font-bold text-text-primary leading-snug mb-1.5">{incident.summary}</h2>
        <p className="text-[12px] text-text-muted flex items-center gap-1.5">
          <MapPin className="w-3 h-3 text-text-dim" /> {camera?.name} &mdash; {camera?.roadway} {camera?.direction}
        </p>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">

        {/* Confidence + Severity cards */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-bg-card border border-border-primary p-4">
            <p className="text-[10px] uppercase tracking-widest text-text-dim font-bold mb-2">AI Confidence</p>
            <div className="flex items-baseline gap-2 mb-2">
              <span className={clsx('text-2xl font-black', conf >= 85 ? 'text-status-good' : conf >= 60 ? 'text-status-warning' : 'text-status-critical')}>
                {conf}%
              </span>
            </div>
            <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
              <div className={clsx('h-full rounded-full transition-all duration-700', conf >= 85 ? 'bg-status-good' : conf >= 60 ? 'bg-status-warning' : 'bg-status-critical')}
                style={{ width: `${conf}%` }} />
            </div>
          </div>
          <div className={clsx('rounded-xl border p-4', sev.bg, sev.border)}>
            <p className="text-[10px] uppercase tracking-widest text-text-dim font-bold mb-2">Severity Level</p>
            <span className={clsx('text-2xl font-black uppercase', sev.text)}>{incident.severity}</span>
          </div>
        </div>

        {/* AI Reasoning */}
        <div>
          <h3 className="text-[10px] uppercase tracking-widest text-text-dim font-bold mb-3 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-accent-purple" /> AI Analysis
          </h3>
          <div className="space-y-2 bg-bg-card/50 rounded-xl border border-border-subtle p-4">
            {incident.analysisReasoning.map((r, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <ChevronRight className="w-3.5 h-3.5 text-accent-blue/50 shrink-0 mt-0.5" />
                <p className="text-[13px] text-text-secondary leading-relaxed">{r}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recommended Response */}
        <div>
          <h3 className="text-[10px] uppercase tracking-widest text-text-dim font-bold mb-3">Recommended Response</h3>
          <div className="grid grid-cols-2 gap-2">
            {incident.recommendedUnits.map((u, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-3 bg-bg-card rounded-xl border border-border-primary">
                <span className="text-xl">{unitEmoji[u.type]}</span>
                <div>
                  <p className="text-[13px] font-bold text-text-primary">{u.count}x {u.label}</p>
                  {u.optional && <span className="text-[10px] text-text-dim">Optional</span>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dispatched units */}
        {incident.dispatchedUnits.length > 0 && (
          <div className="rounded-xl border-2 border-status-good/20 bg-status-good/5 p-4">
            <h3 className="text-[10px] uppercase tracking-widest text-status-good font-bold mb-2.5 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" /> Units Dispatched
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {incident.dispatchedUnits.map((u, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-2 bg-status-good/8 rounded-lg border border-status-good/15">
                  <span className="text-lg">{unitEmoji[u.type]}</span>
                  <p className="text-[12px] font-bold text-text-primary">{u.count}x {u.label}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky action footer */}
      <div className="shrink-0 border-t border-border-primary bg-bg-secondary/80 backdrop-blur-sm px-6 py-4 space-y-2.5">
        {/* Primary Dispatch CTA */}
        {(incident.status === 'detected' || incident.status === 'acknowledged') && !confirmDispatch && (
          <button onClick={() => setConfirmDispatch(true)}
            className="w-full py-3.5 rounded-xl text-[14px] font-black bg-gradient-to-r from-amber-500 to-orange-500 text-black hover:from-amber-400 hover:to-orange-400 transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2.5 tracking-wide">
            <Truck className="w-5 h-5" /> DISPATCH RECOMMENDED UNITS <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {confirmDispatch && (
          <div className="rounded-xl border-2 border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
            <p className="text-[14px] font-bold text-amber-400 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Confirm dispatch order?
            </p>
            <p className="text-[12px] text-text-secondary">
              {incident.recommendedUnits.map(u => `${u.count}x ${u.label}`).join(', ')}
            </p>
            <div className="flex gap-2">
              <button onClick={doDispatch} className="flex-1 py-3 bg-amber-500 text-black rounded-xl text-[14px] font-black hover:bg-amber-400 transition-colors shadow-md">
                CONFIRM DISPATCH
              </button>
              <button onClick={() => setConfirmDispatch(false)} className="px-6 py-3 bg-bg-tertiary text-text-secondary rounded-xl text-[12px] font-semibold hover:bg-bg-card transition-colors">
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Secondary actions row */}
        <div className="flex gap-2">
          {incident.status === 'detected' && (
            <button onClick={() => acknowledgeIncident(incident.id)} className="flex-1 py-2.5 rounded-xl text-[12px] font-bold bg-accent-blue/10 text-accent-blue border border-accent-blue/20 hover:bg-accent-blue/20 transition-colors flex items-center justify-center gap-1.5">
              <Shield className="w-3.5 h-3.5" /> Acknowledge
            </button>
          )}
          {incident.status === 'dispatched' && (
            <button onClick={() => resolveIncident(incident.id)} className="flex-1 py-2.5 rounded-xl text-[12px] font-bold bg-status-good/10 text-status-good border border-status-good/20 hover:bg-status-good/20 transition-colors flex items-center justify-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5" /> Resolve Incident
            </button>
          )}
          {incident.status !== 'resolved' && incident.status !== 'false_alarm' && (
            <button onClick={() => markFalseAlarm(incident.id)} className="py-2.5 px-4 rounded-xl text-[11px] text-text-muted border border-border-primary hover:bg-bg-hover transition-colors flex items-center gap-1.5">
              <Ban className="w-3 h-3" /> False Alarm
            </button>
          )}
          <button onClick={() => selectIncident(null)} className="py-2.5 px-4 rounded-xl text-[11px] text-text-dim border border-border-subtle hover:bg-bg-hover transition-colors">
            Close
          </button>
        </div>
      </div>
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
