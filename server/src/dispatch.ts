import type { DispatchRecommendation, IncidentType, IncidentSeverity, DispatchUnit } from '../../shared/types';

export function getDispatchRecommendation(
  incidentType: IncidentType,
  severity: IncidentSeverity
): DispatchRecommendation {
  const matrix: Record<IncidentType, () => DispatchRecommendation> = {
    stalled_vehicle: () => ({
      units: [
        { type: 'police', count: 1, label: 'Police Unit' },
        { type: 'traffic_control', count: 1, label: 'Traffic Support', optional: true },
      ],
      priority: 'low',
      rationale: 'Stalled vehicle requires traffic management and possible tow assistance.',
    }),

    minor_collision: () => ({
      units: [
        { type: 'police', count: 2, label: 'Police Units' },
        { type: 'fire', count: 1, label: 'Fire/Rescue Unit', optional: true },
      ],
      priority: 'medium',
      rationale: 'Minor collision with partial lane blockage. Police for traffic control and accident report. Fire/rescue on standby.',
    }),

    multi_vehicle_collision: () => {
      if (severity === 'critical') {
        return {
          units: [
            { type: 'police', count: 4, label: 'Police Units' },
            { type: 'fire', count: 2, label: 'Fire/Rescue Units' },
            { type: 'ems', count: 3, label: 'EMS Units' },
            { type: 'tow', count: 3, label: 'Tow Trucks' },
            { type: 'traffic_control', count: 2, label: 'Traffic Control Units' },
          ],
          priority: 'urgent',
          rationale: 'Major multi-vehicle collision. Full emergency response required. Multiple injuries likely. Complete roadway closure expected.',
        };
      }
      return {
        units: [
          { type: 'police', count: 3, label: 'Police Units' },
          { type: 'fire', count: 2, label: 'Fire/Rescue Units' },
          { type: 'ems', count: 2, label: 'EMS Units' },
          { type: 'tow', count: 2, label: 'Tow Trucks' },
          { type: 'traffic_control', count: 1, label: 'Traffic Control' },
        ],
        priority: 'high',
        rationale: 'Multi-vehicle collision with lane blockage and possible injuries. Full response team recommended.',
      };
    },

    fire_risk: () => ({
      units: [
        { type: 'fire', count: 2, label: 'Fire Units' },
        { type: 'police', count: 2, label: 'Police Units' },
        { type: 'ems', count: 1, label: 'EMS Unit' },
        { type: 'hazmat', count: 1, label: 'HazMat Support', optional: true },
      ],
      priority: 'urgent',
      rationale: 'Active fire/smoke hazard. Fire suppression priority. EMS on standby. HazMat if chemical or fuel source suspected.',
    }),

    road_blockage: () => ({
      units: [
        { type: 'police', count: 1, label: 'Police Unit' },
        { type: 'traffic_control', count: 1, label: 'Traffic Control' },
        { type: 'tow', count: 1, label: 'Tow/Removal', optional: true },
      ],
      priority: 'medium',
      rationale: 'Road obstruction requiring clearance. Traffic management needed to prevent secondary incidents.',
    }),

    uncertain: () => ({
      units: [
        { type: 'police', count: 1, label: 'Police Unit' },
      ],
      priority: 'low',
      rationale: 'Unclassified anomaly. Single unit for visual confirmation and assessment.',
    }),
  };

  const generator = matrix[incidentType] || matrix.uncertain;
  return generator();
}
