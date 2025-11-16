/**
 * Server actions for analytics dashboard
 * Provides data fetching for citation analytics and visualizations
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { LLM_PROVIDERS } from '@/lib/constants';
import {
  computeAnalyticsPeriodRange,
  resolveAnalyticsPeriod,
  type AnalyticsPeriodKey,
} from '@/lib/analytics/periods';
import {
  calculateCitationQuality,
  calculateBulkCitationQuality,
  type CitationQualityScore,
} from '@/lib/services/citation-quality-service';

// Type definitions for analytics data
export interface ComparisonMetric {
  current: number;
  previous?: number | null;
  delta?: number;
  deltaPercent?: number | null;
}

export interface DashboardSummary {
  totalCitations: ComparisonMetric;
  totalQueries: ComparisonMetric;
  avgCostPerQuery: ComparisonMetric;
  activeProviders: ComparisonMetric;
  topDomain: string;
  topDomainCitations: ComparisonMetric;
  lastQueryTime: string | null;
  period: {
    key: AnalyticsPeriodKey;
    label: string;
    start: string;
    end: string;
    previousStart?: string;
    previousEnd?: string;
    compare: boolean;
  };
}

export interface DomainChartData {
  domain: string;
  citationCount: number;
  percentage: number;
  providers: LLMProvider[];
}

export interface ProviderMetrics {
  provider: LLMProvider;
  citationsPerQuery: number;
  costPerCitation: number;
  avgLatency: number;
  uniqueDomains: number;
  totalCitations: number;
  totalCost: number;
}

export interface CitationTrendData {
  date: string;
  claude: number;
  gemini: number;
  gpt4: number;
  perplexity: number;
}

export interface DomainDetail {
  domain: string;
  totalCitations: number;
  avgPosition: number;
  firstSeen: string;
  lastSeen: string;
  providers: LLMProvider[];
  citationRate: number; // Percentage of queries that cite this domain
}

export interface CitationContext {
  id: string;
  queryText: string;
  provider: LLMProvider;
  position: number;
  createdAt: string;
  snippet: string;
  url: string;
  sourceType?: 'consumer' | 'commercial' | 'academic' | 'marketplace' | 'media' | 'reference' | 'unknown';
}

/**
 * Get dashboard summary statistics
 */
function roundTo(value: number, precision: number): number {
  const factor = Math.pow(10, precision);
  return Math.round(value * factor) / factor;
}

function createComparison(
  currentValue: number | null | undefined,
  previousValue?: number | null,
  precision?: number
): ComparisonMetric {
  const current = precision !== undefined
    ? roundTo(Number(currentValue ?? 0), precision)
    : Number(currentValue ?? 0);

  if (previousValue === undefined || previousValue === null) {
    return { current };
  }

  const previous = precision !== undefined
    ? roundTo(Number(previousValue ?? 0), precision)
    : Number(previousValue ?? 0);
  const delta = current - previous;
  let deltaPercent: number | null = null;

  if (previous !== 0) {
    deltaPercent = roundTo((delta / previous) * 100, 1);
  } else if (current === 0) {
    deltaPercent = 0;
  }

  return {
    current,
    previous,
    delta,
    deltaPercent,
  };
}

export async function getDashboardSummary(options?: {
  periodKey?: AnalyticsPeriodKey;
  compare?: boolean;
  brandId?: string | null; // Brand filter for multi-brand support
}): Promise<{
  success: boolean;
  data?: DashboardSummary;
  error?: string;
}> {
  try {
    // Verify authentication and get org context
    const orgContext = await getUserOrgContext();
    
    // Use cached version with 2 minute TTL (analytics data changes more frequently)
    const { unstable_cache } = await import('next/cache');
    const periodKey = options?.periodKey || '30d';
    const compare = options?.compare ?? true;
    const brandId = options?.brandId || null;
    const cacheKey = `dashboard-summary-${periodKey}-${compare}-${brandId || 'all'}-${orgContext.orgId}`;
    
    const getCachedDashboardSummary = unstable_cache(
      async (periodKeyParam: AnalyticsPeriodKey, compareParam: boolean, brandIdParam: string | null, orgId: string) => {
        try {
          const supabase = await createClient();

          const periodOption = resolveAnalyticsPeriod(periodKeyParam);
          const periodRange = computeAnalyticsPeriodRange(periodOption.key);
          const compare = compareParam;
          const brandId = brandIdParam;

          const currentStartIso = periodRange.start.toISOString();
          const currentEndIso = periodRange.end.toISOString();

          const periodMeta: DashboardSummary['period'] = {
            key: periodOption.key,
            label: periodOption.label,
            start: currentStartIso,
            end: currentEndIso,
            compare,
          };

          let previousStartIso: string | undefined;
          let previousEndIso: string | undefined;

          if (compare) {
            previousStartIso = periodRange.previousStart.toISOString();
            previousEndIso = periodRange.previousEnd.toISOString();
            periodMeta.previousStart = previousStartIso;
            periodMeta.previousEnd = previousEndIso;
          }

          // Get total citations for current period (with optional brand filter)
          let currentCitationsQuery = supabase
            .from('citations')
            .select('*, llm_responses!inner(query_id, llm_queries!inner(brand_id))', { count: 'exact', head: true })
            .gte('created_at', currentStartIso)
            .lte('created_at', currentEndIso);

          if (brandId) {
            currentCitationsQuery = currentCitationsQuery.eq('llm_responses.llm_queries.brand_id', brandId);
          }

          const { count: currentCitations } = await currentCitationsQuery;

          let previousCitations: number | null = null;
          if (compare && previousStartIso && previousEndIso) {
            let previousCitationsQuery = supabase
              .from('citations')
              .select('*, llm_responses!inner(query_id, llm_queries!inner(brand_id))', { count: 'exact', head: true })
              .gte('created_at', previousStartIso)
              .lt('created_at', currentStartIso);

            if (brandId) {
              previousCitationsQuery = previousCitationsQuery.eq('llm_responses.llm_queries.brand_id', brandId);
            }

            const { count } = await previousCitationsQuery;
            previousCitations = count ?? 0;
          }

          // Get total queries (with optional brand filter)
          let currentQueriesQuery = supabase
            .from('llm_queries')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', currentStartIso)
            .lte('created_at', currentEndIso);

          if (brandId) {
            currentQueriesQuery = currentQueriesQuery.eq('brand_id', brandId);
          }

          const { count: currentQueries } = await currentQueriesQuery;

          let previousQueries: number | null = null;
          if (compare && previousStartIso && previousEndIso) {
            let previousQueriesQuery = supabase
              .from('llm_queries')
              .select('*', { count: 'exact', head: true })
              .gte('created_at', previousStartIso)
              .lt('created_at', currentStartIso);

            if (brandId) {
              previousQueriesQuery = previousQueriesQuery.eq('brand_id', brandId);
            }

            const { count } = await previousQueriesQuery;
            previousQueries = count ?? 0;
          }

          // Get total cost and avg cost per query
          const { data: currentCostData } = await supabase
            .from('llm_responses')
            .select('cost')
            .gte('created_at', currentStartIso)
            .lte('created_at', currentEndIso);

          const currentCostTotal = currentCostData?.reduce((sum, r) => sum + Number(r.cost), 0) || 0;
          const currentAvgCostPerQuery = currentQueries && currentQueries > 0
            ? currentCostTotal / currentQueries
            : 0;

          let previousAvgCostPerQuery = 0;
          if (compare && previousStartIso && previousEndIso) {
            const { data: previousCostData } = await supabase
              .from('llm_responses')
              .select('cost')
              .gte('created_at', previousStartIso)
              .lt('created_at', currentStartIso);

            const previousCostTotal = previousCostData?.reduce((sum, r) => sum + Number(r.cost), 0) || 0;
            previousAvgCostPerQuery = previousQueries && previousQueries > 0
              ? previousCostTotal / previousQueries
              : 0;
          }

          // Get top domain (optimized: fetch all domains and aggregate in-memory)
          const { data: topDomainData } = await supabase
            .from('citations')
            .select('domain')
            .gte('created_at', currentStartIso)
            .lte('created_at', currentEndIso);

          // Count citations per domain
          const domainCounts = (topDomainData || []).reduce((acc, { domain }) => {
            acc[domain] = (acc[domain] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);

          const topDomainEntry = Object.entries(domainCounts).sort((a, b) => b[1] - a[1])[0];
          const topDomain = topDomainEntry?.[0] || 'N/A';
          const topDomainCitations = topDomainEntry?.[1] || 0;

          let previousTopDomainCitations: number | null = null;
          if (compare && topDomain !== 'N/A' && previousStartIso && previousEndIso) {
            const { count } = await supabase
              .from('citations')
              .select('*', { count: 'exact', head: true })
              .eq('domain', topDomain)
              .gte('created_at', previousStartIso)
              .lt('created_at', currentStartIso);
            previousTopDomainCitations = count ?? 0;
          }

          // Get last query time
          const { data: lastQuery } = await supabase
            .from('llm_queries')
            .select('created_at')
            .gte('created_at', currentStartIso)
            .lte('created_at', currentEndIso)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

          // Active providers for current period
          const { data: currentProviders } = await supabase
            .from('llm_responses')
            .select('provider')
            .gte('created_at', currentStartIso)
            .lte('created_at', currentEndIso);

          const currentActiveProviders = new Set(
            (currentProviders || []).map((entry) => entry.provider as LLMProvider)
          ).size;

          let previousActiveProviders: number | null = null;
          if (compare && previousStartIso && previousEndIso) {
            const { data: previousProviders } = await supabase
              .from('llm_responses')
              .select('provider')
              .gte('created_at', previousStartIso)
              .lt('created_at', currentStartIso);

            previousActiveProviders = new Set(
              (previousProviders || []).map((entry) => entry.provider as LLMProvider)
            ).size;
          }

          const summaryData: DashboardSummary = {
            totalCitations: createComparison(currentCitations || 0, previousCitations ?? undefined),
            totalQueries: createComparison(currentQueries || 0, previousQueries ?? undefined),
            avgCostPerQuery: createComparison(
              currentAvgCostPerQuery,
              compare ? previousAvgCostPerQuery : undefined,
              4
            ),
            activeProviders: createComparison(currentActiveProviders, previousActiveProviders ?? undefined),
            topDomain,
            topDomainCitations: createComparison(topDomainCitations, previousTopDomainCitations ?? undefined),
            lastQueryTime: lastQuery?.created_at || null,
            period: periodMeta,
          };

          return { success: true, data: summaryData };
        } catch (error) {
          console.error('Cached dashboard summary error:', error);
          return {
            success: false,
            error: 'Failed to load dashboard summary',
          };
        }
      },
      [cacheKey],
      {
        revalidate: 120, // 2 minutes
        tags: [`dashboard-summary-org-${orgContext.orgId}`],
      }
    );

    const result = await getCachedDashboardSummary(periodKey as AnalyticsPeriodKey, compare, brandId, orgContext.orgId);
    
    // If cached function returned an error, return it
    if (!result.success) {
      return result;
    }
    
    return result;
  } catch (error) {
    console.error('Dashboard summary error:', error);
    return {
      success: false,
      error: 'Failed to load dashboard summary',
    };
  }
}

/**
 * Get top domains by citation count
 */
export async function getTopDomains(options?: {
  limit?: number;
  periodKey?: AnalyticsPeriodKey;
}): Promise<{
  success: boolean;
  data?: DomainChartData[];
  error?: string;
}> {
  try {
    const limit = options?.limit ?? 20;
    const periodOption = resolveAnalyticsPeriod(options?.periodKey);
    const periodRange = computeAnalyticsPeriodRange(periodOption.key);
    const currentStartIso = periodRange.start.toISOString();
    const currentEndIso = periodRange.end.toISOString();

    const supabase = await createClient();

    // Get all citations with provider info via join
    const { data: citations } = await supabase
      .from('citations')
      .select('domain, response_id, llm_responses!inner(provider)')
      .gte('created_at', currentStartIso)
      .lte('created_at', currentEndIso)
      .limit(10000);

    if (!citations) {
      return { success: true, data: [] };
    }

    // Group by domain and count citations + collect unique providers
    const domainMap = new Map<string, { count: number; providers: Set<LLMProvider> }>();

    citations.forEach((citation) => {
      const domain = citation.domain;
      const provider = (citation.llm_responses as unknown as { provider: LLMProvider }).provider;

      if (!domainMap.has(domain)) {
        domainMap.set(domain, { count: 0, providers: new Set() });
      }

      const domainData = domainMap.get(domain)!;
      domainData.count++;
      domainData.providers.add(provider);
    });

    // Calculate total citations for percentage
    const totalCitations = citations.length;

    // Convert to array and sort by count
    const domainData: DomainChartData[] = Array.from(domainMap.entries())
      .map(([domain, data]) => ({
        domain,
        citationCount: data.count,
        percentage: totalCitations > 0 ? (data.count / totalCitations) * 100 : 0,
        providers: Array.from(data.providers),
      }))
      .sort((a, b) => b.citationCount - a.citationCount)
      .slice(0, limit);

    return { success: true, data: domainData };
  } catch (error) {
    console.error('Top domains error:', error);
    return {
      success: false,
      error: 'Failed to load top domains',
    };
  }
}

/**
 * Get provider performance metrics
 */
export async function getProviderMetrics(options?: {
  periodKey?: AnalyticsPeriodKey;
  brandId?: string | null; // Brand filter for multi-brand support
}): Promise<{
  success: boolean;
  data?: ProviderMetrics[];
  error?: string;
}> {
  try {
    const periodOption = resolveAnalyticsPeriod(options?.periodKey);
    const periodRange = computeAnalyticsPeriodRange(periodOption.key);
    const currentStartIso = periodRange.start.toISOString();
    const currentEndIso = periodRange.end.toISOString();
    const brandId = options?.brandId;

    const supabase = await createClient();

    // Single query with join to get all data at once (fixes N+1 problem)
    // Include llm_queries join for brand filtering
    let responsesQuery = supabase
      .from('llm_responses')
      .select('id, query_id, provider, cost, latency_ms, llm_queries!inner(brand_id)')
      .gte('created_at', currentStartIso)
      .lte('created_at', currentEndIso);

    // Apply brand filter if provided
    if (brandId) {
      responsesQuery = responsesQuery.eq('llm_queries.brand_id', brandId);
    }

    const { data: responses, error } = await responsesQuery;

    if (error) throw error;
    if (!responses || responses.length === 0) {
      return { success: true, data: [] };
    }

    // Get all citations in a single query with brand filter
    let citationsQuery = supabase
      .from('citations')
      .select('domain, response_id, llm_responses!inner(query_id, llm_queries!inner(brand_id))')
      .gte('created_at', currentStartIso)
      .lte('created_at', currentEndIso);

    // Apply brand filter to citations if provided
    if (brandId) {
      citationsQuery = citationsQuery.eq('llm_responses.llm_queries.brand_id', brandId);
    }

    const { data: allCitations } = await citationsQuery;

    // Create a map of response_id -> citations for quick lookup
    const citationsByResponse = new Map<string, Array<{ domain: string }>>();
    (allCitations || []).forEach((citation) => {
      if (!citationsByResponse.has(citation.response_id)) {
        citationsByResponse.set(citation.response_id, []);
      }
      citationsByResponse.get(citation.response_id)!.push({ domain: citation.domain });
    });

    // Group and aggregate in-memory
    const providers = LLM_PROVIDERS;
    const metricsData: ProviderMetrics[] = [];

    for (const provider of providers) {
      const providerResponses = responses.filter((r) => r.provider === provider);

      if (providerResponses.length === 0) {
        metricsData.push({
          provider,
          citationsPerQuery: 0,
          costPerCitation: 0,
          avgLatency: 0,
          uniqueDomains: 0,
          totalCitations: 0,
          totalCost: 0,
        });
        continue;
      }

      // Collect citations for this provider's responses
      const providerCitations = providerResponses.flatMap(
        (r) => citationsByResponse.get(r.id) || []
      );

      const totalCitations = providerCitations.length;
      const uniqueDomains = new Set(providerCitations.map((c) => c.domain)).size;
      const totalCost = providerResponses.reduce((sum, r) => sum + Number(r.cost), 0);
      const avgLatency =
        providerResponses.reduce((sum, r) => sum + r.latency_ms, 0) /
        providerResponses.length;
      const uniqueQueries = new Set(providerResponses.map((r) => r.query_id)).size;

      metricsData.push({
        provider,
        citationsPerQuery: uniqueQueries > 0 ? totalCitations / uniqueQueries : 0,
        costPerCitation: totalCitations > 0 ? totalCost / totalCitations : 0,
        avgLatency: Math.round(avgLatency),
        uniqueDomains,
        totalCitations,
        totalCost: Number(totalCost.toFixed(2)),
      });
    }

    return { success: true, data: metricsData };
  } catch (error) {
    console.error('Provider metrics error:', error);
    return {
      success: false,
      error: 'Failed to load provider metrics',
    };
  }
}

/**
 * Get citation trends over time
 */
export async function getCitationTrends(options?: {
  periodKey?: AnalyticsPeriodKey;
  days?: number;
}): Promise<{
  success: boolean;
  data?: CitationTrendData[];
  error?: string;
}> {
  try {
    const periodOption = resolveAnalyticsPeriod(options?.periodKey);
    const defaultRange = computeAnalyticsPeriodRange(periodOption.key);
    const days = options?.days ?? periodOption.days;

    const supabase = await createClient();

    // Get citations with provider info for the last N days
    const endDate = defaultRange.end;
    const startDate = new Date(endDate);
    startDate.setUTCDate(startDate.getUTCDate() - days);

    const { data: citations } = await supabase
      .from('citations')
      .select('created_at, llm_responses!inner(provider)')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString());

    if (!citations || citations.length === 0) {
      return { success: true, data: [] };
    }

    // Group by date and provider
    const dateProviderMap = new Map<string, Record<LLMProvider, number>>();

    citations.forEach((citation) => {
      const date = citation.created_at.split('T')[0];
      const provider = (citation.llm_responses as unknown as { provider: LLMProvider }).provider;

      if (!dateProviderMap.has(date)) {
        dateProviderMap.set(date, {
          claude: 0,
          gemini: 0,
          gpt4: 0,
          perplexity: 0,
        });
      }

      const counts = dateProviderMap.get(date)!;
      counts[provider]++;
    });

    // Create trend data for all days (including days with no data)
    const trendData: CitationTrendData[] = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];

      const counts = dateProviderMap.get(dateStr) || {
        claude: 0,
        gemini: 0,
        gpt4: 0,
        perplexity: 0,
      };

      trendData.push({
        date: dateStr,
        ...counts,
      });
    }

    return { success: true, data: trendData };
  } catch (error) {
    console.error('Citation trends error:', error);
    return {
      success: false,
      error: 'Failed to load citation trends',
    };
  }
}

/**
 * Get domain detail information
 * Results are cached for 5 minutes since domain data changes infrequently
 */
export async function getDomainDetail(
  domain: string
): Promise<{
  success: boolean;
  data?: DomainDetail;
  error?: string;
}> {
  try {
    // Use cached version with 5 minute TTL
    const { unstable_cache } = await import('next/cache');
    const { getUserOrgContext } = await import('@/lib/auth/get-user-org');
    const orgContext = await getUserOrgContext();
    
    const getCachedDomainDetail = unstable_cache(
      async (domain: string, orgId: string) => {
        const supabase = await createClient();

        // Get all citations for this domain with provider info
        const { data: citations } = await supabase
          .from('citations')
          .select('position, created_at, llm_responses!inner(provider, query_id)')
          .eq('domain', domain);

        if (!citations || citations.length === 0) {
          return {
            success: false,
            error: 'Domain not found',
          };
        }

        // Calculate metrics
        const totalCitations = citations.length;
        const avgPosition = citations.reduce((sum, c) => sum + c.position, 0) / totalCitations;

        const dates = citations.map((c) => new Date(c.created_at).getTime());
        const firstSeen = new Date(Math.min(...dates)).toISOString().split('T')[0];
        const lastSeen = new Date(Math.max(...dates)).toISOString().split('T')[0];

        const providers = Array.from(
          new Set(
            citations.map(
              (c) => (c.llm_responses as unknown as { provider: LLMProvider }).provider
            )
          )
        );

        // Get total query count to calculate citation rate
        const { count: totalQueries } = await supabase
          .from('llm_queries')
          .select('*', { count: 'exact', head: true });

        const citationRate = totalQueries && totalQueries > 0 ? (totalCitations / totalQueries) * 100 : 0;

        const domainDetail: DomainDetail = {
          domain,
          totalCitations,
          avgPosition: Number(avgPosition.toFixed(1)),
          firstSeen,
          lastSeen,
          providers,
          citationRate: Number(citationRate.toFixed(1)),
        };

        return { success: true, data: domainDetail };
      },
      [`domain-detail-${domain}-${orgContext.orgId}`],
      {
        revalidate: 300, // 5 minutes
        tags: [`domain-detail-org-${orgContext.orgId}`],
      }
    );

    return await getCachedDomainDetail(domain, orgContext.orgId);
  } catch (error) {
    console.error('Domain detail error:', error);
    return {
      success: false,
      error: 'Failed to load domain details',
    };
  }
}

/**
 * Get citation contexts for a domain (with pagination)
 */
export async function getDomainCitations(
  domain: string,
  page: number = 1,
  limit: number = 20
): Promise<{
  success: boolean;
  data?: CitationContext[];
  total?: number;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // Validate pagination parameters
    if (page < 1) page = 1;
    if (limit < 1) limit = 20;
    if (limit > 100) limit = 100; // Max 100 per page

    // Get total count for this domain
    const { count } = await supabase
      .from('citations')
      .select('*', { count: 'exact', head: true })
      .eq('domain', domain);

    // Get paginated citations for this domain with query and response info
    const offset = (page - 1) * limit;
    const { data: citations } = await supabase
      .from('citations')
      .select(
        'id, url, snippet, position, source_type, created_at, llm_responses!inner(provider, llm_queries!inner(query_text))'
      )
      .eq('domain', domain)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (!citations) {
      return { success: true, data: [], total: count || 0 };
    }

    const contextData: CitationContext[] = citations.map((citation) => {
      const response = citation.llm_responses as unknown as {
        provider: LLMProvider;
        llm_queries: { query_text: string };
      };

      return {
        id: citation.id,
        queryText: response.llm_queries.query_text,
        provider: response.provider,
        position: citation.position,
        createdAt: citation.created_at,
        snippet: citation.snippet || '',
        url: citation.url,
        sourceType: citation.source_type as CitationContext['sourceType'],
      };
    });

    return {
      success: true,
      data: contextData,
      total: count || 0,
    };
  } catch (error) {
    console.error('Domain citations error:', error);
    return {
      success: false,
      error: 'Failed to load domain citations',
    };
  }
}

/**
 * Get all queries with optional filtering and search
 */
export async function getQueries(options?: {
  search?: string;
  provider?: LLMProvider;
  page?: number;
  limit?: number;
  brandId?: string | null; // Brand filter for multi-brand support
}): Promise<{
  success: boolean;
  data?: QueryWithStats[];
  total?: number;
  error?: string;
}> {
  try {
    const supabase = await createClient();
    const page = options?.page || 1;
    const limit = options?.limit || 20;

    // Build base query
    let query = supabase
      .from('llm_queries')
      .select('*', { count: 'exact' });

    // Apply search filter
    if (options?.search) {
      query = query.ilike('query_text', `%${options.search}%`);
    }

    // Apply brand filter
    if (options?.brandId) {
      query = query.eq('brand_id', options.brandId);
    }

    // Get total count
    const { count } = await query;

    // Get paginated results
    const offset = (page - 1) * limit;
    let paginatedQuery = supabase
      .from('llm_queries')
      .select('*')
      .ilike('query_text', options?.search ? `%${options.search}%` : '%')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply brand filter to paginated query
    if (options?.brandId) {
      paginatedQuery = paginatedQuery.eq('brand_id', options.brandId);
    }

    const { data: queries } = await paginatedQuery;

    if (!queries) {
      return { success: true, data: [], total: count || 0 };
    }

    // Get responses and citations for each query
    const queryIds = queries.map(q => q.id);
    const { data: responses } = await supabase
      .from('llm_responses')
      .select('query_id, provider, cost, latency_ms')
      .in('query_id', queryIds);

    // Fetch citations with response and provider info for sample citations (P1-012)
    const { data: citations } = await supabase
      .from('citations')
      .select(
        'id, url, domain, title, snippet, verification_status, verified, verified_at, verification_error, response_id, llm_responses!inner(query_id, provider)'
      )
      .in('llm_responses.query_id', queryIds);

    // Aggregate stats per query
    const queriesWithStats: QueryWithStats[] = queries.map(query => {
      const queryResponses = (responses || []).filter(r => r.query_id === query.id);
      const queryCitations = (citations || []).filter(c => {
        const llmResponse = c.llm_responses as unknown as { query_id: string; provider: LLMProvider };
        return llmResponse.query_id === query.id;
      });

      // Get sample citations (first 3) for preview (P1-012: Citation Context)
      const sampleCitations = queryCitations.slice(0, 3).map(c => {
        const llmResponse = c.llm_responses as unknown as { provider: LLMProvider };
        const verificationStatus = (c.verification_status as
          | 'unverified'
          | 'valid'
          | 'invalid'
          | 'inaccessible'
          | 'error'
          | null) || 'unverified';

        return {
          id: c.id,
          url: c.url,
          domain: c.domain,
          title: c.title,
          snippet: c.snippet,
          provider: llmResponse.provider,
          verificationStatus,
          verified: Boolean(c.verified),
          verifiedAt: (c.verified_at as string | null) || null,
          verificationError: (c.verification_error as string | null) || null,
        };
      });

      const totalCost = queryResponses.reduce((sum, r) => sum + Number(r.cost), 0);
      const totalLatency = queryResponses.reduce((sum, r) => sum + Number(r.latency_ms || 0), 0);
      const responseCount = queryResponses.length;
      const avgCost = responseCount > 0 ? totalCost / responseCount : 0;
      const avgLatency = responseCount > 0 ? Math.round(totalLatency / responseCount) : 0;

      return {
        id: query.id,
        queryText: query.query_text,
        createdAt: query.created_at,
        providers: Array.from(new Set(queryResponses.map(r => r.provider as LLMProvider))),
        totalCitations: queryCitations.length,
        totalCost,
        avgCost,
        avgLatency,
        responseCount,
        sampleCitations: sampleCitations.length > 0 ? sampleCitations : undefined,
        personaId: query.persona_id,
        journeyStage: query.journey_stage,
        problemFocused: query.problem_focused,
        metadata: query.metadata || {},
        version: query.version,
        versionNotes: query.version_notes,
        isLatestVersion: query.is_latest_version,
      };
    });

    return {
      success: true,
      data: queriesWithStats,
      total: count || 0,
    };
  } catch (error) {
    console.error('Get queries error:', error);
    return {
      success: false,
      error: 'Failed to load queries',
    };
  }
}

export interface QueryWithStats {
  id: string;
  queryText: string;
  createdAt: string;
  providers: LLMProvider[];
  totalCitations: number;
  totalCost: number;
  avgCost: number;
  avgLatency: number;
  responseCount: number;
  sampleCitations?: Array<{
    id: string;
    url: string;
    domain: string;
    title: string | null;
    snippet: string | null;
    provider: LLMProvider;
    verificationStatus: 'unverified' | 'valid' | 'invalid' | 'inaccessible' | 'error';
    verified: boolean;
    verifiedAt: string | null;
    verificationError: string | null;
  }>;
  personaId?: string | null;
  journeyStage?: string | null;
  problemFocused?: boolean | null;
  metadata?: Record<string, unknown> | null;
  version?: number | null;
  versionNotes?: string | null;
  isLatestVersion?: boolean | null;
}

/**
 * Get full details for a specific query including all responses and citations
 */
export async function getQueryDetails(queryId: string): Promise<{
  success: boolean;
  data?: {
    id: string;
    queryText: string;
    createdAt: string;
    personaId: string | null;
    journeyStage: string | null;
    problemFocused: boolean | null;
    metadata: Record<string, unknown> | null;
    version?: number | null;
    versionNotes?: string | null;
    isLatestVersion?: boolean | null;
    parentQueryId?: string | null;
      responses: Array<{
        id: string;
        provider: LLMProvider;
        model: string;
        responseText: string;
        cost: number;
        tokensInput: number;
        tokensOutput: number;
        latencyMs: number;
        createdAt: string;
        status?: 'success' | 'failed' | 'partial';
        errorMessage?: string | null;
        errorCode?: string | null;
        errorDetails?: Record<string, unknown> | null;
        citations: Array<{
          id: string;
          url: string;
          domain: string;
          title: string | null;
          snippet: string | null;
          position: number;
          citationType: string | null;
        }>;
      }>;
    totalCost: number;
    totalCitations: number;
  };
  error?: string;
}> {
  try {
    await requireAuth();
    const supabase = await createClient();

    // Get query
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select('*')
      .eq('id', queryId)
      .single();

    if (queryError || !query) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Verify org access (queries are org-scoped)
    // Note: This assumes queries have org_id - adjust if needed

    // Get all responses for this query
    const { data: responses, error: responsesError } = await supabase
      .from('llm_responses')
      .select('*')
      .eq('query_id', queryId)
      .order('created_at', { ascending: true });

    if (responsesError) {
      return {
        success: false,
        error: responsesError.message,
      };
    }

    // Get all citations for these responses
    const responseIds = (responses || []).map((r: any) => r.id);
    let citations: any[] = [];
    if (responseIds.length > 0) {
      const { data: citationsData, error: citationsError } = await supabase
        .from('citations')
        .select('*')
        .in('response_id', responseIds)
        .order('position', { ascending: true });

      if (!citationsError && citationsData) {
        citations = citationsData;
      }
    }

    // Group citations by response and include error info (P1-013)
    const responsesWithCitations = (responses || []).map((response: any) => {
      const responseCitations = citations.filter(
        (c: any) => c.response_id === response.id
      );

      return {
        id: response.id,
        provider: response.provider as LLMProvider,
        model: response.model,
        responseText: response.response_text || '',
        cost: parseFloat(response.cost || 0),
        tokensInput: response.tokens_input || 0,
        tokensOutput: response.tokens_output || 0,
        latencyMs: response.latency_ms || 0,
        createdAt: response.created_at,
        status: response.status || 'success',
        errorMessage: response.error_message,
        errorCode: response.error_code,
        errorDetails: response.error_details,
        citations: responseCitations.map((c: any) => ({
          id: c.id,
          url: c.url,
          domain: c.domain,
          title: c.title,
          snippet: c.snippet,
          position: c.position,
          citationType: c.citation_type,
          verificationStatus: (c.verification_status as
            | 'unverified'
            | 'valid'
            | 'invalid'
            | 'inaccessible'
            | 'error'
            | null) || 'unverified',
          verified: Boolean(c.verified),
          verifiedAt: c.verified_at,
          verificationError: c.verification_error,
        })),
      };
    });

    const totalCost = responsesWithCitations.reduce((sum, r) => sum + r.cost, 0);
    const totalCitations = responsesWithCitations.reduce(
      (sum, r) => sum + r.citations.length,
      0
    );

    return {
      success: true,
      data: {
        id: query.id,
        queryText: query.query_text,
        createdAt: query.created_at,
      personaId: query.persona_id,
      journeyStage: query.journey_stage,
      problemFocused: query.problem_focused,
      metadata: query.metadata || {},
      version: query.version,
      versionNotes: query.version_notes,
      isLatestVersion: query.is_latest_version,
      parentQueryId: query.parent_query_id,
        responses: responsesWithCitations,
        totalCost,
        totalCitations,
      },
    };
  } catch (error) {
    console.error('Get query details error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load query details',
    };
  }
}

/**
 * Export query details in various formats
 */
export async function exportQueryDetails(
  queryId: string,
  format: 'csv' | 'json' | 'pdf'
): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
  try {
    await requireAuth();
    
    // Get query details
    const queryResult = await getQueryDetails(queryId);
    if (!queryResult.success || !queryResult.data) {
      return {
        success: false,
        error: queryResult.error || 'Failed to fetch query details',
      };
    }

    const query = queryResult.data;

    // Format data based on export format
    switch (format) {
      case 'csv':
        return exportQueryDetailsToCSV(query);
      case 'json':
        return exportQueryDetailsToJSON(query);
      case 'pdf':
        return {
          success: false,
          error: 'PDF export not yet implemented for query details',
        };
      default:
        return {
          success: false,
          error: 'Unsupported export format',
        };
    }
  } catch (error) {
    console.error('Export query details error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export query details',
    };
  }
}

/**
 * Export query details to CSV format
 */
function exportQueryDetailsToCSV(query: {
  id: string;
  queryText: string;
  createdAt: string;
  responses: Array<{
    id: string;
    provider: string;
    model: string;
    responseText: string;
    cost: number;
    tokensInput: number;
    tokensOutput: number;
    latencyMs: number;
    createdAt: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
      title: string | null;
      snippet: string | null;
      position: number;
      citationType: string | null;
    }>;
  }>;
  totalCost: number;
  totalCitations: number;
}): { success: boolean; data: string; filename: string } {
  // Create CSV rows - one row per response, with citations flattened
  const rows: string[] = [];
  
  // Header row
  rows.push('Query Text,Query Date,Provider,Model,Response Text,Cost,Tokens Input,Tokens Output,Latency (ms),Citation URL,Citation Domain,Citation Title,Citation Snippet,Citation Position,Citation Type');
  
  // Data rows - one row per citation (or one row per response if no citations)
  for (const response of query.responses) {
    if (response.citations.length === 0) {
      // No citations - one row for the response
      const row = [
        `"${query.queryText.replace(/"/g, '""')}"`,
        query.createdAt,
        response.provider,
        response.model,
        `"${response.responseText.replace(/"/g, '""').replace(/\n/g, ' ')}"`,
        response.cost.toString(),
        response.tokensInput.toString(),
        response.tokensOutput.toString(),
        response.latencyMs.toString(),
        '',
        '',
        '',
        '',
        '',
        '',
      ];
      rows.push(row.join(','));
    } else {
      // One row per citation
      for (const citation of response.citations) {
        const row = [
          `"${query.queryText.replace(/"/g, '""')}"`,
          query.createdAt,
          response.provider,
          response.model,
          `"${response.responseText.replace(/"/g, '""').replace(/\n/g, ' ').substring(0, 500)}"`,
          response.cost.toString(),
          response.tokensInput.toString(),
          response.tokensOutput.toString(),
          response.latencyMs.toString(),
          citation.url,
          citation.domain,
          citation.title ? `"${citation.title.replace(/"/g, '""')}"` : '',
          citation.snippet ? `"${citation.snippet.replace(/"/g, '""')}"` : '',
          citation.position.toString(),
          citation.citationType || '',
        ];
        rows.push(row.join(','));
      }
    }
  }
  
  const csv = rows.join('\n');
  const filename = `query-${query.id.substring(0, 8)}-${new Date().toISOString().split('T')[0]}.csv`;
  
  return {
    success: true,
    data: csv,
    filename,
  };
}

/**
 * Export query details to JSON format
 */
function exportQueryDetailsToJSON(query: {
  id: string;
  queryText: string;
  createdAt: string;
  responses: Array<{
    id: string;
    provider: string;
    model: string;
    responseText: string;
    cost: number;
    tokensInput: number;
    tokensOutput: number;
    latencyMs: number;
    createdAt: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
      title: string | null;
      snippet: string | null;
      position: number;
      citationType: string | null;
    }>;
  }>;
  totalCost: number;
  totalCitations: number;
}): { success: boolean; data: string; filename: string } {
  const exportData = {
    query: {
      id: query.id,
      text: query.queryText,
      createdAt: query.createdAt,
      totalCost: query.totalCost,
      totalCitations: query.totalCitations,
    },
    responses: query.responses.map((r) => ({
      id: r.id,
      provider: r.provider,
      model: r.model,
      responseText: r.responseText,
      cost: r.cost,
      tokensInput: r.tokensInput,
      tokensOutput: r.tokensOutput,
      latencyMs: r.latencyMs,
      createdAt: r.createdAt,
      citations: r.citations.map((c) => ({
        id: c.id,
        url: c.url,
        domain: c.domain,
        title: c.title,
        snippet: c.snippet,
        position: c.position,
        citationType: c.citationType,
      })),
    })),
    exportedAt: new Date().toISOString(),
  };
  
  const json = JSON.stringify(exportData, null, 2);
  const filename = `query-${query.id.substring(0, 8)}-${new Date().toISOString().split('T')[0]}.json`;
  
  return {
    success: true,
    data: json,
    filename,
  };
}

/**
 * Export multiple queries in batch
 */
export async function exportQueriesBatch(
  queryIds: string[],
  format: 'csv' | 'json' | 'pdf'
): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
  try {
    await requireAuth();

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No queries selected for export',
      };
    }

    // Limit batch size to prevent performance issues
    if (queryIds.length > 100) {
      return {
        success: false,
        error: 'Cannot export more than 100 queries at once. Please select fewer queries.',
      };
    }

    // Fetch details for all selected queries
    const queryDetails = await Promise.all(
      queryIds.map((queryId) => getQueryDetails(queryId))
    );

    // Check for errors
    const errors = queryDetails.filter((q) => !q.success);
    if (errors.length > 0) {
      return {
        success: false,
        error: `Failed to fetch details for ${errors.length} query/queries`,
      };
    }

    const queries = queryDetails
      .filter((q) => q.success && q.data)
      .map((q) => q.data!);

    if (queries.length === 0) {
      return {
        success: false,
        error: 'No valid queries found',
      };
    }

    // Format data based on export format
    switch (format) {
      case 'csv':
        return exportQueriesBatchToCSV(queries);
      case 'json':
        return exportQueriesBatchToJSON(queries);
      case 'pdf':
        return {
          success: false,
          error: 'PDF export not yet implemented for batch queries',
        };
      default:
        return {
          success: false,
          error: 'Unsupported export format',
        };
    }
  } catch (error) {
    console.error('Export queries batch error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export queries batch',
    };
  }
}

/**
 * Export multiple queries to CSV format
 */
function exportQueriesBatchToCSV(queries: Array<{
  id: string;
  queryText: string;
  createdAt: string;
  responses: Array<{
    id: string;
    provider: string;
    model: string;
    responseText: string;
    cost: number;
    tokensInput: number;
    tokensOutput: number;
    latencyMs: number;
    createdAt: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
      title: string | null;
      snippet: string | null;
      position: number;
      citationType: string | null;
    }>;
  }>;
  totalCost: number;
  totalCitations: number;
}>): { success: boolean; data: string; filename: string } {
  const rows: string[] = [];
  
  // Header row
  rows.push('Query ID,Query Text,Query Date,Provider,Model,Response Text,Cost,Tokens Input,Tokens Output,Latency (ms),Citation URL,Citation Domain,Citation Title,Citation Snippet,Citation Position,Citation Type');
  
  // Data rows - one row per citation (or one row per response if no citations)
  for (const query of queries) {
    for (const response of query.responses) {
      if (response.citations.length === 0) {
        // No citations - one row for the response
        const row = [
          query.id,
          `"${query.queryText.replace(/"/g, '""')}"`,
          query.createdAt,
          response.provider,
          response.model,
          `"${response.responseText.replace(/"/g, '""').replace(/\n/g, ' ').substring(0, 500)}"`,
          response.cost.toString(),
          response.tokensInput.toString(),
          response.tokensOutput.toString(),
          response.latencyMs.toString(),
          '',
          '',
          '',
          '',
          '',
          '',
        ];
        rows.push(row.join(','));
      } else {
        // One row per citation
        for (const citation of response.citations) {
          const row = [
            query.id,
            `"${query.queryText.replace(/"/g, '""')}"`,
            query.createdAt,
            response.provider,
            response.model,
            `"${response.responseText.replace(/"/g, '""').replace(/\n/g, ' ').substring(0, 500)}"`,
            response.cost.toString(),
            response.tokensInput.toString(),
            response.tokensOutput.toString(),
            response.latencyMs.toString(),
            citation.url,
            citation.domain,
            citation.title ? `"${citation.title.replace(/"/g, '""')}"` : '',
            citation.snippet ? `"${citation.snippet.replace(/"/g, '""')}"` : '',
            citation.position.toString(),
            citation.citationType || '',
          ];
          rows.push(row.join(','));
        }
      }
    }
  }
  
  const csv = rows.join('\n');
  const filename = `queries-batch-${queries.length}-${new Date().toISOString().split('T')[0]}.csv`;
  
  return {
    success: true,
    data: csv,
    filename,
  };
}

/**
 * Export multiple queries to JSON format
 */
function exportQueriesBatchToJSON(queries: Array<{
  id: string;
  queryText: string;
  createdAt: string;
  responses: Array<{
    id: string;
    provider: string;
    model: string;
    responseText: string;
    cost: number;
    tokensInput: number;
    tokensOutput: number;
    latencyMs: number;
    createdAt: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
      title: string | null;
      snippet: string | null;
      position: number;
      citationType: string | null;
    }>;
  }>;
  totalCost: number;
  totalCitations: number;
}>): { success: boolean; data: string; filename: string } {
  const exportData = {
    queries: queries.map((query) => ({
      id: query.id,
      queryText: query.queryText,
      createdAt: query.createdAt,
      totalCost: query.totalCost,
      totalCitations: query.totalCitations,
      responses: query.responses.map((r) => ({
        id: r.id,
        provider: r.provider,
        model: r.model,
        responseText: r.responseText,
        cost: r.cost,
        tokensInput: r.tokensInput,
        tokensOutput: r.tokensOutput,
        latencyMs: r.latencyMs,
        createdAt: r.createdAt,
        citations: r.citations.map((c) => ({
          id: c.id,
          url: c.url,
          domain: c.domain,
          title: c.title,
          snippet: c.snippet,
          position: c.position,
          citationType: c.citationType,
        })),
      })),
    })),
    exportedAt: new Date().toISOString(),
    totalQueries: queries.length,
  };
  
  const json = JSON.stringify(exportData, null, 2);
  const filename = `queries-batch-${queries.length}-${new Date().toISOString().split('T')[0]}.json`;

  return {
    success: true,
    data: json,
    filename,
  };
}

/**
 * Citation Verification Functions (P0-008)
 */

export interface CitationVerificationResult {
  citationId: string;
  verified: boolean;
  status: 'valid' | 'invalid' | 'inaccessible' | 'error';
  statusCode?: number;
  contentType?: string;
  error?: string;
}

/**
 * Verify a citation by checking its URL validity
 */
export async function verifyCitation(citationId: string): Promise<{
  success: boolean;
  result?: CitationVerificationResult;
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get citation and verify user has access
    const { data: citation, error: citationError } = await supabase
      .from('citations')
      .select(`
        id,
        url,
        response:llm_responses!inner(
          query:llm_queries!inner(
            id,
            created_by
          )
        )
      `)
      .eq('id', citationId)
      .single();

    if (citationError || !citation) {
      return {
        success: false,
        error: 'Citation not found',
      };
    }

    // Check user has access to this citation's query
    const query = (citation.response as any).query;
    if (query.created_by !== userId) {
      return {
        success: false,
        error: 'Access denied: You do not have permission to verify this citation',
      };
    }

    // Verify the URL
    const verificationResult = await verifyUrl(citation.url);

    // Store verification result in database
    await supabase.rpc('verify_citation', {
      citation_id: citationId,
      user_id: userId,
      status: verificationResult.status,
      error_message: verificationResult.error || null,
    });

    // Update verification_metadata if we have additional info
    if (verificationResult.statusCode || verificationResult.contentType) {
      await supabase
        .from('citations')
        .update({
          verification_metadata: {
            statusCode: verificationResult.statusCode,
            contentType: verificationResult.contentType,
            verifiedAt: new Date().toISOString(),
          },
        })
        .eq('id', citationId);
    }

    return {
      success: true,
      result: {
        ...verificationResult,
        citationId,
      },
    };
  } catch (error) {
    console.error('Citation verification error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to verify citation',
    };
  }
}

/**
 * Helper function to verify a URL
 */
async function verifyUrl(url: string): Promise<{
  verified: boolean;
  status: 'valid' | 'invalid' | 'inaccessible' | 'error';
  statusCode?: number;
  contentType?: string;
  error?: string;
}> {
  try {
    // Validate URL format
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return {
        verified: false,
        status: 'invalid',
        error: 'Invalid URL format',
      };
    }

    // Only allow http and https protocols
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return {
        verified: false,
        status: 'invalid',
        error: 'URL must use HTTP or HTTPS protocol',
      };
    }

    // Attempt to fetch the URL (HEAD request first, then GET if HEAD fails)
    try {
      // Try HEAD request first (faster, doesn't download content)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      let response = await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; AIQ-Bot/1.0; +https://aiq.com/bot)',
        },
      });

      clearTimeout(timeoutId);

      // If HEAD fails, try GET
      if (!response.ok && response.status !== 405) {
        const controller2 = new AbortController();
        const timeoutId2 = setTimeout(() => controller2.abort(), 10000);

        response = await fetch(url, {
          method: 'GET',
          redirect: 'follow',
          signal: controller2.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; AIQ-Bot/1.0; +https://aiq.com/bot)',
          },
        });

        clearTimeout(timeoutId2);
      }

      const statusCode = response.status;
      const contentType = response.headers.get('content-type') || undefined;

      if (response.ok) {
        return {
          verified: true,
          status: 'valid',
          statusCode,
          contentType,
        };
      } else {
        return {
          verified: false,
          status: 'inaccessible',
          statusCode,
          contentType,
          error: `HTTP ${statusCode}: ${response.statusText}`,
        };
      }
    } catch (fetchError) {
      if (fetchError instanceof Error) {
        if (fetchError.name === 'AbortError') {
          return {
            verified: false,
            status: 'inaccessible',
            error: 'Request timeout',
          };
        }

        return {
          verified: false,
          status: 'inaccessible',
          error: `Network error: ${fetchError.message}`,
        };
      }

      return {
        verified: false,
        status: 'error',
        error: 'Unknown fetch error',
      };
    }
  } catch (error) {
    console.error('URL verification error:', error);
    return {
      verified: false,
      status: 'error',
      error: error instanceof Error ? error.message : 'Unknown verification error',
    };
  }
}

/**
 * Batch verify multiple citations
 */
export async function verifyCitationsBatch(citationIds: string[]): Promise<{
  success: boolean;
  results?: CitationVerificationResult[];
  error?: string;
}> {
  try {
    const results: CitationVerificationResult[] = [];

    // Verify citations in sequence (to avoid overwhelming servers)
    for (const citationId of citationIds) {
      const result = await verifyCitation(citationId);
      if (result.success && result.result) {
        results.push(result.result);
      } else {
        results.push({
          citationId,
          verified: false,
          status: 'error',
          error: result.error || 'Verification failed',
        });
      }

      // Add small delay between requests to be respectful
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    return {
      success: true,
      results,
    };
  } catch (error) {
    console.error('Batch citation verification error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to verify citations',
    };
  }
}

/**
 * Get citation verification stats for a query
 */
export async function getQueryVerificationStats(queryId: string): Promise<{
  success: boolean;
  stats?: {
    totalCitations: number;
    verifiedCitations: number;
    validCitations: number;
    invalidCitations: number;
    inaccessibleCitations: number;
    unverifiedCitations: number;
    verificationRate: number;
  };
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    // Use the database function we created in the migration
    const { data, error } = await supabase.rpc('get_query_citation_stats', {
      query_id_param: queryId,
    });

    if (error) {
      console.error('Error fetching verification stats:', error);
      return {
        success: false,
        error: 'Failed to fetch verification stats',
      };
    }

    if (!data || data.length === 0) {
      return {
        success: true,
        stats: {
          totalCitations: 0,
          verifiedCitations: 0,
          validCitations: 0,
          invalidCitations: 0,
          inaccessibleCitations: 0,
          unverifiedCitations: 0,
          verificationRate: 0,
        },
      };
    }

    const stats = data[0];

    return {
      success: true,
      stats: {
        totalCitations: Number(stats.total_citations),
        verifiedCitations: Number(stats.verified_citations),
        validCitations: Number(stats.valid_citations),
        invalidCitations: Number(stats.invalid_citations),
        inaccessibleCitations: Number(stats.inaccessible_citations),
        unverifiedCitations: Number(stats.unverified_citations),
        verificationRate: Number(stats.verification_rate),
      },
    };
  } catch (error) {
    console.error('Get verification stats error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch verification stats',
    };
  }
}

/**
 * Get citation quality score for a single citation
 * P1-017: Citation Quality Indicators
 */
export async function getCitationQuality(citationId: string): Promise<{
  success: boolean;
  data?: CitationQualityScore;
  error?: string;
}> {
  try {
    await requireAuth();
    const quality = await calculateCitationQuality(citationId);
    return {
      success: true,
      data: quality,
    };
  } catch (error) {
    console.error('Get citation quality error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate citation quality',
    };
  }
}

/**
 * Get citation quality scores for multiple citations
 * P1-017: Citation Quality Indicators
 */
export async function getBulkCitationQuality(citationIds: string[]): Promise<{
  success: boolean;
  data?: Record<string, CitationQualityScore>;
  error?: string;
}> {
  try {
    await requireAuth();

    if (!citationIds || citationIds.length === 0) {
      return {
        success: true,
        data: {},
      };
    }

    const qualityScores = await calculateBulkCitationQuality(citationIds);
    // Convert Map to plain object for serialization
    const data: Record<string, CitationQualityScore> = {};
    qualityScores.forEach((score, id) => {
      data[id] = score;
    });
    
    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Get bulk citation quality error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to calculate citation quality',
    };
  }
}

/**
 * Phase 4: Get query generation mode analytics
 * Fetches distribution and performance metrics across query generation modes
 */
export interface QueryModeStats {
  mode: 'simple' | 'default' | 'rich' | 'premium';
  count: number;
  percentage: number;
  avgQualityScore?: number;
  avgCost: number;
  avgLatency: number;
  totalQueries: number;
}

export async function getQueryModeStats(params?: {
  periodKey?: AnalyticsPeriodKey;
}): Promise<{ success: boolean; data?: QueryModeStats[]; totalQueries?: number; error?: string }> {
  try {
    await requireAuth();
    const orgContext = await getUserOrgContext();
    const supabase = await createClient();

    // Compute time range for filtering
    const periodKey = params?.periodKey || 'last_30_days';
    const periodInfo = resolveAnalyticsPeriod(periodKey);
    const { start } = computeAnalyticsPeriodRange(periodInfo.key);

    // Query for mode statistics - join with responses to get cost and latency
    const { data: queries, error } = await supabase
      .from('llm_queries')
      .select(`
        id,
        query_generation_mode,
        quality_assessment,
        llm_responses (
          cost,
          latency_ms
        )
      `)
      .eq('organization_id', orgContext.orgId)
      .gte('created_at', start.toISOString());

    if (error) {
      console.error('Error fetching query mode stats:', error);
      return {
        success: false,
        error: 'Failed to fetch query mode statistics',
      };
    }

    if (!queries || queries.length === 0) {
      return {
        success: true,
        data: [],
        totalQueries: 0,
      };
    }

    // Calculate stats per mode
    const modeMap = new Map<string, {
      count: number;
      totalCost: number;
      totalLatency: number;
      qualityScores: number[];
    }>();

    const totalQueries = queries.length;

    for (const query of queries) {
      const mode = query.query_generation_mode || 'default';

      if (!modeMap.has(mode)) {
        modeMap.set(mode, {
          count: 0,
          totalCost: 0,
          totalLatency: 0,
          qualityScores: [],
        });
      }

      const stats = modeMap.get(mode)!;
      stats.count++;

      // Aggregate cost and latency from responses
      const responses = (query.llm_responses as Array<{ cost?: number; latency_ms?: number }>) || [];
      const queryCost = responses.reduce((sum, r) => sum + (r.cost || 0), 0);
      const queryLatency = responses.length > 0
        ? responses.reduce((sum, r) => sum + (r.latency_ms || 0), 0) / responses.length
        : 0;

      stats.totalCost += queryCost;
      stats.totalLatency += queryLatency;

      // Extract quality score if available
      if (query.quality_assessment && typeof query.quality_assessment === 'object') {
        const assessment = query.quality_assessment as { overallScore?: number };
        if (assessment.overallScore !== undefined) {
          stats.qualityScores.push(assessment.overallScore);
        }
      }
    }

    // Convert to array of stats
    const modeStats: QueryModeStats[] = [];
    for (const [mode, stats] of modeMap.entries()) {
      modeStats.push({
        mode: mode as 'simple' | 'default' | 'rich' | 'premium',
        count: stats.count,
        percentage: (stats.count / totalQueries) * 100,
        avgQualityScore:
          stats.qualityScores.length > 0
            ? stats.qualityScores.reduce((sum, score) => sum + score, 0) / stats.qualityScores.length
            : undefined,
        avgCost: stats.count > 0 ? stats.totalCost / stats.count : 0,
        avgLatency: stats.count > 0 ? stats.totalLatency / stats.count : 0,
        totalQueries: stats.count,
      });
    }

    return {
      success: true,
      data: modeStats,
      totalQueries,
    };
  } catch (error) {
    console.error('Get query mode stats error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch query mode statistics',
    };
  }
}
