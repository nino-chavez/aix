/**
 * Stage Variation Logic for Cross-Stage Query Generation
 * Feature 3: Week 4-6 Implementation
 *
 * Implements conservative approach: 80% primary stage, 20% adjacent stages
 * Ported from SemanticIQ's stage_variation.py
 */

import type { FunnelStage, UserIntent, QueryTaxonomy } from '@/types/query-generation';

/**
 * Funnel stage adjacency mapping
 * Defines which stages are "adjacent" for cross-stage variation
 */
export const FUNNEL_ADJACENCY: Record<FunnelStage, FunnelStage[]> = {
  awareness: ['consideration'],
  consideration: ['awareness', 'evaluation'],
  evaluation: ['consideration', 'purchase'],
  purchase: ['evaluation'],
  post_purchase: ['purchase'],
};

/**
 * Intent adjacency mapping
 * Defines which intents are "adjacent" for variation
 */
export const INTENT_ADJACENCY: Record<UserIntent, UserIntent[]> = {
  learn_concept: ['explore_topic', 'solve_problem'],
  solve_problem: ['learn_concept', 'troubleshoot'],
  compare_options: ['evaluate_product', 'explore_topic'],
  evaluate_product: ['compare_options', 'buy_product'],
  buy_product: ['evaluate_product'],
  troubleshoot: ['solve_problem', 'get_inspired'],
  get_inspired: ['explore_topic'],
  explore_topic: ['learn_concept', 'get_inspired'],
};

/**
 * Get adjacent stages for cross-stage variation
 */
export function getAdjacentStages(
  funnel: FunnelStage,
  intent?: UserIntent
): {
  funnel: FunnelStage[];
  intent: UserIntent[];
} {
  return {
    funnel: FUNNEL_ADJACENCY[funnel] || ['consideration'], // Fallback to consideration
    intent: intent && INTENT_ADJACENCY[intent] ? INTENT_ADJACENCY[intent] : [],
  };
}

/**
 * Calculate query allocation across stages
 *
 * Implements Option A (Conservative):
 * - 80% queries from primary stage
 * - 20% queries from adjacent stages
 * - Keeps intent constant, varies funnel only
 *
 * @param primaryFunnel - Article's primary funnel stage
 * @param primaryIntent - Article's primary intent
 * @param totalCount - Total number of queries to generate
 * @param crossStageRatio - Fraction for adjacent stages (default: 0.2)
 * @returns Map of taxonomy to query counts
 */
export function distributeCrossStageAllocation(
  primaryFunnel: FunnelStage,
  primaryIntent: UserIntent,
  totalCount: number,
  crossStageRatio: number = 0.2
): Map<string, { taxonomy: QueryTaxonomy; count: number }> {
  const primaryCount = Math.floor(totalCount * (1 - crossStageRatio));
  const crossStageCount = totalCount - primaryCount;

  const allocation = new Map<string, { taxonomy: QueryTaxonomy; count: number }>();

  // Primary stage allocation
  const primaryKey = `${primaryFunnel}/${primaryIntent}`;
  allocation.set(primaryKey, {
    taxonomy: { funnel: primaryFunnel, intent: primaryIntent },
    count: primaryCount,
  });

  // Get adjacent funnels (keep intent same for conservative approach)
  const { funnel: adjacentFunnels } = getAdjacentStages(primaryFunnel);

  if (adjacentFunnels.length > 0) {
    // Distribute cross-stage count across adjacent funnels
    const perAdjacentCount = Math.floor(crossStageCount / adjacentFunnels.length);
    const remainder = crossStageCount % adjacentFunnels.length;

    adjacentFunnels.forEach((adjFunnel, index) => {
      const count = perAdjacentCount + (index < remainder ? 1 : 0);
      const key = `${adjFunnel}/${primaryIntent}`;

      allocation.set(key, {
        taxonomy: { funnel: adjFunnel, intent: primaryIntent },
        count,
      });
    });
  } else {
    // No adjacent stages, keep all in primary
    allocation.set(primaryKey, {
      taxonomy: { funnel: primaryFunnel, intent: primaryIntent },
      count: totalCount,
    });
  }

  return allocation;
}

/**
 * Format stage allocation for logging
 */
export function formatStageAllocation(
  allocation: Map<string, { taxonomy: QueryTaxonomy; count: number }>,
  primaryFunnel: FunnelStage
): string {
  const lines: string[] = [];

  allocation.forEach(({ taxonomy, count }, key) => {
    const isPrimary = taxonomy.funnel === primaryFunnel;
    const marker = isPrimary ? 'PRIMARY' : 'ADJACENT';
    lines.push(`  - ${key}: ${count} queries [${marker}]`);
  });

  return lines.join('\n');
}
