/**
 * User Setup Actions
 * Handle post-signup user initialization
 */

'use server';

import { getServerSupabase } from '@/lib/supabase/server-client';
import { requireAuth } from '@/lib/auth/server-auth';

/**
 * Ensure user profile exists for the current authenticated user
 * This is called after signup to create the initial user profile
 * Uses service role to bypass RLS for initial creation
 */
export async function ensureUserProfile() {
  try {
    // Get current user
    const user = await requireAuth();

    // Use service role client to bypass RLS for profile creation
    const adminClient = getServerSupabase();

    // Check if profile already exists
    const { data: existingProfile } = await adminClient
      .from('user_profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (existingProfile) {
      return { success: true, existed: true };
    }

    // Create profile
    const { error } = await adminClient
      .from('user_profiles')
      .insert({
        id: user.id,
        full_name: user.user_metadata?.full_name || null,
        avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.avatar_url || null,
      });

    if (error) {
      console.error('Failed to create user profile:', error);
      return { success: false, error: error.message };
    }

    return { success: true, existed: false };
  } catch (error) {
    console.error('Error in ensureUserProfile:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
