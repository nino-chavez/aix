/**
 * Competitive Analysis Service
 * Feature 2: Week 3 Implementation
 *
 * Calculates competitive benchmarks by:
 * 1. Running AEO score calculation for organization
 * 2. Calculating competitor scores based on citation data
 * 3. Computing share of voice, market position, and gap analysis
 */

import { createClient } from '@/lib/supabase/server';
import { calculateAEOScore } from './aeo-score-service';
import type {
  CompetitiveBenchmark,
  CompetitiveBenchmarkInput,
  CompetitorScore,
  ShareOfVoice,
  MarketPosition,
  GapAnalysis,
} from '@/types/competitive-benchmark';

/**
 * Citation data structure from database
 */
interface Citation {
  domain?: string;
  url?: string;
}

interface QueryExecution {
  provider: string;
  citations?: Citation[];
}

interface QueryWithExecutions {
  id: string;
  query_executions: QueryExecution[];
}

/**
 * Calculate competitive benchmark for an organization against competitors
 *
 * @param input - Organization ID, domain, competitor domains, and date range
 * @returns Complete competitive benchmark with scores, rankings, and gap analysis
 */
export async function calculateCompetitiveBenchmark(
  input: CompetitiveBenchmarkInput
): Promise<CompetitiveBenchmark> {
  const { organizationId, organizationDomain, competitorDomains, dateRangeDays = 90 } = input;

  // 1. Get organization's AEO score
  const organizationScore = await calculateAEOScore({ organizationId, dateRangeDays });

  // 2. Get all queries and executions for the organization
  const supabase = await createClient();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - dateRangeDays);

  const { data: queries, error } = await supabase
    .from('queries')
    .select('id, query_executions(provider, citations)')
    .eq('organization_id', organizationId)
    .eq('status', 'completed')
    .gte('created_at', dateFrom.toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch queries: ${error.message}`);
  }

  if (!queries || queries.length === 0) {
    throw new Error('No completed queries found for this organization');
  }

  const typedQueries = queries as unknown as QueryWithExecutions[];

  // 3. Calculate scores for each competitor based on citation data
  const competitorScores = await Promise.all(
    competitorDomains.map((domain) => calculateCompetitorScore(domain, typedQueries))
  );

  // 4. Calculate share of voice
  const shareOfVoice = calculateShareOfVoice(
    organizationDomain,
    competitorDomains,
    typedQueries
  );

  // 5. Determine market position
  const allScores = [
    {
      domain: organizationDomain,
      overall: organizationScore.overall,
      citationCount: shareOfVoice.organizationCitations,
    },
    ...competitorScores,
  ];
  const marketPosition = calculateMarketPosition(organizationDomain, allScores);

  // 6. Calculate gap analysis
  const gapAnalysis = calculateGapAnalysis(organizationDomain, allScores);

  // 7. Return complete benchmark
  return {
    organization: {
      domain: organizationDomain,
      score: {
        overall: organizationScore.overall,
        visibility: organizationScore.visibility,
        contentReadiness: organizationScore.contentReadiness,
        dataQuality: organizationScore.dataQuality,
        aiOptimization: organizationScore.aiOptimization,
        status: organizationScore.status,
      },
      citationCount: shareOfVoice.organizationCitations,
    },
    competitors: competitorScores,
    marketPosition,
    shareOfVoice,
    gapAnalysis,
    metadata: {
      queryCount: typedQueries.length,
      dateRange: {
        from: dateFrom.toISOString(),
        to: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    },
  };
}

/**
 * Calculate AEO score for a competitor domain based on citation data
 *
 * Note: Competitors don't have organization_id, so we calculate scores
 * based on their presence in the organization's query results.
 */
async function calculateCompetitorScore(
  domain: string,
  queries: QueryWithExecutions[]
): Promise<CompetitorScore> {
  // Extract citation data for this competitor
  let citationCount = 0;
  let queriesWithCitations = 0;
  const platformsWithCitations = new Set<string>();
  const uniqueCitationDomains = new Set<string>();

  for (const query of queries) {
    let foundInQuery = false;

    for (const exec of query.query_executions || []) {
      for (const citation of exec.citations || []) {
        if (citation.domain && normalizeDomain(citation.domain) === normalizeDomain(domain)) {
          citationCount++;
          foundInQuery = true;
          platformsWithCitations.add(exec.provider);
        }

        // Track all domains for diversity calculation
        if (citation.domain) {
          uniqueCitationDomains.add(normalizeDomain(citation.domain));
        }
      }
    }

    if (foundInQuery) {
      queriesWithCitations++;
    }
  }

  // Calculate sub-scores based on citation data
  const totalQueries = queries.length;

  // Visibility (30%): Based on citation rate and platform coverage
  const citationRate = totalQueries > 0 ? (queriesWithCitations / totalQueries) * 100 : 0;
  const platformCoverage = (platformsWithCitations.size / 4) * 100; // 4 total platforms
  const mentionFrequency = totalQueries > 0 ? citationCount / totalQueries : 0;
  const visibilityScore = Math.round(
    citationRate * 0.4 + platformCoverage * 0.3 + Math.min(mentionFrequency * 20, 100) * 0.3
  );

  // Content Readiness (25%): Stub for now (Week 5-7)
  const contentReadinessScore = 50;

  // Data Quality (25%): Based on citation diversity
  // Note: For competitors, we use a simplified calculation
  const citationDiversity = citationCount > 0 ? (1 / citationCount) * 100 : 0;
  const dataQualityScore = Math.round(citationDiversity * 0.4 + 100 * 0.6); // 60% stub (accuracy)

  // AI Optimization (20%): Stub for now (Week 5-7)
  const aiOptimizationScore = 50;

  // Calculate overall score (weighted average)
  const overall = Math.round(
    visibilityScore * 0.3 +
      contentReadinessScore * 0.25 +
      dataQualityScore * 0.25 +
      aiOptimizationScore * 0.2
  );

  // Determine status
  let status: 'critical' | 'needsImprovement' | 'good' | 'excellent';
  if (overall >= 76) status = 'excellent';
  else if (overall >= 51) status = 'good';
  else if (overall >= 26) status = 'needsImprovement';
  else status = 'critical';

  // Calculate mention share (will be filled in by shareOfVoice calculation)
  const mentionShare = 0; // Placeholder, calculated separately

  return {
    domain,
    overall,
    visibility: visibilityScore,
    contentReadiness: contentReadinessScore,
    dataQuality: dataQualityScore,
    aiOptimization: aiOptimizationScore,
    status,
    citationCount,
    mentionShare,
  };
}

/**
 * Calculate share of voice metrics
 *
 * Includes:
 * - Total citation counts
 * - Mention share (%)
 * - Herfindahl-Hirschman Index (market concentration)
 */
function calculateShareOfVoice(
  organizationDomain: string,
  competitorDomains: string[],
  queries: QueryWithExecutions[]
): ShareOfVoice {
  const citationCounts: Record<string, number> = {};
  const allDomains = [organizationDomain, ...competitorDomains];

  // Initialize counts
  for (const domain of allDomains) {
    citationCounts[normalizeDomain(domain)] = 0;
  }

  // Count citations for each domain
  let totalCitations = 0;
  for (const query of queries) {
    for (const exec of query.query_executions || []) {
      for (const citation of exec.citations || []) {
        if (citation.domain) {
          const normalizedDomain = normalizeDomain(citation.domain);
          if (normalizedDomain in citationCounts) {
            citationCounts[normalizedDomain]++;
            totalCitations++;
          }
        }
      }
    }
  }

  const organizationCitations = citationCounts[normalizeDomain(organizationDomain)] || 0;
  const mentionShare = totalCitations > 0 ? (organizationCitations / totalCitations) * 100 : 0;

  // Calculate Herfindahl-Hirschman Index (HHI)
  // HHI = sum of squared market shares (0-10000)
  // Higher HHI = more concentrated market
  let hhi = 0;
  for (const domain of allDomains) {
    const share = totalCitations > 0 ? citationCounts[normalizeDomain(domain)] / totalCitations : 0;
    hhi += Math.pow(share * 100, 2);
  }

  return {
    organizationCitations,
    totalCitations,
    mentionShare: Math.round(mentionShare * 10) / 10, // Round to 1 decimal
    herfindahlIndex: Math.round(hhi),
  };
}

/**
 * Calculate market position (rank and percentile)
 */
function calculateMarketPosition(
  organizationDomain: string,
  allScores: Array<{ domain: string; overall: number }>
): MarketPosition {
  // Sort by overall score (descending)
  const sorted = [...allScores].sort((a, b) => b.overall - a.overall);

  // Find organization's rank
  const rank = sorted.findIndex((s) => normalizeDomain(s.domain) === normalizeDomain(organizationDomain)) + 1;
  const totalCompetitors = sorted.length;

  // Calculate percentile (higher is better)
  // Rank 1 of 10 = 100th percentile
  // Rank 10 of 10 = 10th percentile
  const percentile = Math.round(((totalCompetitors - rank + 1) / totalCompetitors) * 100);

  return {
    rank,
    totalCompetitors,
    percentile,
  };
}

/**
 * Calculate gap analysis (distance to leaders and averages)
 */
function calculateGapAnalysis(
  organizationDomain: string,
  allScores: Array<{ domain: string; overall: number }>
): GapAnalysis {
  // Sort by overall score (descending)
  const sorted = [...allScores].sort((a, b) => b.overall - a.overall);

  const organizationScore =
    sorted.find((s) => normalizeDomain(s.domain) === normalizeDomain(organizationDomain))
      ?.overall || 0;

  // Leader (rank #1)
  const leader = sorted[0];
  const gapToLeader = leader.overall - organizationScore;

  // Industry average
  const industryAverage = Math.round(
    sorted.reduce((sum, s) => sum + s.overall, 0) / sorted.length
  );
  const gapToAverage = industryAverage - organizationScore;

  // Top 3 average
  const top3 = sorted.slice(0, Math.min(3, sorted.length));
  const top3Average = Math.round(top3.reduce((sum, s) => sum + s.overall, 0) / top3.length);
  const gapToTop3Average = top3Average - organizationScore;

  return {
    gapToLeader,
    gapToAverage,
    gapToTop3Average,
    leaderDomain: leader.domain,
    industryAverage,
    top3Average,
  };
}

/**
 * Normalize domain for comparison
 * Removes www., protocol, trailing slash, and converts to lowercase
 */
function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
    .split('/')[0]; // Take only the domain part
}

/**
 * Helper function to calculate competitive benchmark breakdown for UI
 */
export async function calculateCompetitiveBenchmarkBreakdown(
  input: CompetitiveBenchmarkInput
) {
  const benchmark = await calculateCompetitiveBenchmark(input);

  return {
    benchmark,
  };
}
