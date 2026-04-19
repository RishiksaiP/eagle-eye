// Eagle Eye — Google Gemini Vision Analyzer
// Real AI provider implementation using Google's Gemini Vision API.
// Requires GOOGLE_API_KEY environment variable.
//
// Sends camera snapshots to Gemini for traffic incident analysis.
// Uses Gemini's multimodal capabilities with inline image data.
// Returns structured JSON conforming to the AnalysisOutput schema.

import type { VisionAnalyzer, AnalysisInput, AnalysisOutput, AIProviderConfig } from '../../../../shared/types/analysis';
import { SYSTEM_PROMPT, buildUserPrompt } from '../prompts';
import { parseProviderResponse } from '../parseResponse';

const DEFAULT_MODEL = 'gemini-2.0-flash';

function getApiUrl(model: string, apiKey: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
}

export class GeminiVisionAnalyzer implements VisionAnalyzer {
  readonly providerId = 'gemini' as const;
  readonly displayName = 'Google Vision (Gemini)';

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

    // Build Gemini request parts
    const parts: any[] = [
      { text: `${SYSTEM_PROMPT}\n\n${buildUserPrompt(input)}` },
    ];

    // Add image data if available
    if (input.imageBuffer) {
      const base64 = input.imageBuffer.toString('base64');
      const mimeType = input.imageMimeType || 'image/jpeg';
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64,
        },
      });
    }

    const body = {
      contents: [
        {
          parts,
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 800,
        responseMimeType: 'application/json',
      },
    };

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

        const url = getApiUrl(this.model, this.apiKey);
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
          signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
          const errorBody = await response.text().catch(() => 'Unknown error');
          throw new Error(`Gemini API error ${response.status}: ${errorBody}`);
        }

        const json: any = await response.json();

        // Gemini response structure
        const content = json.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!content) {
          throw new Error('Gemini returned empty response content');
        }

        const processingTimeMs = Date.now() - startTime;
        return parseProviderResponse(content, 'gemini', processingTimeMs);

      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
        console.error(`  ⚠️  Gemini analyzer attempt ${attempt + 1}/${this.maxRetries + 1} failed:`, lastError.message);

        // Don't retry on auth errors
        if (lastError.message.includes('401') || lastError.message.includes('403') || lastError.message.includes('400')) {
          break;
        }
      }
    }

    throw new Error(`Gemini vision analysis failed after ${this.maxRetries + 1} attempts: ${lastError?.message}`);
  }
}
