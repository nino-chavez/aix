/**
 * Enhanced Gemini client extending BaseLLMClient
 * Wraps existing GeminiClient with standardized LLM interface
 */

import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
} from './llm-client-base';
import { GeminiClient } from './gemini-client-base';
import { categorizeCitation } from './citation-categorizer';
import { combinePersonaPrompt } from './search-personas';

export class GeminiLLMClient extends BaseLLMClient {
  private gemini: GeminiClient;

  // Pricing per 1M tokens (as of November 2025)
  // Model selection guide:
  // - gemini-3.0-flash: Latest fast model with improved coding and reasoning (recommended)
  // - gemini-3.0-pro: Latest high-quality model for complex reasoning and analysis
  // - gemini-2.5-flash: Previous generation, fast and cost-effective
  // - gemini-2.5-pro: Previous generation, higher quality for complex tasks
  private static readonly PRICING = {
    'gemini-3.0-flash': {
      input: 0.3, // $0.30 per 1M input tokens (estimated, similar to 2.5-flash)
      output: 2.5, // $2.50 per 1M output tokens
    },
    'gemini-3.0-pro': {
      input: 1.25, // $1.25 per 1M input tokens (estimated, similar to 2.5-pro)
      output: 5.0, // $5.00 per 1M output tokens
    },
    'gemini-2.5-flash': {
      input: 0.3, // $0.30 per 1M input tokens
      output: 2.5, // $2.50 per 1M output tokens
    },
    'gemini-2.5-pro': {
      input: 1.25, // $1.25 per 1M input tokens
      output: 5.0, // $5.00 per 1M output tokens
    },
  };

  constructor(apiKey: string, model: string = 'gemini-3.0-flash') {
    const config: LLMClientConfig = {
      apiKey,
      provider: 'gemini',
      model,
      rateLimit: {
        requestsPerMinute: 15, // Free tier limit
        requestsPerDay: 1500,
      },
    };

    super(config);

    // Initialize the underlying Gemini client
    this.gemini = new GeminiClient(apiKey, model);
  }

  /**
   * Execute a query using Gemini
   */
  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    await this.waitForRateLimit();

    const startTime = Date.now();

    // Combine persona instructions with prompt for Gemini
    // (Gemini doesn't have separate system prompt, so prepend to user prompt)
    const persona = options?.persona || 'default';
    const personaPrompt = combinePersonaPrompt(persona, options?.systemPrompt);
    const finalPrompt = personaPrompt
      ? `${personaPrompt}\n\n---\n\nUser Query: ${prompt}`
      : prompt;

    const response = await this.retryWithBackoff(async () => {
      return await this.gemini.generate(finalPrompt, {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens || 2048,
        webSearchEnabled: options?.webSearchEnabled, // Pass through web search toggle
      });
    }, `Gemini query (model: ${this.config.model})`);

    const latencyMs = Date.now() - startTime;

    // Map GeminiResponse to LLMResponse
    const tokensUsed = {
      input: response.tokensUsed.input,
      output: response.tokensUsed.output,
      total: response.tokensUsed.input + response.tokensUsed.output,
    };

    // Track for rate limiting
    this.trackRequest(tokensUsed.total);

    // Map citations from GeminiResponse to LLMResponse format
    const citations = response.citations?.map((cite, index) => {
      // Gemini returns redirect URLs through vertexaisearch.cloud.google.com
      // The actual source domain is in the title field (e.g., "wikipedia.org", "nytimes.com")
      // Extract domain from title if it looks like a domain, otherwise use URL hostname
      let domain = cite.title || '';
      let actualUrl = cite.url;

      // Check if title looks like a domain (contains . and no spaces)
      if (cite.title && cite.title.includes('.') && !cite.title.includes(' ')) {
        // Title is likely the actual domain
        domain = cite.title;
        // Construct a proper URL from the domain
        actualUrl = domain.startsWith('http') ? domain : `https://${domain}`;
      } else {
        // Fall back to extracting from URL
        try {
          const url = new URL(cite.url);
          domain = url.hostname;
        } catch (error) {
          domain = cite.title || 'unknown';
        }
      }

      return {
        url: actualUrl,
        domain,
        title: cite.title,
        snippet: cite.snippet,
        position: index + 1,
        source_type: categorizeCitation(domain),
      };
    });

    return {
      provider: 'gemini',
      text: response.text,
      tokensUsed,
      cost: response.cost,
      latencyMs,
      model: this.config.model,
      citations,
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
      GeminiLLMClient.PRICING[
        this.config.model as keyof typeof GeminiLLMClient.PRICING
      ];

    if (!pricing) {
      console.warn(
        `No pricing data for model ${this.config.model}, using 3.0-flash default`
      );
      return (
        (inputTokens / 1_000_000) * 0.3 + (outputTokens / 1_000_000) * 2.5
      );
    }

    return (
      (inputTokens / 1_000_000) * pricing.input +
      (outputTokens / 1_000_000) * pricing.output
    );
  }

  /**
   * Create a system prompt for citation-focused responses
   */
  static createCitationPrompt(query: string): {
    prompt: string;
    systemPrompt?: string;
  } {
    return {
      prompt: `Please provide a detailed answer to the following question, including relevant citations and sources where applicable:\n\n${query}\n\nWhen referencing information, include the source URL in markdown format [text](url).`,
    };
  }
}
