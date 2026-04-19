// Eagle Eye — Anthropic Vision Analyzer
// Real AI provider implementation using Anthropic's Claude Vision API.
// Requires ANTHROPIC_API_KEY environment variable.
//
// Sends camera snapshots to Claude for traffic incident analysis.
// Uses Claude's native vision capabilities with image content blocks.
// Returns structured JSON conforming to the AnalysisOutput schema.

import type { VisionAnalyzer, AnalysisInput, AnalysisOutput, AIProviderConfig } from '../../../../shared/types/analysis';
import { SYSTEM_PROMPT, buildUserPrompt } from '../prompts';
import { parseProviderResponse } from '../parseResponse';

const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const API_URL = 'https://api.anthropic.com/v1/messages';
const API_VERSION = '2023-06-01';

export class AnthropicVisionAnalyzer implements VisionAnalyzer {
  readonly providerId = 'anthropic' as const;
  readonly displayName = 'Anthropic Vision (Claude)';

  private apiKey: string;
  private model: string;
  private timeoutMs: number;
  private maxRetries: number;

  constructor(config: AIProviderConfig) {
    this.apiKey = config.apiKey || '';
    this.model = config.model || DEFAULT_MODEL;
    this.timeoutMs = config.timeoutMs;
    this.maxRetries = config.maxRetries;
  }

  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }

  async analyzeFrame(input: AnalysisInput): Promise<AnalysisOutput> {
    const startTime = Date.now();

    // Build content blocks — Anthropic uses a different format than OpenAI
    const contentBlocks: any[] = [];

    // Add image if available (Anthropic requires base64 for inline images)
    if (input.imageBuffer) {
      const base64 = input.imageBuffer.toString('base64');
      const mimeType = input.imageMimeType || 'image/jpeg';
      contentBlocks.push({
        type: 'image',
        source: {
          type: 'base64',
          media_type: mimeType,
          data: base64,
        },
      });
    } else if (input.imageUrl) {
      // Anthropic supports URL-based images
      contentBlocks.push({
        type: 'image',
        source: {
          type: 'url',
          url: input.imageUrl,
        },
      });
    }

    // Add analysis prompt
    contentBlocks.push({
      type: 'text',
      text: buildUserPrompt(input),
    });

    const body = {
      model: this.model,
      max_tokens: 800,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: contentBlocks,
        },
      ],
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

        const response = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'x-api-key': this.apiKey,
            'anthropic-version': API_VERSION,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
          const errorBody = await response.text().catch(() => 'Unknown error');
          throw new Error(`Anthropic API error ${response.status}: ${errorBody}`);
        }

        const json: any = await response.json();

        // Anthropic returns content as an array of content blocks
        const textBlock = json.content?.find((block: any) => block.type === 'text');
        const content = textBlock?.text;

        if (!content) {
          throw new Error('Anthropic returned empty response content');
        }

        const processingTimeMs = Date.now() - startTime;
        return parseProviderResponse(content, 'anthropic', processingTimeMs);

      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.error(`  ⚠️  Anthropic analyzer attempt ${attempt + 1}/${this.maxRetries + 1} failed:`, lastError.message);

        // Don't retry on auth errors
        if (lastError.message.includes('401') || lastError.message.includes('403')) {
          break;
        }
      }
    }

    throw new Error(`Anthropic vision analysis failed after ${this.maxRetries + 1} attempts: ${lastError?.message}`);
  }
}
