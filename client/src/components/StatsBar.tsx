import { useStore } from '../store';
import { Camera, AlertTriangle, CheckCircle, Wifi, WifiOff } from 'lucide-react';

export function StatsBar() {
  const { stats } = useStore();

  if (!stats) return null;

  const items = [
    { label: 'Total Cameras', value: stats.totalCameras, icon: Camera, color: 'text-accent-blue' },
    { label: 'All Clear', value: stats.camerasGood, icon: CheckCircle, color: 'text-status-good' },
    { label: 'Monitoring', value: stats.camerasMonitoring, icon: Wifi, color: 'text-status-monitoring' },
    { label: 'Active Incidents', value: stats.activeIncidents, icon: AlertTriangle, color: stats.activeIncidents > 0 ? 'text-status-critical' : 'text-text-muted' },
    { label: 'Offline', value: stats.camerasOffline, icon: WifiOff, color: 'text-status-offline' },
    { label: 'Resolved Today', value: stats.resolvedToday, icon: CheckCircle, color: 'text-status-good' },
  ];

  return (
    <div className="bg-bg-secondary/50 border-b border-border-primary px-6 py-2.5">
      <div className="flex items-center gap-6 max-w-[1920px] mx-auto overflow-x-auto">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-2 shrink-0">
            <item.icon className={`w-4 h-4 ${item.color}`} />
            <span className="text-xs text-text-muted">{item.label}</span>
            <span className={`text-sm font-bold ${item.color}`}>{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
