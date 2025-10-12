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
  totalQueries: number;
  createdAt: string;
  updatedAt: string;
  tags?: string[];
}

// Supabase response types
interface QuerySetRow {
  id: string;
  name: string;
  description: string | null;
  industry: string;
  focus: string | null;
  total_queries: number;
  created_at: string;
  updated_at: string;
  query_set_tags?: Array<{ tag: string }>;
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

    let query = supabase
      .from('query_sets')
      .select('*, query_set_tags(tag)')
      .order('created_at', { ascending: false });

    // Apply filters
    if (filters?.industry) {
      query = query.eq('industry', filters.industry);
    }

    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`);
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
      totalQueries: qs.total_queries,
      createdAt: qs.created_at,
      updatedAt: qs.updated_at,
      tags: qs.query_set_tags?.map((t) => t.tag) || [],
    }));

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

    // Get query set details
    const { data: querySetData, error: querySetError } = await supabase
      .from('query_sets')
      .select('*, query_set_tags(tag)')
      .eq('id', querySetId)
      .single();

    if (querySetError || !querySetData) {
      throw new Error('Query set not found');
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
 * Delete a query set
 */
export async function deleteQuerySet(
  querySetId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify authentication - RLS will filter by org
    await getUserOrgContext();

    const supabase = await createClient();

    const { error } = await supabase.from('query_sets').delete().eq('id', querySetId);

    if (error) {
      throw new Error(error.message);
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
