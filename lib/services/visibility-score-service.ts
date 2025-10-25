/**
 * Visibility Score Service
 * Feature 1: AEO Readiness Score - Visibility Component (30% weight)
 *
 * Calculates how visible a brand is in LLM-generated answers across multiple platforms.
 * Metrics:
 * - Citation Rate: % of queries that cite the brand
 * - Mention Frequency: Average citations per query
 * - Platform Coverage: % of LLM platforms citing the brand
 */

import { createClient } from '@/lib/supabase/server';
import type { VisibilityMetrics } from '@/types/aeo-score';

// =====================================================
// Constants
// =====================================================

const TOTAL_LLM_PLATFORMS = 4; // claude, gemini, gpt4, perplexity

// Visibility score weights (sub-components)
const WEIGHTS = {
  citationRate: 0.4,          // 40% - most important
  mentionFrequency: 0.4,      // 40% - equally important
  platformCoverage: 0.2,      // 20% - less critical but valuable
};

// =====================================================
// Main Function
// =====================================================

export async function calculateVisibilityScore(
  organizationId: string,
  dateRangeDays: number = 90
): Promise<{ score: number; metrics: VisibilityMetrics }> {
  const supabase = await createClient();

  // 1. Fetch queries for organization within date range
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - dateRangeDays);

  const { data: queries, error: queriesError } = await supabase
    .from('queries')
    .select(`
      id,
      organization_id,
      query_text,
      status,
      created_at,
      query_executions (
        id,
        query_id,
        provider,
        status,
        completed_at,
        citations (
          id,
          query_execution_id,
          domain,
          url,
          position,
          text
        )
      )
    `)
    .eq('organization_id', organizationId)
    .eq('status', 'completed')
    .gte('created_at', fromDate.toISOString())
    .order('created_at', { ascending: false });

  if (queriesError) {
    console.error('[Visibility Score] Error fetching queries:', queriesError);
    throw new Error(`Failed to fetch queries: ${queriesError.message}`);
  }

  if (!queries || queries.length === 0) {
    console.warn('[Visibility Score] No completed queries found for organization:', organizationId);
    return {
      score: 0,
      metrics: {
        citationRate: 0,
        mentionFrequency: 0,
        platformCoverage: 0,
      },
    };
  }

  // 2. Calculate metrics
  const metrics = calculateMetrics(queries);

  // 3. Calculate weighted visibility score
  const score = calculateWeightedScore(metrics);

  console.log('[Visibility Score] Calculated for organization:', {
    organizationId,
    queryCount: queries.length,
    score,
    metrics,
  });

  return {
    score: Math.round(score),
    metrics,
  };
}

// =====================================================
// Helper Functions
// =====================================================

function calculateMetrics(queries: any[]): VisibilityMetrics {
  const totalQueries = queries.length;

  // Citation Rate: % of queries with at least one citation
  const queriesWithCitations = queries.filter((query) =>
    query.query_executions?.some((exec: any) => exec.citations && exec.citations.length > 0)
  ).length;

  const citationRate = (queriesWithCitations / totalQueries) * 100;

  // Mention Frequency: average citations per query
  const totalCitations = queries.reduce(
    (sum, query) =>
      sum +
      (query.query_executions?.reduce(
        (execSum: number, exec: any) => execSum + (exec.citations?.length || 0),
        0
      ) || 0),
    0
  );

  const mentionFrequency = totalQueries > 0 ? totalCitations / totalQueries : 0;

  // Platform Coverage: % of LLM platforms citing brand
  const platformsWithCitations = new Set<string>();

  for (const query of queries) {
    for (const exec of query.query_executions || []) {
      if (exec.citations && exec.citations.length > 0) {
        platformsWithCitations.add(exec.provider);
      }
    }
  }

  const platformCoverage = (platformsWithCitations.size / TOTAL_LLM_PLATFORMS) * 100;

  return {
    citationRate: Math.round(citationRate * 100) / 100, // 2 decimal places
    mentionFrequency: Math.round(mentionFrequency * 100) / 100,
    platformCoverage: Math.round(platformCoverage * 100) / 100,
  };
}

function calculateWeightedScore(metrics: VisibilityMetrics): number {
  // Citation Rate: 0-100 scale, use as-is
  const citationRateScore = metrics.citationRate;

  // Mention Frequency: normalize to 0-100 scale
  // Assume 10+ citations per query = 100
  const mentionFrequencyScore = Math.min((metrics.mentionFrequency / 10) * 100, 100);

  // Platform Coverage: 0-100 scale, use as-is
  const platformCoverageScore = metrics.platformCoverage;

  // Weighted average
  const weightedScore =
    citationRateScore * WEIGHTS.citationRate +
    mentionFrequencyScore * WEIGHTS.mentionFrequency +
    platformCoverageScore * WEIGHTS.platformCoverage;

  // Ensure score is between 0-100
  return Math.max(0, Math.min(100, weightedScore));
}

// =====================================================
// Validation
// =====================================================

export function validateVisibilityMetrics(metrics: VisibilityMetrics): boolean {
  return (
    metrics.citationRate >= 0 &&
    metrics.citationRate <= 100 &&
    metrics.mentionFrequency >= 0 &&
    metrics.platformCoverage >= 0 &&
    metrics.platformCoverage <= 100
  );
}
