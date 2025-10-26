/**
 * Source Authority Analysis Service
 * Phase 8: Source Intelligence - Week 1
 *
 * Analyze citation source authority distribution and generate recommendations
 */

import { listCitationSources } from './citation-source-service';
import type { AuthorityAnalysis, CompetitiveAuthorityComparison } from '@/types/source-authority';

// =====================================================
// Analysis Functions
// =====================================================

/**
 * Analyze citation source authority distribution
 */
export async function analyzeCitationAuthority(organizationId: string): Promise<AuthorityAnalysis> {
  console.log('[Authority Analysis] Analyzing for organization:', organizationId);

  // Get all citation sources with metrics
  const allSources = await listCitationSources({
    organizationId,
  });

  const sourcesWithAuthority = allSources.filter((s) => s.domainAuthority !== undefined);

  console.log('[Authority Analysis] Found', sourcesWithAuthority.length, 'sources with authority data');

  // If no sources with authority, return empty analysis
  if (sourcesWithAuthority.length === 0) {
    return createEmptyAnalysis(organizationId, allSources.length);
  }

  // Calculate authority distribution
  const highAuthorityCount = sourcesWithAuthority.filter((s) => s.domainAuthority! >= 70).length;
  const mediumAuthorityCount = sourcesWithAuthority.filter(
    (s) => s.domainAuthority! >= 40 && s.domainAuthority! < 70
  ).length;
  const lowAuthorityCount = sourcesWithAuthority.filter((s) => s.domainAuthority! < 40).length;

  // Calculate average DA
  const totalDA = sourcesWithAuthority.reduce((sum, s) => sum + s.domainAuthority!, 0);
  const averageDA = Math.round(totalDA / sourcesWithAuthority.length);

  // Calculate median DA
  const sortedDA = sourcesWithAuthority.map((s) => s.domainAuthority!).sort((a, b) => a - b);
  const medianDA =
    sortedDA.length % 2 === 0
      ? Math.round((sortedDA[sortedDA.length / 2 - 1] + sortedDA[sortedDA.length / 2]) / 2)
      : sortedDA[Math.floor(sortedDA.length / 2)];

  // Calculate average spam score
  const sourcesWithSpam = sourcesWithAuthority.filter((s) => s.spamScore !== undefined);
  const totalSpam = sourcesWithSpam.reduce((sum, s) => sum + s.spamScore!, 0);
  const averageSpamScore =
    sourcesWithSpam.length > 0 ? Math.round(totalSpam / sourcesWithSpam.length) : 0;

  // Calculate high quality percentage
  const highQualityPercentage = Math.round((highAuthorityCount / sourcesWithAuthority.length) * 100);

  // Get top sources (highest DA)
  const topSources = sourcesWithAuthority
    .sort((a, b) => b.domainAuthority! - a.domainAuthority!)
    .slice(0, 10)
    .map((s) => ({
      domain: s.domain,
      domainAuthority: s.domainAuthority!,
      referringDomains: s.referringDomains ?? 0,
      spamScore: s.spamScore ?? 0,
    }));

  // Generate opportunities (placeholder - would need external data source)
  const opportunities: string[] = [];

  // Generate recommendations
  const recommendations = generateAuthorityRecommendations({
    averageDA,
    highAuthorityCount,
    lowAuthorityCount,
    averageSpamScore,
    highQualityPercentage,
  });

  return {
    organizationId,
    totalSources: allSources.length,
    sourcesWithAuthority: sourcesWithAuthority.length,
    averageDA,
    medianDA,
    highAuthorityCount,
    mediumAuthorityCount,
    lowAuthorityCount,
    topSources,
    opportunities,
    averageSpamScore,
    highQualityPercentage,
    recommendations,
  };
}

/**
 * Create empty analysis (no sources with authority data)
 */
function createEmptyAnalysis(organizationId: string, totalSources: number): AuthorityAnalysis {
  return {
    organizationId,
    totalSources,
    sourcesWithAuthority: 0,
    averageDA: 0,
    medianDA: 0,
    highAuthorityCount: 0,
    mediumAuthorityCount: 0,
    lowAuthorityCount: 0,
    topSources: [],
    opportunities: [],
    averageSpamScore: 0,
    highQualityPercentage: 0,
    recommendations: [
      'No domain authority data available yet',
      'Run source authority update to fetch metrics from Moz',
    ],
  };
}

/**
 * Generate recommendations based on authority analysis
 */
function generateAuthorityRecommendations(metrics: {
  averageDA: number;
  highAuthorityCount: number;
  lowAuthorityCount: number;
  averageSpamScore: number;
  highQualityPercentage: number;
}): string[] {
  const recommendations: string[] = [];

  // Average DA recommendations
  if (metrics.averageDA < 30) {
    recommendations.push(
      `Low average domain authority (${metrics.averageDA}). Focus on securing citations from higher-authority sources (DA 50+).`
    );
  } else if (metrics.averageDA < 50) {
    recommendations.push(
      `Moderate average domain authority (${metrics.averageDA}). Target high-authority sources (DA 70+) to improve citation quality.`
    );
  } else {
    recommendations.push(
      `Strong average domain authority (${metrics.averageDA}). Maintain citation quality by continuing to target high-authority sources.`
    );
  }

  // High authority count recommendations
  if (metrics.highQualityPercentage < 20) {
    recommendations.push(
      `Only ${metrics.highQualityPercentage}% of citations are from high-authority sources (DA 70+). Prioritize outreach to authoritative publications.`
    );
  } else if (metrics.highQualityPercentage < 40) {
    recommendations.push(
      `${metrics.highQualityPercentage}% of citations are from high-authority sources. Aim for 40%+ to maximize AI visibility impact.`
    );
  }

  // Spam score recommendations
  if (metrics.averageSpamScore > 40) {
    recommendations.push(
      `High average spam score (${metrics.averageSpamScore}). Review and disavow low-quality citations to protect domain reputation.`
    );
  } else if (metrics.averageSpamScore > 20) {
    recommendations.push(
      `Moderate spam score (${metrics.averageSpamScore}). Monitor citation quality and consider disavowing sources with spam scores > 60.`
    );
  }

  // Low authority count recommendations
  if (metrics.lowAuthorityCount > metrics.highAuthorityCount * 2) {
    recommendations.push(
      `High proportion of low-authority citations (DA < 40). Focus on quality over quantity for better AI visibility.`
    );
  }

  // General recommendations
  if (recommendations.length < 3) {
    recommendations.push('Continue monitoring citation source quality monthly to track improvements.');
    recommendations.push('Identify top-performing content that attracts high-authority citations.');
  }

  return recommendations.slice(0, 5); // Max 5 recommendations
}

/**
 * Compare competitive authority (brand vs competitors)
 */
export async function compareCompetitiveAuthority(
  organizationId: string,
  organizationDomain: string,
  competitorOrganizationIds: string[],
  competitorDomains: string[]
): Promise<CompetitiveAuthorityComparison> {
  console.log('[Authority Analysis] Comparing competitive authority:', {
    organizationId,
    competitors: competitorOrganizationIds.length,
  });

  // Analyze brand
  const brandAnalysis = await analyzeCitationAuthority(organizationId);

  // Analyze competitors
  const competitorAnalyses = await Promise.all(
    competitorOrganizationIds.map((compId) => analyzeCitationAuthority(compId))
  );

  // Build comparison
  const competitors = competitorAnalyses.map((analysis, index) => ({
    domain: competitorDomains[index],
    averageDA: analysis.averageDA,
    totalSources: analysis.totalSources,
    highAuthorityCount: analysis.highAuthorityCount,
  }));

  // Generate insights
  const insights: string[] = [];

  // Compare average DA
  const brandDA = brandAnalysis.averageDA;
  const avgCompetitorDA =
    competitors.length > 0
      ? Math.round(competitors.reduce((sum, c) => sum + c.averageDA, 0) / competitors.length)
      : 0;

  if (brandDA > avgCompetitorDA) {
    insights.push(
      `Your average DA (${brandDA}) is ${brandDA - avgCompetitorDA} points higher than competitors (avg ${avgCompetitorDA}). Maintain this advantage.`
    );
  } else if (brandDA < avgCompetitorDA) {
    insights.push(
      `Your average DA (${brandDA}) is ${avgCompetitorDA - brandDA} points lower than competitors (avg ${avgCompetitorDA}). Focus on high-authority sources.`
    );
  } else {
    insights.push(`Your average DA (${brandDA}) matches competitors. Differentiate through content quality.`);
  }

  // Compare high authority count
  const brandHighAuth = brandAnalysis.highAuthorityCount;
  const avgCompetitorHighAuth =
    competitors.length > 0
      ? Math.round(competitors.reduce((sum, c) => sum + c.highAuthorityCount, 0) / competitors.length)
      : 0;

  if (brandHighAuth > avgCompetitorHighAuth) {
    insights.push(
      `You have ${brandHighAuth} high-authority citations vs competitor average of ${avgCompetitorHighAuth}. Strong positioning.`
    );
  } else if (brandHighAuth < avgCompetitorHighAuth) {
    insights.push(
      `You have ${brandHighAuth} high-authority citations vs competitor average of ${avgCompetitorHighAuth}. Increase outreach to authoritative sources.`
    );
  }

  // Compare total sources
  const brandTotal = brandAnalysis.totalSources;
  const avgCompetitorTotal =
    competitors.length > 0
      ? Math.round(competitors.reduce((sum, c) => sum + c.totalSources, 0) / competitors.length)
      : 0;

  if (brandTotal < avgCompetitorTotal) {
    insights.push(
      `You have ${brandTotal} citation sources vs competitor average of ${avgCompetitorTotal}. Increase citation volume through content distribution.`
    );
  }

  return {
    brand: {
      domain: organizationDomain,
      averageDA: brandAnalysis.averageDA,
      totalSources: brandAnalysis.totalSources,
      highAuthorityCount: brandAnalysis.highAuthorityCount,
    },
    competitors,
    insights,
  };
}

/**
 * Get authority score (0-100) for AEO Readiness Score integration
 *
 * Scoring algorithm:
 * - Average DA: 40%
 * - High authority percentage: 30%
 * - Spam score (inverted): 20%
 * - Total sources (capped at 50): 10%
 */
export function calculateAuthorityScore(analysis: AuthorityAnalysis): number {
  if (analysis.sourcesWithAuthority === 0) {
    return 0;
  }

  // Average DA score (0-100)
  const daScore = analysis.averageDA;

  // High authority percentage score (0-100)
  const highAuthPercentage = (analysis.highAuthorityCount / analysis.sourcesWithAuthority) * 100;

  // Spam score (inverted - lower spam is better)
  const spamScore = 100 - analysis.averageSpamScore;

  // Total sources score (capped at 50 sources = 100 points)
  const totalSourcesScore = Math.min((analysis.sourcesWithAuthority / 50) * 100, 100);

  // Weighted average
  const authorityScore = daScore * 0.4 + highAuthPercentage * 0.3 + spamScore * 0.2 + totalSourcesScore * 0.1;

  return Math.round(authorityScore);
}
