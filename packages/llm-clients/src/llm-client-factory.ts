/**
 * LLM Client Factory (Standalone)
 *
 * Creates LLM client instances using environment variables or provided API keys
 * Designed for use in both Next.js app and standalone worker
 */

import type { LLMProvider, BaseLLMClient } from './llm-client-base';
import { ClaudeClient } from './claude-client';
import { GeminiLLMClient } from './gemini-client';
import { GPT4Client } from './gpt4-client';
import { PerplexityClient } from './perplexity-client';

/**
 * Default models for each provider (updated November 2025)
 * Optimized for query generation, content analysis, and citation extraction
 */
export const DEFAULT_MODELS: Record<LLMProvider, string> = {
  'claude': 'claude-sonnet-4-5-20250929', // Best balance of quality and cost for general tasks
  'gemini': 'gemini-2.5-flash', // Fast and cost-effective (gemini-3.0-flash not yet available in API)
  'gpt4': 'gpt-4o', // High-quality responses (use gpt-4o-search-preview-2025-03-11 for search features)
  'perplexity': 'sonar-pro' // Best for citation extraction and web search
};

/**
 * Environment variable keys for API keys
 */
const ENV_KEY_MAP: Record<LLMProvider, string> = {
  'claude': 'ANTHROPIC_API_KEY',
  'gemini': 'GOOGLE_AI_API_KEY',
  'gpt4': 'OPENAI_API_KEY',
  'perplexity': 'PERPLEXITY_API_KEY'
};

export interface ClientFactoryOptions {
  /**
   * Explicit API key override (takes priority over environment variables)
   */
  apiKey?: string;

  /**
   * Model to use (defaults to provider's default model)
   */
  model?: string;

  /**
   * Custom API key getter function (for database-backed keys)
   * If provided, this will be called first before checking environment variables
   */
  apiKeyGetter?: (provider: LLMProvider) => Promise<string | null>;
}

/**
 * Get API key for a provider
 * Priority: 1) Explicit override 2) Custom getter 3) Environment variable
 */
async function getApiKey(
  provider: LLMProvider,
  options?: ClientFactoryOptions
): Promise<string> {
  // 1. Check explicit override
  if (options?.apiKey) {
    return options.apiKey;
  }

  // 2. Try custom getter (for database-backed keys)
  if (options?.apiKeyGetter) {
    const customKey = await options.apiKeyGetter(provider);
    if (customKey) {
      return customKey;
    }
  }

  // 3. Fall back to environment variable
  const envKey = process.env[ENV_KEY_MAP[provider]];

  if (!envKey) {
    throw new Error(
      `No API key configured for ${provider}. ` +
      `Set ${ENV_KEY_MAP[provider]} environment variable or provide via options.`
    );
  }

  return envKey;
}

/**
 * Create LLM client instance for a provider
 *
 * @param provider - The LLM provider
 * @param options - Optional configuration
 * @returns BaseLLMClient instance
 */
export async function createLLMClient(
  provider: LLMProvider,
  options?: ClientFactoryOptions
): Promise<BaseLLMClient> {
  const apiKey = await getApiKey(provider, options);
  const model = options?.model || DEFAULT_MODELS[provider];

  switch (provider) {
    case 'claude':
      return new ClaudeClient(apiKey, model);

    case 'gemini':
      return new GeminiLLMClient(apiKey, model);

    case 'gpt4':
      return new GPT4Client(apiKey, model);

    case 'perplexity':
      return new PerplexityClient(apiKey, model);

    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

/**
 * Create multiple LLM clients for comparison
 *
 * @param providers - Array of LLM providers
 * @param options - Optional configuration
 * @returns Map of provider to client instance
 */
export async function createMultiProviderClients(
  providers: LLMProvider[],
  options?: ClientFactoryOptions
): Promise<Map<LLMProvider, BaseLLMClient>> {
  const clients = new Map<LLMProvider, BaseLLMClient>();

  const results = await Promise.allSettled(
    providers.map(async (provider) => {
      const client = await createLLMClient(provider, options);
      return { provider, client };
    })
  );

  for (const result of results) {
    if (result.status === 'fulfilled') {
      clients.set(result.value.provider, result.value.client);
    } else {
      console.error(`Failed to create client: ${result.reason}`);
    }
  }

  return clients;
}

/**
 * Check which providers have configured API keys
 */
export function getAvailableProviders(): {
  provider: LLMProvider;
  available: boolean;
}[] {
  const providers: LLMProvider[] = ['claude', 'gemini', 'gpt4', 'perplexity'];
  
  return providers.map(provider => ({
    provider,
    available: !!process.env[ENV_KEY_MAP[provider]]
  }));
}

/**
 * Validate that at least one provider has an API key configured
 */
export function validateProviderAccess(): {
  hasAccess: boolean;
  availableProviders: LLMProvider[];
  message?: string;
} {
  const providers = getAvailableProviders();
  const available = providers
    .filter(p => p.available)
    .map(p => p.provider);

  if (available.length === 0) {
    return {
      hasAccess: false,
      availableProviders: [],
      message: 'No LLM providers configured. Please set API key environment variables.'
    };
  }

  return {
    hasAccess: true,
    availableProviders: available
  };
}
