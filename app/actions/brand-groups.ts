'use server';

/**
 * Brand Groups Management Actions
 *
 * Server actions for managing brand groups and their members.
 */

import { revalidatePath } from 'next/cache';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';
import type { BrandGroup } from '@/types/brands';

// =====================================================
// Types
// =====================================================

export interface CreateBrandGroupInput {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateBrandGroupInput {
  name?: string;
  description?: string;
  color?: string;
  icon?: string;
  metadata?: Record<string, unknown>;
}

export interface BrandGroupWithMembers extends BrandGroup {
  member_count?: number;
  members?: Array<{
    brand_id: string;
    brand_name: string;
    added_at: string;
  }>;
}

// =====================================================
// Brand Group CRUD Actions
// =====================================================

/**
 * Get all brand groups for the organization
 */
export async function getBrandGroups() {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get groups with member counts
    const { data: groups, error: groupsError } = await supabase
      .from('brand_groups')
      .select(`
        *,
        brand_group_members(count)
      `)
      .eq('org_id', orgId)
      .order('name', { ascending: true });

    if (groupsError) throw groupsError;

    // Transform to include member count
    const groupsWithCounts = (groups || []).map((group: any) => ({
      ...group,
      member_count: Array.isArray(group.brand_group_members)
        ? group.brand_group_members.length
        : 0,
    }));

    return { success: true, data: groupsWithCounts };
  } catch (error) {
    console.error('Error fetching brand groups:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch brand groups',
    };
  }
}

/**
 * Get a single brand group by ID with members
 */
export async function getBrandGroupWithMembers(groupId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get group
    const { data: group, error: groupError } = await supabase
      .from('brand_groups')
      .select('*')
      .eq('id', groupId)
      .eq('org_id', orgId)
      .single();

    if (groupError) throw groupError;

    // Get members with brand details
    const { data: members, error: membersError } = await supabase
      .from('brand_group_members')
      .select(`
        brand_id,
        added_at,
        brand_definitions!inner(brand_name)
      `)
      .eq('brand_group_id', groupId)
      .order('added_at', { ascending: false });

    if (membersError) throw membersError;

    const membersWithNames = (members || []).map((member: any) => ({
      brand_id: member.brand_id,
      brand_name: member.brand_definitions?.brand_name || 'Unknown',
      added_at: member.added_at,
    }));

    return {
      success: true,
      data: {
        ...group,
        members: membersWithNames,
        member_count: membersWithNames.length,
      } as BrandGroupWithMembers,
    };
  } catch (error) {
    console.error('Error fetching brand group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch brand group',
    };
  }
}

/**
 * Get all brands in a group
 */
export async function getBrandsByGroup(groupId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify group belongs to org
    const { data: group, error: groupError } = await supabase
      .from('brand_groups')
      .select('id')
      .eq('id', groupId)
      .eq('org_id', orgId)
      .single();

    if (groupError || !group) {
      return {
        success: false,
        error: 'Brand group not found',
      };
    }

    // Get brands in group
    const { data: members, error: membersError } = await supabase
      .from('brand_group_members')
      .select(`
        brand_id,
        brand_definitions!inner(*)
      `)
      .eq('brand_group_id', groupId);

    if (membersError) throw membersError;

    const brands = (members || []).map((member: any) => ({
      ...member.brand_definitions,
    }));

    return { success: true, data: brands };
  } catch (error) {
    console.error('Error fetching brands by group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch brands',
    };
  }
}

/**
 * Create a new brand group
 * Requires: admin or editor role
 */
export async function createBrandGroup(input: CreateBrandGroupInput) {
  try {
    const { userId, orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can create brand groups',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('brand_groups')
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

    revalidatePath('/dashboard/brands');
    revalidatePath('/dashboard/brands/groups');

    return { success: true, data };
  } catch (error) {
    console.error('Error creating brand group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create brand group',
    };
  }
}

/**
 * Update a brand group
 * Requires: admin or editor role
 */
export async function updateBrandGroup(groupId: string, input: UpdateBrandGroupInput) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can update brand groups',
      };
    }

    const supabase = await createClient();

    // Verify group belongs to org
    const { data: existingGroup, error: verifyError } = await supabase
      .from('brand_groups')
      .select('id')
      .eq('id', groupId)
      .eq('org_id', orgId)
      .single();

    if (verifyError || !existingGroup) {
      return {
        success: false,
        error: 'Brand group not found',
      };
    }

    const { data, error } = await supabase
      .from('brand_groups')
      .update({
        ...input,
        updated_at: new Date().toISOString(),
      })
      .eq('id', groupId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw error;

    revalidatePath('/dashboard/brands');
    revalidatePath('/dashboard/brands/groups');

    return { success: true, data };
  } catch (error) {
    console.error('Error updating brand group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update brand group',
    };
  }
}

/**
 * Delete a brand group
 * Requires: admin role
 * Note: Cascade deletes members via foreign key
 */
export async function deleteBrandGroup(groupId: string) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only admins can delete brand groups',
      };
    }

    const supabase = await createClient();

    // Verify group belongs to org
    const { data: existingGroup, error: verifyError } = await supabase
      .from('brand_groups')
      .select('id')
      .eq('id', groupId)
      .eq('org_id', orgId)
      .single();

    if (verifyError || !existingGroup) {
      return {
        success: false,
        error: 'Brand group not found',
      };
    }

    const { error } = await supabase
      .from('brand_groups')
      .delete()
      .eq('id', groupId)
      .eq('org_id', orgId);

    if (error) throw error;

    revalidatePath('/dashboard/brands');
    revalidatePath('/dashboard/brands/groups');

    return { success: true };
  } catch (error) {
    console.error('Error deleting brand group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete brand group',
    };
  }
}

// =====================================================
// Brand Group Member Actions
// =====================================================

/**
 * Add brands to a group (bulk operation)
 * Requires: admin or editor role
 */
export async function addBrandsToGroup(groupId: string, brandIds: string[]) {
  try {
    const { userId, orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can add brands to groups',
      };
    }

    if (!brandIds || brandIds.length === 0) {
      return {
        success: false,
        error: 'No brand IDs provided',
      };
    }

    const supabase = await createClient();

    // Verify group belongs to org
    const { data: group, error: groupError } = await supabase
      .from('brand_groups')
      .select('id')
      .eq('id', groupId)
      .eq('org_id', orgId)
      .single();

    if (groupError || !group) {
      return {
        success: false,
        error: 'Brand group not found',
      };
    }

    // Verify all brands belong to org
    const { data: brands, error: brandsError } = await supabase
      .from('brand_definitions')
      .select('id')
      .eq('org_id', orgId)
      .in('id', brandIds);

    if (brandsError) throw brandsError;

    if (!brands || brands.length !== brandIds.length) {
      return {
        success: false,
        error: 'One or more brands not found or do not belong to your organization',
      };
    }

    // Check for existing members to avoid duplicates
    const { data: existingMembers, error: existingError } = await supabase
      .from('brand_group_members')
      .select('brand_id')
      .eq('brand_group_id', groupId)
      .in('brand_id', brandIds);

    if (existingError) throw existingError;

    const existingBrandIds = new Set((existingMembers || []).map((m) => m.brand_id));
    const newBrandIds = brandIds.filter((id) => !existingBrandIds.has(id));

    if (newBrandIds.length === 0) {
      return {
        success: true,
        data: { added: 0, skipped: brandIds.length },
        message: 'All brands are already in the group',
      };
    }

    // Insert new members
    const membersToInsert = newBrandIds.map((brandId) => ({
      brand_group_id: groupId,
      brand_id: brandId,
      added_by: userId,
    }));

    const { error: insertError } = await supabase
      .from('brand_group_members')
      .insert(membersToInsert);

    if (insertError) throw insertError;

    revalidatePath('/dashboard/brands');
    revalidatePath('/dashboard/brands/groups');

    return {
      success: true,
      data: {
        added: newBrandIds.length,
        skipped: brandIds.length - newBrandIds.length,
      },
    };
  } catch (error) {
    console.error('Error adding brands to group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add brands to group',
    };
  }
}

/**
 * Remove brands from a group (bulk operation)
 * Requires: admin or editor role
 */
export async function removeBrandsFromGroup(groupId: string, brandIds: string[]) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can remove brands from groups',
      };
    }

    if (!brandIds || brandIds.length === 0) {
      return {
        success: false,
        error: 'No brand IDs provided',
      };
    }

    const supabase = await createClient();

    // Verify group belongs to org
    const { data: group, error: groupError } = await supabase
      .from('brand_groups')
      .select('id')
      .eq('id', groupId)
      .eq('org_id', orgId)
      .single();

    if (groupError || !group) {
      return {
        success: false,
        error: 'Brand group not found',
      };
    }

    // Remove members
    const { error } = await supabase
      .from('brand_group_members')
      .delete()
      .eq('brand_group_id', groupId)
      .in('brand_id', brandIds);

    if (error) throw error;

    revalidatePath('/dashboard/brands');
    revalidatePath('/dashboard/brands/groups');

    return {
      success: true,
      data: { removed: brandIds.length },
    };
  } catch (error) {
    console.error('Error removing brands from group:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to remove brands from group',
    };
  }
}

