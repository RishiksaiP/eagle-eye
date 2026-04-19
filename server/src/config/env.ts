// Eagle Eye — Environment Variable Configuration
// Reads and validates AI provider configuration from environment variables.
// Safe defaults ensure the app runs perfectly without any env vars set.

import type { AIProviderConfig, AIProviderType } from '../../../shared/types/analysis';

// ─── Supported Environment Variables ────────────────────────
//
// AI_PROVIDER        - Which AI provider to use: mock | openai | anthropic | gemini
//                      Default: 'mock'
//
// OPENAI_API_KEY     - API key for OpenAI GPT-4 Vision
// ANTHROPIC_API_KEY  - API key for Anthropic Claude Vision
// GOOGLE_API_KEY     - API key for Google Gemini Vision
//
// ENABLE_REAL_AI     - Master switch for real AI analysis: true | false
//                      Default: false (mock mode only)
//
// DEMO_MODE          - Whether the app starts in demo mode: true | false
//                      Default: false
//
// DEMO_ANALYZER_LOCK - Force mock analyzer in demo mode even if real keys present: true | false
//                      Default: true
//
// AI_VISION_MODEL    - Override the default model for the selected provider
//                      Examples: 'gpt-4o', 'claude-sonnet-4-20250514', 'gemini-2.0-flash'
//
// AI_TIMEOUT_MS      - Request timeout for AI provider calls in milliseconds
//                      Default: 30000 (30 seconds)
//
// AI_MAX_RETRIES     - Maximum retry attempts on transient provider failures
//                      Default: 2

/**
 * Read and validate AI provider configuration from environment variables.
 * Returns safe defaults if no variables are set — the app always works without config.
 */
export function loadAIConfig(): AIProviderConfig {
  const provider = parseProvider(process.env.AI_PROVIDER);
  const enableRealAI = parseBool(process.env.ENABLE_REAL_AI, false);
  const demoAnalyzerLock = parseBool(process.env.DEMO_ANALYZER_LOCK, true);
  const timeoutMs = parseInt(process.env.AI_TIMEOUT_MS || '', 10) || 30_000;
  const maxRetries = parseInt(process.env.AI_MAX_RETRIES || '', 10) || 2;
  const model = process.env.AI_VISION_MODEL || undefined;

  // Resolve the API key for the selected provider
  const apiKey = getApiKeyForProvider(provider);

  const config: AIProviderConfig = {
    provider,
    apiKey,
    model,
    timeoutMs,
    maxRetries,
    enableRealAI,
    demoAnalyzerLock,
  };

  return config;
}

/**
 * Get the API key environment variable for a given provider.
 */
function getApiKeyForProvider(provider: AIProviderType): string | undefined {
  switch (provider) {
    case 'openai':
      return process.env.OPENAI_API_KEY;
    case 'anthropic':
      return process.env.ANTHROPIC_API_KEY;
    case 'gemini':
      return process.env.GOOGLE_API_KEY;
    default:
      return undefined;
  }
}

/**
 * Parse and validate the AI_PROVIDER environment variable.
 * Falls back to 'mock' for any invalid or missing value.
 */
function parseProvider(value: string | undefined): AIProviderType {
  const valid: AIProviderType[] = ['mock', 'openai', 'anthropic', 'gemini'];
  const normalized = (value || '').toLowerCase().trim();
  if (valid.includes(normalized as AIProviderType)) {
    return normalized as AIProviderType;
  }
  return 'mock';
}

/**
 * Parse a boolean environment variable with a safe default.
 */
function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (!value) return defaultValue;
  const normalized = value.toLowerCase().trim();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

/**
 * Log the resolved AI configuration at startup (never logs API key values).
 */
export function logAIConfig(config: AIProviderConfig): void {
  console.log(`  🤖 AI Provider: ${config.provider.toUpperCase()}`);
  console.log(`  🔑 API Key: ${config.apiKey ? '••• configured' : 'not set'}`);
  console.log(`  🧠 Real AI Enabled: ${config.enableRealAI}`);
  console.log(`  🎬 Demo Analyzer Lock: ${config.demoAnalyzerLock}`);
  if (config.model) {
    console.log(`  📐 Model Override: ${config.model}`);
  }
  console.log(`  ⏱  Timeout: ${config.timeoutMs}ms | Retries: ${config.maxRetries}`);

  // Warn if provider is set but key is missing
  if (config.provider !== 'mock' && !config.apiKey) {
    console.warn(`  ⚠️  AI_PROVIDER is "${config.provider}" but no API key found — falling back to mock analyzer`);
  }

  // Warn if real AI is disabled but keys are present
  if (!config.enableRealAI && config.apiKey) {
    console.log(`  ℹ️  API key detected but ENABLE_REAL_AI is false — using mock analyzer`);
  }
}
