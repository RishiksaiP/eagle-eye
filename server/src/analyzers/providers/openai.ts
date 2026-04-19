// Eagle Eye — OpenAI Vision Analyzer
// Real AI provider implementation using OpenAI's GPT-4 Vision API.
// Requires OPENAI_API_KEY environment variable.
//
// Sends camera snapshots to GPT-4o for traffic incident analysis.
// Returns structured JSON conforming to the AnalysisOutput schema.
// Falls back gracefully on any error — never crashes the app.

import type { VisionAnalyzer, AnalysisInput, AnalysisOutput, AIProviderConfig } from '../../../../shared/types/analysis';
import { SYSTEM_PROMPT, buildUserPrompt } from '../prompts';
import { parseProviderResponse } from '../parseResponse';

const DEFAULT_MODEL = 'gpt-4o';
const API_URL = 'https://api.openai.com/v1/chat/completions';

export class OpenAIVisionAnalyzer implements VisionAnalyzer {
  readonly providerId = 'openai' as const;
  readonly displayName = 'OpenAI Vision (GPT-4o)';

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

    // Build message content — include image if available
    const userContent: any[] = [
      { type: 'text', text: buildUserPrompt(input) },
    ];

    if (input.imageBuffer) {
      const base64 = input.imageBuffer.toString('base64');
      const mimeType = input.imageMimeType || 'image/jpeg';
      userContent.push({
        type: 'image_url',
        image_url: {
          url: `data:${mimeType};base64,${base64}`,
          detail: 'high',
        },
      });
    } else if (input.imageUrl) {
      userContent.push({
        type: 'image_url',
        image_url: {
          url: input.imageUrl,
          detail: 'high',
        },
      });
    }

    const body = {
      model: this.model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userContent },
      ],
      max_tokens: 800,
      temperature: 0.1,
      response_format: { type: 'json_object' },
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

        const response = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
          const errorBody = await response.text().catch(() => 'Unknown error');
          throw new Error(`OpenAI API error ${response.status}: ${errorBody}`);
        }

        const json: any = await response.json();
        const content = json.choices?.[0]?.message?.content;

        if (!content) {
          throw new Error('OpenAI returned empty response content');
        }

        const processingTimeMs = Date.now() - startTime;
        return parseProviderResponse(content, 'openai', processingTimeMs);

      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.error(`  ⚠️  OpenAI analyzer attempt ${attempt + 1}/${this.maxRetries + 1} failed:`, lastError.message);

        // Don't retry on auth errors or rate limits
        if (lastError.message.includes('401') || lastError.message.includes('403')) {
          break;
        }
      }
    }

    // All retries exhausted — throw to trigger fallback in factory
    throw new Error(`OpenAI vision analysis failed after ${this.maxRetries + 1} attempts: ${lastError?.message}`);
  }
}
