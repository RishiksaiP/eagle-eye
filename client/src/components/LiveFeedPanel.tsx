import { useStore } from '../store';
import { clsx } from 'clsx';
import { Radio, AlertTriangle, MapPin, Clock, Eye, Crosshair } from 'lucide-react';

export function LiveFeedPanel() {
  const { incidents, cameras, selectedIncidentId, appMode, demoCameraId, demoVideoSource } = useStore();
  const incident = incidents.find((i) => i.id === selectedIncidentId);
  if (!incident) return null;
  const camera = cameras.find((c) => c.id === incident.cameraId);
  const isDemoFeed = appMode === 'demo' && demoCameraId === incident.cameraId && demoVideoSource;
  const isCritical = incident.severity === 'critical' || incident.severity === 'high';

  return (
    <div className={clsx(
      'rounded-2xl overflow-hidden relative bg-black shadow-2xl',
      isCritical ? 'ring-2 ring-status-critical/25 shadow-status-critical/10' : 'ring-1 ring-border-accent',
    )}>
      {/* Severity ribbon left edge */}
      <div className={clsx(
        'absolute top-0 left-0 bottom-0 w-1 z-10',
        incident.severity === 'critical' ? 'bg-status-critical' :
        incident.severity === 'high' ? 'bg-status-warning' :
        'bg-status-monitoring'
      )} />

      {/* Feed content */}
      <div className="relative aspect-[16/9]">
        {isDemoFeed ? (
          <video
            src={demoVideoSource}
            autoPlay
            muted
            loop
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <img
            src={`/api/cameras/${incident.cameraId}/snapshot?t=${Date.now()}`}
            alt={camera?.name || 'Camera feed'}
            className="w-full h-full object-cover"
          />
        )}

        {/* Scanline overlay for realism */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{ background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px)' }}
        />

        {/* Top-left: feed badges */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-start justify-between z-10">
          <div className="flex items-center gap-2">
            {isDemoFeed && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold tracking-widest animate-pulse shadow-lg shadow-red-600/30">
                <Radio className="w-3.5 h-3.5" /> LIVE
              </span>
            )}
            <span className={clsx(
              'flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold tracking-wider shadow-lg',
              isCritical ? 'bg-amber-500 text-black' : 'bg-amber-500/80 text-black'
            )}>
              <AlertTriangle className="w-3.5 h-3.5" />
              INCIDENT DETECTED
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] text-white/70 font-mono bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
              CAM: {camera?.id.toUpperCase()}
            </span>
            <span className="text-[10px] text-white/50 font-mono bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
              {new Date().toLocaleTimeString()} EST
            </span>
          </div>
        </div>

        {/* Bottom: location + metadata bar */}
        <div className="absolute bottom-0 left-0 right-0 z-10">
          <div className="bg-gradient-to-t from-black/90 via-black/60 to-transparent px-5 pb-4 pt-10">
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-base font-bold text-white tracking-wide">{camera?.name}</h3>
                <p className="text-[12px] text-white/60 mt-0.5 flex items-center gap-1.5">
                  <MapPin className="w-3 h-3" /> {camera?.roadway} {camera?.direction} | {camera?.district}
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-white/50">
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" /> MONITORED
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {getTimeSince(incident.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Corner markers for surveillance feel */}
        <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-white/20 rounded-tl-sm pointer-events-none" />
        <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-white/20 rounded-tr-sm pointer-events-none" />
        <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-white/20 rounded-bl-sm pointer-events-none" />
        <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-white/20 rounded-br-sm pointer-events-none" />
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
