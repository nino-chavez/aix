/**
 * Perplexity Grounded Search Client
 * Phase 1: Native Citations via Perplexity API
 *
 * Uses Perplexity's built-in web search and native citation API.
 * Good fallback (90% confidence) but more expensive than Gemini.
 */

import { GroundedSearchClient } from './grounded-search-client';
import type {
  GroundedSearchCapability,
  GroundedSearchResult,
  GroundedSearchOptions,
  CitationPrediction,
} from '@/types/grounded-search';

/**
 * Perplexity API types
 */
interface PerplexityMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface PerplexityCitation {
  url: string;
  title?: string;
  snippet?: string;
}

interface PerplexityResponse {
  id: string;
  model: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  citations?: PerplexityCitation[];
}

/**
 * Perplexity Grounded Search Client
 *
 * Leverages Perplexity's native web search and citation API.
 */
export class PerplexityGroundedClient extends GroundedSearchClient {
  private apiKey: string;
  private model: string;

  private static readonly API_URL = 'https://api.perplexity.ai/chat/completions';

  // Pricing per 1M tokens (as of January 2025)
  private static readonly PRICING: Record<string, { input: number; output: number }> = {
    sonar: {
      input: 1.0, // $1.00 per 1M input tokens
      output: 1.0, // $1.00 per 1M output tokens
    },
    'sonar-pro': {
      input: 3.0, // $3.00 per 1M input tokens
      output: 15.0, // $15.00 per 1M output tokens
    },
  };

  constructor(apiKey: string, model: string = 'sonar') {
    super();
    this.apiKey = apiKey;
    this.model = model;
  }

  /**
   * Get capability metadata
   */
  getCapability(): GroundedSearchCapability {
    const costMultiplier = this.model === 'sonar-pro' ? 20 : 13.3; // Relative to Gemini Flash

    return {
      hasNativeGrounding: true,
      hasNativeCitations: true,
      confidence: 'high', // 90% confidence
      costMultiplier,
    };
  }

  /**
   * Predict citations using Perplexity's native citation API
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
      const messages: PerplexityMessage[] = [];

      // Add system prompt if provided
      if (options?.systemPrompt) {
        messages.push({
          role: 'system',
          content: options.systemPrompt,
        });
      }

      messages.push({
        role: 'user',
        content: query,
      });

      const requestBody = {
        model: this.model,
        messages,
        max_tokens: 1000, // Lower output for prediction (we only need citations)
        temperature: options?.temperature ?? 0.2,
        return_citations: true, // CRITICAL: Request native citations
      };

      const response = await fetch(PerplexityGroundedClient.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify(requestBody),
        signal: options?.timeout
          ? AbortSignal.timeout(options.timeout)
          : undefined,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Perplexity API error (${response.status}): ${errorText}`);
      }

      const data: PerplexityResponse = await response.json();

      // Extract native citations
      const predictions: CitationPrediction[] = (data.citations || [])
        .map((cite, index) => {
          try {
            const domain = this.extractDomain(cite.url);

            return {
              domain,
              url: cite.url,
              title: cite.title,
              snippet: cite.snippet,
              predictedPosition: index + 1,
              confidence: 90, // Native citations = high confidence
            };
          } catch {
            return null;
          }
        })
        .filter((p): p is CitationPrediction => p !== null)
        .slice(0, options?.maxCitations || 10);

      // Check if target domain appears in predictions
      const willCite = predictions.some((p) => this.domainsMatch(targetDomain, p.domain));

      // Calculate cost
      const inputTokens = data.usage.prompt_tokens;
      const outputTokens = data.usage.completion_tokens;
      const cost = this.calculateCost(inputTokens, outputTokens);

      const latencyMs = Date.now() - startTime;

      return {
        provider: 'perplexity',
        willCite,
        citationPredictions: predictions,
        confidence: 90, // Native citations provide high confidence
        cost,
        latencyMs,
        method: 'native_citations',
        metadata: {
          model: this.model,
          tokensUsed: {
            input: inputTokens,
            output: outputTokens,
            total: data.usage.total_tokens,
          },
          citationsCount: predictions.length,
          responseId: data.id,
        },
      };
    } catch (error) {
      const latencyMs = Date.now() - startTime;

      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`Perplexity grounded search timeout after ${latencyMs}ms`);
      }

      throw new Error(
        `Perplexity grounded search failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Calculate cost based on token usage
   */
  private calculateCost(inputTokens: number, outputTokens: number): number {
    const pricing = PerplexityGroundedClient.PRICING[this.model] || PerplexityGroundedClient.PRICING.sonar;

    return (
      (inputTokens / 1_000_000) * pricing.input +
      (outputTokens / 1_000_000) * pricing.output
    );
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
