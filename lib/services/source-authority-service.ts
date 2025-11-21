/**
 * Source Authority Service
 *
 * Enriches citation sources with domain authority metrics from Moz and Ahrefs
 * Caches results in database to minimize API costs
 */

import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { batchFetchMozMetrics, isMozConfigured } from '@/lib/api/moz-client';
import { batchFetchAhrefsMetrics, isAhrefsConfigured } from '@/lib/api/ahrefs-client';
import { calculateInternalAuthorityScore } from './internal-authority-service';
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
 * Default budget limits per organization (USD per month)
 */
const DEFAULT_MONTHLY_BUDGET = 100; // $100/month default

/**
 * Track API usage and costs per organization
 */
interface APIUsage {
  organizationId: string;
  month: string; // YYYY-MM format
  mozCalls: number;
  ahrefsCalls: number;
  totalCost: number;
  lastUpdated: Date;
}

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

  // Step 3: Check budget limits before making API calls
  const monthlyBudget = await getMonthlyBudget(organizationId);
  const currentUsage = await getCurrentMonthUsage(organizationId);
  const remainingBudget = monthlyBudget - currentUsage.totalCost;

  // Step 4: Fetch from APIs (only if configured and within budget)
  const mozConfigured = isMozConfigured();
  const ahrefsConfigured = isAhrefsConfigured();

  // Only use paid APIs if we have budget remaining
  const usePaidAPIs = remainingBudget > 0 && (mozConfigured || ahrefsConfigured);

  if (domainsToEnrich.length > 0 && usePaidAPIs) {
    try {
      // Calculate estimated cost before making calls
      const estimatedCost =
        (mozConfigured ? domainsToEnrich.length * MOZ_COST_PER_REQUEST : 0) +
        (ahrefsConfigured ? domainsToEnrich.length * AHREFS_COST_PER_REQUEST : 0);

      // Limit API calls if we're approaching budget
      let domainsToFetch = domainsToEnrich;
      if (estimatedCost > remainingBudget) {
        // Limit to what we can afford
        const maxDomains = Math.floor(
          remainingBudget / (MOZ_COST_PER_REQUEST + AHREFS_COST_PER_REQUEST)
        );
        domainsToFetch = domainsToEnrich.slice(0, Math.max(0, maxDomains));
        console.warn(
          `[Source Authority] Budget limit: fetching ${domainsToFetch.length} of ${domainsToEnrich.length} domains`
        );
      }

      // Batch fetch Moz metrics
      let mozMetricsMap = new Map<string, any>();
      if (mozConfigured && domainsToFetch.length > 0) {
        const mozMetrics = await batchFetchMozMetrics(domainsToFetch);
        apiCalls += domainsToFetch.length;
        mozMetricsMap = new Map(mozMetrics.map((m) => [m.domain, m]));
      }

      // Batch fetch Ahrefs metrics
      let ahrefsMetricsMap = new Map<string, any>();
      if (ahrefsConfigured && domainsToFetch.length > 0) {
        const ahrefsMetrics = await batchFetchAhrefsMetrics(domainsToFetch);
        apiCalls += domainsToFetch.length;
        ahrefsMetricsMap = new Map(ahrefsMetrics.map((m) => [m.domain, m]));
      }

      // Track API usage
      if (apiCalls > 0) {
        await trackAPIUsage(organizationId, {
          mozCalls: mozConfigured ? domainsToFetch.length : 0,
          ahrefsCalls: ahrefsConfigured ? domainsToFetch.length : 0,
          cost: apiCalls * (MOZ_COST_PER_REQUEST + AHREFS_COST_PER_REQUEST),
        });
      }

      // Combine metrics for each domain (only for domains we fetched)
      for (const domain of domainsToFetch) {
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
    // No APIs configured, use internal authority scoring as fallback
    console.log('[Source Authority] No APIs configured, using internal authority scoring');
    for (const domain of domainsToEnrich) {
      try {
        const internalScore = await calculateInternalAuthorityScore(
          domain,
          organizationId
        );
        const citation: DomainCitation = {
          id: '', // Will be set by database
          organizationId,
          domain,
          domainAuthority: null, // No Moz DA
          domainRating: null, // No Ahrefs DR
          trustScore: internalScore.totalScore, // Use internal score as trust score
          industryRelevance: null,
          spamScore: null,
          totalCitations: 0,
          metadata: {
            internalAuthorityScore: internalScore.totalScore,
            internalScoreComponents: {
              citationFrequency: internalScore.citationFrequency,
              averagePosition: internalScore.averagePosition,
              providerDiversity: internalScore.providerDiversity,
              domainSignals: internalScore.domainSignals,
            },
            source: 'internal',
          },
          lastUpdated: new Date(),
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        enrichedDomains.push(citation);
      } catch (error) {
        console.error(`[Source Authority] Error calculating internal score for ${domain}:`, error);
        errors.push({
          domain,
          error: error instanceof Error ? error.message : 'Failed to calculate internal authority score',
        });
      }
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

/**
 * Get monthly budget for an organization
 */
async function getMonthlyBudget(organizationId: string): Promise<number> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  // Check organization settings for custom budget
  const { data } = await supabase
    .from('organizations')
    .select('metadata')
    .eq('id', organizationId)
    .single();

  if (data?.metadata) {
    const metadata = data.metadata as Record<string, any>;
    if (typeof metadata.apiMonthlyBudget === 'number') {
      return metadata.apiMonthlyBudget;
    }
  }

  return DEFAULT_MONTHLY_BUDGET;
}

/**
 * Get current month's API usage
 */
async function getCurrentMonthUsage(organizationId: string): Promise<APIUsage> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Check if usage table exists, if not return zero usage
  // In production, this would be stored in a dedicated api_usage table
  // For now, we'll use organization metadata as a simple cache
  const { data } = await supabase
    .from('organizations')
    .select('metadata')
    .eq('id', organizationId)
    .single();

  if (data?.metadata) {
    const metadata = data.metadata as Record<string, any>;
    const usage = metadata.apiUsage as APIUsage | undefined;
    if (usage && usage.month === month) {
      return usage;
    }
  }

  return {
    organizationId,
    month,
    mozCalls: 0,
    ahrefsCalls: 0,
    totalCost: 0,
    lastUpdated: new Date(),
  };
}

/**
 * Track API usage for an organization
 */
async function trackAPIUsage(
  organizationId: string,
  usage: { mozCalls: number; ahrefsCalls: number; cost: number }
): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  const currentUsage = await getCurrentMonthUsage(organizationId);
  const updatedUsage: APIUsage = {
    ...currentUsage,
    mozCalls: currentUsage.mozCalls + usage.mozCalls,
    ahrefsCalls: currentUsage.ahrefsCalls + usage.ahrefsCalls,
    totalCost: currentUsage.totalCost + usage.cost,
    lastUpdated: new Date(),
  };

  // Store in organization metadata (simple approach)
  // In production, use a dedicated api_usage table
  const { data: org } = await supabase
    .from('organizations')
    .select('metadata')
    .eq('id', organizationId)
    .single();

  const metadata = (org?.metadata || {}) as Record<string, any>;
  metadata.apiUsage = updatedUsage;

  await supabase
    .from('organizations')
    .update({ metadata })
    .eq('id', organizationId);

  console.log(`[Source Authority] Tracked API usage: ${usage.cost.toFixed(4)} USD`);
}
