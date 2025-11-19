'use server';

/**
 * Query Tags Management Actions
 *
 * Server actions for managing query tags and their assignments.
 */

import { revalidatePath } from 'next/cache';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export interface QueryTag {
  id: string;
  org_id: string;
  name: string;
  color?: string;
  category?: string;
  created_at: string;
  query_count?: number;
}

export interface CreateQueryTagInput {
  name: string;
  color?: string;
  category?: string;
}

export interface UpdateQueryTagInput {
  name?: string;
  color?: string;
  category?: string;
}

// =====================================================
// Query Tag CRUD Actions
// =====================================================

/**
 * Get all query tags for the organization
 */
export async function getQueryTags() {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get tags with query counts
    const { data: tags, error: tagsError } = await supabase
      .from('query_tags')
      .select(`
        *,
        query_tag_assignments(count)
      `)
      .eq('org_id', orgId)
      .order('name', { ascending: true });

    if (tagsError) throw tagsError;

    // Transform to include query count
    const tagsWithCounts = (tags || []).map((tag: any) => ({
      ...tag,
      query_count: Array.isArray(tag.query_tag_assignments)
        ? tag.query_tag_assignments.length
        : 0,
    }));

    return { success: true, data: tagsWithCounts };
  } catch (error) {
    console.error('Error fetching query tags:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch query tags',
    };
  }
}

/**
 * Get all queries with a specific tag
 */
export async function getQueriesByTag(tagId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify tag belongs to org
    const { data: tag, error: tagError } = await supabase
      .from('query_tags')
      .select('id')
      .eq('id', tagId)
      .eq('org_id', orgId)
      .single();

    if (tagError || !tag) {
      return {
        success: false,
        error: 'Query tag not found',
      };
    }

    // Get queries with this tag
    const { data: assignments, error: assignmentsError } = await supabase
      .from('query_tag_assignments')
      .select(`
        query_id,
        llm_queries!inner(*)
      `)
      .eq('tag_id', tagId);

    if (assignmentsError) throw assignmentsError;

    const queries = (assignments || []).map((assignment: any) => ({
      ...assignment.llm_queries,
    }));

    return { success: true, data: queries };
  } catch (error) {
    console.error('Error fetching queries by tag:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch queries',
    };
  }
}

/**
 * Create a new query tag
 * Requires: admin or editor role
 */
export async function createQueryTag(input: CreateQueryTagInput) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can create query tags',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_tags')
      .insert({
        org_id: orgId,
        name: input.name,
        color: input.color,
        category: input.category,
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/tags');

    return { success: true, data };
  } catch (error) {
    console.error('Error creating query tag:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create query tag',
    };
  }
}

/**
 * Update a query tag
 * Requires: admin or editor role
 */
export async function updateQueryTag(tagId: string, input: UpdateQueryTagInput) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can update query tags',
      };
    }

    const supabase = await createClient();

    // Verify tag belongs to org
    const { data: existingTag, error: verifyError } = await supabase
      .from('query_tags')
      .select('id')
      .eq('id', tagId)
      .eq('org_id', orgId)
      .single();

    if (verifyError || !existingTag) {
      return {
        success: false,
        error: 'Query tag not found',
      };
    }

    const { data, error } = await supabase
      .from('query_tags')
      .update(input)
      .eq('id', tagId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/tags');

    return { success: true, data };
  } catch (error) {
    console.error('Error updating query tag:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update query tag',
    };
  }
}

/**
 * Delete a query tag
 * Requires: admin role
 * Note: Cascade deletes assignments via foreign key
 */
export async function deleteQueryTag(tagId: string) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only admins can delete query tags',
      };
    }

    const supabase = await createClient();

    // Verify tag belongs to org
    const { data: existingTag, error: verifyError } = await supabase
      .from('query_tags')
      .select('id')
      .eq('id', tagId)
      .eq('org_id', orgId)
      .single();

    if (verifyError || !existingTag) {
      return {
        success: false,
        error: 'Query tag not found',
      };
    }

    const { error } = await supabase
      .from('query_tags')
      .delete()
      .eq('id', tagId)
      .eq('org_id', orgId);

    if (error) throw error;

    revalidatePath('/dashboard/queries');
    revalidatePath('/dashboard/queries/tags');

    return { success: true };
  } catch (error) {
    console.error('Error deleting query tag:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete query tag',
    };
  }
}

// =====================================================
// Query Tag Assignment Actions
// =====================================================

/**
 * Tag queries (bulk operation)
 * Requires: admin or editor role
 */
export async function tagQueries(queryIds: string[], tagIds: string[]) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can tag queries',
      };
    }

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No query IDs provided',
      };
    }

    if (!tagIds || tagIds.length === 0) {
      return {
        success: false,
        error: 'No tag IDs provided',
      };
    }

    const supabase = await createClient();

    // Verify all tags belong to org
    const { data: tags, error: tagsError } = await supabase
      .from('query_tags')
      .select('id')
      .eq('org_id', orgId)
      .in('id', tagIds);

    if (tagsError) throw tagsError;

    if (!tags || tags.length !== tagIds.length) {
      return {
        success: false,
        error: 'One or more tags not found or do not belong to your organization',
      };
    }

    // Check for existing assignments to avoid duplicates
    const { data: existingAssignments, error: existingError } = await supabase
      .from('query_tag_assignments')
      .select('query_id, tag_id')
      .in('query_id', queryIds)
      .in('tag_id', tagIds);

    if (existingError) throw existingError;

    const existingSet = new Set(
      (existingAssignments || []).map((a) => `${a.query_id}:${a.tag_id}`)
    );

    // Create assignments for all combinations
    const assignmentsToInsert: Array<{ query_id: string; tag_id: string }> = [];
    for (const queryId of queryIds) {
      for (const tagId of tagIds) {
        const key = `${queryId}:${tagId}`;
        if (!existingSet.has(key)) {
          assignmentsToInsert.push({ query_id: queryId, tag_id: tagId });
        }
      }
    }

    if (assignmentsToInsert.length === 0) {
      return {
        success: true,
        data: { added: 0, skipped: queryIds.length * tagIds.length },
        message: 'All tags are already assigned to these queries',
      };
    }

    // Insert new assignments
    const { error: insertError } = await supabase
      .from('query_tag_assignments')
      .insert(assignmentsToInsert);

    if (insertError) throw insertError;

    revalidatePath('/dashboard/queries');

    return {
      success: true,
      data: {
        added: assignmentsToInsert.length,
        skipped: queryIds.length * tagIds.length - assignmentsToInsert.length,
      },
    };
  } catch (error) {
    console.error('Error tagging queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to tag queries',
    };
  }
}

/**
 * Untag queries (bulk operation)
 * Requires: admin or editor role
 */
export async function untagQueries(queryIds: string[], tagIds: string[]) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can untag queries',
      };
    }

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No query IDs provided',
      };
    }

    if (!tagIds || tagIds.length === 0) {
      return {
        success: false,
        error: 'No tag IDs provided',
      };
    }

    const supabase = await createClient();

    // Verify all tags belong to org
    const { data: tags, error: tagsError } = await supabase
      .from('query_tags')
      .select('id')
      .eq('org_id', orgId)
      .in('id', tagIds);

    if (tagsError) throw tagsError;

    if (!tags || tags.length !== tagIds.length) {
      return {
        success: false,
        error: 'One or more tags not found or do not belong to your organization',
      };
    }

    // Remove assignments
    const { error } = await supabase
      .from('query_tag_assignments')
      .delete()
      .in('query_id', queryIds)
      .in('tag_id', tagIds);

    if (error) throw error;

    revalidatePath('/dashboard/queries');

    return {
      success: true,
      data: { removed: queryIds.length * tagIds.length },
    };
  } catch (error) {
    console.error('Error untagging queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to untag queries',
    };
  }
}

