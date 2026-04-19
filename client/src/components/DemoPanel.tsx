import { useStore } from '../store';
import { Play, Square, RotateCcw, Zap, X, Car, Flame, AlertTriangle, Construction, Ban } from 'lucide-react';

export function DemoPanel() {
  const { scenarios, toggleDemoPanel, triggerScenario, startAutoPlay, stopAutoPlay, resetDemo } = useStore();

  const icons: Record<string, typeof Car> = {
    minor_fender_bender: Car,
    stalled_vehicle: Construction,
    multi_car_crash: AlertTriangle,
    heavy_smoke: Flame,
    highway_pileup: Zap,
    false_positive: Ban,
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-3xl px-4">
      <div className="glass-panel rounded-xl border border-border-accent shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-border-primary">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-accent-purple" />
            <span className="text-[11px] font-bold text-text-primary tracking-wide">DEMO CONTROLS</span>
            <span className="text-[9px] px-1.5 py-0.5 bg-accent-purple/15 text-accent-purple rounded border border-accent-purple/20">PRESENTER</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={startAutoPlay} className="px-2.5 py-1 text-[10px] font-semibold bg-status-good/12 text-status-good rounded border border-status-good/20 hover:bg-status-good/20 transition-colors flex items-center gap-1">
              <Play className="w-3 h-3" /> Auto
            </button>
            <button onClick={stopAutoPlay} className="px-2.5 py-1 text-[10px] font-semibold bg-bg-tertiary text-text-secondary rounded border border-border-primary hover:bg-bg-hover transition-colors flex items-center gap-1">
              <Square className="w-3 h-3" /> Stop
            </button>
            <button onClick={resetDemo} className="px-2.5 py-1 text-[10px] font-semibold bg-status-critical/12 text-status-critical rounded border border-status-critical/20 hover:bg-status-critical/20 transition-colors flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
            <button onClick={toggleDemoPanel} className="p-1 rounded hover:bg-bg-hover text-text-dim ml-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scenarios */}
        <div className="px-4 py-3">
          <div className="grid grid-cols-3 gap-2">
            {scenarios.map((s) => {
              const Icon = icons[s.type] || AlertTriangle;
              return (
                <button key={s.id} onClick={() => triggerScenario(s.id)} className="px-2.5 py-2 bg-bg-card border border-border-primary rounded-lg text-left hover:border-accent-purple/30 hover:bg-bg-elevated transition-all group">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <Icon className="w-3 h-3 text-text-dim group-hover:text-accent-purple transition-colors" />
                    <span className="text-[10px] font-semibold text-text-primary">{s.name}</span>
                  </div>
                  <p className="text-[9px] text-text-dim line-clamp-1">{s.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
