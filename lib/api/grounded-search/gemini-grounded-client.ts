/**
 * Gemini Grounded Search Client
 * Phase 1: Native Google Search Grounding
 *
 * Uses Gemini's native Google Search tool for highest-confidence citation prediction.
 * This is the BEST method (95% confidence) and cheapest option ($0.075/1M tokens).
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { GroundedSearchClient } from './grounded-search-client';
import type {
  GroundedSearchCapability,
  GroundedSearchResult,
  GroundedSearchOptions,
  CitationPrediction,
} from '@/types/grounded-search';

/**
 * Gemini grounding metadata types
 */
interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
  groundingSupport?: {
    segment?: {
      startIndex?: number;
      endIndex?: number;
    };
    groundingChunkIndices?: number[];
    confidenceScore?: number[];
  }[];
}

interface GeminiCandidate {
  groundingMetadata?: GroundingMetadata;
  content?: {
    parts?: Array<{ text?: string }>;
  };
}

interface GeminiResponse {
  candidates?: GeminiCandidate[];
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}

/**
 * Gemini Grounded Search Client
 *
 * Leverages Gemini's native Google Search integration for real-time citation prediction.
 */
export class GeminiGroundedClient extends GroundedSearchClient {
  private client: GoogleGenerativeAI;
  private model: string;

  // Pricing for Gemini 3.0 Flash (as of November 2025)
  private static readonly PRICING = {
    inputCostPer1M: 0.075, // $0.075 per 1M input tokens
    outputCostPer1M: 0.3, // $0.30 per 1M output tokens
  };

  constructor(apiKey: string, model: string = 'gemini-2.5-flash') {
    super();
    this.client = new GoogleGenerativeAI(apiKey);
    this.model = model;
  }

  /**
   * Get capability metadata
   */
  getCapability(): GroundedSearchCapability {
    return {
      hasNativeGrounding: true,
      hasNativeCitations: true,
      confidence: 'high', // 95% confidence
      costMultiplier: 1.0, // Baseline (cheapest option)
    };
  }

  /**
   * Predict citations using Gemini's native Google Search grounding
   */
  async predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult> {
    this.validateQuery(query);
    this.validateDomain(targetDomain);

    const startTime = Date.now();

    try {
      const model = this.client.getGenerativeModel({ model: this.model });

      // Build prompt with optional system instruction
      const prompt = options?.systemPrompt
        ? `${options.systemPrompt}\n\nUser Query: "${query}"`
        : query;

      // Execute with Google Search tool enabled
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        tools: [{ googleSearch: {} }], // CRITICAL: Enables native grounding
      });

      const response = result.response as unknown as GeminiResponse;

      // Extract grounding metadata (structured citations)
      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

      // Convert grounding chunks to citation predictions
      const predictions: CitationPrediction[] = groundingChunks
        .map((chunk, index) => {
          const uri = chunk.web?.uri;
          const title = chunk.web?.title;

          if (!uri) return null;

          const domain = this.extractDomain(uri);

          return {
            domain,
            url: uri,
            title: title || undefined,
            predictedPosition: index + 1,
            confidence: 95, // Native grounding = high confidence
          };
        })
        .filter((p): p is CitationPrediction => p !== null)
        .slice(0, options?.maxCitations || 10);

      // Check if target domain appears in predictions
      const willCite = predictions.some((p) => this.domainsMatch(targetDomain, p.domain));

      // Calculate cost
      const usageMetadata = response.usageMetadata;
      const inputTokens = usageMetadata?.promptTokenCount || 0;
      const outputTokens = usageMetadata?.candidatesTokenCount || 0;
      const cost = this.calculateCost(inputTokens, outputTokens);

      const latencyMs = Date.now() - startTime;

      return {
        provider: 'gemini',
        willCite,
        citationPredictions: predictions,
        confidence: 95, // Native grounding provides high confidence
        cost,
        latencyMs,
        method: 'native_grounding',
        metadata: {
          model: this.model,
          tokensUsed: {
            input: inputTokens,
            output: outputTokens,
            total: usageMetadata?.totalTokenCount || 0,
          },
          groundingChunksCount: groundingChunks.length,
        },
      };
    } catch (error) {
      const latencyMs = Date.now() - startTime;

      throw new Error(
        `Gemini grounded search failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Calculate cost based on token usage
   */
  private calculateCost(inputTokens: number, outputTokens: number): number {
    const inputCost = (inputTokens / 1_000_000) * GeminiGroundedClient.PRICING.inputCostPer1M;
    const outputCost = (outputTokens / 1_000_000) * GeminiGroundedClient.PRICING.outputCostPer1M;
    return inputCost + outputCost;
  }

  /**
   * Estimate cost for a query (before execution)
   */
  estimateCost(query: string, expectedOutputTokens: number = 500): number {
    // Rough estimation: ~1 token per 4 characters
    const estimatedInputTokens = Math.ceil(query.length / 4);
    return this.calculateCost(estimatedInputTokens, expectedOutputTokens);
  }
}
