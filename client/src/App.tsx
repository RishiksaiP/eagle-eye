import { useEffect } from 'react';
import { useStore } from './store';
import { Header } from './components/Header';
import { CommandCenter } from './components/CommandCenter';
import { IncidentResponseLayout } from './components/IncidentResponseLayout';
import { ResponseStatusBanner } from './components/ResponseStatusBanner';
import { PresenterControls } from './components/PresenterControls';
import { IncidentToast } from './components/IncidentToast';

export default function App() {
  const { fetchCameras, fetchIncidents, fetchStats, fetchAuditLog, fetchScenarios, refreshAll, selectedIncidentId, appMode, presenterPanelOpen } = useStore();

  useEffect(() => {
    fetchCameras();
    fetchIncidents();
    fetchStats();
    fetchAuditLog();
    fetchScenarios();

    const interval = setInterval(() => {
      refreshAll();
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  const hasActiveIncident = !!selectedIncidentId;

  return (
    <div className="min-h-screen bg-bg-primary flex flex-col h-screen overflow-hidden">
      <Header />
      {hasActiveIncident && <ResponseStatusBanner />}
      {hasActiveIncident ? <IncidentResponseLayout /> : <CommandCenter />}
      {appMode === 'demo' && presenterPanelOpen && <PresenterControls />}
      <IncidentToast />
    </div>
  );
}
