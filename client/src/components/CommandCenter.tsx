import { useStore } from '../store';
import { IncidentQueue } from './IncidentQueue';
import { CameraGrid } from './CameraGrid';
import { AuditLog } from './AuditLog';
import { HeroPanel } from './HeroPanel';

export function CommandCenter() {
  const { incidents } = useStore();
  const hasActiveIncidents = incidents.some(
    (i) => i.status !== 'resolved' && i.status !== 'false_alarm'
  );

  return (
    <div className="flex-1 flex flex-col">
      {/* Main workspace */}
      <div className="flex-1 flex gap-0">
        {/* Left: Primary workspace */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Hero area */}
          <div className="p-5 pb-3">
            <HeroPanel />
          </div>

          {/* Camera wall */}
          <div className="flex-1 px-5 pb-5">
            <CameraGrid />
          </div>
        </div>

        {/* Right sidebar */}
        <div className="w-[340px] shrink-0 border-l border-border-primary bg-bg-secondary/40 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            <IncidentQueue />
          </div>
          <div className="border-t border-border-primary">
            <AuditLog />
          </div>
        </div>
      </div>
    </div>
  );
}
