'use server';

/**
 * Client Engagement Management Actions
 * Server actions for managing client engagements for multi-client consultant workflows
 */

import { revalidatePath } from 'next/cache';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';
import type {
  ClientEngagement,
  CreateClientEngagementInput,
  UpdateClientEngagementInput,
  ClientEngagementWithStats,
} from '@/types/client-engagement';

// =====================================================
// Client Engagement CRUD Actions
// =====================================================

/**
 * Get all client engagements for the organization
 */
export async function getClientEngagements(): Promise<{
  success: boolean;
  data?: ClientEngagement[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('client_engagements')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching client engagements:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch client engagements',
    };
  }
}

/**
 * Get active client engagements only
 */
export async function getActiveClientEngagements(): Promise<{
  success: boolean;
  data?: ClientEngagement[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('client_engagements')
      .select('*')
      .eq('org_id', orgId)
      .eq('status', 'active')
      .order('name', { ascending: true });

    if (error) throw error;

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error fetching active client engagements:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch active client engagements',
    };
  }
}

/**
 * Get a single client engagement by ID
 */
export async function getClientEngagementById(
  engagementId: string
): Promise<{
  success: boolean;
  data?: ClientEngagement;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('client_engagements')
      .select('*')
      .eq('id', engagementId)
      .eq('org_id', orgId)
      .single();

    if (error) throw error;

    return { success: true, data };
  } catch (error) {
    console.error('Error fetching client engagement:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch client engagement',
    };
  }
}

/**
 * Get client engagement with statistics (brand count, query count, etc.)
 */
export async function getClientEngagementWithStats(
  engagementId: string
): Promise<{
  success: boolean;
  data?: ClientEngagementWithStats;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get engagement
    const { data: engagement, error: engagementError } = await supabase
      .from('client_engagements')
      .select('*')
      .eq('id', engagementId)
      .eq('org_id', orgId)
      .single();

    if (engagementError) throw engagementError;
    if (!engagement) {
      return { success: false, error: 'Client engagement not found' };
    }

    // Get brand count
    const { count: brandCount } = await supabase
      .from('brand_definitions')
      .select('*', { count: 'exact', head: true })
      .eq('client_engagement_id', engagementId)
      .eq('is_active', true);

    // Get query count
    const { count: queryCount } = await supabase
      .from('llm_queries')
      .select('*', { count: 'exact', head: true })
      .eq('client_engagement_id', engagementId);

    // Get last activity date (most recent query)
    const { data: lastQuery } = await supabase
      .from('llm_queries')
      .select('created_at')
      .eq('client_engagement_id', engagementId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    const engagementWithStats: ClientEngagementWithStats = {
      ...engagement,
      brand_count: brandCount || 0,
      query_count: queryCount || 0,
      last_activity_date: lastQuery?.created_at || null,
    };

    return { success: true, data: engagementWithStats };
  } catch (error) {
    console.error('Error fetching client engagement with stats:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch client engagement',
    };
  }
}

/**
 * Create a new client engagement
 */
export async function createClientEngagement(
  input: CreateClientEngagementInput
): Promise<{
  success: boolean;
  data?: ClientEngagement;
  error?: string;
}> {
  try {
    const { orgId, userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Validate name
    if (!input.name || input.name.trim().length < 2) {
      return {
        success: false,
        error: 'Client engagement name must be at least 2 characters',
      };
    }

    // Check for duplicate name in org
    const { data: existing } = await supabase
      .from('client_engagements')
      .select('id')
      .eq('org_id', orgId)
      .eq('name', input.name.trim())
      .single();

    if (existing) {
      return {
        success: false,
        error: 'A client engagement with this name already exists',
      };
    }

    // Create engagement
    const { data, error } = await supabase
      .from('client_engagements')
      .insert({
        org_id: orgId,
        name: input.name.trim(),
        client_domain: input.client_domain?.trim() || null,
        industry_category: input.industry_category || null,
        engagement_start_date: input.engagement_start_date || null,
        engagement_end_date: input.engagement_end_date || null,
        notes: input.notes || null,
        created_by: userId,
        status: 'active',
      })
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/clients');
    revalidatePath('/dashboard');

    return { success: true, data };
  } catch (error) {
    console.error('Error creating client engagement:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create client engagement',
    };
  }
}

/**
 * Update a client engagement
 */
export async function updateClientEngagement(
  engagementId: string,
  input: UpdateClientEngagementInput
): Promise<{
  success: boolean;
  data?: ClientEngagement;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify engagement exists and belongs to org
    const { data: existing } = await supabase
      .from('client_engagements')
      .select('id')
      .eq('id', engagementId)
      .eq('org_id', orgId)
      .single();

    if (!existing) {
      return {
        success: false,
        error: 'Client engagement not found',
      };
    }

    // Check for duplicate name if name is being updated
    if (input.name && input.name.trim() !== existing.name) {
      const { data: duplicate } = await supabase
        .from('client_engagements')
        .select('id')
        .eq('org_id', orgId)
        .eq('name', input.name.trim())
        .neq('id', engagementId)
        .single();

      if (duplicate) {
        return {
          success: false,
          error: 'A client engagement with this name already exists',
        };
      }
    }

    // Build update object
    const updateData: Partial<ClientEngagement> = {};
    if (input.name !== undefined) updateData.name = input.name.trim();
    if (input.client_domain !== undefined) updateData.client_domain = input.client_domain?.trim() || null;
    if (input.industry_category !== undefined) updateData.industry_category = input.industry_category || null;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.engagement_start_date !== undefined) updateData.engagement_start_date = input.engagement_start_date || null;
    if (input.engagement_end_date !== undefined) updateData.engagement_end_date = input.engagement_end_date || null;
    if (input.notes !== undefined) updateData.notes = input.notes || null;

    // Update engagement
    const { data, error } = await supabase
      .from('client_engagements')
      .update(updateData)
      .eq('id', engagementId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/clients');
    revalidatePath(`/dashboard/clients/${engagementId}`);
    revalidatePath('/dashboard');

    return { success: true, data };
  } catch (error) {
    console.error('Error updating client engagement:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update client engagement',
    };
  }
}

/**
 * Archive a client engagement (soft delete)
 */
export async function archiveClientEngagement(
  engagementId: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify engagement exists and belongs to org
    const { data: existing } = await supabase
      .from('client_engagements')
      .select('id, status')
      .eq('id', engagementId)
      .eq('org_id', orgId)
      .single();

    if (!existing) {
      return {
        success: false,
        error: 'Client engagement not found',
      };
    }

    // Update status to archived
    const { error } = await supabase
      .from('client_engagements')
      .update({ status: 'archived' })
      .eq('id', engagementId)
      .eq('org_id', orgId);

    if (error) throw error;

    revalidatePath('/dashboard/clients');
    revalidatePath('/dashboard');

    return { success: true };
  } catch (error) {
    console.error('Error archiving client engagement:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to archive client engagement',
    };
  }
}

/**
 * Delete a client engagement (hard delete - only if no brands/queries)
 */
export async function deleteClientEngagement(
  engagementId: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify engagement exists and belongs to org
    const { data: existing } = await supabase
      .from('client_engagements')
      .select('id')
      .eq('id', engagementId)
      .eq('org_id', orgId)
      .single();

    if (!existing) {
      return {
        success: false,
        error: 'Client engagement not found',
      };
    }

    // Check if engagement has brands or queries
    const { count: brandCount } = await supabase
      .from('brand_definitions')
      .select('*', { count: 'exact', head: true })
      .eq('client_engagement_id', engagementId);

    const { count: queryCount } = await supabase
      .from('llm_queries')
      .select('*', { count: 'exact', head: true })
      .eq('client_engagement_id', engagementId);

    if ((brandCount || 0) > 0 || (queryCount || 0) > 0) {
      return {
        success: false,
        error: 'Cannot delete engagement with associated brands or queries. Archive it instead.',
      };
    }

    // Delete engagement
    const { error } = await supabase
      .from('client_engagements')
      .delete()
      .eq('id', engagementId)
      .eq('org_id', orgId);

    if (error) throw error;

    revalidatePath('/dashboard/clients');
    revalidatePath('/dashboard');

    return { success: true };
  } catch (error) {
    console.error('Error deleting client engagement:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete client engagement',
    };
  }
}

