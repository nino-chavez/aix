/**
 * Internal Authority Scoring Service
 * Calculates domain authority scores from citation patterns
 * Provides 0-100 score based on AI citation data
 */

import { createClient } from '@/lib/supabase/server';

export interface AuthorityScoreComponents {
  citationFrequency: number; // 0-40 points
  averagePosition: number; // 0-30 points
  providerDiversity: number; // 0-20 points
  domainSignals: number; // 0-10 points
  totalScore: number; // 0-100
}

/**
 * Calculate internal authority score for a domain based on citation patterns
 * @param domain - Domain to score
 * @param organizationId - Organization ID
 * @returns Authority score components and total score (0-100)
 */
export async function calculateInternalAuthorityScore(
  domain: string,
  organizationId: string
): Promise<AuthorityScoreComponents> {
  const supabase = await createClient();

  // Normalize domain (remove protocol, www, trailing slash)
  const normalizedDomain = domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '');

  // 1. Citation frequency (0-40 points)
  // Count citations for this domain across all queries in the organization
  // First get all response IDs for this organization's queries
  const { data: queryIds } = await supabase
    .from('llm_queries')
    .select('id')
    .eq('org_id', organizationId);

  if (!queryIds || queryIds.length === 0) {
    return {
      citationFrequency: 0,
      averagePosition: 0,
      providerDiversity: 0,
      domainSignals: getDomainSignalScore(normalizedDomain),
      totalScore: getDomainSignalScore(normalizedDomain),
    };
  }

  const queryIdList = queryIds.map((q) => q.id);

  // Get response IDs for these queries
  const { data: responseIds } = await supabase
    .from('llm_responses')
    .select('id')
    .in('query_id', queryIdList);

  if (!responseIds || responseIds.length === 0) {
    return {
      citationFrequency: 0,
      averagePosition: 0,
      providerDiversity: 0,
      domainSignals: getDomainSignalScore(normalizedDomain),
      totalScore: getDomainSignalScore(normalizedDomain),
    };
  }

  const responseIdList = responseIds.map((r) => r.id);

  // Count citations for this domain
  const { count: citationCount } = await supabase
    .from('citations')
    .select('*', { count: 'exact', head: true })
    .eq('domain', normalizedDomain)
    .in('response_id', responseIdList);

  // Get total number of queries for this organization
  const { count: totalQueries } = await supabase
    .from('llm_queries')
    .select('*', { count: 'exact', head: true })
    .eq('org_id', organizationId);

  const citationFreq =
    totalQueries && totalQueries > 0 ? (citationCount || 0) / totalQueries : 0;
  const freqScore = Math.min(40, citationFreq * 40);

  // 2. Average position (0-30 points)
  // Get all citations for this domain with their positions
  const { data: citations } = await supabase
    .from('citations')
    .select('position, llm_responses!inner(provider)')
    .eq('domain', normalizedDomain)
    .in('response_id', responseIdList);

  const avgPosition =
    citations && citations.length > 0
      ? citations.reduce((sum, c) => sum + (c.position || 999), 0) / citations.length
      : 999;

  let positionScore = 0;
  if (avgPosition <= 3) positionScore = 30;
  else if (avgPosition <= 5) positionScore = 20;
  else if (avgPosition <= 10) positionScore = 10;

  // 3. Provider diversity (0-20 points)
  // Count unique providers that cite this domain
  const { data: providerData } = await supabase
    .from('citations')
    .select('llm_responses!inner(provider)')
    .eq('domain', normalizedDomain)
    .in('response_id', responseIdList);

  const uniqueProviders = new Set(
    providerData?.map((c: any) => c.llm_responses?.provider).filter(Boolean) || []
  );
  const providerDiversity = uniqueProviders.size / 4; // 4 providers max (claude, gemini, gpt4, perplexity)
  const diversityScore = providerDiversity * 20;

  // 4. Domain signals (0-10 points)
  const domainScore = getDomainSignalScore(normalizedDomain);

  const totalScore = Math.round(freqScore + positionScore + diversityScore + domainScore);

  return {
    citationFrequency: Math.round(freqScore),
    averagePosition: Math.round(positionScore),
    providerDiversity: Math.round(diversityScore),
    domainSignals: domainScore,
    totalScore,
  };
}

/**
 * Get domain signal score based on TLD and known authority domains
 * @param domain - Domain to score
 * @returns Score (0-10)
 */
function getDomainSignalScore(domain: string): number {
  const lower = domain.toLowerCase();

  // Government/education domains
  if (lower.endsWith('.gov') || lower.endsWith('.edu')) return 10;

  // Non-profit
  if (lower.endsWith('.org')) return 7;

  // Known authority domains
  const authorityDomains = [
    'wikipedia.org',
    'github.com',
    'stackoverflow.com',
    'reddit.com',
    'medium.com',
    'youtube.com',
    'linkedin.com',
    'twitter.com',
    'x.com',
  ];
  if (authorityDomains.some((auth) => lower.includes(auth))) return 8;

  // Subdomain signals (blog, docs, etc. often indicate content-focused sites)
  if (lower.includes('blog.') || lower.includes('docs.') || lower.includes('help.')) return 5;

  return 0;
}

