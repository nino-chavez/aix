/**
 * Citation Source Analysis Service
 *
 * Analyzes citation sources with authority metrics and diversity scoring
 * Feature 5: Citation Source Analysis
 */

import { createClient } from '@supabase/supabase-js';
import {
  enrichDomainAuthority,
  getDomainCitation,
  classifyAuthorityTier,
  updateDomainCitationCount,
} from './source-authority-service';
import type {
  CitationSourceAnalysisInput,
  CitationSourceAnalysisResult,
  QuerySourceAnalysis,
  AggregateSourceAnalysis,
  EnrichedCitationSource,
  CitationDiversityMetrics,
  SourceRecommendation,
} from '@/types/citation-source';

/**
 * Normalize domain (remove protocol, www, trailing slash)
 */
function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');
}

/**
 * Calculate citation velocity (citations per day) for a domain
 * Measures how frequently a domain is cited over the last 30 days
 */
async function calculateCitationVelocity(
  supabase: ReturnType<typeof createClient>,
  organizationId: string,
  domain: string,
  queryId?: string
): Promise<number> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Get query IDs for this organization
    let queryBuilder = supabase.from('llm_queries').select('id').eq('org_id', organizationId);
    if (queryId) {
      queryBuilder = queryBuilder.eq('id', queryId);
    }

    const { data: queries } = await queryBuilder;
    if (!queries || queries.length === 0) return 0;

    const queryIds = queries.map((q) => q.id);

    // Get response IDs for these queries
    const { data: responses } = await supabase
      .from('llm_responses')
      .select('id, created_at')
      .in('query_id', queryIds)
      .gte('created_at', thirtyDaysAgo.toISOString());

    if (!responses || responses.length === 0) return 0;

    const responseIds = responses.map((r) => r.id);

    // Count citations for this domain in the last 30 days
    const { count } = await supabase
      .from('citations')
      .select('*', { count: 'exact', head: true })
      .eq('domain', normalizeDomain(domain))
      .in('response_id', responseIds);

    // Calculate velocity: citations per day
    const days = 30;
    return count && count > 0 ? Math.round((count / days) * 100) / 100 : 0;
  } catch (error) {
    console.warn('[Citation Source Analysis] Error calculating citation velocity:', error);
    return 0;
  }
}

/**
 * Extract unique domains from query executions
 */
async function extractDomainsFromQueryExecutions(
  _organizationId: string,
  queryIds: string[]
): Promise<string[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const { data: executions, error } = await supabase
    .from('query_executions')
    .select('citations')
    .in('query_id', queryIds);

  if (error || !executions) {
    return [];
  }

  const domains = new Set<string>();

  for (const execution of executions) {
    if (execution.citations && Array.isArray(execution.citations)) {
      for (const citation of execution.citations) {
        if (citation.domain) {
          domains.add(normalizeDomain(citation.domain));
        }
      }
    }
  }

  return Array.from(domains);
}

/**
 * Calculate diversity score from authority distribution
 * Higher score = more diverse authority levels
 */
function calculateDiversityScore(authorityDistribution: {
  elite: number;
  high: number;
  medium: number;
  low: number;
  unknown: number;
}): number {
  const total =
    authorityDistribution.elite +
    authorityDistribution.high +
    authorityDistribution.medium +
    authorityDistribution.low +
    authorityDistribution.unknown;

  if (total === 0) return 0;

  // Calculate Shannon entropy for diversity
  const proportions = [
    authorityDistribution.elite / total,
    authorityDistribution.high / total,
    authorityDistribution.medium / total,
    authorityDistribution.low / total,
    authorityDistribution.unknown / total,
  ].filter((p) => p > 0);

  const entropy = proportions.reduce((sum, p) => sum - p * Math.log2(p), 0);

  // Normalize to 0-100 scale (max entropy for 5 categories = log2(5) ≈ 2.32)
  const maxEntropy = Math.log2(5);
  const diversityScore = Math.round((entropy / maxEntropy) * 100);

  return Math.max(0, Math.min(100, diversityScore));
}

/**
 * Analyze sources for a single query
 */
async function analyzeQuerySources(
  organizationId: string,
  queryId: string,
  queryText: string
): Promise<QuerySourceAnalysis> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Fetch query executions with citations
  const { data: executions, error } = await supabase
    .from('query_executions')
    .select('citations')
    .eq('query_id', queryId);

  if (error || !executions) {
    throw new Error(`Failed to fetch executions for query ${queryId}`);
  }

  // Count citations per domain
  const domainCounts = new Map<string, number>();
  const domainPositions = new Map<string, number[]>();
  let totalCitations = 0;

  for (const execution of executions) {
    if (execution.citations && Array.isArray(execution.citations)) {
      execution.citations.forEach((citation, index) => {
        if (citation.domain) {
          const domain = normalizeDomain(citation.domain);
          domainCounts.set(domain, (domainCounts.get(domain) || 0) + 1);

          if (!domainPositions.has(domain)) {
            domainPositions.set(domain, []);
          }
          domainPositions.get(domain)!.push(index + 1);

          totalCitations++;
        }
      });
    }
  }

  // Get authority metrics for each domain
  const domains = Array.from(domainCounts.keys());
  const enrichedSources: EnrichedCitationSource[] = [];

  const authorityDistribution = {
    elite: 0,
    high: 0,
    medium: 0,
    low: 0,
    unknown: 0,
  };

  let totalTrustScore = 0;
  let domainsWithTrustScore = 0;

  for (const domain of domains) {
    const citationCount = domainCounts.get(domain) || 0;
    const positions = domainPositions.get(domain) || [];
    const avgPosition = positions.reduce((sum, p) => sum + p, 0) / positions.length;
    const citationRate = executions.length > 0 ? (citationCount / executions.length) * 100 : 0;

    // Get cached authority data
    const domainCitation = await getDomainCitation(organizationId, domain);

    const trustScore = domainCitation?.trustScore ?? null;
    const tier = classifyAuthorityTier(trustScore);

    authorityDistribution[tier]++;

    if (trustScore !== null) {
      totalTrustScore += trustScore;
      domainsWithTrustScore++;
    }

    // Calculate citation velocity (citations per day over last 30 days)
    const citationVelocity = await calculateCitationVelocity(
      supabase,
      organizationId,
      domain,
      queryId
    );

    enrichedSources.push({
      domain,
      authorityMetrics: {
        domainAuthority: domainCitation?.domainAuthority ?? null,
        domainRating: domainCitation?.domainRating ?? null,
        trustScore,
        spamScore: domainCitation?.spamScore ?? null,
        tier,
      },
      citationStats: {
        totalCitations: citationCount,
        averagePosition: Math.round(avgPosition * 10) / 10,
        citationRate: Math.round(citationRate * 10) / 10,
        citationVelocity: citationVelocity, // New: citations per day
      },
      industryRelevance: domainCitation?.industryRelevance ?? null,
      lastUpdated: domainCitation?.lastUpdated ?? new Date(),
    });
  }

  // Sort by citation count descending
  enrichedSources.sort((a, b) => b.citationStats.totalCitations - a.citationStats.totalCitations);

  // Calculate diversity metrics
  const diversityScore = calculateDiversityScore(authorityDistribution);
  const averageTrustScore =
    domainsWithTrustScore > 0 ? Math.round(totalTrustScore / domainsWithTrustScore) : 0;

  const diversityMetrics: CitationDiversityMetrics = {
    totalSources: totalCitations,
    uniqueDomains: domains.length,
    authorityDistribution,
    averageTrustScore,
    topSources: enrichedSources.slice(0, 10),
    diversityScore,
  };

  // Calculate authority score (weighted average of trust scores)
  const authorityScore =
    totalCitations > 0
      ? Math.round(
          enrichedSources.reduce(
            (sum, source) =>
              sum +
              (source.authorityMetrics.trustScore || 0) *
                (source.citationStats.totalCitations / totalCitations),
            0
          )
        )
      : 0;

  // Generate recommendations
  const recommendations: string[] = [];

  if (diversityScore < 50) {
    recommendations.push(
      'Low diversity: Consider targeting content to attract citations from more varied sources'
    );
  }

  if (authorityDistribution.low + authorityDistribution.unknown > authorityDistribution.elite + authorityDistribution.high) {
    recommendations.push(
      'Authority improvement needed: Focus on earning citations from high-authority sources'
    );
  }

  if (enrichedSources.length < 5) {
    recommendations.push('Limited source count: Expand content reach to attract more citing domains');
  }

  return {
    queryId,
    queryText,
    totalCitations,
    sources: enrichedSources,
    diversityMetrics,
    authorityScore,
    recommendations,
  };
}

/**
 * Generate aggregate source analysis recommendations
 */
function generateAggregateRecommendations(
  overallMetrics: CitationDiversityMetrics,
  averageAuthorityScore: number,
  topDomains: EnrichedCitationSource[],
  weakestDomains: EnrichedCitationSource[]
): SourceRecommendation[] {
  const recommendations: SourceRecommendation[] = [];

  // Diversity recommendation
  if (overallMetrics.diversityScore < 60) {
    recommendations.push({
      type: 'increase_diversity',
      priority: overallMetrics.diversityScore < 40 ? 'critical' : 'high',
      description:
        'Citation sources lack diversity. Expand content topics and formats to attract different domains.',
      expectedImpact: `Could increase diversity score by ${Math.round((100 - overallMetrics.diversityScore) / 2)}%`,
    });
  }

  // Authority recommendation
  if (averageAuthorityScore < 60) {
    const lowAuthorityCount =
      overallMetrics.authorityDistribution.low + overallMetrics.authorityDistribution.unknown;

    recommendations.push({
      type: 'target_high_authority',
      priority: averageAuthorityScore < 40 ? 'critical' : 'high',
      description: `${lowAuthorityCount} citations from low-authority sources. Target content that appeals to high-authority publications.`,
      targetDomains: topDomains
        .filter((d) => d.authorityMetrics.tier === 'elite' || d.authorityMetrics.tier === 'high')
        .slice(0, 5)
        .map((d) => d.domain),
      expectedImpact: `Could increase authority score by ${Math.round((100 - averageAuthorityScore) / 3)}%`,
    });
  }

  // Backlink building recommendation
  const hasWeakDomains = weakestDomains.some(
    (d) =>
      d.authorityMetrics.tier === 'low' &&
      d.citationStats.citationRate > 20 // Frequently citing but low authority
  );

  if (hasWeakDomains) {
    recommendations.push({
      type: 'build_backlinks',
      priority: 'medium',
      description:
        'Some frequently citing domains have low authority. Build backlinks to improve their domain ratings.',
      targetDomains: weakestDomains
        .filter(
          (d) => d.authorityMetrics.tier === 'low' && d.citationStats.citationRate > 20
        )
        .map((d) => d.domain),
      expectedImpact: 'Indirect authority boost through improved source quality',
    });
  }

  // Content quality recommendation
  if (topDomains.length > 0 && topDomains[0].citationStats.citationRate < 50) {
    recommendations.push({
      type: 'improve_content',
      priority: 'medium',
      description:
        'Even top sources cite inconsistently. Improve content comprehensiveness and accuracy.',
      expectedImpact: 'Increase citation frequency from existing high-quality sources',
    });
  }

  return recommendations;
}

/**
 * Analyze citation sources across queries
 */
export async function analyzeCitationSources(
  input: CitationSourceAnalysisInput
): Promise<CitationSourceAnalysisResult> {
  const { organizationId, queryIds, dateRangeDays = 90, minCitations = 1 } = input;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Step 1: Get queries to analyze
  let queriesQuery = supabase
    .from('queries')
    .select('id, query_text, created_at')
    .eq('organization_id', organizationId);

  if (queryIds && queryIds.length > 0) {
    queriesQuery = queriesQuery.in('id', queryIds);
  } else if (dateRangeDays) {
    const dateThreshold = new Date();
    dateThreshold.setDate(dateThreshold.getDate() - dateRangeDays);
    queriesQuery = queriesQuery.gte('created_at', dateThreshold.toISOString());
  }

  const { data: queries, error: queriesError } = await queriesQuery;

  if (queriesError || !queries || queries.length === 0) {
    throw new Error('No queries found for analysis');
  }

  // Step 2: Extract all unique domains from executions
  const allQueryIds = queries.map((q) => q.id);
  const uniqueDomains = await extractDomainsFromQueryExecutions(organizationId, allQueryIds);

  // Step 3: Enrich domains with authority metrics
  await enrichDomainAuthority({
    organizationId,
    domains: uniqueDomains,
    forceRefresh: false,
  });

  // Step 4: Analyze each query
  const queryAnalyses: QuerySourceAnalysis[] = [];

  for (const query of queries) {
    try {
      const analysis = await analyzeQuerySources(organizationId, query.id, query.query_text);

      // Filter by minimum citations
      if (analysis.totalCitations >= minCitations) {
        queryAnalyses.push(analysis);
      }
    } catch (error) {
      console.error(`Error analyzing query ${query.id}:`, error);
    }
  }

  // Step 5: Calculate aggregate metrics
  const allSources = new Map<string, EnrichedCitationSource>();
  let totalCitations = 0;

  const aggregateAuthorityDistribution = {
    elite: 0,
    high: 0,
    medium: 0,
    low: 0,
    unknown: 0,
  };

  for (const queryAnalysis of queryAnalyses) {
    totalCitations += queryAnalysis.totalCitations;

    for (const source of queryAnalysis.sources) {
      if (allSources.has(source.domain)) {
        const existing = allSources.get(source.domain)!;
        existing.citationStats.totalCitations += source.citationStats.totalCitations;
      } else {
        allSources.set(source.domain, { ...source });
      }

      aggregateAuthorityDistribution[source.authorityMetrics.tier] +=
        source.citationStats.totalCitations;
    }
  }

  // Update citation counts in database
  for (const [domain, source] of allSources) {
    await updateDomainCitationCount(organizationId, domain, source.citationStats.totalCitations);
  }

  const allSourcesArray = Array.from(allSources.values());
  allSourcesArray.sort((a, b) => b.citationStats.totalCitations - a.citationStats.totalCitations);

  const topPerformingDomains = allSourcesArray.slice(0, 10);
  const weakestDomains = allSourcesArray
    .filter((s) => s.authorityMetrics.tier === 'low' || s.authorityMetrics.tier === 'unknown')
    .slice(0, 10);

  const averageTrustScore = Math.round(
    allSourcesArray.reduce(
      (sum, s) => sum + (s.authorityMetrics.trustScore || 0),
      0
    ) / allSourcesArray.length
  );

  const overallDiversityScore = calculateDiversityScore(aggregateAuthorityDistribution);

  const overallDiversityMetrics: CitationDiversityMetrics = {
    totalSources: totalCitations,
    uniqueDomains: allSources.size,
    authorityDistribution: aggregateAuthorityDistribution,
    averageTrustScore,
    topSources: topPerformingDomains,
    diversityScore: overallDiversityScore,
  };

  const averageAuthorityScore = Math.round(
    queryAnalyses.reduce((sum, qa) => sum + qa.authorityScore, 0) / queryAnalyses.length
  );

  const recommendations = generateAggregateRecommendations(
    overallDiversityMetrics,
    averageAuthorityScore,
    topPerformingDomains,
    weakestDomains
  );

  const aggregateAnalysis: AggregateSourceAnalysis = {
    organizationId,
    dateRangeDays,
    totalQueries: queryAnalyses.length,
    totalCitations,
    overallDiversityMetrics,
    averageAuthorityScore,
    topPerformingDomains,
    weakestDomains,
    recommendations,
  };

  return {
    organizationId,
    dateRangeDays,
    queriesAnalyzed: queryAnalyses.length,
    queryAnalyses,
    aggregateAnalysis,
    generatedAt: new Date(),
  };
}
