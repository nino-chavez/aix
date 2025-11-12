/**
 * Cost Estimation Service
 * Provides cost estimates before query execution
 * P1-022: Cost Estimation Before Execution
 */

import { LLMProvider } from '@/lib/api/llm-client-base';
import { calculateCost } from '@/lib/utils/cost-calculator';

// Model cost per 1M tokens (updated regularly)
// Using pricing from cost-calculator.ts as base
const MODEL_COSTS = {
  claude: {
    'claude-sonnet-4-5-20250929': { input: 3.0, output: 15.0 },
    'claude-3-5-sonnet-20241022': { input: 3.0, output: 15.0 },
    'claude-3-5-haiku-20241022': { input: 0.8, output: 4.0 },
  },
  gpt4: {
    'gpt-4-turbo': { input: 10.0, output: 30.0 },
    'gpt-4o': { input: 2.5, output: 10.0 },
    'gpt-4o-mini': { input: 0.15, output: 0.6 },
    'gpt-4': { input: 30.0, output: 60.0 },
  },
  gemini: {
    'gemini-1.5-pro': { input: 1.25, output: 5.0 },
    'gemini-1.5-flash': { input: 0.075, output: 0.3 },
  },
  perplexity: {
    'sonar-pro': { input: 3.0, output: 15.0 },
    'sonar': { input: 1.0, output: 1.0 },
  },
} as const;

export interface CostEstimate {
  provider: LLMProvider;
  model: string;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCost: number;
  breakdown: {
    inputCost: number;
    outputCost: number;
  };
}

export interface TotalCostEstimate {
  total: number;
  byProvider: CostEstimate[];
  confidence: 'low' | 'medium' | 'high';
  notes: string[];
}

/**
 * Get default model for a provider
 */
function getDefaultModel(provider: LLMProvider): string {
  const defaults: Record<LLMProvider, string> = {
    claude: 'claude-sonnet-4-5-20250929',
    gpt4: 'gpt-4-turbo',
    gemini: 'gemini-1.5-pro',
    perplexity: 'sonar-pro',
  };
  return defaults[provider];
}

/**
 * Estimate cost for query execution
 */
export function estimateQueryCost(
  queryText: string,
  providers: LLMProvider[],
  options?: {
    models?: Partial<Record<LLMProvider, string>>;
    expectedOutputLength?: 'short' | 'medium' | 'long';
  }
): TotalCostEstimate {
  const estimates: CostEstimate[] = [];
  const notes: string[] = [];

  // Estimate input tokens (rough approximation: 1 token ≈ 4 characters)
  // Add buffer for system prompts and formatting
  const estimatedInputTokens = Math.ceil((queryText.length / 4) * 1.2); // 20% buffer

  // Estimate output tokens based on expected length
  const outputMultiplier = {
    short: 50,    // ~50-200 tokens
    medium: 300,  // ~200-500 tokens
    long: 800,    // ~500-1500 tokens
  };
  const estimatedOutputTokens = outputMultiplier[options?.expectedOutputLength || 'medium'];

  providers.forEach((provider) => {
    const providerCosts = MODEL_COSTS[provider];
    const model = options?.models?.[provider] || getDefaultModel(provider);
    const modelCost = providerCosts[model as keyof typeof providerCosts] as { input: number; output: number } | undefined;

    if (!modelCost) {
      notes.push(`Unknown model cost for ${provider}:${model}, using default`);
      // Fallback to using cost-calculator
      const result = calculateCost({
        provider,
        tokensInput: estimatedInputTokens,
        tokensOutput: estimatedOutputTokens,
      });
      estimates.push({
        provider,
        model: getDefaultModel(provider),
        estimatedInputTokens,
        estimatedOutputTokens,
        estimatedCost: result.cost,
        breakdown: {
          inputCost: result.inputCost,
          outputCost: result.outputCost,
        },
      });
      return;
    }

    const inputCost = (estimatedInputTokens / 1_000_000) * modelCost.input;
    const outputCost = (estimatedOutputTokens / 1_000_000) * modelCost.output;
    const total = inputCost + outputCost;

    estimates.push({
      provider,
      model,
      estimatedInputTokens,
      estimatedOutputTokens,
      estimatedCost: total,
      breakdown: {
        inputCost,
        outputCost,
      },
    });
  });

  const totalCost = estimates.reduce((sum, e) => sum + e.estimatedCost, 0);

  // Determine confidence level
  let confidence: 'low' | 'medium' | 'high' = 'high';
  if (!options?.expectedOutputLength) {
    confidence = 'medium';
    notes.push('Output length assumed to be medium');
  }
  if (queryText.length < 20) {
    confidence = 'low';
    notes.push('Very short query - output length highly variable');
  }
  if (queryText.length > 2000) {
    notes.push('Long query - input costs may be higher than estimated');
  }

  return {
    total: totalCost,
    byProvider: estimates,
    confidence,
    notes,
  };
}

/**
 * Get current model costs
 */
export function getModelCosts() {
  return MODEL_COSTS;
}

/**
 * Format cost for display
 */
export function formatCost(cost: number): string {
  if (cost === 0) return '$0.00';
  if (cost < 0.0001) return '<$0.0001';
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  if (cost < 1) return `$${cost.toFixed(3)}`;
  return `$${cost.toFixed(2)}`;
}

