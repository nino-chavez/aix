/**
 * GPT-4 LLM client (OpenAI)
 * Uses GPT-4o for high-quality responses with vision capabilities
 */

import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
} from './llm-client-base';

// OpenAI SDK types (will be imported when package is installed)
interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
    index: number;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  model: string;
}

interface OpenAIClient {
  chat: {
    completions: {
      create: (params: {
        model: string;
        messages: Array<{ role: string; content: string }>;
        max_tokens?: number;
        temperature?: number;
        stop?: string[];
      }) => Promise<OpenAIResponse>;
    };
  };
}

export class GPT4Client extends BaseLLMClient {
  private openai: OpenAIClient | null = null;

  // Pricing per 1M tokens (as of January 2025)
  private static readonly PRICING = {
    'gpt-4o': {
      input: 2.5, // $2.50 per 1M input tokens
      output: 10.0, // $10 per 1M output tokens
    },
    'gpt-4o-mini': {
      input: 0.15, // $0.15 per 1M input tokens
      output: 0.6, // $0.60 per 1M output tokens
    },
  };

  constructor(apiKey: string, model: string = 'gpt-4o') {
    const config: LLMClientConfig = {
      apiKey,
      provider: 'gpt4',
      model,
      rateLimit: {
        requestsPerMinute: 500, // OpenAI tier 1 limit
        tokensPerMinute: 30000,
      },
    };

    super(config);

    // Dynamic import to handle missing package gracefully
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
      const OpenAI = require('openai');
      this.openai = new OpenAI({ apiKey });
    } catch {
      throw new Error('OpenAI SDK not installed. Run: npm install openai');
    }
  }

  /**
   * Execute a query using GPT-4
   */
  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    if (!this.openai) {
      throw new Error(
        'OpenAI client not initialized. Ensure openai package is installed.'
      );
    }

    await this.waitForRateLimit();

    const startTime = Date.now();

    const response = await this.retryWithBackoff<OpenAIResponse>(async () => {
      const messages: OpenAIMessage[] = [];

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

      return await this.openai!.chat.completions.create({
        model: this.config.model,
        messages,
        max_tokens: options?.maxTokens || 4096,
        temperature: options?.temperature ?? 0.7,
        stop: options?.stopSequences,
      });
    }, `GPT-4 query (model: ${this.config.model})`);

    const latencyMs = Date.now() - startTime;

    // Extract text from response
    const text = response.choices[0]?.message?.content || '';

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
      provider: 'gpt4',
      text,
      tokensUsed,
      cost,
      latencyMs,
      model: this.config.model,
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
      GPT4Client.PRICING[this.config.model as keyof typeof GPT4Client.PRICING];

    if (!pricing) {
      console.warn(
        `No pricing data for model ${this.config.model}, using gpt-4o default`
      );
      return (
        (inputTokens / 1_000_000) * 2.5 + (outputTokens / 1_000_000) * 10.0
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
    systemPrompt: string;
  } {
    return {
      systemPrompt: `You are a helpful assistant that provides detailed, accurate answers with citations.
When you reference information, include the source URL in markdown format [text](url).
Focus on providing authoritative sources and recent information.`,
      prompt: query,
    };
  }
}
