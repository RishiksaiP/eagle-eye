// Eagle Eye — AI Response Parser
// Safely parses and normalizes JSON responses from real AI providers
// into the standardized AnalysisOutput format.

import type { AnalysisOutput, AIProviderType } from '../../../shared/types/analysis';

/**
 * Attempt to parse a raw AI provider response string into AnalysisOutput.
 * Handles common issues: markdown code fences, extra whitespace, partial JSON.
 */
export function parseProviderResponse(
  raw: string,
  provider: AIProviderType,
  processingTimeMs?: number
): AnalysisOutput {
  // Strip markdown code fences if present (```json ... ```)
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
  }

  // Find JSON object boundaries
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1) {
    throw new Error(`No JSON object found in provider response`);
  }
  cleaned = cleaned.slice(firstBrace, lastBrace + 1);

  const parsed = JSON.parse(cleaned);

  // Validate and normalize required fields with safe defaults
  const result: AnalysisOutput = {
    incidentDetected: Boolean(parsed.incidentDetected),
    incidentType: validateEnum(
      parsed.incidentType,
      ['stalled_vehicle', 'minor_collision', 'multi_vehicle_collision', 'fire_risk', 'road_blockage', 'uncertain'],
      'uncertain'
    ),
    severity: validateEnum(
      parsed.severity,
      ['low', 'medium', 'high', 'critical'],
      'low'
    ),
    confidence: clampNumber(parsed.confidence, 0, 1, 0.5),
    summary: typeof parsed.summary === 'string' ? parsed.summary : 'Analysis completed',
    recommendedUnits: Array.isArray(parsed.recommendedUnits)
      ? parsed.recommendedUnits.filter(
          (u: any) => u && typeof u.type === 'string' && typeof u.count === 'number' && typeof u.label === 'string'
        )
      : [],
    reasoning: Array.isArray(parsed.reasoning)
      ? parsed.reasoning.filter((r: any) => typeof r === 'string')
      : [],
    laneImpact: typeof parsed.laneImpact === 'string' ? parsed.laneImpact : undefined,
    operatorPriority: validateEnum(
      parsed.operatorPriority,
      ['low', 'medium', 'high', 'urgent'],
      'low'
    ),
    analyzedBy: provider,
    processingTimeMs,
  };

  return result;
}

/**
 * Validate a string value is one of the allowed enum values.
 * Returns the default if invalid.
 */
function validateEnum<T extends string>(value: unknown, allowed: T[], fallback: T): T {
  if (typeof value === 'string' && allowed.includes(value as T)) {
    return value as T;
  }
  return fallback;
}

/**
 * Clamp a numeric value within bounds. Returns default if not a valid number.
 */
function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value === 'number' && !isNaN(value)) {
    return Math.max(min, Math.min(max, value));
  }
  return fallback;
}
