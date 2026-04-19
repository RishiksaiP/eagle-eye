import { useRef, useState } from 'react';
import { useStore } from '../store';
import { clsx } from 'clsx';
import {
  X, Play, RotateCcw, Upload, Video, Zap, AlertTriangle,
  Car, Flame, Construction, Ban, ChevronDown, ChevronUp,
  Eye, Crosshair, Radio, CheckCircle, Gauge
} from 'lucide-react';
import type { DemoPhase } from '../../../shared/types';

const SCENARIO_OPTIONS = [
  { key: 'minor_fender_bender', label: 'Minor Fender Bender', icon: Car, color: 'text-status-warning' },
];

const PHASE_LABELS: Record<DemoPhase, { label: string; color: string; icon: typeof Eye }> = {
  idle: { label: 'Standby', color: 'text-text-muted', icon: Radio },
  video_playing: { label: 'Video Live', color: 'text-status-good', icon: Video },
  anomaly_detected: { label: 'Anomaly Detected', color: 'text-status-warning', icon: Eye },
  incident_suspected: { label: 'Incident Suspected', color: 'text-status-warning', icon: Crosshair },
  incident_confirmed: { label: 'Incident Confirmed', color: 'text-status-critical', icon: AlertTriangle },
  dispatch_recommended: { label: 'Dispatch Recommended', color: 'text-status-critical', icon: Zap },
  units_dispatched: { label: 'Units Dispatched', color: 'text-accent-blue', icon: CheckCircle },
  resolved: { label: 'Resolved', color: 'text-status-good', icon: CheckCircle },
};

export function PresenterControls() {
  const {
    presenterPanelOpen, setPresenterPanelOpen,
    cameras, demoCameraId, setDemoCameraId,
    demoVideoSource, setDemoVideoSource,
    demoPhase, demoConfig,
    startDemoIncident, triggerDemoDetection, resetDemoState, advanceDemoPhase,
    refreshAll, hiddenCameraCount, autoOpenIncident, setAutoOpenIncident,
  } = useStore();

  const [selectedScenario, setSelectedScenario] = useState('minor_fender_bender');
  const [expanded, setExpanded] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!presenterPanelOpen) return null;

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setDemoVideoSource(url);
    }
  };

  const handleStartDemo = async () => {
    if (!demoCameraId) return;
    await startDemoIncident(selectedScenario);
  };

  const phaseInfo = PHASE_LABELS[demoPhase];
  const PhaseIcon = phaseInfo.icon;
  const isActive = demoPhase !== 'idle';

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-4xl px-4">
      <div className="glass-panel rounded-xl border border-accent-purple/30 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-border-primary">
          <div className="flex items-center gap-3">
            <Zap className="w-4 h-4 text-accent-purple" />
            <span className="text-xs font-bold text-text-primary tracking-wide">PRESENTER CONTROLS</span>
            <span className="text-[9px] px-1.5 py-0.5 bg-accent-purple/15 text-accent-purple rounded border border-accent-purple/20">BACKSTAGE</span>

            {/* Live phase indicator */}
            <div className="h-4 w-px bg-border-primary mx-1" />
            <div className={clsx('flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold border',
              isActive ? 'bg-bg-card border-border-accent' : 'bg-bg-tertiary border-border-subtle'
            )}>
              <PhaseIcon className={clsx('w-3 h-3', phaseInfo.color)} />
              <span className={phaseInfo.color}>{phaseInfo.label}</span>
            </div>

            {hiddenCameraCount > 0 && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-status-warning/10 text-status-warning border border-status-warning/20">
                <Ban className="w-3 h-3" />
                {hiddenCameraCount} hidden feed{hiddenCameraCount > 1 ? 's' : ''}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button onClick={() => setExpanded(!expanded)} className="p-1 rounded hover:bg-bg-hover text-text-dim">
              {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
            </button>
            <button onClick={() => setPresenterPanelOpen(false)} className="p-1 rounded hover:bg-bg-hover text-text-dim">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {expanded && (
          <div className="px-5 py-4 space-y-4">
            {/* Row 1: Camera + Video selection */}
            <div className="grid grid-cols-2 gap-4">
              {/* Camera Select */}
              <div>
                <label className="text-[9px] uppercase tracking-widest text-text-dim font-bold mb-1.5 block">Demo Camera</label>
                <select
                  value={demoCameraId || ''}
                  onChange={(e) => setDemoCameraId(e.target.value || null)}
                  className="w-full bg-bg-card border border-border-primary rounded-lg px-3 py-2 text-[11px] text-text-primary focus:outline-none focus:border-accent-purple/40"
                >
                  <option value="">Select camera...</option>
                  {cameras.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} — {c.roadway}</option>
                  ))}
                </select>
              </div>

              {/* Video source */}
              <div>
                <label className="text-[9px] uppercase tracking-widest text-text-dim font-bold mb-1.5 block">Video Source</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 px-3 py-2 bg-bg-card border border-border-primary rounded-lg text-[11px] text-text-secondary hover:border-accent-purple/30 transition-colors flex items-center gap-1.5"
                  >
                    <Upload className="w-3 h-3" />
                    {demoVideoSource ? 'Video loaded' : 'Upload video'}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                  {demoVideoSource && (
                    <button
                      onClick={() => setDemoVideoSource(null)}
                      className="px-2 py-2 bg-bg-card border border-border-primary rounded-lg text-[11px] text-text-dim hover:text-status-critical transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {demoVideoSource && (
                  <p className="text-[9px] text-status-good mt-1 flex items-center gap-1">
                    <CheckCircle className="w-2.5 h-2.5" /> Video ready
                  </p>
                )}
              </div>
            </div>

            {/* Row 2: Action buttons */}
            <div className="flex items-center gap-2 pt-1 border-t border-border-subtle">
              {demoPhase === 'idle' ? (
                <button
                  onClick={handleStartDemo}
                  disabled={!demoCameraId}
                  className={clsx(
                    'flex-1 py-2.5 rounded-lg text-[12px] font-bold flex items-center justify-center gap-2 transition-all',
                    demoCameraId
                      ? 'bg-accent-purple/15 text-accent-purple border border-accent-purple/25 hover:bg-accent-purple/25'
                      : 'bg-bg-tertiary text-text-dim border border-border-subtle cursor-not-allowed'
                  )}
                >
                  <Play className="w-3.5 h-3.5" /> Start Demo Incident
                </button>
              ) : (
                <>
                  {(demoPhase === 'anomaly_detected' || demoPhase === 'incident_suspected') && (
                    <button
                      onClick={() => triggerDemoDetection()}
                      className="flex-1 py-2.5 rounded-lg text-[12px] font-bold bg-status-critical/15 text-status-critical border border-status-critical/25 hover:bg-status-critical/25 transition-all flex items-center justify-center gap-2"
                    >
                      <Crosshair className="w-3.5 h-3.5" /> Confirm Detection Now
                    </button>
                  )}
                  <button
                    onClick={() => advanceDemoPhase()}
                    className="px-4 py-2.5 rounded-lg text-[11px] font-semibold bg-bg-card text-text-secondary border border-border-primary hover:bg-bg-hover transition-colors flex items-center gap-1.5"
                  >
                    <Gauge className="w-3 h-3" /> Advance Phase
                  </button>
                </>
              )}
              <button
                onClick={() => resetDemoState()}
                className="px-4 py-2.5 rounded-lg text-[11px] font-semibold bg-status-critical/8 text-status-critical border border-status-critical/15 hover:bg-status-critical/15 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>

              {/* Auto-open toggle */}
              <div className="ml-auto flex items-center gap-2">
                <span className="text-[10px] text-text-dim">Auto-open detail:</span>
                <button
                  onClick={() => setAutoOpenIncident(!autoOpenIncident)}
                  className={clsx(
                    'relative w-9 h-5 rounded-full transition-colors',
                    autoOpenIncident ? 'bg-accent-purple/60' : 'bg-bg-tertiary border border-border-primary'
                  )}
                >
                  <span className={clsx(
                    'absolute top-0.5 w-4 h-4 rounded-full transition-all',
                    autoOpenIncident ? 'left-[18px] bg-accent-purple' : 'left-0.5 bg-text-dim'
                  )} />
                </button>
                <span className="text-[10px] text-text-muted font-semibold">{autoOpenIncident ? 'ON' : 'OFF'}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
