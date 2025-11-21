/**
 * Gemini Flash API Client with retry logic and rate limiting
 */

import { GoogleGenerativeAI } from '@google/generative-ai';

export interface GeminiGenerationConfig {
  temperature?: number;
  maxOutputTokens?: number;
  topP?: number;
  topK?: number;
  webSearchEnabled?: boolean; // Enable/disable Google Search grounding (default: true)
}

export interface GeminiResponse {
  text: string;
  tokensUsed: {
    input: number;
    output: number;
  };
  cost: number;
  latencyMs: number;
  citations?: Array<{
    url: string;
    title?: string;
    snippet?: string;
  }>;
}

export class GeminiClient {
  private client: GoogleGenerativeAI;
  private model: string;
  private retryAttempts: number;
  private retryDelayMs: number;

  // Pricing for Gemini Flash (as of 2025)
  private static readonly PRICING = {
    inputCostPer1M: 0.075, // $0.075 per 1M input tokens
    outputCostPer1M: 0.3, // $0.30 per 1M output tokens
  };

  constructor(
    apiKey: string,
    model: string = 'gemini-2.5-flash',
    retryAttempts: number = 3,
    retryDelayMs: number = 1000
  ) {
    this.client = new GoogleGenerativeAI(apiKey);
    this.model = model;
    this.retryAttempts = retryAttempts;
    this.retryDelayMs = retryDelayMs;
  }

  /**
   * Generate text with retry logic
   */
  async generate(
    prompt: string,
    config?: GeminiGenerationConfig
  ): Promise<GeminiResponse> {
    const startTime = Date.now();

    for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
      try {
        // Enable Google Search grounding for citations (optional, default: enabled)
        const webSearchEnabled = config?.webSearchEnabled !== false; // Default true
        const tools: any = webSearchEnabled
          ? [{
              googleSearch: {}
            }]
          : undefined;

        const model = this.client.getGenerativeModel({
          model: this.model,
          ...(tools && { tools })
        });

        const result = await model.generateContent({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: config?.temperature ?? 0.7,
            maxOutputTokens: config?.maxOutputTokens ?? 1024,
            topP: config?.topP,
            topK: config?.topK,
          },
        });

        const response = result.response;
        const text = response.text();

        // Extract token usage from response metadata
        const usageMetadata = response.usageMetadata;
        const inputTokens = usageMetadata?.promptTokenCount ?? 0;
        const outputTokens = usageMetadata?.candidatesTokenCount ?? 0;

        const cost = this.calculateCost(inputTokens, outputTokens);
        const latencyMs = Date.now() - startTime;

        // Extract grounding metadata (citations from Google Search)
        const citations: Array<{ url: string; title?: string; snippet?: string }> = [];
        const candidate = response.candidates?.[0];
        const groundingMetadata = candidate?.groundingMetadata as any;

        // Handle both old typo and correct spelling for backwards compatibility
        const chunks = groundingMetadata?.groundingChunks || groundingMetadata?.groundingChuncks;
        if (chunks) {
          for (const chunk of chunks) {
            if (chunk.web?.uri) {
              citations.push({
                url: chunk.web.uri,
                title: chunk.web.title || undefined,
                snippet: chunk.web.snippet || chunk.web.text || undefined
              });
            }
          }
        }

        // Also check groundingSupports for more detailed information
        const supports = groundingMetadata?.groundingSupports;
        if (supports && citations.length === 0) {
          for (const support of supports) {
            if (support.segment?.text && support.groundingChunkIndices) {
              // This contains the actual text segment and references to chunks
              // We can extract snippet from the segment
              const segmentText = support.segment.text;

              // Try to match with chunks to get URLs
              for (const chunkIndex of support.groundingChunkIndices) {
                if (chunks && chunks[chunkIndex]?.web?.uri) {
                  const existingCitation = citations.find(c => c.url === chunks[chunkIndex].web.uri);
                  if (existingCitation && !existingCitation.snippet) {
                    existingCitation.snippet = segmentText;
                  }
                }
              }
            }
          }
        }

        return {
          text,
          tokensUsed: {
            input: inputTokens,
            output: outputTokens,
          },
          cost,
          latencyMs,
          citations: citations.length > 0 ? citations : undefined,
        };
      } catch (error) {
        const isLastAttempt = attempt === this.retryAttempts - 1;

        if (isLastAttempt) {
          throw new Error(
            `Gemini API call failed after ${this.retryAttempts} attempts: ${error instanceof Error ? error.message : String(error)}`
          );
        }

        // Wait before retrying (exponential backoff)
        await this.delay(this.retryDelayMs * Math.pow(2, attempt));
      }
    }

    throw new Error('Unexpected retry loop exit');
  }

  /**
   * Batch generate for multiple prompts
   */
  async batchGenerate(
    prompts: string[],
    config?: GeminiGenerationConfig
  ): Promise<GeminiResponse[]> {
    return Promise.all(prompts.map((prompt) => this.generate(prompt, config)));
  }

  /**
   * Calculate cost based on token usage
   */
  private calculateCost(inputTokens: number, outputTokens: number): number {
    const inputCost = (inputTokens / 1_000_000) * GeminiClient.PRICING.inputCostPer1M;
    const outputCost = (outputTokens / 1_000_000) * GeminiClient.PRICING.outputCostPer1M;
    return inputCost + outputCost;
  }

  /**
   * Delay helper for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get pricing information
   */
  static getPricing() {
    return GeminiClient.PRICING;
  }
}
