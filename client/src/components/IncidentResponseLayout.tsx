import { LiveFeedPanel } from './LiveFeedPanel';
import { IncidentIntelPanel } from './IncidentIntelPanel';
import { IncidentQueue } from './IncidentQueue';
import { AuditLog } from './AuditLog';
import { useStore } from '../store';
import { clsx } from 'clsx';

export function IncidentResponseLayout() {
  const { cameras, incidents, searchQuery, setSearchQuery, appMode, demoCameraId } = useStore();

  // Show a slim compact camera strip at the bottom — only non-incident cameras
  const supportCameras = cameras.filter(c => {
    if (appMode === 'demo' && demoCameraId === c.id) return false;
    return c.status !== 'incident_suspected' && c.status !== 'incident_confirmed';
  }).slice(0, 8);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-bg-primary">
      {/* Main content area */}
      <div className="flex-1 flex min-h-0">

        {/* Left hero: Live Feed — 62% */}
        <div className="w-[62%] p-5 pr-3 flex flex-col justify-center">
          <LiveFeedPanel />
        </div>

        {/* Right decision column — remaining */}
        <div className="flex-1 min-w-0 flex">
          {/* Intelligence + dispatch panel */}
          <div className="flex-1 min-w-0 border-l border-border-primary bg-bg-secondary/60 flex flex-col overflow-hidden">
            <IncidentIntelPanel />
          </div>

          {/* Far-right operational rail */}
          <div className="w-[250px] shrink-0 border-l border-border-primary bg-bg-secondary/40 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto">
              <IncidentQueue />
            </div>
            <div className="border-t border-border-primary shrink-0">
              <AuditLog />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom support strip: compact camera thumbnails */}
      <div className="shrink-0 border-t border-border-primary bg-bg-secondary/30 px-5 py-2">
        <div className="flex items-center gap-2 overflow-x-auto">
          <span className="text-[9px] uppercase tracking-widest text-text-dim font-bold shrink-0 mr-1">Cameras</span>
          {supportCameras.map((cam) => (
            <div key={cam.id} className="shrink-0 w-[100px] rounded-md overflow-hidden border border-border-subtle bg-bg-card opacity-60 hover:opacity-100 transition-opacity">
              <img src={`/api/cameras/${cam.id}/snapshot?t=${Date.now()}`} alt={cam.name} className="w-full aspect-[16/9] object-cover" />
              <div className="px-1.5 py-0.5">
                <p className="text-[8px] text-text-dim truncate">{cam.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
