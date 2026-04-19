// Eagle Eye — AI Vision Analysis Prompts
// Structured prompts for real AI providers analyzing traffic camera frames.
// These prompts request JSON output conforming to our AnalysisOutput schema.

import type { AnalysisInput } from '../../../shared/types/analysis';

/**
 * System prompt establishing the AI's role as a traffic incident detector.
 * Used by all real AI providers.
 */
export const SYSTEM_PROMPT = `You are an expert highway incident detection system for a 9-1-1 emergency response center.
You analyze traffic camera snapshots to detect incidents, hazards, and anomalies on Columbus-area highways.

Your analysis must be:
- Accurate: Only flag real incidents. Minimize false positives.
- Specific: Identify the incident type, severity, and affected lanes.
- Actionable: Recommend appropriate emergency response units.
- Structured: Always respond with valid JSON matching the required schema.

You are part of the Eagle Eye system — an AI-assisted operator dashboard that helps 9-1-1 dispatchers monitor highway cameras and respond to emergencies faster.`;

/**
 * Build a user prompt for analyzing a specific camera frame.
 */
export function buildUserPrompt(input: AnalysisInput): string {
  return `Analyze this highway camera image for any traffic incidents or hazards.

Camera: ${input.cameraName}
Road: ${input.roadway} ${input.direction}
Location: ${input.locationLabel}
Timestamp: ${input.timestamp}

Determine:
1. Whether any incident, collision, hazard, or anomaly is present
2. The incident type (stalled_vehicle, minor_collision, multi_vehicle_collision, fire_risk, road_blockage, or uncertain)
3. Severity level (low, medium, high, or critical)
4. Confidence score from 0.0 to 1.0
5. A brief summary of what you observe
6. Detailed reasoning as bullet points
7. Which emergency units should be dispatched
8. Any visible lane impact

Respond ONLY with valid JSON matching this exact schema:
{
  "incidentDetected": boolean,
  "incidentType": "stalled_vehicle" | "minor_collision" | "multi_vehicle_collision" | "fire_risk" | "road_blockage" | "uncertain",
  "severity": "low" | "medium" | "high" | "critical",
  "confidence": number (0.0-1.0),
  "summary": "string",
  "reasoning": ["string", ...],
  "laneImpact": "string or null",
  "recommendedUnits": [
    { "type": "police" | "fire" | "ems" | "tow" | "traffic_control" | "hazmat", "count": number, "label": "string" }
  ],
  "operatorPriority": "low" | "medium" | "high" | "urgent"
}

If no incident is detected, set incidentDetected to false with high confidence and an empty recommendedUnits array.
Do not include any text outside the JSON object.`;
}

/**
 * JSON schema description for providers that support structured output
 * (e.g., OpenAI function calling, Gemini structured output).
 */
export const ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    incidentDetected: { type: 'boolean' },
    incidentType: {
      type: 'string',
      enum: ['stalled_vehicle', 'minor_collision', 'multi_vehicle_collision', 'fire_risk', 'road_blockage', 'uncertain'],
    },
    severity: {
      type: 'string',
      enum: ['low', 'medium', 'high', 'critical'],
    },
    confidence: { type: 'number', minimum: 0, maximum: 1 },
    summary: { type: 'string' },
    reasoning: { type: 'array', items: { type: 'string' } },
    laneImpact: { type: 'string', nullable: true },
    recommendedUnits: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['police', 'fire', 'ems', 'tow', 'traffic_control', 'hazmat'],
          },
          count: { type: 'number' },
          label: { type: 'string' },
        },
        required: ['type', 'count', 'label'],
      },
    },
    operatorPriority: {
      type: 'string',
      enum: ['low', 'medium', 'high', 'urgent'],
    },
  },
  required: [
    'incidentDetected',
    'incidentType',
    'severity',
    'confidence',
    'summary',
    'reasoning',
    'recommendedUnits',
    'operatorPriority',
  ],
} as const;
