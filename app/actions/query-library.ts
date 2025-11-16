/**
 * Server Actions for Query Library Management
 * Save, organize, and reuse query sets
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import type { GeneratedQuery } from './query-generation';

export interface QuerySet {
  id: string;
  name: string;
  description?: string;
  industry: string;
  focus?: string;
  brandId?: string;
  brand?: {
    id: string;
    name: string;
    domain?: string;
  };
  totalQueries: number;
  createdAt: string;
  updatedAt: string;
  tags?: string[];
  metadata?: {
    prompt_template_id?: string;
    [key: string]: any;
  };
  promptTemplate?: {
    id: string;
    name: string;
  };
}

// Supabase response types
interface QuerySetRow {
  id: string;
  name: string;
  description: string | null;
  industry: string;
  focus: string | null;
  brand_id: string | null;
  total_queries: number;
  created_at: string;
  updated_at: string;
  metadata: any;
  query_set_tags?: Array<{ tag: string }>;
  brand_definitions?: {
    id: string;
    brand_name: string;
    domain: string | null;
  } | null;
}

interface SavedQueryRow {
  id: string;
  query_set_id: string;
  query_text: string;
  persona: string | null;
  journey_stage: string | null;
  category: string | null;
  intent: string | null;
  execution_count: number;
  last_executed_at: string | null;
  created_at: string;
}

export interface SavedQuery {
  id: string;
  querySetId: string;
  queryText: string;
  persona?: string;
  journeyStage?: 'awareness' | 'consideration' | 'decision';
  category?: string;
  intent?: string;
  executionCount: number;
  lastExecutedAt?: string;
  createdAt: string;
}

/**
 * Save generated queries as a query set
 */
export async function saveQuerySet(data: {
  name: string;
  description?: string;
  industry: string;
  focus?: string;
  brandId?: string;
  queries: GeneratedQuery[];
  tags?: string[];
}): Promise<{
  success: boolean;
  data?: { querySetId: string; queriesAdded: number };
  error?: string;
}> {
  try {
    // Verify authentication and get org context
    const { orgId } = await getUserOrgContext();

    const supabase = await createClient();

    // Create query set with org_id
    const { data: querySet, error: querySetError } = await supabase
      .from('query_sets')
      .insert({
        name: data.name,
        description: data.description,
        industry: data.industry,
        focus: data.focus,
        brand_id: data.brandId || null,
        total_queries: 0, // Will be updated by trigger
        org_id: orgId, // Include org_id for RLS
      })
      .select('id')
      .single();

    if (querySetError || !querySet) {
      throw new Error(querySetError?.message || 'Failed to create query set');
    }

    const querySetId = querySet.id;

    // Insert queries
    const { error: queriesError } = await supabase.from('saved_queries').insert(
      data.queries.map((q) => ({
        query_set_id: querySetId,
        query_text: q.text,
        persona: q.persona,
        journey_stage: q.journeyStage,
        category: q.category,
        intent: q.intent,
      }))
    );

    if (queriesError) {
      // Rollback: delete query set if queries failed
      await supabase.from('query_sets').delete().eq('id', querySetId);
      throw new Error(queriesError.message);
    }

    // Add tags if provided
    if (data.tags && data.tags.length > 0) {
      await supabase.from('query_set_tags').insert(
        data.tags.map((tag) => ({
          query_set_id: querySetId,
          tag: tag.toLowerCase(),
        }))
      );
    }

    return {
      success: true,
      data: {
        querySetId,
        queriesAdded: data.queries.length,
      },
    };
  } catch (error) {
    console.error('Save query set error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to save query set',
    };
  }
}

/**
 * Get all query sets
 */
export async function getQuerySets(filters?: {
  industry?: string;
  brandId?: string;
  tag?: string;
  search?: string;
}): Promise<{
  success: boolean;
  data?: QuerySet[];
  error?: string;
}> {
  try {
    // Verify authentication - RLS will filter by org
    await getUserOrgContext();

    const supabase = await createClient();

    // If searching, we need to search across query text as well
    if (filters?.search && filters.search.trim().length > 0) {
      const searchTerm = filters.search.trim();

      // First, find query sets that match by name or description
      let nameDescQuery = supabase
        .from('query_sets')
        .select(`
          *,
          query_set_tags(tag),
          brand_definitions(id, brand_name, domain)
        `)
        .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
        .order('created_at', { ascending: false });

      // Apply other filters to name/desc search
      if (filters.industry) {
        nameDescQuery = nameDescQuery.eq('industry', filters.industry);
      }
      if (filters.brandId) {
        nameDescQuery = nameDescQuery.eq('brand_id', filters.brandId);
      }

      // Second, find query sets that have matching query text
      let queryTextSearch = supabase
        .from('saved_queries')
        .select('query_set_id')
        .ilike('query_text', `%${searchTerm}%`);

      const [nameDescResult, queryTextResult] = await Promise.all([
        nameDescQuery,
        queryTextSearch,
      ]);

      if (nameDescResult.error) {
        throw new Error(nameDescResult.error.message);
      }
      if (queryTextResult.error) {
        throw new Error(queryTextResult.error.message);
      }

      // Get unique query set IDs from query text matches
      const queryTextSetIds = new Set(
        (queryTextResult.data || []).map((q) => q.query_set_id)
      );

      // If we found matches in query text, fetch those query sets
      let queryTextSets: any[] = [];
      if (queryTextSetIds.size > 0) {
        let queryTextSetsQuery = supabase
          .from('query_sets')
          .select(`
            *,
            query_set_tags(tag),
            brand_definitions(id, brand_name, domain)
          `)
          .in('id', Array.from(queryTextSetIds))
          .order('created_at', { ascending: false });

        // Apply other filters
        if (filters.industry) {
          queryTextSetsQuery = queryTextSetsQuery.eq('industry', filters.industry);
        }
        if (filters.brandId) {
          queryTextSetsQuery = queryTextSetsQuery.eq('brand_id', filters.brandId);
        }

        const result = await queryTextSetsQuery;
        if (result.error) {
          throw new Error(result.error.message);
        }
        queryTextSets = result.data || [];
      }

      // Combine results and deduplicate by ID
      const allSets = new Map<string, any>();
      [...(nameDescResult.data || []), ...queryTextSets].forEach((qs) => {
        allSets.set(qs.id, qs);
      });

      // Transform combined data
      const querySets: QuerySet[] = Array.from(allSets.values()).map((qs: QuerySetRow) => ({
        id: qs.id,
        name: qs.name,
        description: qs.description ?? undefined,
        industry: qs.industry,
        focus: qs.focus ?? undefined,
        brandId: qs.brand_id ?? undefined,
        brand: qs.brand_definitions ? {
          id: qs.brand_definitions.id,
          name: qs.brand_definitions.brand_name,
          domain: qs.brand_definitions.domain ?? undefined,
        } : undefined,
        totalQueries: qs.total_queries,
        createdAt: qs.created_at,
        updatedAt: qs.updated_at,
        tags: qs.query_set_tags?.map((t) => t.tag) || [],
        metadata: qs.metadata || undefined,
      }));

      // Fetch prompt template info for query sets that have prompt_template_id in metadata
      const templateIds = querySets
        .map(qs => qs.metadata?.prompt_template_id)
        .filter((id): id is string => !!id);
      
      if (templateIds.length > 0) {
        const { data: templates } = await supabase
          .from('prompt_templates')
          .select('id, name')
          .in('id', templateIds);
        
        if (templates) {
          const templateMap = new Map(templates.map(t => [t.id, t]));
          querySets.forEach(qs => {
            const templateId = qs.metadata?.prompt_template_id;
            if (templateId && templateMap.has(templateId)) {
              const template = templateMap.get(templateId)!;
              qs.promptTemplate = {
                id: template.id,
                name: template.name,
              };
            }
          });
        }
      }

      // Filter by tag if needed (post-query filter)
      let filteredSets = querySets;
      if (filters.tag) {
        filteredSets = querySets.filter((qs) => qs.tags?.includes(filters.tag!.toLowerCase()));
      }

      // Sort by created_at descending (since we combined results)
      filteredSets.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return {
        success: true,
        data: filteredSets,
      };
    }

    // Non-search path (original logic)
    let query = supabase
      .from('query_sets')
      .select(`
        *,
        query_set_tags(tag),
        brand_definitions(id, brand_name, domain)
      `)
      .order('created_at', { ascending: false });

    // Apply filters
    if (filters?.industry) {
      query = query.eq('industry', filters.industry);
    }

    if (filters?.brandId) {
      query = query.eq('brand_id', filters.brandId);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    // Transform data
    const querySets: QuerySet[] = (data || []).map((qs: QuerySetRow) => ({
      id: qs.id,
      name: qs.name,
      description: qs.description ?? undefined,
      industry: qs.industry,
      focus: qs.focus ?? undefined,
      brandId: qs.brand_id ?? undefined,
      brand: qs.brand_definitions ? {
        id: qs.brand_definitions.id,
        name: qs.brand_definitions.brand_name,
        domain: qs.brand_definitions.domain ?? undefined,
      } : undefined,
      totalQueries: qs.total_queries,
      createdAt: qs.created_at,
      updatedAt: qs.updated_at,
      tags: qs.query_set_tags?.map((t) => t.tag) || [],
      metadata: qs.metadata || undefined,
    }));

    // Fetch prompt template info for query sets that have prompt_template_id in metadata
    const templateIds = querySets
      .map(qs => qs.metadata?.prompt_template_id)
      .filter((id): id is string => !!id);
    
    if (templateIds.length > 0) {
      const { data: templates } = await supabase
        .from('prompt_templates')
        .select('id, name')
        .in('id', templateIds);
      
      if (templates) {
        const templateMap = new Map(templates.map(t => [t.id, t]));
        querySets.forEach(qs => {
          const templateId = qs.metadata?.prompt_template_id;
          if (templateId && templateMap.has(templateId)) {
            const template = templateMap.get(templateId)!;
            qs.promptTemplate = {
              id: template.id,
              name: template.name,
            };
          }
        });
      }
    }

    // Filter by tag if needed (post-query filter)
    let filteredSets = querySets;
    if (filters?.tag) {
      filteredSets = querySets.filter((qs) => qs.tags?.includes(filters.tag!.toLowerCase()));
    }

    return {
      success: true,
      data: filteredSets,
    };
  } catch (error) {
    console.error('Get query sets error:', error);
    return {
      success: false,
      error: 'Failed to load query sets',
    };
  }
}

/**
 * Get queries from a specific query set
 */
export async function getQueriesFromSet(
  querySetId: string
): Promise<{
  success: boolean;
  data?: { querySet: QuerySet; queries: SavedQuery[] };
  error?: string;
}> {
  try {
    // Verify authentication - RLS will filter by org
    await getUserOrgContext();

    const supabase = await createClient();

    // Get query set details with brand join
    const { data: querySetData, error: querySetError } = await supabase
      .from('query_sets')
      .select(`
        *,
        query_set_tags(tag),
        brand_definitions(id, brand_name, domain)
      `)
      .eq('id', querySetId)
      .single();

    if (querySetError || !querySetData) {
      console.error('[getQueriesFromSet] Query set fetch error:');
      console.error('  Query set ID:', querySetId);
      console.error('  Error message:', querySetError?.message);
      console.error('  Error code:', querySetError?.code);
      console.error('  Error details:', querySetError?.details);
      console.error('  Full error:', JSON.stringify(querySetError, null, 2));
      throw new Error(querySetError?.message || 'Query set not found');
    }

    // Get queries
    const { data: queriesData, error: queriesError } = await supabase
      .from('saved_queries')
      .select('*')
      .eq('query_set_id', querySetId)
      .order('created_at', { ascending: true });

    if (queriesError) {
      throw new Error(queriesError.message);
    }

    const querySet: QuerySet = {
      id: querySetData.id,
      name: querySetData.name,
      description: querySetData.description ?? undefined,
      industry: querySetData.industry,
      focus: querySetData.focus ?? undefined,
      brandId: querySetData.brand_id ?? undefined,
      brand: querySetData.brand_definitions ? {
        id: querySetData.brand_definitions.id,
        name: querySetData.brand_definitions.brand_name,
        domain: querySetData.brand_definitions.domain ?? undefined,
      } : undefined,
      totalQueries: querySetData.total_queries,
      createdAt: querySetData.created_at,
      updatedAt: querySetData.updated_at,
      tags: querySetData.query_set_tags?.map((t: { tag: string }) => t.tag) || [],
    };

    const queries: SavedQuery[] = (queriesData || []).map((q: SavedQueryRow) => ({
      id: q.id,
      querySetId: q.query_set_id,
      queryText: q.query_text,
      persona: q.persona ?? undefined,
      journeyStage: q.journey_stage
        ? (q.journey_stage as 'awareness' | 'consideration' | 'decision')
        : undefined,
      category: q.category ?? undefined,
      intent: q.intent ?? undefined,
      executionCount: q.execution_count,
      lastExecutedAt: q.last_executed_at ?? undefined,
      createdAt: q.created_at,
    }));

    return {
      success: true,
      data: { querySet, queries },
    };
  } catch (error) {
    console.error('Get queries from set error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load queries',
    };
  }
}

/**
 * Delete a query set (soft delete)
 */
export async function deleteQuerySet(
  querySetId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify authentication - RLS will filter by org
    await getUserOrgContext();

    // Use soft delete instead of hard delete
    const { softDelete } = await import('@/lib/database/soft-delete');
    const deleted = await softDelete('query_sets', querySetId);

    if (!deleted) {
      return {
        success: false,
        error: 'Query set not found or already deleted',
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Delete query set error:', error);
    return {
      success: false,
      error: 'Failed to delete query set',
    };
  }
}

/**
 * Update query execution stats
 */
export async function recordQueryExecution(
  queryId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify authentication - RLS will filter by org
    await getUserOrgContext();

    const supabase = await createClient();

    const { error } = await supabase
      .from('saved_queries')
      .update({
        execution_count: supabase.rpc('increment', { row_id: queryId }),
        last_executed_at: new Date().toISOString(),
      })
      .eq('id', queryId);

    if (error) {
      console.error('Record execution error:', error);
    }

    return { success: true };
  } catch (error) {
    console.error('Record query execution error:', error);
    return { success: false };
  }
}

/**
 * Export a query set as CSV
 */
export async function exportQuerySetCSV(
  querySetId: string
): Promise<{
  success: boolean;
  data?: { content: string; filename: string; contentType: string };
  error?: string;
}> {
  try {
    const result = await getQueriesFromSet(querySetId);

    if (!result.success || !result.data) {
      throw new Error(result.error || 'Failed to load query set');
    }

    const { querySet, queries } = result.data;

    // Build CSV content
    const headers = [
      'Query Text',
      'Persona',
      'Journey Stage',
      'Category',
      'Intent',
      'Execution Count',
      'Last Executed',
    ].join(',');

    const escapeCSV = (value: any) => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = queries.map((q) =>
      [
        escapeCSV(q.queryText),
        escapeCSV(q.persona || ''),
        escapeCSV(q.journeyStage || ''),
        escapeCSV(q.category || ''),
        escapeCSV(q.intent || ''),
        escapeCSV(q.executionCount),
        escapeCSV(
          q.lastExecutedAt ? new Date(q.lastExecutedAt).toLocaleDateString() : ''
        ),
      ].join(',')
    );

    const csv = [
      `# ${querySet.name}`,
      querySet.description ? `# ${querySet.description}` : '',
      `# Industry: ${querySet.industry}`,
      `# Total Queries: ${queries.length}`,
      '',
      headers,
      ...rows,
    ]
      .filter((line) => line !== '')
      .join('\n');

    return {
      success: true,
      data: {
        content: csv,
        filename: `query-set-${querySet.name
          .toLowerCase()
          .replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.csv`,
        contentType: 'text/csv',
      },
    };
  } catch (error) {
    console.error('Export query set CSV error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export query set',
    };
  }
}

/**
 * Export a query set as JSON
 */
export async function exportQuerySetJSON(
  querySetId: string
): Promise<{
  success: boolean;
  data?: { content: string; filename: string; contentType: string };
  error?: string;
}> {
  try {
    const result = await getQueriesFromSet(querySetId);

    if (!result.success || !result.data) {
      throw new Error(result.error || 'Failed to load query set');
    }

    const { querySet, queries } = result.data;

    // Build JSON with metadata
    const exportData = {
      exportDate: new Date().toISOString(),
      querySet: {
        id: querySet.id,
        name: querySet.name,
        description: querySet.description,
        industry: querySet.industry,
        focus: querySet.focus,
        tags: querySet.tags,
        totalQueries: querySet.totalQueries,
        createdAt: querySet.createdAt,
      },
      queries: queries.map((q) => ({
        queryText: q.queryText,
        persona: q.persona,
        journeyStage: q.journeyStage,
        category: q.category,
        intent: q.intent,
        executionCount: q.executionCount,
        lastExecutedAt: q.lastExecutedAt,
      })),
    };

    return {
      success: true,
      data: {
        content: JSON.stringify(exportData, null, 2),
        filename: `query-set-${querySet.name
          .toLowerCase()
          .replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.json`,
        contentType: 'application/json',
      },
    };
  } catch (error) {
    console.error('Export query set JSON error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export query set',
    };
  }
}

/**
 * Export all query sets as JSON (bulk export)
 */
export async function exportAllQuerySetsJSON(): Promise<{
  success: boolean;
  data?: { content: string; filename: string; contentType: string };
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const querySetsResult = await getQuerySets();

    if (!querySetsResult.success || !querySetsResult.data) {
      throw new Error('Failed to load query sets');
    }

    const querySets = querySetsResult.data;

    // Load all queries for each query set
    const querySetsWithQueries = await Promise.all(
      querySets.map(async (qs) => {
        const result = await getQueriesFromSet(qs.id);
        return result.success && result.data
          ? { querySet: result.data.querySet, queries: result.data.queries }
          : null;
      })
    );

    const validQuerySets = querySetsWithQueries.filter((qs) => qs !== null);

    // Build comprehensive export
    const exportData = {
      exportDate: new Date().toISOString(),
      organizationId: orgId,
      totalQuerySets: validQuerySets.length,
      totalQueries: validQuerySets.reduce((sum, qs) => sum + (qs?.queries.length || 0), 0),
      querySets: validQuerySets.map((qs) => ({
        querySet: {
          id: qs!.querySet.id,
          name: qs!.querySet.name,
          description: qs!.querySet.description,
          industry: qs!.querySet.industry,
          focus: qs!.querySet.focus,
          tags: qs!.querySet.tags,
          totalQueries: qs!.querySet.totalQueries,
          createdAt: qs!.querySet.createdAt,
        },
        queries: qs!.queries.map((q) => ({
          queryText: q.queryText,
          persona: q.persona,
          journeyStage: q.journeyStage,
          category: q.category,
          intent: q.intent,
          executionCount: q.executionCount,
          lastExecutedAt: q.lastExecutedAt,
        })),
      })),
    };

    return {
      success: true,
      data: {
        content: JSON.stringify(exportData, null, 2),
        filename: `all-query-sets-${new Date().toISOString().split('T')[0]}.json`,
        contentType: 'application/json',
      },
    };
  } catch (error) {
    console.error('Export all query sets error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export query sets',
    };
  }
}
