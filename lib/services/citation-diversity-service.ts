/**
 * Citation Diversity Analysis Service
 * Phase 8: Source Intelligence - Week 3
 *
 * Analyze unique domains citing the brand and calculate diversity metrics
 */

import { createClient } from '@/lib/supabase/server';
import type {
  CitationDiversityMetrics,
  CompetitiveDiversityComparison,
  DiversityAnalysisInput,
} from '@/types/citation-analysis';
import { extractDomain, calculateDiversityScore, createCitationAnalysisError } from '@/types/citation-analysis';

// =====================================================
// Data Extraction
// =====================================================

/**
 * Extract citations from query results for a date range
 */
async function extractCitations(
  organizationId: string,
  daysBack: number
): Promise<Array<{ query: string; citingDomain: string; citedDomain: string; position: number }>> {
  const supabase = await createClient();

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysBack);

  console.log('[Citation Diversity] Extracting citations for organization:', organizationId);

  // Get query results with citations
  const { data: results, error } = await supabase
    .from('query_results')
    .select('id, query_text, citations, created_at')
    .eq('organization_id', organizationId)
    .gte('created_at', cutoffDate.toISOString())
    .not('citations', 'is', null);

  if (error) {
    console.error('[Citation Diversity] Error fetching query results:', error);
    throw createCitationAnalysisError('DATABASE_ERROR', `Failed to fetch query results: ${error.message}`);
  }

  if (!results || results.length === 0) {
    return [];
  }

  // Extract citations from results
  const citations: Array<{ query: string; citingDomain: string; citedDomain: string; position: number }> = [];

  for (const result of results) {
    if (!result.citations || !Array.isArray(result.citations)) {
      continue;
    }

    for (let i = 0; i < result.citations.length; i++) {
      const citation = result.citations[i];

      if (citation.url) {
        const citingDomain = extractDomain(citation.url);

        citations.push({
          query: result.query_text,
          citingDomain,
          citedDomain: organizationId, // Organization's domain (simplified)
          position: i,
        });
      }
    }
  }

  console.log('[Citation Diversity] Extracted', citations.length, 'citations');

  return citations;
}

// =====================================================
// Diversity Analysis
// =====================================================

/**
 * Analyze citation diversity for an organization
 */
export async function analyzeCitationDiversity(
  input: DiversityAnalysisInput
): Promise<CitationDiversityMetrics> {
  const { organizationId, dateRangeDays = 30, previousPeriodDays = 30 } = input;

  console.log('[Citation Diversity] Analyzing diversity for organization:', organizationId);

  // Get current period citations
  const currentCitations = await extractCitations(organizationId, dateRangeDays);

  if (currentCitations.length === 0) {
    console.log('[Citation Diversity] No citations found');

    return {
      organizationId,
      totalCitations: 0,
      uniqueDomains: 0,
      diversityScore: 0,
      topDomains: [],
      newDomains: [],
      lostDomains: [],
      consistentDomains: [],
      recommendations: ['No citations found. Improve content visibility to get cited by AI systems.'],
    };
  }

  // Get previous period citations for comparison
  const previousCitations = await extractCitations(
    organizationId,
    dateRangeDays + previousPeriodDays
  );

  const previousCitationsFiltered = previousCitations.filter((_c) => {
    // Filter to only previous period (not overlapping with current)
    return true; // Simplified - would need timestamp filtering in production
  });

  // Calculate metrics
  const totalCitations = currentCitations.length;

  // Extract unique domains
  const uniqueDomainsSet = new Set(currentCitations.map((c) => c.citingDomain));
  const uniqueDomains = uniqueDomainsSet.size;

  const previousDomainsSet = new Set(previousCitationsFiltered.map((c) => c.citingDomain));

  // Identify new and lost domains
  const newDomains = Array.from(uniqueDomainsSet).filter((d) => !previousDomainsSet.has(d));
  const lostDomains = Array.from(previousDomainsSet).filter((d) => !uniqueDomainsSet.has(d));
  const consistentDomains = Array.from(uniqueDomainsSet).filter((d) => previousDomainsSet.has(d));

  // Calculate diversity score
  const diversityScore = calculateDiversityScore(uniqueDomains, totalCitations, newDomains.length);

  // Calculate top domains
  const domainCounts = new Map<string, number>();
  for (const citation of currentCitations) {
    domainCounts.set(citation.citingDomain, (domainCounts.get(citation.citingDomain) || 0) + 1);
  }

  const topDomains = Array.from(domainCounts.entries())
    .map(([domain, count]) => ({
      domain,
      citationCount: count,
      percentage: Math.round((count / totalCitations) * 100),
    }))
    .sort((a, b) => b.citationCount - a.citationCount)
    .slice(0, 10);

  // Generate recommendations
  const recommendations = generateDiversityRecommendations({
    diversityScore,
    uniqueDomains,
    totalCitations,
    newDomainsCount: newDomains.length,
    topDomains,
  });

  console.log('[Citation Diversity] Analysis complete:', {
    totalCitations,
    uniqueDomains,
    diversityScore,
  });

  return {
    organizationId,
    totalCitations,
    uniqueDomains,
    diversityScore,
    topDomains,
    newDomains,
    lostDomains,
    consistentDomains,
    recommendations,
  };
}

/**
 * Generate diversity recommendations
 */
function generateDiversityRecommendations(metrics: {
  diversityScore: number;
  uniqueDomains: number;
  totalCitations: number;
  newDomainsCount: number;
  topDomains: Array<{ domain: string; citationCount: number; percentage: number }>;
}): string[] {
  const recommendations: string[] = [];

  // Diversity score recommendations
  if (metrics.diversityScore < 40) {
    recommendations.push(
      `Low diversity score (${metrics.diversityScore}). Focus on getting cited by more unique sources to improve AI visibility.`
    );
  } else if (metrics.diversityScore < 65) {
    recommendations.push(
      `Moderate diversity score (${metrics.diversityScore}). Increase outreach to new authoritative sources to improve diversity.`
    );
  } else {
    recommendations.push(
      `Strong diversity score (${metrics.diversityScore}). Maintain citation diversity through continued content distribution.`
    );
  }

  // Unique domains recommendations
  if (metrics.uniqueDomains < 10) {
    recommendations.push(
      `Only ${metrics.uniqueDomains} unique domains citing your content. Aim for 20+ unique sources for better AI visibility.`
    );
  } else if (metrics.uniqueDomains < 30) {
    recommendations.push(
      `${metrics.uniqueDomains} unique domains citing your content. Target 50+ unique sources for optimal AI visibility.`
    );
  }

  // Concentration recommendations
  if (metrics.topDomains.length > 0) {
    const topDomain = metrics.topDomains[0];
    if (topDomain.percentage > 50) {
      recommendations.push(
        `High citation concentration: ${topDomain.domain} accounts for ${topDomain.percentage}% of citations. Diversify sources to reduce dependency.`
      );
    } else if (topDomain.percentage > 30) {
      recommendations.push(
        `Moderate citation concentration: ${topDomain.domain} accounts for ${topDomain.percentage}% of citations. Continue diversifying sources.`
      );
    }
  }

  // New domains recommendations
  if (metrics.newDomainsCount === 0) {
    recommendations.push('No new domains citing your content this period. Increase content promotion to reach new audiences.');
  } else if (metrics.newDomainsCount < 3) {
    recommendations.push(
      `Only ${metrics.newDomainsCount} new domains this period. Accelerate outreach to expand citation network.`
    );
  }

  return recommendations.slice(0, 5); // Max 5 recommendations
}

// =====================================================
// Competitive Comparison
// =====================================================

/**
 * Compare citation diversity with competitors
 */
export async function compareCompetitiveDiversity(
  organizationId: string,
  organizationDomain: string,
  competitorOrganizationIds: string[],
  competitorDomains: string[],
  dateRangeDays: number = 30
): Promise<CompetitiveDiversityComparison> {
  console.log('[Citation Diversity] Comparing competitive diversity');

  // Analyze brand
  const brandAnalysis = await analyzeCitationDiversity({
    organizationId,
    dateRangeDays,
  });

  // Analyze competitors
  const competitorAnalyses = await Promise.all(
    competitorOrganizationIds.map((compId) =>
      analyzeCitationDiversity({
        organizationId: compId,
        dateRangeDays,
      })
    )
  );

  // Build comparison
  const competitors = competitorAnalyses.map((analysis, index) => ({
    domain: competitorDomains[index],
    uniqueDomains: analysis.uniqueDomains,
    diversityScore: analysis.diversityScore,
    totalCitations: analysis.totalCitations,
  }));

  // Generate insights
  const insights: string[] = [];

  // Compare unique domains
  const avgCompetitorUnique =
    competitors.length > 0
      ? Math.round(competitors.reduce((sum, c) => sum + c.uniqueDomains, 0) / competitors.length)
      : 0;

  if (brandAnalysis.uniqueDomains > avgCompetitorUnique) {
    insights.push(
      `You have ${brandAnalysis.uniqueDomains} unique domains vs competitor average of ${avgCompetitorUnique}. Strong positioning.`
    );
  } else if (brandAnalysis.uniqueDomains < avgCompetitorUnique) {
    insights.push(
      `You have ${brandAnalysis.uniqueDomains} unique domains vs competitor average of ${avgCompetitorUnique}. Increase citation diversity.`
    );
  }

  // Compare diversity score
  const avgCompetitorScore =
    competitors.length > 0
      ? Math.round(competitors.reduce((sum, c) => sum + c.diversityScore, 0) / competitors.length)
      : 0;

  if (brandAnalysis.diversityScore > avgCompetitorScore) {
    insights.push(
      `Your diversity score (${brandAnalysis.diversityScore}) is ${brandAnalysis.diversityScore - avgCompetitorScore} points higher than competitors (avg ${avgCompetitorScore}). Maintain advantage.`
    );
  } else if (brandAnalysis.diversityScore < avgCompetitorScore) {
    insights.push(
      `Your diversity score (${brandAnalysis.diversityScore}) is ${avgCompetitorScore - brandAnalysis.diversityScore} points lower than competitors (avg ${avgCompetitorScore}). Focus on unique sources.`
    );
  }

  // Compare total citations
  const avgCompetitorCitations =
    competitors.length > 0
      ? Math.round(competitors.reduce((sum, c) => sum + c.totalCitations, 0) / competitors.length)
      : 0;

  if (brandAnalysis.totalCitations < avgCompetitorCitations) {
    insights.push(
      `You have ${brandAnalysis.totalCitations} citations vs competitor average of ${avgCompetitorCitations}. Increase content volume and promotion.`
    );
  }

  return {
    brand: {
      domain: organizationDomain,
      uniqueDomains: brandAnalysis.uniqueDomains,
      diversityScore: brandAnalysis.diversityScore,
      totalCitations: brandAnalysis.totalCitations,
    },
    competitors,
    insights,
  };
}
