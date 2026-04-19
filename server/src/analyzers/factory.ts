// Eagle Eye — Analyzer Factory
// Creates the appropriate VisionAnalyzer based on environment configuration.
// Implements graceful fallback to MockVisionAnalyzer when real AI is unavailable.

import type { VisionAnalyzer, AIProviderConfig, AnalyzerStatus, AnalysisInput, AnalysisOutput } from '../../../shared/types/analysis';
import { MockVisionAnalyzer } from './mock';
import { OpenAIVisionAnalyzer } from './providers/openai';
import { AnthropicVisionAnalyzer } from './providers/anthropic';
import { GeminiVisionAnalyzer } from './providers/gemini';
import { loadAIConfig, logAIConfig } from '../config/env';

// ─── Singleton State ────────────────────────────────────────

let activeConfig: AIProviderConfig | null = null;
let activeAnalyzer: VisionAnalyzer | null = null;
let mockFallback: MockVisionAnalyzer | null = null;

/**
 * Get or create the MockVisionAnalyzer singleton.
 * The mock analyzer is always available as a fallback and for demo mode.
 */
export function getMockAnalyzer(): MockVisionAnalyzer {
  if (!mockFallback) {
    mockFallback = new MockVisionAnalyzer();
  }
  return mockFallback;
}

/**
 * Create a VisionAnalyzer from explicit configuration.
 * Returns mock analyzer if the config cannot support a real provider.
 */
export function createVisionAnalyzer(config: AIProviderConfig): VisionAnalyzer {
  // If real AI is disabled, always use mock
  if (!config.enableRealAI) {
    console.log('  ℹ️  Real AI disabled — using mock analyzer');
    return getMockAnalyzer();
  }

  // If provider is explicitly mock, use mock
  if (config.provider === 'mock') {
    return getMockAnalyzer();
  }

  // Check for API key
  if (!config.apiKey) {
    console.warn(`  ⚠️  No API key for provider "${config.provider}" — falling back to mock analyzer`);
    return getMockAnalyzer();
  }

  // Create the requested provider
  switch (config.provider) {
    case 'openai': {
      const analyzer = new OpenAIVisionAnalyzer(config);
      if (analyzer.isAvailable()) {
        console.log('  ✅ OpenAI Vision analyzer initialized');
        return analyzer;
      }
      console.warn('  ⚠️  OpenAI analyzer not available — falling back to mock');
      return getMockAnalyzer();
    }

    case 'anthropic': {
      const analyzer = new AnthropicVisionAnalyzer(config);
      if (analyzer.isAvailable()) {
        console.log('  ✅ Anthropic Vision analyzer initialized');
        return analyzer;
      }
      console.warn('  ⚠️  Anthropic analyzer not available — falling back to mock');
      return getMockAnalyzer();
    }

    case 'gemini': {
      const analyzer = new GeminiVisionAnalyzer(config);
      if (analyzer.isAvailable()) {
        console.log('  ✅ Gemini Vision analyzer initialized');
        return analyzer;
      }
      console.warn('  ⚠️  Gemini analyzer not available — falling back to mock');
      return getMockAnalyzer();
    }

    default:
      console.warn(`  ⚠️  Unknown provider "${config.provider}" — falling back to mock analyzer`);
      return getMockAnalyzer();
  }
}

/**
 * Initialize the analyzer from environment variables.
 * Called once at server startup. Logs configuration details.
 */
export function getAnalyzerFromEnv(): VisionAnalyzer {
  activeConfig = loadAIConfig();
  logAIConfig(activeConfig);
  activeAnalyzer = createVisionAnalyzer(activeConfig);
  return activeAnalyzer;
}

/**
 * Get the current active analyzer (must call getAnalyzerFromEnv first).
 */
export function getActiveAnalyzer(): VisionAnalyzer {
  if (!activeAnalyzer) {
    return getMockAnalyzer();
  }
  return activeAnalyzer;
}

/**
 * Get the current analyzer configuration.
 */
export function getActiveConfig(): AIProviderConfig {
  if (!activeConfig) {
    activeConfig = loadAIConfig();
  }
  return activeConfig;
}

/**
 * Perform analysis with automatic fallback to mock on failure.
 * This is the primary entry point for the analysis pipeline.
 *
 * Behavior:
 * - In demo mode with demoAnalyzerLock=true: always uses mock
 * - With real AI: attempts real provider, falls back to mock on any error
 * - Logs all fallback events for debugging
 */
export async function analyzeWithFallback(
  input: AnalysisInput,
  isDemoMode: boolean
): Promise<AnalysisOutput> {
  const config = getActiveConfig();
  const mock = getMockAnalyzer();
  const analyzer = activeAnalyzer || mock;

  // Demo mode lock: always use mock in demo mode unless explicitly overridden
  if (isDemoMode && config.demoAnalyzerLock) {
    return mock.analyzeFrame(input);
  }

  // If using mock anyway, just return
  if (analyzer.providerId === 'mock') {
    return mock.analyzeFrame(input);
  }

  // Attempt real AI analysis with fallback
  try {
    const result = await analyzer.analyzeFrame(input);
    return result;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`  ⚠️  Real AI analysis failed, falling back to mock: ${message}`);
    // Graceful degradation — return mock result instead of crashing
    return mock.analyzeFrame(input);
  }
}

/**
 * Get current analyzer status for API/UI display.
 * Never exposes actual API key values.
 */
export function getAnalyzerStatus(): AnalyzerStatus {
  const config = getActiveConfig();
  const analyzer = activeAnalyzer || getMockAnalyzer();

  return {
    activeProvider: config.provider,
    providerName: analyzer.displayName,
    available: analyzer.isAvailable(),
    realAIEnabled: config.enableRealAI,
    demoLocked: config.demoAnalyzerLock,
    model: config.model,
    hasApiKey: Boolean(config.apiKey),
  };
}
