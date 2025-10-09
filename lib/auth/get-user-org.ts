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
