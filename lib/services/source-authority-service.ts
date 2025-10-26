/**
 * Source Authority Service
 *
 * Enriches citation sources with domain authority metrics from Moz and Ahrefs
 * Caches results in database to minimize API costs
 */

import { createClient } from '@supabase/supabase-js';
import { fetchMozMetrics, batchFetchMozMetrics, isMozConfigured } from '@/lib/api/moz-client';
import { fetchAhrefsMetrics, batchFetchAhrefsMetrics, isAhrefsConfigured } from '@/lib/api/ahrefs-client';
import type {
  DomainCitation,
  SourceEnrichmentInput,
  SourceEnrichmentResult,
  AuthorityTier,
  DomainMetadata,
} from '@/types/citation-source';

/**
 * Cache expiry in days (default: 30 days)
 * Authority metrics don't change frequently, so 30-day cache is reasonable
 */
const CACHE_EXPIRY_DAYS = 30;

/**
 * API cost estimates (USD per request)
 */
const MOZ_COST_PER_REQUEST = 0.01; // Estimated
const AHREFS_COST_PER_REQUEST = 0.02; // Estimated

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
 * Calculate trust score from DA, DR, and spam score
 * Formula: DA * 0.4 + DR * 0.4 + (100 - spam) * 0.2
 */
function calculateTrustScore(
  domainAuthority: number | null,
  domainRating: number | null,
  spamScore: number | null
): number | null {
  if (domainAuthority === null || domainRating === null || spamScore === null) {
    return null;
  }

  const trustScore = Math.round(
    domainAuthority * 0.4 + domainRating * 0.4 + (100 - spamScore) * 0.2
  );

  return Math.max(0, Math.min(100, trustScore));
}

/**
 * Classify authority tier based on trust score
 */
export function classifyAuthorityTier(trustScore: number | null): AuthorityTier {
  if (trustScore === null) return 'unknown';
  if (trustScore >= 80) return 'elite';
  if (trustScore >= 60) return 'high';
  if (trustScore >= 40) return 'medium';
  return 'low';
}

/**
 * Check if cached data is still valid
 */
function isCacheValid(lastUpdated: Date): boolean {
  const now = new Date();
  const diffMs = now.getTime() - lastUpdated.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays < CACHE_EXPIRY_DAYS;
}

/**
 * Get cached domain citations from database
 */
async function getCachedDomainCitations(
  organizationId: string,
  domains: string[]
): Promise<Map<string, DomainCitation>> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const normalizedDomains = domains.map(normalizeDomain);

  const { data, error } = await supabase
    .from('domain_citations')
    .select('*')
    .eq('organization_id', organizationId)
    .in('domain', normalizedDomains);

  if (error) {
    console.error('Error fetching cached domain citations:', error);
    return new Map();
  }

  const cachedMap = new Map<string, DomainCitation>();

  if (data) {
    for (const row of data) {
      const lastUpdated = new Date(row.last_updated);
      if (isCacheValid(lastUpdated)) {
        cachedMap.set(row.domain, {
          id: row.id,
          organizationId: row.organization_id,
          domain: row.domain,
          domainAuthority: row.domain_authority,
          domainRating: row.domain_rating,
          trustScore: row.trust_score,
          industryRelevance: row.industry_relevance,
          spamScore: row.spam_score,
          totalCitations: row.total_citations,
          metadata: row.metadata || {},
          lastUpdated: new Date(row.last_updated),
          createdAt: new Date(row.created_at),
          updatedAt: new Date(row.updated_at),
        });
      }
    }
  }

  return cachedMap;
}

/**
 * Save domain citations to database
 */
async function saveDomainCitations(
  organizationId: string,
  citations: DomainCitation[]
): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const rows = citations.map((c) => ({
    organization_id: organizationId,
    domain: c.domain,
    domain_authority: c.domainAuthority,
    domain_rating: c.domainRating,
    trust_score: c.trustScore,
    spam_score: c.spamScore,
    industry_relevance: c.industryRelevance,
    total_citations: c.totalCitations,
    metadata: c.metadata,
    last_updated: new Date().toISOString(),
  }));

  const { error } = await supabase.from('domain_citations').upsert(rows, {
    onConflict: 'organization_id,domain',
  });

  if (error) {
    console.error('Error saving domain citations:', error);
    throw new Error(`Failed to save domain citations: ${error.message}`);
  }
}

/**
 * Enrich domains with authority metrics from Moz and Ahrefs
 */
export async function enrichDomainAuthority(
  input: SourceEnrichmentInput
): Promise<SourceEnrichmentResult> {
  const { organizationId, domains, forceRefresh = false } = input;

  const normalizedDomains = domains.map(normalizeDomain);
  const uniqueDomains = [...new Set(normalizedDomains)];

  let cacheHits = 0;
  let apiCalls = 0;
  const enrichedDomains: DomainCitation[] = [];
  const errors: { domain: string; error: string }[] = [];

  // Step 1: Check cache (unless force refresh)
  let cachedMap = new Map<string, DomainCitation>();
  if (!forceRefresh) {
    cachedMap = await getCachedDomainCitations(organizationId, uniqueDomains);
    cacheHits = cachedMap.size;
  }

  // Step 2: Identify domains that need API enrichment
  const domainsToEnrich = uniqueDomains.filter((d) => !cachedMap.has(d));

  // Step 3: Fetch from APIs (only if configured)
  const mozConfigured = isMozConfigured();
  const ahrefsConfigured = isAhrefsConfigured();

  if (domainsToEnrich.length > 0 && (mozConfigured || ahrefsConfigured)) {
    try {
      // Batch fetch Moz metrics
      let mozMetricsMap = new Map<string, any>();
      if (mozConfigured) {
        const mozMetrics = await batchFetchMozMetrics(domainsToEnrich);
        apiCalls += domainsToEnrich.length;
        mozMetricsMap = new Map(mozMetrics.map((m) => [m.domain, m]));
      }

      // Batch fetch Ahrefs metrics
      let ahrefsMetricsMap = new Map<string, any>();
      if (ahrefsConfigured) {
        const ahrefsMetrics = await batchFetchAhrefsMetrics(domainsToEnrich);
        apiCalls += domainsToEnrich.length;
        ahrefsMetricsMap = new Map(ahrefsMetrics.map((m) => [m.domain, m]));
      }

      // Combine metrics for each domain
      for (const domain of domainsToEnrich) {
        const mozData = mozMetricsMap.get(domain);
        const ahrefsData = ahrefsMetricsMap.get(domain);

        const domainAuthority = mozData?.domainAuthority ?? null;
        const domainRating = ahrefsData?.domainRating ?? null;
        const spamScore = mozData?.spamScore ?? null;

        const trustScore = calculateTrustScore(domainAuthority, domainRating, spamScore);

        const metadata: DomainMetadata = {
          ...(mozData && {
            mozRank: mozData.mozRank,
            externalBacklinks: mozData.externalBacklinks,
            linkingRootDomains: mozData.linkingRootDomains,
          }),
          ...(ahrefsData && {
            ahrefsRank: ahrefsData.ahrefsRank,
            organicTraffic: ahrefsData.organicTraffic,
            organicKeywords: ahrefsData.organicKeywords,
            referringDomains: ahrefsData.referringDomains,
            doFollowBacklinks: ahrefsData.doFollowBacklinks,
          }),
        };

        const citation: DomainCitation = {
          id: '', // Will be set by database
          organizationId,
          domain,
          domainAuthority,
          domainRating,
          trustScore,
          industryRelevance: null, // Can be enriched later via NLP or manual tagging
          spamScore,
          totalCitations: 0, // Will be updated separately
          metadata,
          lastUpdated: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        enrichedDomains.push(citation);
      }

      // Step 4: Save to cache
      if (enrichedDomains.length > 0) {
        await saveDomainCitations(organizationId, enrichedDomains);
      }
    } catch (error) {
      console.error('Error enriching domains:', error);
      errors.push({
        domain: 'batch',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  } else if (domainsToEnrich.length > 0) {
    // No APIs configured, return placeholder data
    for (const domain of domainsToEnrich) {
      errors.push({
        domain,
        error: 'No authority APIs configured (Moz or Ahrefs)',
      });
    }
  }

  // Step 5: Combine cached + newly enriched
  const allEnriched = [...cachedMap.values(), ...enrichedDomains];

  // Step 6: Calculate total cost
  const totalCost = apiCalls * (MOZ_COST_PER_REQUEST + AHREFS_COST_PER_REQUEST);

  return {
    enrichedDomains: allEnriched,
    cacheHits,
    apiCalls,
    errors,
    totalCost,
  };
}

/**
 * Get domain citation by domain
 */
export async function getDomainCitation(
  organizationId: string,
  domain: string
): Promise<DomainCitation | null> {
  const normalizedDomain = normalizeDomain(domain);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const { data, error } = await supabase
    .from('domain_citations')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('domain', normalizedDomain)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    organizationId: data.organization_id,
    domain: data.domain,
    domainAuthority: data.domain_authority,
    domainRating: data.domain_rating,
    trustScore: data.trust_score,
    industryRelevance: data.industry_relevance,
    spamScore: data.spam_score,
    totalCitations: data.total_citations,
    metadata: data.metadata || {},
    lastUpdated: new Date(data.last_updated),
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

/**
 * Update total citations count for a domain
 */
export async function updateDomainCitationCount(
  organizationId: string,
  domain: string,
  totalCitations: number
): Promise<void> {
  const normalizedDomain = normalizeDomain(domain);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const { error } = await supabase
    .from('domain_citations')
    .update({ total_citations: totalCitations })
    .eq('organization_id', organizationId)
    .eq('domain', normalizedDomain);

  if (error) {
    console.error('Error updating domain citation count:', error);
  }
}
