/**
 * Provider Metadata
 * Model names, costs, and display information for LLM providers
 */

import type { LLMProvider } from '@/lib/api/llm-client-base';

export interface ProviderMetadata {
  label: string;
  model: string;
  costPerMillionTokens: number;
  description?: string;
}

export const PROVIDER_METADATA: Record<LLMProvider, ProviderMetadata> = {
  claude: {
    label: 'Claude',
    model: 'Sonnet',
    costPerMillionTokens: 3,
    description: 'Anthropic Claude Sonnet',
  },
  gpt4: {
    label: 'GPT-4',
    model: 'o1-preview',
    costPerMillionTokens: 15,
    description: 'OpenAI GPT-4 o1-preview',
  },
  gemini: {
    label: 'Gemini',
    model: 'Pro 1.5',
    costPerMillionTokens: 7,
    description: 'Google Gemini Pro 1.5',
  },
  perplexity: {
    label: 'Perplexity',
    model: 'Online',
    costPerMillionTokens: 5,
    description: 'Perplexity Online',
  },
};

/**
 * Get formatted cost string
 */
export function getFormattedCost(provider: LLMProvider): string {
  const metadata = PROVIDER_METADATA[provider];
  return `$${metadata.costPerMillionTokens}/M tokens`;
}

/**
 * Get all providers in order
 */
export function getAllProviders(): LLMProvider[] {
  return ['claude', 'gpt4', 'gemini', 'perplexity'];
}

