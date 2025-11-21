/**
 * GPT-4 LLM client (OpenAI)
 * Uses GPT-4o for high-quality responses with vision capabilities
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

// OpenAI SDK types (will be imported when package is installed)
interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAICitation {
  title?: string;
  url: string;
}

interface OpenAIAnnotation {
  type: string;
  url_citation?: {
    title?: string;
    url: string;
  };
}

interface OpenAIResponse {
  id: string;
  choices: Array<{
    message: {
      role: string;
      content: string;
      citations?: OpenAICitation[];
      annotations?: OpenAIAnnotation[];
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
        tools?: Array<{ type: string }>;
        tool_choice?: string;
      }) => Promise<OpenAIResponse>;
    };
  };
}

export class GPT4Client extends BaseLLMClient {
  private openai: OpenAIClient | null = null;

  // Pricing per 1M tokens (as of November 2025)
  // Model selection guide:
  // - gpt-4o: High-quality responses, best for complex reasoning and analysis
  // - gpt-4o-mini: Cost-effective alternative for simpler tasks
  // - gpt-4o-search-preview-2025-03-11: Use for citation extraction and web search features
  // - gpt-4o-mini-search-preview-2025-03-11: Cost-effective search-enabled model
  private static readonly PRICING = {
    'gpt-4o': {
      input: 2.5, // $2.50 per 1M input tokens
      output: 10.0, // $10 per 1M output tokens
    },
    'gpt-4o-mini': {
      input: 0.15, // $0.15 per 1M input tokens
      output: 0.6, // $0.60 per 1M output tokens
    },
    'gpt-4o-search-preview-2025-03-11': {
      input: 2.5,
      output: 10.0,
    },
    'gpt-4o-mini-search-preview-2025-03-11': {
      input: 0.15,
      output: 0.6,
    },
  };

  // Models that support web search
  private static readonly WEB_SEARCH_MODELS = [
    'gpt-4o-search-preview-2025-03-11',
    'gpt-4o-mini-search-preview-2025-03-11',
  ];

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

      // Combine persona system prompt with custom prompt
      const persona = options?.persona || 'default';
      const systemPrompt = combinePersonaPrompt(persona, options?.systemPrompt);

      // Add system prompt if provided or persona set
      if (systemPrompt) {
        messages.push({
          role: 'system',
          content: systemPrompt,
        });
      }

      messages.push({
        role: 'user',
        content: prompt,
      });

      // Check if model supports web search
      const supportsWebSearch = GPT4Client.WEB_SEARCH_MODELS.includes(this.config.model);

      const payload: any = {
        model: this.config.model,
        messages,
        max_tokens: options?.maxTokens || 4096,
      };

      // Search-preview models don't support temperature, stop sequences, or other parameters
      // Only add these for non-search models
      if (!supportsWebSearch) {
        payload.temperature = options?.temperature ?? 0.7;
        payload.stop = options?.stopSequences;
      }

      // Enable web search for supported models
      // See: https://platform.openai.com/docs/models/gpt-4o-search-preview
      if (supportsWebSearch) {
        payload.web_search_options = {
          // Optional: search_context_size can be 'high', 'medium', or 'low'
          // Higher = better answers but slower/costlier, lower = faster/cheaper
          // Default: medium
        };
      }

      return await this.openai!.chat.completions.create(payload);
    }, `GPT-4 query (model: ${this.config.model})`);

    const latencyMs = Date.now() - startTime;

    // Extract text from response
    const message = response.choices[0]?.message;
    const text = message?.content || '';

    // Calculate cost
    const tokensUsed = {
      input: response.usage.prompt_tokens,
      output: response.usage.completion_tokens,
      total: response.usage.total_tokens,
    };

    const cost = this.calculateCost(tokensUsed.input, tokensUsed.output);

    // Track for rate limiting
    this.trackRequest(tokensUsed.total);

    // Extract citations from OpenAI response (from web_search_preview)
    const citations: Citation[] = [];

    const seenUrls = new Set<string>();
    let position = 1;

    // Extract from message.citations
    if (message?.citations) {
      for (const cite of message.citations) {
        if (cite.url && !seenUrls.has(cite.url)) {
          const url = new URL(cite.url);
          const domain = url.hostname;
          citations.push({
            url: cite.url,
            domain,
            title: cite.title,
            position: position++,
            source_type: categorizeCitation(domain),
          });
          seenUrls.add(cite.url);
        }
      }
    }

    // Extract from annotations
    if (message?.annotations) {
      for (const annotation of message.annotations) {
        if (annotation.type === 'url_citation' && annotation.url_citation) {
          const cite = annotation.url_citation;
          if (cite.url && !seenUrls.has(cite.url)) {
            const url = new URL(cite.url);
            const domain = url.hostname;
            citations.push({
              url: cite.url,
              domain,
              title: cite.title,
              position: position++,
              source_type: categorizeCitation(domain),
            });
            seenUrls.add(cite.url);
          }
        }
      }
    }

    return {
      provider: 'gpt4',
      text,
      tokensUsed,
      cost,
      latencyMs,
      model: this.config.model,
      citations: citations.length > 0 ? citations : undefined,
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
