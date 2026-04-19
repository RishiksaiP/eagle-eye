// Eagle Eye — Shared Analysis Types
// Standardized input/output types for all vision analyzers (mock and real AI providers)

import type { IncidentSeverity, IncidentType, DispatchUnit, OperatorPriority } from '../types';

// ─── Analyzer Input ─────────────────────────────────────────
// Normalized input object sent to any VisionAnalyzer implementation.
// Contains camera metadata, image data, and contextual hints.

export interface AnalysisInput {
  /** Unique camera identifier */
  cameraId: string;
  /** Human-readable camera name */
  cameraName: string;
  /** Snapshot image URL (proxied through server) */
  imageUrl?: string;
  /** Raw image bytes for direct provider upload */
  imageBuffer?: Buffer;
  /** Image MIME type (e.g., 'image/jpeg') */
  imageMimeType?: string;
  /** Timestamp of the frame capture */
  timestamp: string;
  /** Highway/road identifier (e.g., 'I-70') */
  roadway: string;
  /** Camera direction (e.g., 'Eastbound') */
  direction: string;
  /** Human-readable location label */
  locationLabel: string;
  /** Operating mode — demo uses deterministic mock results */
  mode: 'normal' | 'demo';
  /** Reference to a previous frame for change detection (optional) */
  previousFrameUrl?: string;
  /** Scenario hints for demo mode (optional) */
  scenarioHint?: {
    incidentType: IncidentType;
    severity: IncidentSeverity;
    description: string;
  };
}

// ─── Analyzer Output ────────────────────────────────────────
// Standardized result returned by all VisionAnalyzer implementations.
// Both mock and real AI providers must conform to this shape.

export interface AnalysisOutput {
  /** Whether any incident was detected in the frame */
  incidentDetected: boolean;
  /** Classified incident type */
  incidentType: IncidentType;
  /** Assessed severity level */
  severity: IncidentSeverity;
  /** Confidence score from 0.0 to 1.0 */
  confidence: number;
  /** Brief human-readable summary of findings */
  summary: string;
  /** Recommended emergency dispatch units */
  recommendedUnits: DispatchUnit[];
  /** Step-by-step reasoning for the analysis conclusion */
  reasoning: string[];
  /** Estimated lane impact description (optional) */
  laneImpact?: string;
  /** Suggested operator priority level */
  operatorPriority: OperatorPriority;
  /** Which analyzer produced this result */
  analyzedBy: 'mock' | 'openai' | 'anthropic' | 'gemini';
  /** Processing time in milliseconds (optional) */
  processingTimeMs?: number;
}

// ─── VisionAnalyzer Interface ───────────────────────────────
// Core abstraction for all vision analysis providers.
// Implement this interface to add a new AI provider.

export interface VisionAnalyzer {
  /** Unique provider identifier */
  readonly providerId: string;
  /** Human-readable provider name for UI display */
  readonly displayName: string;

  /**
   * Analyze a camera frame for traffic incidents.
   * Must return a standardized AnalysisOutput.
   * Implementations should handle their own error recovery.
   */
  analyzeFrame(input: AnalysisInput): Promise<AnalysisOutput>;

  /**
   * Check if this analyzer is ready to process requests.
   * For real providers, verifies API key presence and basic connectivity.
   */
  isAvailable(): boolean;
}

// ─── Provider Configuration ─────────────────────────────────

export type AIProviderType = 'mock' | 'openai' | 'anthropic' | 'gemini';

export interface AIProviderConfig {
  /** Which AI provider to use */
  provider: AIProviderType;
  /** API key for the selected provider (not needed for mock) */
  apiKey?: string;
  /** Model override (e.g., 'gpt-4o', 'claude-sonnet-4-20250514', 'gemini-2.0-flash') */
  model?: string;
  /** Request timeout in milliseconds */
  timeoutMs: number;
  /** Maximum retry attempts on transient failures */
  maxRetries: number;
  /** Whether real AI analysis is enabled (safety gate) */
  enableRealAI: boolean;
  /** Whether demo mode should always use mock regardless of config */
  demoAnalyzerLock: boolean;
}

// ─── Analyzer Status (for UI/API) ───────────────────────────

export interface AnalyzerStatus {
  /** Active provider identifier */
  activeProvider: AIProviderType;
  /** Human-readable provider name */
  providerName: string;
  /** Whether the provider is ready */
  available: boolean;
  /** Whether real AI is enabled */
  realAIEnabled: boolean;
  /** Whether demo mode locks to mock */
  demoLocked: boolean;
  /** Configured model (if applicable) */
  model?: string;
  /** Whether an API key is configured (never expose the key itself) */
  hasApiKey: boolean;
}
