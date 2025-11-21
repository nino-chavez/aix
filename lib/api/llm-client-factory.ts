/**
 * LLM Client Factory
 *
 * Creates LLM client instances with organization-specific encrypted API keys
 * Falls back to environment variables if no org-specific key is configured
 *
 * Model selection is database-driven via ModelConfigurationService
 */

import {
  getDecryptedApiKey,
  type Provider,
  getActiveApiKeyProvidersForOrg,
  getActiveProvidersForCurrentOrg,
} from '@/app/actions/api-keys';
import type { LLMProvider, BaseLLMClient } from './llm-client-base';
import { ModelConfigurationService } from '@/lib/services/model-configuration-service';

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
 * Default models for each provider (updated November 2025)
 * Optimized for query generation, content analysis, and citation extraction
 */
const DEFAULT_MODELS: Record<LLMProvider, string> = {
  'claude': 'claude-sonnet-4-5-20250929', // Best balance of quality and cost for general tasks
  'gemini': 'gemini-2.5-flash', // Fast and cost-effective (gemini-3.0-flash not yet available in API)
  'gpt4': 'gpt-4o', // High-quality responses with good reasoning
  'perplexity': 'sonar-pro' // Best for citation extraction and web search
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
 *
 * @param provider - The LLM provider
 * @param options - Optional configuration
 * @param options.model - Explicit model override
 * @param options.orgId - Organization ID for database config lookup
 * @param options.feature - Feature type for model selection
 */
export async function createLLMClient(
  provider: LLMProvider,
  options?: {
    model?: string;
    orgId?: string;
    feature?: 'query_generation' | 'narrative_extraction' | 'brand_analysis' |
              'query_recommendations' | 'nl_query_parsing' | 'prompt_quality';
  }
): Promise<BaseLLMClient> {
  const apiKey = await getApiKey(provider);

  // Determine model to use (priority order):
  // 1. Explicit model parameter
  // 2. Database configuration for feature (if orgId provided)
  // 3. Database default model for org (if orgId provided)
  // 4. Hard-coded default as final fallback
  let modelToUse: string;

  if (options?.model) {
    modelToUse = options.model;
  } else if (options?.orgId) {
    try {
      if (options.feature) {
        // Get feature-specific model
        modelToUse = await ModelConfigurationService.getModelForFeature(
          options.orgId,
          options.feature
        );
      } else {
        // Get org's default model
        const config = await ModelConfigurationService.getConfiguration(options.orgId);
        modelToUse = config?.default_model || DEFAULT_MODELS[provider];
      }
    } catch (error) {
      console.warn(`Failed to get model config for org ${options.orgId}, using default:`, error);
      modelToUse = DEFAULT_MODELS[provider];
    }
  } else {
    modelToUse = DEFAULT_MODELS[provider];
  }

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
 *
 * @param providers - Array of LLM providers
 * @param options - Optional configuration
 * @param options.orgId - Organization ID for database config lookup
 * @param options.feature - Feature type for model selection
 */
export async function createMultiProviderClients(
  providers: LLMProvider[],
  options?: {
    orgId?: string;
    feature?: 'query_generation' | 'narrative_extraction' | 'brand_analysis' |
              'query_recommendations' | 'nl_query_parsing' | 'prompt_quality';
  }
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
 * Check which providers have configured API keys.
 *
 * Uses a batched query to determine which providers have organization-level
 * API keys configured, and falls back to environment variables.
 *
 * An optional orgId can be provided to avoid repeated org lookups and to make
 * caching easier at the call site.
 */
export async function getAvailableProviders(orgId?: string): Promise<{
  provider: LLMProvider;
  source: 'organization' | 'environment' | 'none';
}[]> {
  const providers: LLMProvider[] = ['claude', 'gemini', 'gpt4', 'perplexity'];
  const results: {
    provider: LLMProvider;
    source: 'organization' | 'environment' | 'none';
  }[] = [];

  // Batched lookup of organization-level providers
  let orgProviders: Provider[] = [];

  try {
    if (orgId) {
      orgProviders = await getActiveApiKeyProvidersForOrg(orgId);
    } else {
      orgProviders = await getActiveProvidersForCurrentOrg();
    }
  } catch (error) {
    console.error('[getAvailableProviders] Failed to load org providers:', error);
    orgProviders = [];
  }

  const orgProviderSet = new Set<Provider>(orgProviders);

  for (const provider of providers) {
    const dbProvider = REVERSE_PROVIDER_MAP[provider];

    if (orgProviderSet.has(dbProvider)) {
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
