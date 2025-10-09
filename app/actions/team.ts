/**
 * Server actions for team management
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { revalidatePath } from 'next/cache';

export interface TeamMember {
  id: string;
  org_id: string;
  user_id: string;
  role: 'admin' | 'editor' | 'analyst' | 'viewer';
  joined_at: string;
  invited_by: string | null;
  user_profiles: {
    full_name: string | null;
    avatar_url: string | null;
  };
  auth_users: {
    email: string;
  };
}

export interface PendingInvite {
  id: string;
  email: string;
  role: string;
  token: string;
  invited_by: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
  inviter_profile: {
    full_name: string | null;
  };
}

/**
 * Get all team members for the current organization
 */
export async function getTeamMembers(): Promise<{
  success: boolean;
  data?: TeamMember[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('organization_members')
      .select(`
        *,
        user_profiles!user_id (
          full_name,
          avatar_url
        )
      `)
      .eq('org_id', orgId)
      .order('joined_at', { ascending: true });

    if (error) {
      return { success: false, error: error.message };
    }

    // Get user emails from auth.users (need to do this separately)
    const membersWithEmails = await Promise.all(
      (data || []).map(async (member) => {
        const { data: userData } = await supabase.auth.admin.getUserById(
          member.user_id
        );

        return {
          ...member,
          auth_users: {
            email: userData?.user?.email || 'Unknown',
          },
        };
      })
    );

    return { success: true, data: membersWithEmails as TeamMember[] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get pending invites for the current organization
 */
export async function getPendingInvites(): Promise<{
  success: boolean;
  data?: PendingInvite[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('invites')
      .select(`
        *,
        inviter_profile:user_profiles!invited_by (
          full_name
        )
      `)
      .eq('org_id', orgId)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, data: data as PendingInvite[] };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Update a team member's role
 */
export async function updateMemberRole(
  userId: string,
  newRole: 'admin' | 'editor' | 'analyst' | 'viewer'
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, userId: currentUserId, role: currentUserRole } = await getUserOrgContext();

    // Only admins can change roles
    if (currentUserRole !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can change member roles',
      };
    }

    // Prevent removing your own admin access
    if (userId === currentUserId && newRole !== 'admin') {
      return {
        success: false,
        error: 'You cannot remove your own admin access',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('organization_members')
      .update({ role: newRole })
      .eq('org_id', orgId)
      .eq('user_id', userId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/dashboard/settings/team');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Remove a team member from the organization
 */
export async function removeMember(userId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, userId: currentUserId, role: currentUserRole } = await getUserOrgContext();

    // Only admins can remove members
    if (currentUserRole !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can remove members',
      };
    }

    // Prevent removing yourself
    if (userId === currentUserId) {
      return {
        success: false,
        error: 'You cannot remove yourself from the organization',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('organization_members')
      .delete()
      .eq('org_id', orgId)
      .eq('user_id', userId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/dashboard/settings/team');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Send an invitation to join the organization
 */
export async function inviteUser(
  email: string,
  role: 'admin' | 'editor' | 'analyst' | 'viewer'
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, userId } = await getUserOrgContext();

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        success: false,
        error: 'Invalid email address',
      };
    }

    const supabase = await createClient();

    // Check if user is already a member
    const { data: existingMember } = await supabase
      .from('organization_members')
      .select('user_id')
      .eq('org_id', orgId);

    // We can't easily check if email matches existing user without admin access
    // So we'll just create the invite and let the acceptance flow handle duplicates

    // Generate invite token
    const token = crypto.randomUUID();
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

    const { error } = await supabase.from('invites').insert({
      org_id: orgId,
      email: email.toLowerCase(),
      role,
      token,
      invited_by: userId,
      expires_at: expiresAt.toISOString(),
    });

    if (error) {
      // Check for duplicate invite
      if (error.code === '23505') {
        return {
          success: false,
          error: 'An active invitation already exists for this email',
        };
      }
      return { success: false, error: error.message };
    }

    // TODO: Send email with invitation link
    // For now, we just create the invite in the database

    revalidatePath('/dashboard/settings/team');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Cancel a pending invite
 */
export async function cancelInvite(inviteId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Only admins can cancel invites
    if (role !== 'admin') {
      return {
        success: false,
        error: 'Only administrators can cancel invitations',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('invites')
      .delete()
      .eq('id', inviteId)
      .eq('org_id', orgId);

    if (error) {
      return { success: false, error: error.message };
    }

    revalidatePath('/dashboard/settings/team');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
