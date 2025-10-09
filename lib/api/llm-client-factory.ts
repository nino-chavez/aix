/**
 * LLM Client Factory
 *
 * Creates LLM client instances with organization-specific encrypted API keys
 * Falls back to environment variables if no org-specific key is configured
 */

import { getDecryptedApiKey, type Provider } from '@/app/actions/api-keys';
import type { LLMProvider, BaseLLMClient } from './llm-client-base';

// Import concrete client implementations
import { ClaudeClient } from './claude-client';
import { GeminiLLMClient } from './gemini-llm-client';
import { GPT4Client } from './gpt4-client';
import { PerplexityClient } from './perplexity-client';

/**
 * Provider mapping between database values and LLMProvider types
 */
const PROVIDER_MAP: Record<Provider, LLMProvider> = {
  'anthropic': 'claude',
  'google': 'gemini',
  'openai': 'gpt4',
  'perplexity': 'perplexity'
};

/**
 * Reverse mapping from LLMProvider to database Provider
 */
const REVERSE_PROVIDER_MAP: Record<LLMProvider, Provider> = {
  'claude': 'anthropic',
  'gemini': 'google',
  'gpt4': 'openai',
  'perplexity': 'perplexity'
};

/**
 * Default models for each provider
 */
const DEFAULT_MODELS: Record<LLMProvider, string> = {
  'claude': 'claude-3-5-sonnet-20241022',
  'gemini': 'gemini-1.5-pro',
  'gpt4': 'gpt-4-turbo',
  'perplexity': 'llama-3.1-sonar-large-128k-online'
};

/**
 * Environment variable keys for API keys
 */
const ENV_KEY_MAP: Record<LLMProvider, string> = {
  'claude': 'ANTHROPIC_API_KEY',
  'gemini': 'GOOGLE_API_KEY',
  'gpt4': 'OPENAI_API_KEY',
  'perplexity': 'PERPLEXITY_API_KEY'
};

/**
 * Get API key for a provider
 * Priority: 1) Organization-specific key 2) Environment variable
 */
async function getApiKey(provider: LLMProvider): Promise<string> {
  // Try to get organization-specific encrypted key
  const dbProvider = REVERSE_PROVIDER_MAP[provider];
  const orgKey = await getDecryptedApiKey(dbProvider);

  if (orgKey) {
    return orgKey;
  }

  // Fall back to environment variable
  const envKey = process.env[ENV_KEY_MAP[provider]];

  if (!envKey) {
    throw new Error(
      `No API key configured for ${provider}. ` +
      `Please configure an API key in Settings > API Keys or set ${ENV_KEY_MAP[provider]} environment variable.`
    );
  }

  return envKey;
}

/**
 * Create LLM client instance for a provider
 */
export async function createLLMClient(
  provider: LLMProvider,
  model?: string
): Promise<BaseLLMClient> {
  const apiKey = await getApiKey(provider);
  const modelToUse = model || DEFAULT_MODELS[provider];

  switch (provider) {
    case 'claude':
      return new ClaudeClient(apiKey, modelToUse);

    case 'gemini':
      return new GeminiLLMClient(apiKey, modelToUse);

    case 'gpt4':
      return new GPT4Client(apiKey, modelToUse);

    case 'perplexity':
      return new PerplexityClient(apiKey, modelToUse);

    default:
      throw new Error(`Unsupported provider: ${provider}`);
  }
}

/**
 * Create multiple LLM clients for comparison
 */
export async function createMultiProviderClients(
  providers: LLMProvider[]
): Promise<Map<LLMProvider, BaseLLMClient>> {
  const clients = new Map<LLMProvider, BaseLLMClient>();

  const results = await Promise.allSettled(
    providers.map(async (provider) => {
      const client = await createLLMClient(provider);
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
export async function getAvailableProviders(): Promise<{
  provider: LLMProvider;
  source: 'organization' | 'environment' | 'none';
}[]> {
  const providers: LLMProvider[] = ['claude', 'gemini', 'gpt4', 'perplexity'];
  const results: {
    provider: LLMProvider;
    source: 'organization' | 'environment' | 'none';
  }[] = [];

  for (const provider of providers) {
    const dbProvider = REVERSE_PROVIDER_MAP[provider];
    const orgKey = await getDecryptedApiKey(dbProvider);

    if (orgKey) {
      results.push({ provider, source: 'organization' });
      continue;
    }

    const envKey = process.env[ENV_KEY_MAP[provider]];
    if (envKey) {
      results.push({ provider, source: 'environment' });
    } else {
      results.push({ provider, source: 'none' });
    }
  }

  return results;
}

/**
 * Validate that at least one provider has an API key configured
 */
export async function validateProviderAccess(): Promise<{
  hasAccess: boolean;
  availableProviders: LLMProvider[];
  message?: string;
}> {
  const providers = await getAvailableProviders();
  const available = providers
    .filter(p => p.source !== 'none')
    .map(p => p.provider);

  if (available.length === 0) {
    return {
      hasAccess: false,
      availableProviders: [],
      message: 'No LLM providers configured. Please add API keys in Settings > API Keys.'
    };
  }

  return {
    hasAccess: true,
    availableProviders: available
  };
}

export { PROVIDER_MAP, REVERSE_PROVIDER_MAP, DEFAULT_MODELS };
