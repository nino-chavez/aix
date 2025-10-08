/**
 * Shared constants for the application
 */

import type { LLMProvider } from './api/llm-client-base';

/**
 * All supported LLM providers
 * Use this constant instead of hardcoding provider arrays
 */
export const LLM_PROVIDERS: LLMProvider[] = [
  'claude',
  'gemini',
  'gpt4',
  'perplexity',
];

/**
 * Number of supported providers
 */
export const PROVIDER_COUNT = LLM_PROVIDERS.length;
