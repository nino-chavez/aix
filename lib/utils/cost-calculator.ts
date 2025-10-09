/**
 * Cost Calculator Utilities
 *
 * Calculates LLM API costs based on token usage and provider pricing.
 * Used for cost tracking, forecasting, and budget management.
 *
 * Pricing as of October 2025 (update as provider pricing changes)
 */

export type LLMProvider = 'claude' | 'gemini' | 'gpt4' | 'perplexity';

/**
 * Provider pricing per token
 * Source: Official provider pricing pages (October 2025)
 */
export const PROVIDER_PRICING = {
  claude: {
    model: 'claude-3-5-sonnet-20241022',
    input: 0.003 / 1000,  // $3 per 1M input tokens
    output: 0.015 / 1000, // $15 per 1M output tokens
  },
  gpt4: {
    model: 'gpt-4-turbo',
    input: 0.01 / 1000,   // $10 per 1M input tokens
    output: 0.03 / 1000,  // $30 per 1M output tokens
  },
  gemini: {
    model: 'gemini-1.5-pro',
    input: 0.00125 / 1000, // $1.25 per 1M input tokens
    output: 0.005 / 1000,  // $5 per 1M output tokens
  },
  perplexity: {
    model: 'sonar-pro',
    input: 0.003 / 1000,   // $3 per 1M input tokens
    output: 0.015 / 1000,  // $15 per 1M output tokens
  },
} as const;

/**
 * Calculate exact cost for a completed query
 */
export function calculateCost(params: {
  provider: LLMProvider;
  tokensInput: number;
  tokensOutput: number;
}): {
  cost: number;
  inputCost: number;
  outputCost: number;
  inputCostPerToken: number;
  outputCostPerToken: number;
} {
  const { provider, tokensInput, tokensOutput } = params;
  const pricing = PROVIDER_PRICING[provider];

  const inputCost = tokensInput * pricing.input;
  const outputCost = tokensOutput * pricing.output;
  const cost = inputCost + outputCost;

  return {
    cost,
    inputCost,
    outputCost,
    inputCostPerToken: pricing.input,
    outputCostPerToken: pricing.output,
  };
}

/**
 * Estimate cost before query execution (for budget checks)
 *
 * Uses heuristics:
 * - ~4 characters per token for input
 * - Average output: 500 tokens (configurable)
 */
export function estimateCost(params: {
  provider: LLMProvider;
  queryText: string;
  estimatedOutputTokens?: number;
}): {
  estimatedCost: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
} {
  const { provider, queryText, estimatedOutputTokens = 500 } = params;

  // Rough estimate: ~4 chars per token
  const estimatedInputTokens = Math.ceil(queryText.length / 4);

  const { cost } = calculateCost({
    provider,
    tokensInput: estimatedInputTokens,
    tokensOutput: estimatedOutputTokens,
  });

  return {
    estimatedCost: cost,
    estimatedInputTokens,
    estimatedOutputTokens,
  };
}

/**
 * Compare costs across providers for a given query
 */
export function compareProviderCosts(params: {
  queryText: string;
  tokensInput?: number;
  tokensOutput?: number;
}): {
  provider: LLMProvider;
  model: string;
  cost: number;
  inputCost: number;
  outputCost: number;
}[] {
  const { queryText, tokensInput, tokensOutput } = params;

  const providers: LLMProvider[] = ['claude', 'gemini', 'gpt4', 'perplexity'];

  return providers.map((provider) => {
    let cost: number;
    let inputCost: number;
    let outputCost: number;

    if (tokensInput !== undefined && tokensOutput !== undefined) {
      // Use actual token counts
      const result = calculateCost({ provider, tokensInput, tokensOutput });
      cost = result.cost;
      inputCost = result.inputCost;
      outputCost = result.outputCost;
    } else {
      // Estimate
      const estimate = estimateCost({ provider, queryText });
      const result = calculateCost({
        provider,
        tokensInput: estimate.estimatedInputTokens,
        tokensOutput: estimate.estimatedOutputTokens,
      });
      cost = result.cost;
      inputCost = result.inputCost;
      outputCost = result.outputCost;
    }

    return {
      provider,
      model: PROVIDER_PRICING[provider].model,
      cost,
      inputCost,
      outputCost,
    };
  });
}

/**
 * Calculate cost per citation (for cost efficiency metrics)
 */
export function calculateCostPerCitation(params: {
  totalCost: number;
  totalCitations: number;
}): number {
  const { totalCost, totalCitations } = params;
  return totalCitations > 0 ? totalCost / totalCitations : 0;
}

/**
 * Format cost for display
 */
export function formatCost(cost: number, decimals: number = 4): string {
  if (cost === 0) return '$0.00';
  if (cost < 0.0001) return '<$0.0001';
  return `$${cost.toFixed(decimals)}`;
}

/**
 * Get average cost per provider from historical data
 */
export function calculateAverageCost(
  costs: Array<{ provider: LLMProvider; cost: number }>
): Record<LLMProvider, { count: number; total: number; average: number }> {
  const summary: Record<LLMProvider, { count: number; total: number; average: number }> = {
    claude: { count: 0, total: 0, average: 0 },
    gemini: { count: 0, total: 0, average: 0 },
    gpt4: { count: 0, total: 0, average: 0 },
    perplexity: { count: 0, total: 0, average: 0 },
  };

  costs.forEach(({ provider, cost }) => {
    summary[provider].count += 1;
    summary[provider].total += cost;
  });

  // Calculate averages
  Object.keys(summary).forEach((provider) => {
    const p = provider as LLMProvider;
    if (summary[p].count > 0) {
      summary[p].average = summary[p].total / summary[p].count;
    }
  });

  return summary;
}
