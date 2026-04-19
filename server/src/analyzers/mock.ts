// Eagle Eye — Mock Vision Analyzer
// Default analyzer for demo mode and development.
// Returns deterministic, believable analysis results driven by the scenario engine.
// This is the safe fallback — no API keys or network access required.

import type { Camera, IncidentType, IncidentSeverity } from '../../../shared/types';
import type { VisionAnalyzer, AnalysisInput, AnalysisOutput } from '../../../shared/types/analysis';

export class MockVisionAnalyzer implements VisionAnalyzer {
  readonly providerId = 'mock' as const;
  readonly displayName = 'Mock AI (Demo)';

  private activeScenarios: Map<string, { type: IncidentType; severity: IncidentSeverity; description: string }> = new Map();

  // ─── Scenario Control (used by demo/scenario engine) ────

  triggerIncident(cameraId: string, type: IncidentType, severity: IncidentSeverity, description: string) {
    this.activeScenarios.set(cameraId, { type, severity, description });
  }

  clearIncident(cameraId: string) {
    this.activeScenarios.delete(cameraId);
  }

  clearAll() {
    this.activeScenarios.clear();
  }

  getActiveScenario(cameraId: string) {
    return this.activeScenarios.get(cameraId);
  }

  // ─── VisionAnalyzer Interface ───────────────────────────

  isAvailable(): boolean {
    return true; // Mock is always available
  }

  async analyzeFrame(input: AnalysisInput): Promise<AnalysisOutput> {
    const scenario = this.activeScenarios.get(input.cameraId);

    if (!scenario) {
      return {
        incidentDetected: false,
        severity: 'low',
        incidentType: 'uncertain',
        summary: 'No anomalies detected. Traffic conditions appear normal.',
        confidence: 0.95,
        recommendedUnits: [],
        reasoning: [
          'Traffic flow appears consistent with normal patterns',
          'No stopped or disabled vehicles detected',
          'Road surface clear of debris or obstructions',
          'Visibility conditions adequate',
        ],
        operatorPriority: 'low',
        analyzedBy: 'mock',
      };
    }

    return this.generateAnalysis(scenario.type, scenario.severity, scenario.description, input);
  }

  // ─── Legacy Compatibility ───────────────────────────────
  // Supports the old analyzeFrame(camera) signature used by state.ts

  async analyzeFrameLegacy(camera: Camera): Promise<AnalysisOutput> {
    return this.analyzeFrame({
      cameraId: camera.id,
      cameraName: camera.name,
      imageUrl: `/api/cameras/${camera.id}/snapshot`,
      timestamp: new Date().toISOString(),
      roadway: camera.roadway,
      direction: camera.direction,
      locationLabel: camera.locationLabel,
      mode: 'demo',
    });
  }

  // ─── Deterministic Analysis Generator ───────────────────

  private generateAnalysis(
    type: IncidentType,
    severity: IncidentSeverity,
    description: string,
    input: AnalysisInput
  ): AnalysisOutput {
    const configs: Record<IncidentType, () => AnalysisOutput> = {
      stalled_vehicle: () => ({
        incidentDetected: true,
        severity: 'low',
        incidentType: 'stalled_vehicle',
        summary: `Disabled vehicle detected on ${input.roadway} ${input.direction} near ${input.cameraName}. Vehicle on shoulder with hazard lights active.`,
        confidence: 0.82,
        recommendedUnits: [
          { type: 'police', count: 1, label: 'Police Unit' },
          { type: 'traffic_control', count: 1, label: 'Traffic Support', optional: true },
        ],
        reasoning: [
          'Stationary vehicle detected on road shoulder',
          'Hazard lights appear to be active',
          'No lane obstruction currently visible',
          'Vehicle position suggests mechanical failure or flat tire',
        ],
        operatorPriority: 'low',
        analyzedBy: 'mock' as const,
      }),
      minor_collision: () => ({
        incidentDetected: true,
        severity: 'medium',
        incidentType: 'minor_collision',
        summary: `Possible minor collision on ${input.roadway} ${input.direction} near ${input.cameraName}. Two vehicles stopped, partial lane blockage.`,
        confidence: 0.87,
        recommendedUnits: [
          { type: 'police', count: 2, label: 'Police Units' },
          { type: 'fire', count: 1, label: 'Fire/Rescue Unit', optional: true },
        ],
        reasoning: [
          'Two vehicles stopped in unusual positions',
          'Partial lane blockage detected in right lane',
          'Minor debris visible on roadway',
          'No visible smoke or fire indicators',
        ],
        operatorPriority: 'medium',
        analyzedBy: 'mock' as const,
      }),
      multi_vehicle_collision: () => ({
        incidentDetected: true,
        severity,
        incidentType: 'multi_vehicle_collision',
        summary: `Multi-vehicle collision on ${input.roadway} ${input.direction} near ${input.cameraName}. Multiple lanes blocked. Possible injuries. Immediate response recommended.`,
        confidence: 0.93,
        recommendedUnits: [
          { type: 'police', count: 3, label: 'Police Units' },
          { type: 'fire', count: 2, label: 'Fire/Rescue Units' },
          { type: 'ems', count: 2, label: 'EMS Units' },
          { type: 'tow', count: 2, label: 'Tow Trucks' },
          { type: 'traffic_control', count: 1, label: 'Traffic Control' },
        ],
        reasoning: [
          'Multiple vehicles detected in collision configuration',
          'Significant lane blockage across multiple lanes',
          'Vehicle damage patterns suggest moderate to high impact',
          'Debris field extends across roadway',
          'Possible occupant injuries based on impact severity',
          'Traffic backup forming rapidly behind incident',
        ],
        operatorPriority: severity === 'critical' ? 'urgent' : 'high',
        analyzedBy: 'mock' as const,
      }),
      fire_risk: () => ({
        incidentDetected: true,
        severity: 'critical',
        incidentType: 'fire_risk',
        summary: `Smoke/fire hazard detected on ${input.roadway} near ${input.cameraName}. Dense smoke reducing visibility. Immediate fire response required.`,
        confidence: 0.91,
        recommendedUnits: [
          { type: 'fire', count: 2, label: 'Fire Units' },
          { type: 'police', count: 2, label: 'Police Units' },
          { type: 'ems', count: 1, label: 'EMS Unit' },
          { type: 'hazmat', count: 1, label: 'HazMat Support', optional: true },
        ],
        reasoning: [
          'Dense smoke plume detected across camera field of view',
          'Smoke density suggests active combustion source',
          'Visibility severely reduced for approaching traffic',
          'Possible vehicle fire or nearby structural fire',
          'Immediate hazard to motorists in both directions',
        ],
        operatorPriority: 'urgent',
        analyzedBy: 'mock' as const,
      }),
      road_blockage: () => ({
        incidentDetected: true,
        severity: 'low',
        incidentType: 'road_blockage',
        summary: `Potential road obstruction detected on ${input.roadway} near ${input.cameraName}. Object or equipment on roadway surface.`,
        confidence: 0.68,
        recommendedUnits: [
          { type: 'police', count: 1, label: 'Police Unit' },
          { type: 'traffic_control', count: 1, label: 'Traffic Control' },
        ],
        reasoning: [
          'Anomalous object detected near travel lanes',
          'Lower confidence — may be construction equipment or maintenance',
          'Recommend visual confirmation by operator',
          'Traffic flow partially disrupted',
        ],
        operatorPriority: 'medium',
        analyzedBy: 'mock' as const,
      }),
      uncertain: () => ({
        incidentDetected: true,
        severity: 'low',
        incidentType: 'uncertain',
        summary: `Anomaly detected on ${input.roadway} near ${input.cameraName}. Unable to classify with high confidence. Operator review recommended.`,
        confidence: 0.55,
        recommendedUnits: [
          { type: 'police', count: 1, label: 'Police Unit' },
        ],
        reasoning: [
          'Visual anomaly detected but classification uncertain',
          'May be weather-related, lighting change, or camera artifact',
          'Recommend operator review of live feed',
          'Low confidence in automated assessment',
        ],
        operatorPriority: 'low',
        analyzedBy: 'mock' as const,
      }),
    };

    const generator = configs[type] || configs.uncertain;
    const result = generator();
    result.summary = description || result.summary;
    return result;
  }
}
