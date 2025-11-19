'use server';

/**
 * Query Collections Management Actions
 *
 * Server actions for managing query collections and their members.
 */

import { revalidatePath } from 'next/cache';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export interface QueryCollection {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  metadata?: Record<string, unknown>;
  created_by?: string;
  created_at: string;
  updated_at: string;
  query_count?: number;
}

export interface CreateQueryCollectionInput {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateQueryCollectionInput {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  metadata?: Record<string, unknown>;
}

export interface QueryCollectionWithQueries extends QueryCollection {
  queries?: Array<{
    query_id: string;
    query_text: string;
    added_at: string;
  }>;
}

// =====================================================
// Query Collection CRUD Actions
// =====================================================

/**
 * Get all query collections for the organization
 */
export async function getQueryCollections() {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get collections with query counts
    const { data: collections, error: collectionsError } = await supabase
      .from('query_collections')
      .select(`
        *,
        query_collection_members(count)
      `)
      .eq('org_id', orgId)
      .order('name', { ascending: true });

    if (collectionsError) throw collectionsError;

    // Transform to include query count
    const collectionsWithCounts = (collections || []).map((collection: any) => ({
      ...collection,
      query_count: Array.isArray(collection.query_collection_members)
        ? collection.query_collection_members.length
        : 0,
    }));

    return { success: true, data: collectionsWithCounts };
  } catch (error) {
    console.error('Error fetching query collections:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch query collections',
    };
  }
}

/**
 * Get a single query collection by ID with queries
 */
export async function getCollectionWithQueries(collectionId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get collection
    const { data: collection, error: collectionError } = await supabase
      .from('query_collections')
      .select('*')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (collectionError) throw collectionError;

    // Get queries in collection
    const { data: members, error: membersError } = await supabase
      .from('query_collection_members')
      .select(`
        query_id,
        added_at,
        llm_queries!inner(query_text)
      `)
      .eq('collection_id', collectionId)
      .order('added_at', { ascending: false });

    if (membersError) throw membersError;

    const queries = (members || []).map((member: any) => ({
      query_id: member.query_id,
      query_text: member.llm_queries?.query_text || 'Unknown',
      added_at: member.added_at,
    }));

    return {
      success: true,
      data: {
        ...collection,
        queries,
        query_count: queries.length,
      } as QueryCollectionWithQueries,
    };
  } catch (error) {
    console.error('Error fetching query collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch query collection',
    };
  }
}

/**
 * Get all queries in a collection
 */
export async function getQueriesByCollection(collectionId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify collection belongs to org
    const { data: collection, error: collectionError } = await supabase
      .from('query_collections')
      .select('id')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (collectionError || !collection) {
      return {
        success: false,
        error: 'Query collection not found',
      };
    }

    // Get queries in collection
    const { data: members, error: membersError } = await supabase
      .from('query_collection_members')
      .select(`
        query_id,
        llm_queries!inner(*)
      `)
      .eq('collection_id', collectionId);

    if (membersError) throw membersError;

    const queries = (members || []).map((member: any) => ({
      ...member.llm_queries,
    }));

    return { success: true, data: queries };
  } catch (error) {
    console.error('Error fetching queries by collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch queries',
    };
  }
}

/**
 * Create a new query collection
 * Requires: admin or editor role
 */
export async function createQueryCollection(input: CreateQueryCollectionInput) {
  try {
    const { userId, orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can create query collections',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_collections')
      .insert({
        org_id: orgId,
        name: input.name,
        description: input.description,
        color: input.color,
        icon: input.icon,
        metadata: input.metadata || {},
        created_by: userId,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/collections');

    return { success: true, data };
  } catch (error) {
    console.error('Error creating query collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create query collection',
    };
  }
}

/**
 * Update a query collection
 * Requires: admin or editor role
 */
export async function updateQueryCollection(
  collectionId: string,
  input: UpdateQueryCollectionInput
) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can update query collections',
      };
    }

    const supabase = await createClient();

    // Verify collection belongs to org
    const { data: existingCollection, error: verifyError } = await supabase
      .from('query_collections')
      .select('id')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (verifyError || !existingCollection) {
      return {
        success: false,
        error: 'Query collection not found',
      };
    }

    const { data, error } = await supabase
      .from('query_collections')
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/collections');

    return { success: true, data };
  } catch (error) {
    console.error('Error updating query collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update query collection',
    };
  }
}

/**
 * Delete a query collection
 * Requires: admin role
 * Note: Cascade deletes members via foreign key
 */
export async function deleteQueryCollection(collectionId: string) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only admins can delete query collections',
      };
    }

    const supabase = await createClient();

    // Verify collection belongs to org
    const { data: existingCollection, error: verifyError } = await supabase
      .from('query_collections')
      .select('id')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (verifyError || !existingCollection) {
      return {
        success: false,
        error: 'Query collection not found',
      };
    }

    const { error } = await supabase
      .from('query_collections')
      .delete()
      .eq('id', collectionId)
      .eq('org_id', orgId);

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/collections');

    return { success: true };
  } catch (error) {
    console.error('Error deleting query collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete query collection',
    };
  }
}

// =====================================================
// Query Collection Member Actions
// =====================================================

/**
 * Add queries to a collection (bulk operation)
 * Requires: admin or editor role
 */
export async function addQueriesToCollection(collectionId: string, queryIds: string[]) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can add queries to collections',
      };
    }

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No query IDs provided',
      };
    }

    const supabase = await createClient();

    // Verify collection belongs to org
    const { data: collection, error: collectionError } = await supabase
      .from('query_collections')
      .select('id')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (collectionError || !collection) {
      return {
        success: false,
        error: 'Query collection not found',
      };
    }

    // Check for existing members to avoid duplicates
    const { data: existingMembers, error: existingError } = await supabase
      .from('query_collection_members')
      .select('query_id')
      .eq('collection_id', collectionId)
      .in('query_id', queryIds);

    if (existingError) throw existingError;

    const existingQueryIds = new Set((existingMembers || []).map((m) => m.query_id));
    const newQueryIds = queryIds.filter((id) => !existingQueryIds.has(id));

    if (newQueryIds.length === 0) {
      return {
        success: true,
        data: { added: 0, skipped: queryIds.length },
        message: 'All queries are already in the collection',
      };
    }

    // Insert new members
    const membersToInsert = newQueryIds.map((queryId) => ({
      collection_id: collectionId,
      query_id: queryId,
    }));

    const { error: insertError } = await supabase
      .from('query_collection_members')
      .insert(membersToInsert);

    if (insertError) throw insertError;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/collections');

    return {
      success: true,
      data: {
        added: newQueryIds.length,
        skipped: queryIds.length - newQueryIds.length,
      },
    };
  } catch (error) {
    console.error('Error adding queries to collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add queries to collection',
    };
  }
}

/**
 * Remove queries from a collection (bulk operation)
 * Requires: admin or editor role
 */
export async function removeQueriesFromCollection(collectionId: string, queryIds: string[]) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can remove queries from collections',
      };
    }

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No query IDs provided',
      };
    }

    const supabase = await createClient();

    // Verify collection belongs to org
    const { data: collection, error: collectionError } = await supabase
      .from('query_collections')
      .select('id')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (collectionError || !collection) {
      return {
        success: false,
        error: 'Query collection not found',
      };
    }

    // Remove members
    const { error } = await supabase
      .from('query_collection_members')
      .delete()
      .eq('collection_id', collectionId)
      .in('query_id', queryIds);

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/collections');

    return {
      success: true,
      data: { removed: queryIds.length },
    };
  } catch (error) {
    console.error('Error removing queries from collection:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to remove queries from collection',
    };
  }
}

