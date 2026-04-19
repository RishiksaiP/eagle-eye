import { useRef, useEffect, useState, useCallback } from 'react';
import { useStore } from '../store';
import { clsx } from 'clsx';
import { Search, Eye, Radio, AlertTriangle, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import type { Camera, CameraStatus } from '../../../shared/types';

const REFRESH_INTERVAL_MS = 45_000; // 45s refresh cycle

const statusConfig: Record<CameraStatus, { label: string; dotColor: string; borderColor: string; badgeBg: string; badgeText: string; pulse?: string }> = {
  good: { label: 'Clear', dotColor: 'bg-status-good', borderColor: 'border-border-primary', badgeBg: 'bg-status-good/8', badgeText: 'text-status-good' },
  monitoring: { label: 'Watch', dotColor: 'bg-status-monitoring', borderColor: 'border-status-monitoring/20', badgeBg: 'bg-status-monitoring/10', badgeText: 'text-status-monitoring' },
  incident_suspected: { label: 'Alert', dotColor: 'bg-status-warning', borderColor: 'border-status-warning/30', badgeBg: 'bg-status-warning/12', badgeText: 'text-status-warning', pulse: 'pulse-warning' },
  incident_confirmed: { label: 'Critical', dotColor: 'bg-status-critical', borderColor: 'border-status-critical/30', badgeBg: 'bg-status-critical/12', badgeText: 'text-status-critical', pulse: 'pulse-critical' },
  offline: { label: 'Offline', dotColor: 'bg-status-offline', borderColor: 'border-border-primary', badgeBg: 'bg-status-offline/10', badgeText: 'text-status-offline' },
  stale: { label: 'Stale', dotColor: 'bg-status-offline', borderColor: 'border-border-primary', badgeBg: 'bg-status-offline/10', badgeText: 'text-status-offline' },
};

// ─── Snapshot image with auto-refresh ──────────────────────

function SnapshotImage({ camera, className }: { camera: Camera; className?: string }) {
  const [tick, setTick] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), REFRESH_INTERVAL_MS);
    return () => clearInterval(interval);
  }, []);

  const src = `/api/cameras/${camera.id}/snapshot?t=${Date.now()}-${tick}`;

  return (
    <>
      <img
        src={src}
        alt={camera.name}
        className={clsx(className, 'transition-opacity duration-500', loaded ? 'opacity-100' : 'opacity-0')}
        onLoad={() => { setLoaded(true); setError(false); }}
        onError={() => { setError(true); }}
        loading="lazy"
      />
      {!loaded && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg-primary">
          <RefreshCw className="w-4 h-4 text-text-dim animate-spin" />
        </div>
      )}
    </>
  );
}

// ─── Demo Video Card ──────────────────────────────────────

function DemoVideoCard({ camera }: { camera: Camera }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { demoVideoSource, demoPhase, incidents, selectIncident } = useStore();
  const incident = incidents.find(
    (i) => i.cameraId === camera.id && i.status !== 'resolved' && i.status !== 'false_alarm'
  );
  const isLive = demoPhase !== 'idle';
  const hasIncident = demoPhase === 'incident_confirmed' || demoPhase === 'dispatch_recommended' || demoPhase === 'units_dispatched';

  useEffect(() => {
    if (videoRef.current && demoVideoSource && isLive) {
      videoRef.current.play().catch(() => {});
    }
  }, [demoVideoSource, isLive]);

  return (
    <div
      className={clsx(
        'group bg-bg-card rounded-lg border-2 overflow-hidden transition-all duration-300 cursor-pointer col-span-2 row-span-1',
        hasIncident ? 'border-status-critical/50 pulse-critical' : isLive ? 'border-accent-purple/40' : 'border-accent-purple/20',
        'ring-1 ring-accent-purple/10 hover:ring-accent-purple/30'
      )}
      onClick={() => incident ? selectIncident(incident.id) : undefined}
    >
      <div className="relative aspect-[16/10] bg-black overflow-hidden">
        {demoVideoSource ? (
          <video ref={videoRef} src={demoVideoSource} muted loop playsInline className="w-full h-full object-cover" />
        ) : (
          <SnapshotImage camera={camera} className="w-full h-full object-cover" />
        )}

        {/* Top chrome */}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between px-2.5 py-2 bg-gradient-to-b from-black/70 to-transparent">
          <div className="flex items-center gap-2">
            {isLive && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-status-critical/90 text-white text-[10px] font-bold tracking-wider animate-pulse">
                <Radio className="w-3 h-3" /> LIVE
              </span>
            )}
            {hasIncident && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-status-warning/90 text-black text-[10px] font-bold tracking-wider">
                <AlertTriangle className="w-3 h-3" /> INCIDENT DETECTED
              </span>
            )}
            {!isLive && (
              <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-accent-purple/80 text-white text-[10px] font-bold tracking-wider">
                DEMO CAMERA
              </span>
            )}
          </div>
          <span className="text-[10px] text-white/60 font-mono">{camera.id.toUpperCase()}</span>
        </div>

        {/* Bottom chrome */}
        <div className="absolute bottom-0 inset-x-0 px-2.5 py-2 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-between">
          <div>
            <p className="text-[11px] text-white/90 font-semibold">{camera.name}</p>
            <p className="text-[10px] text-white/60">{camera.roadway} {camera.direction} | {camera.district}</p>
          </div>
          <span className="text-[10px] text-white/50 font-mono">{new Date().toLocaleTimeString()}</span>
        </div>

        {incident && (
          <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="flex items-center gap-1.5 bg-status-critical/90 text-white px-3 py-1.5 rounded-md text-xs font-bold">
              <Eye className="w-3.5 h-3.5" /> View Incident Details
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Real Camera Card with feed chrome ────────────────────

function CameraCard({ camera }: { camera: Camera }) {
  const { incidents, selectIncident, appMode, demoCameraId } = useStore();
  const config = statusConfig[camera.status];
  const incident = incidents.find(
    (i) => i.cameraId === camera.id && i.status !== 'resolved' && i.status !== 'false_alarm'
  );
  const isIncident = camera.status === 'incident_suspected' || camera.status === 'incident_confirmed';
  const isOffline = camera.status === 'offline' || camera.status === 'stale';
  const isDemoCamera = appMode === 'demo' && demoCameraId === camera.id;

  if (isDemoCamera) return <DemoVideoCard camera={camera} />;

  return (
    <div
      className={clsx(
        'group bg-bg-card rounded-lg border overflow-hidden transition-all duration-300 cursor-pointer hover:border-border-accent hover:bg-bg-elevated',
        config.borderColor,
        config.pulse
      )}
      onClick={() => incident && selectIncident(incident.id)}
    >
      <div className="relative aspect-[16/10] bg-bg-primary overflow-hidden">
        <SnapshotImage
          camera={camera}
          className={clsx(
            'w-full h-full object-cover transition-all',
            isOffline && 'opacity-30 grayscale',
            'group-hover:scale-[1.02]'
          )}
        />

        {/* Top chrome: status + cam ID + live indicator */}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between px-2 py-1.5 bg-gradient-to-b from-black/70 to-transparent">
          <div className="flex items-center gap-1.5">
            <span className={clsx('flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider', config.badgeBg, config.badgeText)}>
              <span className={clsx('w-1.5 h-1.5 rounded-full', config.dotColor)} />
              {config.label}
            </span>
            {!isOffline && !camera.stale && (
              <span className="flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] font-bold text-emerald-400/80 bg-emerald-500/10">
                <Wifi className="w-2.5 h-2.5" /> LIVE
              </span>
            )}
            {(isOffline || camera.stale) && (
              <span className="flex items-center gap-0.5 px-1 py-0.5 rounded text-[8px] font-bold text-red-400/80 bg-red-500/10">
                <WifiOff className="w-2.5 h-2.5" /> OFFLINE
              </span>
            )}
          </div>
          <span className="text-[8px] text-white/40 font-mono">{camera.id.toUpperCase()}</span>
        </div>

        {/* Bottom chrome: freshness timestamp */}
        <div className="absolute bottom-0 inset-x-0 px-2 py-1.5 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-between">
          <p className="text-[9px] text-white/50 font-mono">{camera.roadway} {camera.direction}</p>
          <p className="text-[9px] text-white/40 font-mono">{getTimeSince(camera.lastUpdatedAt)}</p>
        </div>

        {/* Incident hover overlay */}
        {isIncident && (
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span className="flex items-center gap-1.5 bg-status-warning/90 text-black px-3 py-1.5 rounded-md text-xs font-bold">
              <Eye className="w-3.5 h-3.5" /> View Incident
            </span>
          </div>
        )}

        {/* Scanline overlay for realism */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px)' }} />
      </div>

      {/* Camera info bar */}
      <div className="px-2.5 py-2 flex items-center justify-between">
        <div className="min-w-0 flex-1">
          <h3 className="text-[11px] font-semibold text-text-primary truncate">{camera.name}</h3>
          <p className="text-[9px] text-text-dim truncate">{camera.district}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Camera Grid ──────────────────────────────────────────

export function CameraGrid() {
  const { cameras, searchQuery, setSearchQuery, statusFilter, setStatusFilter, appMode, demoCameraId } = useStore();

  const sortedCameras = [...cameras].sort((a, b) => {
    if (appMode === 'demo' && demoCameraId) {
      if (a.id === demoCameraId) return -1;
      if (b.id === demoCameraId) return 1;
    }
    return 0;
  });

  const filtered = sortedCameras.filter((cam) => {
    if (statusFilter !== 'all' && cam.status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return cam.name.toLowerCase().includes(q) || cam.roadway.toLowerCase().includes(q) || cam.district.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-xs font-bold text-text-muted uppercase tracking-widest">Camera Wall</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-text-dim" />
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-7 pr-2 py-1 bg-bg-card border border-border-primary rounded text-[11px] text-text-primary placeholder:text-text-dim focus:outline-none focus:border-accent-blue/50 w-40"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2 py-1 bg-bg-card border border-border-primary rounded text-[11px] text-text-secondary focus:outline-none focus:border-accent-blue/50"
          >
            <option value="all">All</option>
            <option value="good">Clear</option>
            <option value="incident_suspected">Alert</option>
            <option value="incident_confirmed">Critical</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
        {filtered.map((camera) => (
          <CameraCard key={camera.id} camera={camera} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-10 text-text-dim text-sm">No cameras match your filter.</div>
      )}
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
