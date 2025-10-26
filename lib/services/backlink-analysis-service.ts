/**
 * Backlink Analysis Service
 * Phase 8: Source Intelligence - Week 4
 *
 * Fetch and analyze backlink data from Ahrefs/Moz and correlate with AI citations
 */

import { createClient } from '@/lib/supabase/server';
import type {
  Backlink,
  BacklinkRow,
  BacklinkProfile,
  BacklinkOpportunity,
  CitationBacklinkCorrelation,
  BacklinkAnalysisInput,
  BacklinkFetchInput,
  AhrefsBacklinkData,
} from '@/types/crawler-backlink-analysis';
import {
  mapRowToBacklink,
  extractDomain,
  calculateCitationCorrelationRate,
  classifyOpportunityPriority,
  createCrawlerBacklinkError,
} from '@/types/crawler-backlink-analysis';

// =====================================================
// Ahrefs API Integration
// =====================================================

/**
 * Get Ahrefs API client
 */
function getAhrefsApiKey(): string {
  const apiKey = process.env.AHREFS_API_KEY;

  if (!apiKey) {
    throw createCrawlerBacklinkError('API_KEY_MISSING', 'AHREFS_API_KEY environment variable is required');
  }

  return apiKey;
}

/**
 * Fetch backlinks from Ahrefs API
 */
export async function fetchBacklinksFromAhrefs(input: BacklinkFetchInput): Promise<AhrefsBacklinkData[]> {
  const { domain, limit = 1000 } = input;

  console.log('[Backlink Analysis] Fetching backlinks from Ahrefs for:', domain);

  const apiKey = getAhrefsApiKey();
  const cleanDomain = extractDomain(domain);

  try {
    // Ahrefs API endpoint for backlinks
    const url = new URL('https://api.ahrefs.com/v3/site-explorer/backlinks');
    url.searchParams.append('target', cleanDomain);
    url.searchParams.append('mode', 'domain');
    url.searchParams.append('limit', limit.toString());
    url.searchParams.append('order_by', 'domain_rating:desc');

    const response = await fetch(url.toString(), {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      if (response.status === 429) {
        throw createCrawlerBacklinkError('RATE_LIMIT_EXCEEDED', 'Ahrefs API rate limit exceeded');
      }

      throw createCrawlerBacklinkError(
        'API_REQUEST_FAILED',
        `Ahrefs API request failed: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();

    console.log('[Backlink Analysis] Fetched', data.backlinks?.length || 0, 'backlinks from Ahrefs');

    return data.backlinks || [];
  } catch (error) {
    console.error('[Backlink Analysis] Error fetching from Ahrefs:', error);

    if (error instanceof Error && error.name === 'CrawlerBacklinkError') {
      throw error;
    }

    throw createCrawlerBacklinkError(
      'API_REQUEST_FAILED',
      `Failed to fetch backlinks from Ahrefs: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

// =====================================================
// Backlink CRUD
// =====================================================

/**
 * Create or update backlink
 */
export async function upsertBacklink(
  organizationId: string,
  data: Omit<Backlink, 'id' | 'organizationId' | 'createdAt' | 'updatedAt'>
): Promise<Backlink> {
  const supabase = await createClient();

  console.log('[Backlink Analysis] Upserting backlink:', data.sourceUrl, '->', data.targetUrl);

  const { data: result, error } = await supabase
    .from('backlinks')
    .upsert(
      {
        organization_id: organizationId,
        source_domain: data.sourceDomain,
        source_url: data.sourceUrl,
        target_domain: data.targetDomain,
        target_url: data.targetUrl,
        anchor_text: data.anchorText,
        is_dofollow: data.isDofollow,
        domain_rating: data.domainRating,
        url_rating: data.urlRating,
        referring_domains: data.referringDomains,
        is_cited: data.isCited,
        provider: data.provider,
        first_seen: data.firstSeen,
        last_checked: data.lastChecked || new Date().toISOString(),
      },
      {
        onConflict: 'organization_id,source_url,target_url',
        ignoreDuplicates: false,
      }
    )
    .select()
    .single();

  if (error) {
    console.error('[Backlink Analysis] Error upserting backlink:', error);
    throw createCrawlerBacklinkError('DATABASE_ERROR', `Failed to upsert backlink: ${error.message}`);
  }

  return mapRowToBacklink(result as BacklinkRow);
}

/**
 * List backlinks
 */
export async function listBacklinks(input: {
  organizationId: string;
  domain?: string;
  limit?: number;
}): Promise<Backlink[]> {
  const supabase = await createClient();
  const { organizationId, domain, limit = 1000 } = input;

  console.log('[Backlink Analysis] Listing backlinks for:', organizationId);

  let query = supabase
    .from('backlinks')
    .select('*')
    .eq('organization_id', organizationId)
    .order('domain_rating', { ascending: false, nullsFirst: false })
    .limit(limit);

  if (domain) {
    const cleanDomain = extractDomain(domain);
    query = query.eq('target_domain', cleanDomain);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Backlink Analysis] Error listing backlinks:', error);
    throw createCrawlerBacklinkError('DATABASE_ERROR', `Failed to list backlinks: ${error.message}`);
  }

  return (data as BacklinkRow[]).map(mapRowToBacklink);
}

/**
 * Mark backlinks as cited
 */
export async function markBacklinkAsCited(
  organizationId: string,
  sourceDomain: string,
  isCited: boolean
): Promise<void> {
  const supabase = await createClient();

  console.log('[Backlink Analysis] Marking backlinks from', sourceDomain, 'as cited:', isCited);

  const { error } = await supabase
    .from('backlinks')
    .update({ is_cited: isCited })
    .eq('organization_id', organizationId)
    .eq('source_domain', sourceDomain);

  if (error) {
    console.error('[Backlink Analysis] Error marking backlink as cited:', error);
    throw createCrawlerBacklinkError('DATABASE_ERROR', `Failed to mark backlink as cited: ${error.message}`);
  }
}

// =====================================================
// Backlink Analysis
// =====================================================

/**
 * Fetch and store backlinks for a domain
 */
export async function fetchAndStoreBacklinks(
  organizationId: string,
  domain: string,
  forceRefresh: boolean = false
): Promise<number> {
  console.log('[Backlink Analysis] Fetching and storing backlinks for:', domain);

  const cleanDomain = extractDomain(domain);

  // Check if we have recent data (skip if not forcing refresh)
  if (!forceRefresh) {
    const existing = await listBacklinks({ organizationId, domain: cleanDomain, limit: 1 });
    if (existing.length > 0) {
      const lastChecked = new Date(existing[0].lastChecked);
      const daysSinceCheck = (Date.now() - lastChecked.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceCheck < 7) {
        console.log('[Backlink Analysis] Using cached data (last checked', Math.round(daysSinceCheck), 'days ago)');
        return existing.length;
      }
    }
  }

  // Fetch from Ahrefs
  const ahrefsBacklinks = await fetchBacklinksFromAhrefs({ domain: cleanDomain });

  let stored = 0;

  // Store each backlink
  for (const backlink of ahrefsBacklinks) {
    try {
      await upsertBacklink(organizationId, {
        sourceDomain: extractDomain(backlink.url_from),
        sourceUrl: backlink.url_from,
        targetDomain: cleanDomain,
        targetUrl: backlink.url_to,
        anchorText: backlink.anchor,
        isDofollow: backlink.is_dofollow,
        domainRating: backlink.domain_rating,
        urlRating: backlink.url_rating,
        referringDomains: backlink.referring_domains,
        isCited: false, // Will be updated by correlation analysis
        provider: 'ahrefs',
        firstSeen: backlink.first_seen,
        lastChecked: new Date().toISOString(),
      });
      stored++;
    } catch (error) {
      console.error('[Backlink Analysis] Error storing backlink:', error);
      // Continue with next backlink
    }
  }

  console.log('[Backlink Analysis] Stored', stored, 'backlinks');

  return stored;
}

/**
 * Get backlink profile (aggregate metrics)
 */
export async function getBacklinkProfile(input: BacklinkAnalysisInput): Promise<BacklinkProfile> {
  const { organizationId, domain, forceRefresh = false } = input;

  console.log('[Backlink Analysis] Analyzing backlink profile for:', organizationId);

  // Fetch and store backlinks if needed
  if (domain) {
    await fetchAndStoreBacklinks(organizationId, domain, forceRefresh);
  }

  // Get all backlinks
  const backlinks = await listBacklinks({ organizationId, domain });

  if (backlinks.length === 0) {
    return {
      organizationId,
      domain,
      totalBacklinks: 0,
      uniqueReferringDomains: 0,
      totalReferringDomains: 0,
      averageDomainRating: 0,
      highQualityBacklinks: 0,
      mediumQualityBacklinks: 0,
      lowQualityBacklinks: 0,
      dofollowBacklinks: 0,
      nofollowBacklinks: 0,
      dofollowPercentage: 0,
      backlinksCited: 0,
      citationCorrelationRate: 0,
      topBacklinks: [],
      insights: ['No backlinks found. Focus on building high-quality backlinks to improve AI visibility.'],
    };
  }

  // Calculate metrics
  const totalBacklinks = backlinks.length;
  const uniqueReferringDomains = new Set(backlinks.map((b) => b.sourceDomain)).size;
  const totalReferringDomains = backlinks.reduce((sum, b) => sum + (b.referringDomains || 0), 0);

  const backlinksWithDA = backlinks.filter((b) => b.domainRating !== undefined && b.domainRating !== null);
  const averageDomainRating =
    backlinksWithDA.length > 0
      ? Math.round(backlinksWithDA.reduce((sum, b) => sum + (b.domainRating || 0), 0) / backlinksWithDA.length)
      : 0;

  const highQualityBacklinks = backlinksWithDA.filter((b) => b.domainRating! >= 70).length;
  const mediumQualityBacklinks = backlinksWithDA.filter((b) => b.domainRating! >= 40 && b.domainRating! < 70).length;
  const lowQualityBacklinks = backlinksWithDA.filter((b) => b.domainRating! < 40).length;

  const dofollowBacklinks = backlinks.filter((b) => b.isDofollow).length;
  const nofollowBacklinks = totalBacklinks - dofollowBacklinks;
  const dofollowPercentage = Math.round((dofollowBacklinks / totalBacklinks) * 100);

  const backlinksCited = backlinks.filter((b) => b.isCited).length;
  const citationCorrelationRate = calculateCitationCorrelationRate(backlinksCited, totalBacklinks);

  // Top backlinks
  const topBacklinks = backlinks
    .sort((a, b) => (b.domainRating || 0) - (a.domainRating || 0))
    .slice(0, 10)
    .map((b) => ({
      sourceDomain: b.sourceDomain,
      sourceUrl: b.sourceUrl,
      anchorText: b.anchorText,
      domainRating: b.domainRating,
      isCited: b.isCited,
    }));

  // Generate insights
  const insights = generateBacklinkInsights({
    totalBacklinks,
    uniqueReferringDomains,
    averageDomainRating,
    highQualityBacklinks,
    dofollowPercentage,
    citationCorrelationRate,
  });

  return {
    organizationId,
    domain,
    totalBacklinks,
    uniqueReferringDomains,
    totalReferringDomains,
    averageDomainRating,
    highQualityBacklinks,
    mediumQualityBacklinks,
    lowQualityBacklinks,
    dofollowBacklinks,
    nofollowBacklinks,
    dofollowPercentage,
    backlinksCited,
    citationCorrelationRate,
    topBacklinks,
    insights,
  };
}

/**
 * Correlate backlinks with AI citations
 */
export async function correlateBacklinksWithCitations(organizationId: string): Promise<CitationBacklinkCorrelation> {
  console.log('[Backlink Analysis] Correlating backlinks with citations for:', organizationId);

  const supabase = await createClient();

  // Get all backlinks
  const backlinks = await listBacklinks({ organizationId });

  // Get all citations from query_results
  const { data: queryResults, error } = await supabase
    .from('query_results')
    .select('citations')
    .eq('organization_id', organizationId)
    .not('citations', 'is', null);

  if (error) {
    console.error('[Backlink Analysis] Error fetching citations:', error);
    throw createCrawlerBacklinkError('DATABASE_ERROR', `Failed to fetch citations: ${error.message}`);
  }

  // Extract all cited domains
  const citedDomains = new Set<string>();
  for (const result of queryResults || []) {
    if (result.citations && Array.isArray(result.citations)) {
      for (const citation of result.citations) {
        if (citation.url) {
          citedDomains.add(extractDomain(citation.url));
        }
      }
    }
  }

  // Mark backlinks as cited
  for (const backlink of backlinks) {
    const shouldBeCited = citedDomains.has(backlink.sourceDomain);
    if (backlink.isCited !== shouldBeCited) {
      await markBacklinkAsCited(organizationId, backlink.sourceDomain, shouldBeCited);
    }
  }

  // Calculate overlap metrics
  const backlinkDomains = new Set(backlinks.map((b) => b.sourceDomain));

  const domainsWithBoth = Array.from(backlinkDomains).filter((d) => citedDomains.has(d)).length;
  const domainsBacklinkOnly = backlinkDomains.size - domainsWithBoth;
  const domainsCitationOnly = citedDomains.size - domainsWithBoth;

  // Quality analysis
  const citedBacklinks = backlinks.filter((b) => citedDomains.has(b.sourceDomain));
  const uncitedBacklinks = backlinks.filter((b) => !citedDomains.has(b.sourceDomain));

  const citedWithDA = citedBacklinks.filter((b) => b.domainRating);
  const uncitedWithDA = uncitedBacklinks.filter((b) => b.domainRating);

  const citedBacklinkQuality =
    citedWithDA.length > 0 ? Math.round(citedWithDA.reduce((sum, b) => sum + (b.domainRating || 0), 0) / citedWithDA.length) : 0;

  const uncitedBacklinkQuality =
    uncitedWithDA.length > 0
      ? Math.round(uncitedWithDA.reduce((sum, b) => sum + (b.domainRating || 0), 0) / uncitedWithDA.length)
      : 0;

  // Identify opportunities
  const opportunities: BacklinkOpportunity[] = [];

  // High DR backlinks not citing
  for (const backlink of uncitedBacklinks) {
    if (backlink.domainRating && backlink.domainRating >= 40) {
      opportunities.push({
        domain: backlink.sourceDomain,
        domainRating: backlink.domainRating,
        hasBacklink: true,
        isCiting: false,
        referringDomains: backlink.referringDomains || 0,
        opportunityType: 'backlink-only',
        priority: classifyOpportunityPriority(backlink.domainRating, true, false),
        recommendation: `Reach out to ${backlink.sourceDomain} (DR ${backlink.domainRating}). They already link to you - encourage them to cite you in AI-relevant content.`,
      });
    }
  }

  const highPriorityOpportunities = opportunities.filter((o) => o.priority === 'high').slice(0, 10);

  // Generate insights
  const insights = generateCorrelationInsights({
    domainsWithBoth,
    domainsBacklinkOnly,
    domainsCitationOnly,
    citedBacklinkQuality,
    uncitedBacklinkQuality,
  });

  return {
    organizationId,
    domainsWithBoth,
    domainsBacklinkOnly,
    domainsCitationOnly,
    citedBacklinkQuality,
    uncitedBacklinkQuality,
    highPriorityOpportunities,
    insights,
  };
}

// =====================================================
// Insights Generation
// =====================================================

/**
 * Generate backlink insights
 */
function generateBacklinkInsights(metrics: {
  totalBacklinks: number;
  uniqueReferringDomains: number;
  averageDomainRating: number;
  highQualityBacklinks: number;
  dofollowPercentage: number;
  citationCorrelationRate: number;
}): string[] {
  const insights: string[] = [];

  // Total backlinks
  if (metrics.totalBacklinks < 100) {
    insights.push(
      `Low backlink count (${metrics.totalBacklinks}). Focus on building high-quality backlinks to improve AI visibility.`
    );
  } else if (metrics.totalBacklinks < 1000) {
    insights.push(
      `Moderate backlink count (${metrics.totalBacklinks}). Continue link building to strengthen online authority.`
    );
  } else {
    insights.push(`Strong backlink profile (${metrics.totalBacklinks} backlinks). Maintain quality over quantity.`);
  }

  // Domain rating
  if (metrics.averageDomainRating < 40) {
    insights.push(
      `Low average domain rating (${metrics.averageDomainRating}). Target high-authority sites for better AI visibility.`
    );
  } else if (metrics.averageDomainRating < 60) {
    insights.push(
      `Moderate domain rating (${metrics.averageDomainRating}). Increase focus on DR 70+ sites for optimal impact.`
    );
  } else {
    insights.push(`Strong domain rating (${metrics.averageDomainRating}). Your backlink profile has high authority.`);
  }

  // Dofollow percentage
  if (metrics.dofollowPercentage < 50) {
    insights.push(
      `Low dofollow percentage (${metrics.dofollowPercentage}%). Target more dofollow links for better SEO impact.`
    );
  } else if (metrics.dofollowPercentage < 80) {
    insights.push(`Healthy dofollow percentage (${metrics.dofollowPercentage}%). Good balance of link types.`);
  }

  // Citation correlation
  if (metrics.citationCorrelationRate < 20) {
    insights.push(
      `Low citation correlation (${metrics.citationCorrelationRate}%). Most backlinks don't cite you in AI answers. Focus on AI-relevant content.`
    );
  } else if (metrics.citationCorrelationRate < 50) {
    insights.push(
      `Moderate citation correlation (${metrics.citationCorrelationRate}%). Increase overlap by targeting backlink sites with AI-optimized content.`
    );
  } else {
    insights.push(
      `Strong citation correlation (${metrics.citationCorrelationRate}%). Your backlinks are effectively driving AI citations.`
    );
  }

  return insights.slice(0, 5);
}

/**
 * Generate correlation insights
 */
function generateCorrelationInsights(metrics: {
  domainsWithBoth: number;
  domainsBacklinkOnly: number;
  domainsCitationOnly: number;
  citedBacklinkQuality: number;
  uncitedBacklinkQuality: number;
}): string[] {
  const insights: string[] = [];

  // Overlap analysis
  const total = metrics.domainsWithBoth + metrics.domainsBacklinkOnly + metrics.domainsCitationOnly;
  const overlapRate = total > 0 ? Math.round((metrics.domainsWithBoth / total) * 100) : 0;

  if (overlapRate < 20) {
    insights.push(
      `Low overlap (${overlapRate}%). Most domains either backlink OR cite, not both. Opportunity to convert backlinks to citations.`
    );
  } else if (overlapRate < 40) {
    insights.push(
      `Moderate overlap (${overlapRate}%). Some synergy between backlinks and citations. Focus on increasing this overlap.`
    );
  } else {
    insights.push(
      `Strong overlap (${overlapRate}%). Excellent synergy between backlinks and AI citations. Continue this strategy.`
    );
  }

  // Quality comparison
  if (metrics.uncitedBacklinkQuality > metrics.citedBacklinkQuality + 10) {
    insights.push(
      `High-quality backlinks (DR ${metrics.uncitedBacklinkQuality}) aren't citing you. Reach out to these sites with AI-relevant content.`
    );
  }

  // Backlink-only domains
  if (metrics.domainsBacklinkOnly > 10) {
    insights.push(
      `${metrics.domainsBacklinkOnly} domains link to you but don't cite you in AI. Target these with AI-optimized content.`
    );
  }

  // Citation-only domains
  if (metrics.domainsCitationOnly > 10) {
    insights.push(
      `${metrics.domainsCitationOnly} domains cite you in AI but don't backlink. Pursue traditional link building with these sites.`
    );
  }

  return insights.slice(0, 5);
}
