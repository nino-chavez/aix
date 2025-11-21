/**
 * Helper utility to get authenticated user's organization context
 * For use in Server Actions and API Routes
 */

'use server';

import { getAuthenticatedUser, getUserOrg } from './server-auth';

export interface UserOrgContext {
  userId: string;
  orgId: string;
  role: string;
  clientEngagementId?: string; // Optional client engagement context
}

/**
 * Get the current user's organization context
 * Throws error if user is not authenticated or not a member of any organization
 */
export async function getUserOrgContext(): Promise<UserOrgContext> {
  // Get authenticated user
  const user = await getAuthenticatedUser();

  if (!user) {
    throw new Error('Authentication required. Please sign in to access this resource.');
  }

  // Get user's organization
  const orgData = await getUserOrg(user.id);

  if (!orgData) {
    throw new Error('No organization found. Please complete onboarding or contact your administrator.');
  }

  return {
    userId: user.id,
    orgId: orgData.orgId,
    role: orgData.role,
  };
}

/**
 * Get user org context with fallback (returns null instead of throwing)
 * Useful for optional auth scenarios
 */
export async function getUserOrgContextOptional(): Promise<UserOrgContext | null> {
  try {
    return await getUserOrgContext();
  } catch {
    return null;
  }
}

/**
 * Get user org context with optional client engagement ID
 * Client engagement ID should be passed from client-side context
 */
export async function getUserClientEngagementContext(
  clientEngagementId?: string | null
): Promise<UserOrgContext> {
  const context = await getUserOrgContext();
  
  if (clientEngagementId) {
    // Verify the engagement belongs to the user's org
    const { createClient } = await import('@/lib/supabase/server');
    const supabase = await createClient();
    
    const { data: engagement } = await supabase
      .from('client_engagements')
      .select('id')
      .eq('id', clientEngagementId)
      .eq('org_id', context.orgId)
      .single();
    
    if (engagement) {
      return {
        ...context,
        clientEngagementId: engagement.id,
      };
    }
  }
  
  return context;
}
