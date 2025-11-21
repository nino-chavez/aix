/**
 * Claude LLM client (Anthropic)
 * Uses Claude 3.5 Sonnet for high-quality responses with web search
 */

import {
  BaseLLMClient,
  type QueryOptions,
  type LLMResponse,
  type LLMClientConfig,
  type Citation,
} from './llm-client-base';
import { categorizeCitation } from './citation-categorizer';
import { combinePersonaPrompt } from './search-personas';

// Anthropic SDK types (will be imported when package is installed)
interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface WebSearchCitation {
  type: 'web_search_result_location';
  url: string;
  title: string;
  encrypted_index: string;
  cited_text: string;
}

interface AnthropicContentBlock {
  text?: string;
  type: string;
  citations?: WebSearchCitation[];
}

interface WebSearchTool {
  type: 'web_search_20250305';
  name: 'web_search';
  max_uses?: number;
  allowed_domains?: string[];
  blocked_domains?: string[];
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
      tools?: WebSearchTool[];
    }) => Promise<AnthropicResponse>;
  };
  defaultHeaders?: Record<string, string>;
}

export class ClaudeClient extends BaseLLMClient {
  private anthropic: AnthropicClient | null = null;

  // Pricing per 1M tokens (as of November 2025)
  // Note: Web search costs $10 per 1,000 searches ($0.01 per search) in addition to token costs
  // Model selection guide:
  // - claude-sonnet-4-5-20250929: Best balance of quality and cost for query generation, content analysis
  private static readonly PRICING = {
    'claude-sonnet-4-5-20250929': {
      input: 3.0, // $3 per 1M input tokens
      output: 15.0, // $15 per 1M output tokens
    },
  };

  private static readonly WEB_SEARCH_COST_PER_SEARCH = 0.01; // $0.01 per search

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
      this.anthropic = new Anthropic({
        apiKey,
        defaultHeaders: {
          'anthropic-beta': 'web-search-2025-03-05', // Enable web search
        },
      });
    } catch {
      throw new Error(
        'Anthropic SDK not installed. Run: npm install @anthropic-ai/sdk'
      );
    }
  }

  /**
   * Execute a query using Claude with web search
   */
  async query(prompt: string, options?: QueryOptions): Promise<LLMResponse> {
    if (!this.anthropic) {
      throw new Error(
        'Anthropic client not initialized. Ensure @anthropic-ai/sdk is installed.'
      );
    }

    await this.waitForRateLimit();

    const startTime = Date.now();

    // Combine persona system prompt with custom prompt
    const persona = options?.persona || 'default';
    const systemPrompt = combinePersonaPrompt(persona, options?.systemPrompt);

    const response = await this.retryWithBackoff<AnthropicResponse>(
      async () => {
        const messages: AnthropicMessage[] = [
          {
            role: 'user',
            content: prompt,
          },
        ];

        // Web search tool configuration (optional, default: enabled)
        const webSearchEnabled = options?.webSearchEnabled !== false; // Default true
        const maxSearchUses = Math.max(1, Math.min(options?.claudeMaxSearchUses || 5, 5)); // Clamp 1-5

        const tools: WebSearchTool[] | undefined = webSearchEnabled
          ? [
              {
                type: 'web_search_20250305',
                name: 'web_search',
                max_uses: maxSearchUses,
              },
            ]
          : undefined;

        return await this.anthropic!.messages.create({
          model: this.config.model,
          max_tokens: options?.maxTokens || 4096,
          temperature: options?.temperature ?? 0.7,
          system: systemPrompt,
          stop_sequences: options?.stopSequences,
          messages,
          tools,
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

    // Extract citations from web search results
    const citations: Citation[] = [];
    const seenUrls = new Set<string>();
    let position = 1;

    for (const block of response.content) {
      if (block.type === 'text' && block.citations) {
        for (const cite of block.citations) {
          if (cite.type === 'web_search_result_location' && !seenUrls.has(cite.url)) {
            try {
              const url = new URL(cite.url);
              const domain = url.hostname;
              citations.push({
                url: cite.url,
                domain,
                title: cite.title,
                snippet: cite.cited_text,
                position: position++,
                source_type: categorizeCitation(domain),
              });
              seenUrls.add(cite.url);
            } catch (error) {
              // Skip invalid URLs
              console.warn(`Invalid citation URL: ${cite.url}`, error);
            }
          }
        }
      }
    }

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
      citations: citations.length > 0 ? citations : undefined,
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
      systemPrompt: `You are a helpful assistant that provides detailed, accurate answers with citations from the web.
Use web search to find current, authoritative information and cite your sources.
Focus on providing recent information from reliable sources.`,
      prompt: query,
    };
  }
}
