import { useStore } from '../store';
import { api } from '../api';
import { Radio, Settings, RotateCcw, Shield, Camera, AlertTriangle, CheckCircle2, WifiOff, Truck, Monitor, Clapperboard, Cpu } from 'lucide-react';
import { clsx } from 'clsx';
import { useState, useEffect } from 'react';

export function Header() {
  const { toggleDemoPanel, refreshAll, stats, appMode, setAppMode, presenterPanelOpen, setPresenterPanelOpen, demoPhase } = useStore();
  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <header className="bg-bg-secondary/80 border-b border-border-primary backdrop-blur-md sticky top-0 z-30">
      <div className="px-6 py-2.5 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent-blue/15 border border-accent-blue/25 flex items-center justify-center">
              <Radio className="w-4 h-4 text-accent-blue" />
            </div>
            <div className="leading-tight">
              <h1 className="text-sm font-bold tracking-widest text-text-primary">EAGLE EYE</h1>
              <p className="text-[10px] text-text-muted tracking-wide">Columbus Emergency Response</p>
            </div>
          </div>

          <div className="h-5 w-px bg-border-primary mx-1" />

          {/* Mode Switch */}
          <div className="flex items-center bg-bg-tertiary rounded-lg border border-border-primary p-0.5">
            <button
              onClick={() => setAppMode('normal')}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold tracking-wider transition-all',
                appMode === 'normal'
                  ? 'bg-bg-card text-text-primary shadow-sm border border-border-accent'
                  : 'text-text-dim hover:text-text-muted'
              )}
            >
              <Monitor className="w-3 h-3" /> NORMAL
            </button>
            <button
              onClick={() => setAppMode('demo')}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1 rounded-md text-[10px] font-bold tracking-wider transition-all',
                appMode === 'demo'
                  ? 'bg-accent-purple/15 text-accent-purple shadow-sm border border-accent-purple/25'
                  : 'text-text-dim hover:text-text-muted'
              )}
            >
              <Clapperboard className="w-3 h-3" /> DEMO
            </button>
          </div>

          {/* Status badges */}
          <div className="flex items-center gap-2">
            {appMode === 'demo' && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-accent-purple/15 text-accent-purple rounded border border-accent-purple/20 tracking-wider animate-pulse">
                DEMO MODE
              </span>
            )}
            {demoPhase !== 'idle' && appMode === 'demo' && (
              <span className="px-2 py-0.5 text-[9px] font-bold bg-status-warning/10 text-status-warning rounded border border-status-warning/20 tracking-wider uppercase">
                {demoPhase.replace(/_/g, ' ')}
              </span>
            )}
            <AnalyzerBadge />
          </div>
        </div>

        {/* Stats chips */}
        {stats && (
          <div className="hidden lg:flex items-center gap-4">
            <StatChip icon={Camera} label="Cameras" value={stats.totalCameras} color="text-text-secondary" />
            <StatChip icon={CheckCircle2} label="Clear" value={stats.camerasGood} color="text-status-good" />
            <StatChip icon={AlertTriangle} label="Incidents" value={stats.activeIncidents} color={stats.activeIncidents > 0 ? 'text-status-critical' : 'text-text-muted'} highlight={stats.activeIncidents > 0} />
            <StatChip icon={Truck} label="Resolved" value={stats.resolvedToday} color="text-text-muted" />
            <StatChip icon={WifiOff} label="Offline" value={stats.camerasOffline} color="text-status-offline" />
          </div>
        )}

        {/* Right actions */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-text-dim font-mono mr-2">{now}</span>
          <button
            onClick={() => refreshAll()}
            className="p-1.5 rounded-md hover:bg-bg-hover text-text-muted hover:text-text-secondary transition-colors"
            title="Refresh"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {appMode === 'demo' && (
            <button
              onClick={() => setPresenterPanelOpen(!presenterPanelOpen)}
              className={clsx(
                'p-1.5 rounded-md transition-colors',
                presenterPanelOpen ? 'bg-accent-purple/15 text-accent-purple' : 'hover:bg-bg-hover text-text-muted hover:text-text-secondary'
              )}
              title="Presenter Controls"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

function StatChip({ icon: Icon, label, value, color, highlight }: { icon: any; label: string; value: number; color: string; highlight?: boolean }) {
  return (
    <div className={`flex items-center gap-1.5 ${highlight ? 'bg-status-critical/8 px-2 py-0.5 rounded-md border border-status-critical/15' : ''}`}>
      <Icon className={`w-3 h-3 ${color}`} />
      <span className="text-[10px] text-text-dim">{label}</span>
      <span className={`text-xs font-bold ${color}`}>{value}</span>
    </div>
  );
}

const PROVIDER_LABELS: Record<string, { label: string; color: string; bgColor: string; borderColor: string }> = {
  mock:      { label: 'AI',               color: 'text-status-good',    bgColor: 'bg-status-good/8',     borderColor: 'border-status-good/15' },
  openai:    { label: 'OPENAI VISION',    color: 'text-accent-blue',    bgColor: 'bg-accent-blue/10',    borderColor: 'border-accent-blue/20' },
  anthropic: { label: 'ANTHROPIC VISION', color: 'text-accent-purple',  bgColor: 'bg-accent-purple/10',  borderColor: 'border-accent-purple/20' },
  gemini:    { label: 'GEMINI VISION',    color: 'text-status-warning', bgColor: 'bg-status-warning/10', borderColor: 'border-status-warning/20' },
};

function AnalyzerBadge() {
  const [provider, setProvider] = useState('mock');

  useEffect(() => {
    api.getAnalyzerStatus()
      .then((status) => setProvider(status.activeProvider))
      .catch(() => {}); // Silently fall back to mock display
  }, []);

  const info = PROVIDER_LABELS[provider] || PROVIDER_LABELS.mock;

  return (
    <span className={`px-2 py-0.5 text-[10px] font-medium ${info.bgColor} ${info.color} rounded border ${info.borderColor} flex items-center gap-1`}>
      <Cpu className="w-2.5 h-2.5" />
      {info.label}
    </span>
  );
}
