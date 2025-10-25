/**
 * Data Quality Score Service
 * Feature 1: AEO Readiness Score - Data Quality Component (25% weight)
 *
 * Calculates the quality of citation data and information accuracy.
 * Week 1-2 Implementation:
 * - Citation Diversity: Calculated (unique domains / total citations)
 * - Information Accuracy: Stub (default 100)
 * - Source Authority: Stub (requires Moz/Ahrefs API in Week 8)
 */

import { createClient } from '@/lib/supabase/server';
import type { DataQualityMetrics } from '@/types/aeo-score';

// =====================================================
// Constants
// =====================================================

// Data quality weights (sub-components)
const WEIGHTS = {
  citationDiversity: 0.5,      // 50% - available in Week 1-2
  informationAccuracy: 0.5,    // 50% - stub (default 100)
  // sourceAuthority: 0.33,    // TODO: Week 8 (Moz/Ahrefs API)
};

// =====================================================
// Main Function
// =====================================================

export async function calculateDataQualityScore(
  organizationId: string,
  dateRangeDays: number = 90
): Promise<{ score: number; metrics: DataQualityMetrics }> {
  const supabase = await createClient();

  // 1. Fetch queries with citations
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
    console.error('[Data Quality Score] Error fetching queries:', queriesError);
    throw new Error(`Failed to fetch queries: ${queriesError.message}`);
  }

  if (!queries || queries.length === 0) {
    console.warn('[Data Quality Score] No completed queries found for organization:', organizationId);
    return {
      score: 50, // Neutral baseline
      metrics: {
        sourceAuthority: 0,
        citationDiversity: 0,
        informationAccuracy: 100,
        knowledgeBase: 0,
      },
    };
  }

  // 2. Calculate metrics
  const metrics = calculateMetrics(queries);

  // 3. Calculate weighted data quality score
  const score = calculateWeightedScore(metrics);

  console.log('[Data Quality Score] Calculated for organization:', {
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

function calculateMetrics(queries: any[]): DataQualityMetrics {
  // Citation Diversity: unique domains / total citations
  const allCitations: string[] = [];
  const uniqueDomains = new Set<string>();

  for (const query of queries) {
    for (const exec of query.query_executions || []) {
      for (const citation of exec.citations || []) {
        if (citation.domain) {
          allCitations.push(citation.domain);
          uniqueDomains.add(citation.domain);
        }
      }
    }
  }

  const totalCitations = allCitations.length;
  const citationDiversity = totalCitations > 0
    ? (uniqueDomains.size / totalCitations) * 100
    : 0;

  // Information Accuracy: Stub (Week 1-2)
  // TODO: Week 8-10 - Implement LLM-based fact checking
  const informationAccuracy = 100; // Default: assume accurate

  // Source Authority: Stub (Week 1-2)
  // TODO: Week 8 - Integrate Moz/Ahrefs Domain Authority API
  const sourceAuthority = 0; // Not available yet

  // Knowledge Base: Future phase
  const knowledgeBase = 0; // Not available yet

  return {
    sourceAuthority,
    citationDiversity: Math.round(citationDiversity * 100) / 100,
    informationAccuracy,
    knowledgeBase,
  };
}

function calculateWeightedScore(metrics: DataQualityMetrics): number {
  // Week 1-2: Only citation diversity and information accuracy
  const citationDiversityScore = metrics.citationDiversity;
  const informationAccuracyScore = metrics.informationAccuracy;

  const weightedScore =
    citationDiversityScore * WEIGHTS.citationDiversity +
    informationAccuracyScore * WEIGHTS.informationAccuracy;

  // Ensure score is between 0-100
  return Math.max(0, Math.min(100, weightedScore));
}

// =====================================================
// Validation
// =====================================================

export function validateDataQualityMetrics(metrics: DataQualityMetrics): boolean {
  return (
    metrics.citationDiversity >= 0 &&
    metrics.citationDiversity <= 100 &&
    metrics.informationAccuracy >= 0 &&
    metrics.informationAccuracy <= 100 &&
    metrics.sourceAuthority >= 0 &&
    metrics.sourceAuthority <= 100
  );
}

// =====================================================
// Future Week 8+ Implementation Notes
// =====================================================

/**
 * TODO: Week 8 - Source Authority Integration
 *
 * async function fetchSourceAuthority(domains: string[]): Promise<Record<string, number>> {
 *   // Option 1: Moz API (Domain Authority)
 *   // const mozClient = new MozClient(process.env.MOZ_API_KEY)
 *   // const authority = await mozClient.getDomainAuthority(domains)
 *
 *   // Option 2: Ahrefs API (Domain Rating)
 *   // const ahrefsClient = new AhrefsClient(process.env.AHREFS_API_KEY)
 *   // const authority = await ahrefsClient.getDomainRating(domains)
 *
 *   return authority
 * }
 *
 * function calculateSourceAuthorityScore(domainAuthority: Record<string, number>): number {
 *   const avgAuthority = Object.values(domainAuthority).reduce((a, b) => a + b, 0) / Object.keys(domainAuthority).length
 *   return (avgAuthority / 100) * 100 // normalize to 0-100
 * }
 */
