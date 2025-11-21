/**
 * Perplexity LLM client
 * Specialized for citation extraction - natively returns citations
 */

import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
  type Citation,
} from './llm-client-base';

interface PerplexityMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface PerplexityCitation {
  url: string;
  title?: string;
  snippet?: string;
}

interface PerplexitySearchResult {
  title?: string;
  url: string;
  date?: string;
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
  citations?: PerplexityCitation[] | string[]; // Legacy: array of URLs or citation objects
  search_results?: PerplexitySearchResult[]; // New format (2025)
}

export class PerplexityClient extends BaseLLMClient {
  private static readonly API_URL =
    'https://api.perplexity.ai/chat/completions';

  // Pricing per 1M tokens (as of November 2025)
  // Model selection guide:
  // - sonar: Cost-effective for basic citation extraction
  // - sonar-pro: Best quality for citation extraction and web search, recommended for production
  private static readonly PRICING = {
    'sonar': {
      input: 1.0, // $1.00 per 1M input tokens
      output: 1.0, // $1.00 per 1M output tokens
    },
    'sonar-pro': {
      input: 3.0, // $3.00 per 1M input tokens
      output: 15.0, // $15.00 per 1M output tokens
    },
  };

  constructor(
    apiKey: string,
    model: string = 'sonar'
  ) {
    const config: LLMClientConfig = {
      apiKey,
      provider: 'perplexity',
      model,
      rateLimit: {
        requestsPerMinute: 50,
      },
    };

    super(config);
  }

  /**
   * Execute a query using Perplexity
   * Returns response with native citations
   */
  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    await this.waitForRateLimit();

    const startTime = Date.now();

    const response = await this.retryWithBackoff<PerplexityResponse>(
      async () => {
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
          content: prompt,
        });

        const requestBody = {
          model: this.config.model,
          messages,
          max_tokens: options?.maxTokens || 4096,
          temperature: options?.temperature ?? 0.2,
          // Note: return_citations is deprecated. Citations are now returned automatically in search_results field.
        };

        // Validate API URL
        if (!PerplexityClient.API_URL) {
          throw new Error('Perplexity API URL is not defined');
        }

        try {
          const res = await fetch(PerplexityClient.API_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${this.config.apiKey}`,
            },
            body: JSON.stringify(requestBody),
          });

          if (!res.ok) {
            const errorText = await res.text();
            throw new Error(`Perplexity API error (${res.status}): ${errorText}`);
          }

          return (await res.json()) as PerplexityResponse;
        } catch (error) {
          // Add more context to fetch errors
          if (error instanceof TypeError && error.message.includes('Invalid URL')) {
            throw new Error(
              `Invalid URL error when calling Perplexity API. URL: ${PerplexityClient.API_URL}, ` +
              `API Key present: ${!!this.config.apiKey}, ` +
              `Original error: ${error.message}`
            );
          }
          throw error;
        }
      },
      `Perplexity query (model: ${this.config.model})`
    );

    const latencyMs = Date.now() - startTime;

    // Extract text from response
    const text = response.choices[0]?.message?.content || '';

    // Extract citations (Perplexity returns them natively!)
    const citations: Citation[] = [];
    let position = 1;

    // Check for new search_results format (2025+)
    if (response.search_results && response.search_results.length > 0) {
      for (const result of response.search_results) {
        if (result.url) {
          try {
            const url = new URL(result.url);
            citations.push({
              url: result.url,
              domain: url.hostname,
              title: result.title,
              snippet: result.date ? `Published: ${result.date}` : undefined,
              position: position++,
            });
          } catch (error) {
            console.warn(`Skipping invalid search result URL: ${result.url}`, error);
          }
        }
      }
    }
    // Fallback to legacy citations format
    else if (response.citations && response.citations.length > 0) {
      for (const cite of response.citations) {
        try {
          // Handle both string URLs and citation objects
          if (typeof cite === 'string') {
            const url = new URL(cite);
            citations.push({
              url: cite,
              domain: url.hostname,
              position: position++,
            });
          } else if (cite.url) {
            const url = new URL(cite.url);
            citations.push({
              url: cite.url,
              domain: url.hostname,
              title: cite.title,
              snippet: cite.snippet,
              position: position++,
            });
          }
        } catch (error) {
          console.warn(`Skipping invalid citation URL: ${typeof cite === 'string' ? cite : cite.url}`, error);
        }
      }
    }

    // Calculate cost
    const tokensUsed = {
      input: response.usage.prompt_tokens,
      output: response.usage.completion_tokens,
      total: response.usage.total_tokens,
    };

    const cost = this.calculateCost(tokensUsed.input, tokensUsed.output);

    // Track for rate limiting
    this.trackRequest(tokensUsed.total);

    return {
      provider: 'perplexity',
      text,
      tokensUsed,
      cost,
      latencyMs,
      model: this.config.model,
      citations, // Native citations!
      metadata: {
        id: response.id,
        finishReason: response.choices[0]?.finish_reason,
      },
    };
  }

  /**
   * Estimate cost for a query
   */
  estimateCost(prompt: string, expectedOutputTokens: number = 1000): number {
    // Rough estimation: ~1 token per 4 characters
    const estimatedInputTokens = Math.ceil(prompt.length / 4);
    return this.calculateCost(estimatedInputTokens, expectedOutputTokens);
  }

  /**
   * Calculate actual cost based on token usage
   */
  private calculateCost(inputTokens: number, outputTokens: number): number {
    const pricing =
      PerplexityClient.PRICING[
        this.config.model as keyof typeof PerplexityClient.PRICING
      ];

    if (!pricing) {
      console.warn(
        `No pricing data for model ${this.config.model}, using sonar default`
      );
      return (inputTokens / 1_000_000) * 1.0 + (outputTokens / 1_000_000) * 1.0;
    }

    return (
      (inputTokens / 1_000_000) * pricing.input +
      (outputTokens / 1_000_000) * pricing.output
    );
  }

  /**
   * Create a system prompt optimized for Perplexity's citation features
   */
  static createCitationPrompt(query: string): {
    prompt: string;
    systemPrompt: string;
  } {
    return {
      systemPrompt: `You are a helpful assistant that provides detailed, accurate answers with authoritative citations.
Focus on recent information and provide comprehensive source attribution.`,
      prompt: query,
    };
  }
}
