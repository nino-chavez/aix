/**
 * Citation Source Service
 * Phase 8: Source Intelligence - Week 1
 *
 * CRUD operations for citation sources with domain authority tracking
 */

import { createClient } from '@/lib/supabase/server';
import type {
  CitationSource,
  CitationSourceRow,
  CreateCitationSourceInput,
  UpdateCitationSourceInput,
  CitationSourceFilters,
} from '@/types/source-authority';
import { createSourceAuthorityError } from '@/types/source-authority';
import { fetchDomainAuthority, cleanDomainForMoz, isAuthorityDataStale } from './moz-api-service';

// =====================================================
// Mapping Functions (camelCase ↔ snake_case)
// =====================================================

function mapRowToCitationSource(row: CitationSourceRow): CitationSource {
  return {
    id: row.id,
    organizationId: row.organization_id,
    domain: row.domain,
    domainAuthority: row.domain_authority ?? undefined,
    domainRating: row.domain_rating ?? undefined,
    referringDomains: row.referring_domains ?? undefined,
    organicTraffic: row.organic_traffic ?? undefined,
    trustFlow: row.trust_flow ?? undefined,
    citationFlow: row.citation_flow ?? undefined,
    spamScore: row.spam_score ?? undefined,
    lastUpdated: row.last_updated,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// =====================================================
// CRUD Functions
// =====================================================

/**
 * Create citation source
 */
export async function createCitationSource(
  input: CreateCitationSourceInput
): Promise<CitationSource> {
  const supabase = await createClient();

  console.log('[Citation Source] Creating citation source:', {
    domain: input.domain,
    organizationId: input.organizationId,
  });

  // Clean domain
  const cleanDomain = cleanDomainForMoz(input.domain);

  const { data, error } = await supabase
    .from('citation_sources')
    .insert({
      organization_id: input.organizationId,
      domain: cleanDomain,
      domain_authority: input.domainAuthority ?? null,
      domain_rating: input.domainRating ?? null,
      referring_domains: input.referringDomains ?? null,
      organic_traffic: input.organicTraffic ?? null,
      trust_flow: input.trustFlow ?? null,
      citation_flow: input.citationFlow ?? null,
      spam_score: input.spamScore ?? null,
      metadata: input.metadata ?? {},
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw createSourceAuthorityError(
        'DUPLICATE_DOMAIN',
        `Citation source for domain "${cleanDomain}" already exists`
      );
    }

    console.error('[Citation Source] Create error:', error);
    throw createSourceAuthorityError('DATABASE_ERROR', `Failed to create citation source: ${error.message}`);
  }

  console.log('[Citation Source] Created:', data.id);

  return mapRowToCitationSource(data as CitationSourceRow);
}

/**
 * Get citation source by ID
 */
export async function getCitationSource(
  id: string,
  organizationId: string
): Promise<CitationSource | null> {
  const supabase = await createClient();

  console.log('[Citation Source] Getting citation source:', id);

  const { data, error } = await supabase
    .from('citation_sources')
    .select('*')
    .eq('id', id)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }

    console.error('[Citation Source] Get error:', error);
    throw createSourceAuthorityError('DATABASE_ERROR', `Failed to get citation source: ${error.message}`);
  }

  return data ? mapRowToCitationSource(data as CitationSourceRow) : null;
}

/**
 * Get citation source by domain
 */
export async function getCitationSourceByDomain(
  domain: string,
  organizationId: string
): Promise<CitationSource | null> {
  const supabase = await createClient();

  const cleanDomain = cleanDomainForMoz(domain);

  console.log('[Citation Source] Getting citation source by domain:', cleanDomain);

  const { data, error } = await supabase
    .from('citation_sources')
    .select('*')
    .eq('domain', cleanDomain)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }

    console.error('[Citation Source] Get by domain error:', error);
    throw createSourceAuthorityError('DATABASE_ERROR', `Failed to get citation source: ${error.message}`);
  }

  return data ? mapRowToCitationSource(data as CitationSourceRow) : null;
}

/**
 * List citation sources with filters
 */
export async function listCitationSources(
  filters: CitationSourceFilters
): Promise<CitationSource[]> {
  const supabase = await createClient();

  console.log('[Citation Source] Listing citation sources:', filters);

  let query = supabase
    .from('citation_sources')
    .select('*')
    .eq('organization_id', filters.organizationId);

  // Apply filters
  if (filters.minDomainAuthority !== undefined) {
    query = query.gte('domain_authority', filters.minDomainAuthority);
  }

  if (filters.maxSpamScore !== undefined) {
    query = query.lte('spam_score', filters.maxSpamScore);
  }

  if (filters.hasMetrics) {
    query = query.not('domain_authority', 'is', null);
  }

  // Order by domain authority (highest first)
  query = query.order('domain_authority', { ascending: false, nullsFirst: false });

  // Pagination
  if (filters.limit !== undefined) {
    query = query.limit(filters.limit);
  }

  if (filters.offset !== undefined) {
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 50) - 1);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Citation Source] List error:', error);
    throw createSourceAuthorityError('DATABASE_ERROR', `Failed to list citation sources: ${error.message}`);
  }

  return data.map((row: CitationSourceRow) => mapRowToCitationSource(row));
}

/**
 * Update citation source
 */
export async function updateCitationSource(
  id: string,
  organizationId: string,
  input: UpdateCitationSourceInput
): Promise<CitationSource> {
  const supabase = await createClient();

  console.log('[Citation Source] Updating citation source:', id);

  const { data, error } = await supabase
    .from('citation_sources')
    .update({
      domain_authority: input.domainAuthority ?? undefined,
      domain_rating: input.domainRating ?? undefined,
      referring_domains: input.referringDomains ?? undefined,
      organic_traffic: input.organicTraffic ?? undefined,
      trust_flow: input.trustFlow ?? undefined,
      citation_flow: input.citationFlow ?? undefined,
      spam_score: input.spamScore ?? undefined,
      last_updated: input.lastUpdated ?? new Date().toISOString(),
      metadata: input.metadata ?? undefined,
    })
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw createSourceAuthorityError('SOURCE_NOT_FOUND', `Citation source with ID "${id}" not found`);
    }

    console.error('[Citation Source] Update error:', error);
    throw createSourceAuthorityError('DATABASE_ERROR', `Failed to update citation source: ${error.message}`);
  }

  console.log('[Citation Source] Updated:', id);

  return mapRowToCitationSource(data as CitationSourceRow);
}

/**
 * Delete citation source
 */
export async function deleteCitationSource(id: string, organizationId: string): Promise<void> {
  const supabase = await createClient();

  console.log('[Citation Source] Deleting citation source:', id);

  const { error } = await supabase
    .from('citation_sources')
    .delete()
    .eq('id', id)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('[Citation Source] Delete error:', error);
    throw createSourceAuthorityError('DATABASE_ERROR', `Failed to delete citation source: ${error.message}`);
  }

  console.log('[Citation Source] Deleted:', id);
}

// =====================================================
// Domain Authority Update Functions
// =====================================================

/**
 * Update citation source with fresh domain authority data from Moz
 */
export async function updateCitationSourceAuthority(
  id: string,
  organizationId: string
): Promise<CitationSource> {
  console.log('[Citation Source] Updating authority for source:', id);

  // Get existing source
  const source = await getCitationSource(id, organizationId);

  if (!source) {
    throw createSourceAuthorityError('SOURCE_NOT_FOUND', `Citation source with ID "${id}" not found`);
  }

  // Fetch fresh domain authority from Moz
  const metrics = await fetchDomainAuthority(source.domain);

  // Update source with new metrics
  return await updateCitationSource(id, organizationId, {
    domainAuthority: metrics.domainAuthority,
    spamScore: metrics.spamScore,
    referringDomains: metrics.referringDomains,
    lastUpdated: metrics.lastUpdated,
  });
}

/**
 * Update all citation sources for an organization (if stale)
 */
export async function updateAllCitationSourcesAuthority(
  organizationId: string,
  forceUpdate: boolean = false
): Promise<void> {
  console.log('[Citation Source] Updating all citation sources for organization:', organizationId);

  const sources = await listCitationSources({
    organizationId,
    hasMetrics: false, // Get all sources, including those without metrics
  });

  console.log('[Citation Source] Found', sources.length, 'sources to check');

  let updatedCount = 0;

  for (const source of sources) {
    // Skip if not stale and not forcing update
    if (!forceUpdate && source.lastUpdated && !isAuthorityDataStale(source.lastUpdated)) {
      console.log('[Citation Source] Skipping', source.domain, '(not stale)');
      continue;
    }

    try {
      await updateCitationSourceAuthority(source.id, organizationId);
      updatedCount++;

      // Rate limit: wait 1 second between requests
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('[Citation Source] Error updating', source.domain, ':', error);
      // Continue with next source
    }
  }

  console.log('[Citation Source] Updated', updatedCount, 'of', sources.length, 'sources');
}

/**
 * Get or create citation source (fetch from Moz if doesn't exist)
 */
export async function getOrCreateCitationSource(
  domain: string,
  organizationId: string
): Promise<CitationSource> {
  const cleanDomain = cleanDomainForMoz(domain);

  // Check if source exists
  let source = await getCitationSourceByDomain(cleanDomain, organizationId);

  if (source) {
    // Update if stale
    if (isAuthorityDataStale(source.lastUpdated)) {
      console.log('[Citation Source] Updating stale source:', cleanDomain);
      source = await updateCitationSourceAuthority(source.id, organizationId);
    }

    return source;
  }

  // Create new source
  console.log('[Citation Source] Creating new source:', cleanDomain);

  // Fetch metrics from Moz
  let metrics;
  try {
    metrics = await fetchDomainAuthority(cleanDomain);
  } catch (error) {
    console.error('[Citation Source] Error fetching domain authority:', error);
    // Create source without metrics
    metrics = {
      domain: cleanDomain,
      provider: 'moz' as const,
      lastUpdated: new Date().toISOString(),
    };
  }

  // Create source with metrics
  return await createCitationSource({
    organizationId,
    domain: cleanDomain,
    domainAuthority: metrics.domainAuthority,
    spamScore: metrics.spamScore,
    referringDomains: metrics.referringDomains,
  });
}
