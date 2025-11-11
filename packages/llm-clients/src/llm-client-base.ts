/**
 * Base interface for LLM clients
 * Provides common interface for Claude, Gemini, GPT-4, and Perplexity
 */

export type LLMProvider = 'claude' | 'gemini' | 'gpt4' | 'perplexity';

export type SearchPersona =
  | 'consumer'
  | 'enterprise-buyer'
  | 'researcher'
  | 'journalist'
  | 'default';

export interface QueryOptions {
  temperature?: number;
  maxTokens?: number;
  systemPrompt?: string;
  stopSequences?: string[];
  persona?: SearchPersona; // Influences search behavior and citation sources
  webSearchEnabled?: boolean; // Enable/disable web search for citation support (default: true)
  claudeMaxSearchUses?: number; // Claude-specific: max web searches per query (1-5, default: 5)
}

export interface BatchOptions extends QueryOptions {
  concurrency?: number; // Max parallel requests
  retryAttempts?: number;
  retryDelayMs?: number;
}

export interface TokenUsage {
  input: number;
  output: number;
  total: number;
}

export interface LLMResponse {
  provider: LLMProvider;
  text: string;
  tokensUsed: TokenUsage;
  cost: number;
  latencyMs: number;
  model: string;
  citations?: Citation[]; // For providers that return structured citations
  metadata?: Record<string, unknown>;
}

export type CitationSourceType =
  | 'consumer'        // UGC: Reddit, reviews, forums, social
  | 'commercial'      // Business: news, blogs, company sites
  | 'academic'        // Institutional: .edu, .gov, research
  | 'marketplace'     // E-commerce: Amazon, G2, product listings
  | 'media'          // News outlets, journalism
  | 'reference'      // Wikipedia, encyclopedias
  | 'unknown';

export interface Citation {
  url: string;
  domain: string;
  title?: string;
  snippet?: string;
  position: number;
  source_type?: CitationSourceType;
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerDay?: number;
  tokensPerMinute?: number;
}

export interface LLMClientConfig {
  apiKey: string;
  provider: LLMProvider;
  model: string;
  rateLimit?: RateLimitConfig;
  retryConfig?: {
    maxAttempts: number;
    initialDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
  };
}

/**
 * Abstract base class for all LLM clients
 */
export abstract class BaseLLMClient {
  protected config: LLMClientConfig;
  protected requestTimestamps: number[] = [];
  protected tokenUsagePerMinute: number = 0;
  protected lastTokenResetTime: number = Date.now();

  constructor(config: LLMClientConfig) {
    this.config = {
      ...config,
      retryConfig: config.retryConfig || {
        maxAttempts: 3,
        initialDelayMs: 1000,
        maxDelayMs: 10000,
        backoffMultiplier: 2,
      },
    };
  }

  /**
   * Execute a single query
   */
  abstract query(prompt: string, options?: QueryOptions): Promise<LLMResponse>;

  /**
   * Execute multiple queries in batch
   */
  async batchQuery(
    prompts: string[],
    options?: BatchOptions
  ): Promise<LLMResponse[]> {
    const concurrency = options?.concurrency || 5;
    const results: LLMResponse[] = [];

    // Process in batches to respect rate limits
    for (let i = 0; i < prompts.length; i += concurrency) {
      const batch = prompts.slice(i, i + concurrency);
      const batchResults = await Promise.allSettled(
        batch.map((prompt) => this.query(prompt, options))
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          console.error(`Batch query failed: ${result.reason}`);
        }
      }
    }

    return results;
  }

  /**
   * Estimate cost for a query based on token count
   */
  abstract estimateCost(prompt: string, expectedOutputTokens?: number): number;

  /**
   * Check if we can make a request without hitting rate limits
   */
  canMakeRequest(): boolean {
    if (!this.config.rateLimit) return true;

    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    // Remove timestamps older than 1 minute
    this.requestTimestamps = this.requestTimestamps.filter(
      (ts) => ts > oneMinuteAgo
    );

    // Check requests per minute
    if (
      this.config.rateLimit.requestsPerMinute &&
      this.requestTimestamps.length >= this.config.rateLimit.requestsPerMinute
    ) {
      return false;
    }

    // Reset token counter if needed
    if (now - this.lastTokenResetTime > 60000) {
      this.tokenUsagePerMinute = 0;
      this.lastTokenResetTime = now;
    }

    // Check tokens per minute
    if (
      this.config.rateLimit.tokensPerMinute &&
      this.tokenUsagePerMinute >= this.config.rateLimit.tokensPerMinute
    ) {
      return false;
    }

    return true;
  }

  /**
   * Track a request for rate limiting
   */
  protected trackRequest(tokensUsed: number): void {
    this.requestTimestamps.push(Date.now());
    this.tokenUsagePerMinute += tokensUsed;
  }

  /**
   * Wait until we can make a request
   */
  protected async waitForRateLimit(): Promise<void> {
    while (!this.canMakeRequest()) {
      await this.sleep(1000); // Check every second
    }
  }

  /**
   * Retry logic with exponential backoff
   */
  protected async retryWithBackoff<T>(
    fn: () => Promise<T>,
    context: string
  ): Promise<T> {
    const { maxAttempts, initialDelayMs, maxDelayMs, backoffMultiplier } =
      this.config.retryConfig!;

    let lastError: Error | undefined;
    let delay = initialDelayMs;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;
        console.error(
          `${context} - Attempt ${attempt}/${maxAttempts} failed: ${lastError.message}`
        );

        if (attempt < maxAttempts) {
          await this.sleep(delay);
          delay = Math.min(delay * backoffMultiplier, maxDelayMs);
        }
      }
    }

    throw new Error(
      `${context} failed after ${maxAttempts} attempts. Last error: ${lastError?.message}`
    );
  }

  /**
   * Sleep utility
   */
  protected sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Get provider name
   */
  getProvider(): LLMProvider {
    return this.config.provider;
  }

  /**
   * Get model name
   */
  getModel(): string {
    return this.config.model;
  }
}
