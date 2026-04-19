import { useState } from 'react';
import { useStore } from '../store';
import { clsx } from 'clsx';
import { X, AlertTriangle, Shield, Truck, Ban, CheckCircle, ChevronRight, MessageSquare, Gauge, MapPin, Clock, Radio } from 'lucide-react';
import type { IncidentSeverity, DispatchUnit, UnitType } from '../../../shared/types';

const severityColors: Record<IncidentSeverity, { bg: string; text: string; border: string }> = {
  low: { bg: 'bg-status-monitoring/10', text: 'text-status-monitoring', border: 'border-status-monitoring/25' },
  medium: { bg: 'bg-status-warning/10', text: 'text-status-warning', border: 'border-status-warning/25' },
  high: { bg: 'bg-status-warning/12', text: 'text-status-warning', border: 'border-status-warning/30' },
  critical: { bg: 'bg-status-critical/12', text: 'text-status-critical', border: 'border-status-critical/30' },
};

const unitIcons: Record<UnitType, string> = {
  police: '\u{1F694}',
  fire: '\u{1F692}',
  ems: '\u{1F691}',
  tow: '\u{1F69B}',
  traffic_control: '\u{1F6A7}',
  hazmat: '\u{2623}\u{FE0F}',
};

export function IncidentDetail() {
  const { incidents, cameras, selectedIncidentId, selectIncident, acknowledgeIncident, dispatchUnits, markFalseAlarm, resolveIncident, appMode, demoCameraId, demoVideoSource } = useStore();
  const [showDispatchConfirm, setShowDispatchConfirm] = useState(false);
  const incident = incidents.find((i) => i.id === selectedIncidentId);
  if (!incident) return null;
  const camera = cameras.find((c) => c.id === incident.cameraId);
  const style = severityColors[incident.severity];
  const conf = Math.round(incident.confidence * 100);
  const isDemoFeed = appMode === 'demo' && demoCameraId === incident.cameraId && demoVideoSource;

  const handleDispatch = async () => { await dispatchUnits(incident.id); setShowDispatchConfirm(false); };

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => selectIncident(null)} />
      <div className="relative ml-auto w-full max-w-[580px] bg-bg-secondary border-l border-border-primary flex flex-col animate-slide-right">
        {/* Header */}
        <div className="shrink-0 border-b border-border-primary px-5 py-3 flex items-center justify-between bg-bg-secondary/95 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className={clsx('p-1.5 rounded-lg', style.bg, 'border', style.border)}>
              <AlertTriangle className={clsx('w-4 h-4', style.text)} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-text-primary">Incident Detail</h2>
              <p className="text-[10px] text-text-muted">{camera?.name}</p>
            </div>
          </div>
          <button onClick={() => selectIncident(null)} className="p-1.5 rounded-md hover:bg-bg-hover text-text-muted"><X className="w-4 h-4" /></button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Camera feed */}
          <div className="rounded-lg overflow-hidden border border-border-primary relative">
            {isDemoFeed ? (
              <video
                src={demoVideoSource}
                autoPlay
                muted
                loop
                playsInline
                className="w-full aspect-video object-cover"
              />
            ) : (
              <img src={`/api/cameras/${incident.cameraId}/snapshot?t=${Date.now()}`} alt="Camera" className="w-full aspect-video object-cover" />
            )}
            <div className="absolute top-0 inset-x-0 px-2.5 py-2 bg-gradient-to-b from-black/70 to-transparent flex items-center gap-2">
              {isDemoFeed && (
                <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-status-critical/90 text-white text-[10px] font-bold tracking-wider animate-pulse">
                  <Radio className="w-3 h-3" /> LIVE
                </span>
              )}
            </div>
            <div className="absolute bottom-0 inset-x-0 p-2.5 bg-gradient-to-t from-black/70 to-transparent">
              <p className="text-[10px] text-white/80 font-medium">{camera?.roadway} {camera?.direction} | {camera?.district}</p>
            </div>
          </div>

          {/* Severity + Confidence row */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className={clsx('px-3 py-2.5 rounded-lg border', style.bg, style.border)}>
              <p className="text-[9px] uppercase tracking-widest text-text-dim mb-1">Severity</p>
              <p className={clsx('text-lg font-bold uppercase', style.text)}>{incident.severity}</p>
            </div>
            <div className="px-3 py-2.5 rounded-lg border border-border-primary bg-bg-card">
              <p className="text-[9px] uppercase tracking-widest text-text-dim mb-1">Confidence</p>
              <div className="flex items-center gap-2">
                <p className="text-lg font-bold text-text-primary">{conf}%</p>
                <div className="flex-1 h-1 bg-bg-tertiary rounded-full overflow-hidden">
                  <div className="h-full bg-accent-blue rounded-full" style={{ width: `${conf}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Summary */}
          <div className="rounded-lg border border-border-primary bg-bg-card p-3.5">
            <p className="text-[9px] uppercase tracking-widest text-text-dim mb-1.5">AI Analysis</p>
            <p className="text-[13px] text-text-primary leading-relaxed">{incident.summary}</p>
          </div>

          {/* Reasoning */}
          <div className="rounded-lg border border-border-primary bg-bg-card p-3.5">
            <p className="text-[9px] uppercase tracking-widest text-text-dim mb-2">Detection Reasoning</p>
            <ul className="space-y-1.5">
              {incident.analysisReasoning.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-[11px] text-text-secondary">
                  <ChevronRight className="w-3 h-3 text-accent-blue/60 shrink-0 mt-0.5" />{r}
                </li>
              ))}
            </ul>
          </div>

          {/* Units */}
          <div className="rounded-lg border border-border-primary bg-bg-card p-3.5">
            <p className="text-[9px] uppercase tracking-widest text-text-dim mb-2">Recommended Units</p>
            <div className="grid grid-cols-2 gap-1.5">
              {incident.recommendedUnits.map((u, i) => (
                <div key={i} className="px-2.5 py-2 rounded-md bg-bg-tertiary border border-border-subtle flex items-center gap-2">
                  <span className="text-base">{unitIcons[u.type]}</span>
                  <div>
                    <p className="text-[11px] font-semibold text-text-primary">{u.count}x {u.label}</p>
                    {u.optional && <span className="text-[9px] text-text-dim">Optional</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dispatched units */}
          {incident.dispatchedUnits.length > 0 && (
            <div className="rounded-lg border border-status-good/20 bg-status-good/5 p-3.5">
              <p className="text-[9px] uppercase tracking-widest text-status-good mb-2 flex items-center gap-1"><Truck className="w-3 h-3" /> Dispatched</p>
              <div className="grid grid-cols-2 gap-1.5">
                {incident.dispatchedUnits.map((u, i) => (
                  <div key={i} className="px-2.5 py-2 rounded-md bg-status-good/8 border border-status-good/15 flex items-center gap-2">
                    <span className="text-base">{unitIcons[u.type]}</span>
                    <p className="text-[11px] font-semibold text-text-primary">{u.count}x {u.label}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-2">
            {incident.status === 'detected' && (
              <button onClick={() => acknowledgeIncident(incident.id)} className="w-full py-2.5 rounded-lg text-[12px] font-semibold bg-accent-blue/15 text-accent-blue border border-accent-blue/25 hover:bg-accent-blue/25 transition-colors flex items-center justify-center gap-2">
                <Shield className="w-3.5 h-3.5" /> Acknowledge Alert
              </button>
            )}
            {(incident.status === 'detected' || incident.status === 'acknowledged') && !showDispatchConfirm && (
              <button onClick={() => setShowDispatchConfirm(true)} className="w-full py-2.5 rounded-lg text-[12px] font-bold bg-status-warning/15 text-status-warning border border-status-warning/25 hover:bg-status-warning/25 transition-colors flex items-center justify-center gap-2">
                <Truck className="w-3.5 h-3.5" /> Dispatch Recommended Units
              </button>
            )}
            {showDispatchConfirm && (
              <div className="rounded-lg border border-status-warning/30 bg-status-warning/8 p-3.5 space-y-2.5">
                <p className="text-[12px] font-semibold text-status-warning">Confirm dispatch?</p>
                <div className="flex gap-2">
                  <button onClick={handleDispatch} className="flex-1 py-2 bg-status-warning text-black rounded-md text-[12px] font-bold hover:bg-status-warning/90 transition-colors">Confirm</button>
                  <button onClick={() => setShowDispatchConfirm(false)} className="px-4 py-2 bg-bg-tertiary text-text-secondary rounded-md text-[12px] hover:bg-bg-card transition-colors">Cancel</button>
                </div>
              </div>
            )}
            {incident.status === 'dispatched' && (
              <button onClick={() => resolveIncident(incident.id)} className="w-full py-2.5 rounded-lg text-[12px] font-semibold bg-status-good/15 text-status-good border border-status-good/25 hover:bg-status-good/25 transition-colors flex items-center justify-center gap-2">
                <CheckCircle className="w-3.5 h-3.5" /> Resolve Incident
              </button>
            )}
            {incident.status !== 'resolved' && incident.status !== 'false_alarm' && (
              <button onClick={() => markFalseAlarm(incident.id)} className="w-full py-2 rounded-lg text-[11px] text-text-muted border border-border-primary hover:bg-bg-hover transition-colors flex items-center justify-center gap-2">
                <Ban className="w-3 h-3" /> Mark False Alarm
              </button>
            )}
          </div>

          {/* Timeline */}
          <div className="rounded-lg border border-border-primary bg-bg-card p-3.5">
            <p className="text-[9px] uppercase tracking-widest text-text-dim mb-2">Timeline</p>
            <div className="space-y-2">
              <TimeEntry time={incident.createdAt} label="Detected" color="text-status-warning" />
              {incident.acknowledgedAt && <TimeEntry time={incident.acknowledgedAt} label="Acknowledged" color="text-accent-blue" />}
              {incident.dispatchState === 'dispatched' && <TimeEntry time={incident.updatedAt} label="Dispatched" color="text-status-warning" />}
              {incident.resolvedAt && <TimeEntry time={incident.resolvedAt} label="Resolved" color="text-status-good" />}
              {incident.falseAlarm && <TimeEntry time={incident.updatedAt} label="False Alarm" color="text-text-muted" />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TimeEntry({ time, label, color }: { time: string; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className={clsx('w-1.5 h-1.5 rounded-full shrink-0', color.replace('text-', 'bg-'))} />
      <span className={clsx('text-[11px] font-medium flex-1', color)}>{label}</span>
      <span className="text-[9px] text-text-dim font-mono">{new Date(time).toLocaleTimeString()}</span>
    </div>
  );
}
