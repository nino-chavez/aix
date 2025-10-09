/**
 * User Setup Actions
 * Handle post-signup user initialization
 */

'use server';

import { getEnhancedServiceRoleClient } from '@/lib/supabase/enhanced-service-client';
import { requireAuth } from '@/lib/auth/server-auth';
import type { ServiceResult } from '@/lib/types/service-result';

interface UserProfileResult {
  existed: boolean;
}

/**
 * Ensure user profile exists for the current authenticated user
 * This is called after signup to create the initial user profile
 * Uses enhanced service role client with retry logic and proper error handling
 */
export async function ensureUserProfile(): Promise<
  ServiceResult<UserProfileResult>
> {
  // Get current user
  const user = await requireAuth();

  // Use enhanced service role client with retry logic
  const serviceClient = getEnhancedServiceRoleClient();

  // Execute profile creation with elevated privileges
  return await serviceClient.executeWithElevatedPrivileges(
    async (client) => {
      // Check if profile already exists
      const { data: existingProfile } = await client
        .from('user_profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();

      if (existingProfile) {
        return { existed: true };
      }

      // Create profile
      const { error } = await client.from('user_profiles').insert({
        id: user.id,
        full_name: user.user_metadata?.full_name || null,
        avatar_url: user.user_metadata?.avatar_url || null,
      });

      if (error) {
        throw new Error(`Failed to create user profile: ${error.message}`);
      }

      return { existed: false };
    },
    'ensure_user_profile'
  );
}
