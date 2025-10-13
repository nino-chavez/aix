/**
 * Claude LLM client (Anthropic)
 * Uses Claude 3.5 Sonnet for high-quality responses
 */

import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
} from './llm-client-base';

// Anthropic SDK types (will be imported when package is installed)
interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AnthropicContentBlock {
  text?: string;
  type: string;
}

interface AnthropicResponse {
  id: string;
  content: AnthropicContentBlock[];
  model: string;
  role: string;
  stop_reason: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

interface AnthropicClient {
  messages: {
    create: (params: {
      model: string;
      max_tokens: number;
      temperature: number;
      system?: string;
      stop_sequences?: string[];
      messages: Array<{ role: string; content: string }>;
    }) => Promise<AnthropicResponse>;
  };
}

export class ClaudeClient extends BaseLLMClient {
  private anthropic: AnthropicClient | null = null;

  // Pricing per 1M tokens (as of Oct 2025)
  private static readonly PRICING = {
    'claude-sonnet-4-5-20250929': {
      input: 3.0, // $3 per 1M input tokens
      output: 15.0, // $15 per 1M output tokens
    },
  };

  constructor(apiKey: string, model: string = 'claude-sonnet-4-5-20250929') {
    const config: LLMClientConfig = {
      apiKey,
      provider: 'claude',
      model,
      rateLimit: {
        requestsPerMinute: 50, // Anthropic tier 1 limit
        tokensPerMinute: 40000,
      },
    };

    super(config);

    // Dynamic import to handle missing package gracefully
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
      const Anthropic = require('@anthropic-ai/sdk');
      this.anthropic = new Anthropic({ apiKey });
    } catch {
      throw new Error(
        'Anthropic SDK not installed. Run: npm install @anthropic-ai/sdk'
      );
    }
  }

  /**
   * Execute a query using Claude
   */
  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    if (!this.anthropic) {
      throw new Error(
        'Anthropic client not initialized. Ensure @anthropic-ai/sdk is installed.'
      );
    }

    await this.waitForRateLimit();

    const startTime = Date.now();

    const response = await this.retryWithBackoff<AnthropicResponse>(
      async () => {
        const messages: AnthropicMessage[] = [
          {
            role: 'user',
            content: prompt,
          },
        ];

        return await this.anthropic!.messages.create({
          model: this.config.model,
          max_tokens: options?.maxTokens || 4096,
          temperature: options?.temperature ?? 0.7,
          system: options?.systemPrompt,
          stop_sequences: options?.stopSequences,
          messages,
        });
      },
      `Claude query (model: ${this.config.model})`
    );

    const latencyMs = Date.now() - startTime;

    // Extract text from response
    const text = response.content
      .filter(
        (block): block is AnthropicContentBlock & { text: string } =>
          block.type === 'text' && block.text !== undefined
      )
      .map((block) => block.text)
      .join('\n');

    // Calculate cost
    const tokensUsed = {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
      total: response.usage.input_tokens + response.usage.output_tokens,
    };

    const cost = this.calculateCost(tokensUsed.input, tokensUsed.output);

    // Track for rate limiting
    this.trackRequest(tokensUsed.total);

    return {
      provider: 'claude',
      text,
      tokensUsed,
      cost,
      latencyMs,
      model: this.config.model,
      metadata: {
        id: response.id,
        stopReason: response.stop_reason,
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
      ClaudeClient.PRICING[
        this.config.model as keyof typeof ClaudeClient.PRICING
      ];

    if (!pricing) {
      console.warn(
        `No pricing data for model ${this.config.model}, using default`
      );
      return (
        (inputTokens / 1_000_000) * 3.0 + (outputTokens / 1_000_000) * 15.0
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
