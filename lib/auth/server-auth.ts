/**
 * Server-side Authentication Utilities
 * For use in server actions and server components to verify user authentication
 */

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { cache } from 'react';
import type { User } from '@supabase/supabase-js';

/**
 * Get Supabase server client with cookie access
 * Cached per request
 */
const getSupabaseServer = cache(async () => {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  );
});

/**
 * Get current authenticated user from server
 * Returns user if authenticated, null otherwise
 * Cached per request
 */
export const getAuthenticatedUser = cache(async (): Promise<User | null> => {
  try {
    const supabase = await getSupabaseServer();

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  } catch (error) {
    console.error('Get authenticated user error:', error);
    return null;
  }
});

/**
 * Require authentication in server action
 * Throws error if user is not authenticated
 */
export async function requireAuth() {
  const user = await getAuthenticatedUser();

  if (!user) {
    throw new Error('Unauthorized. Please sign in to access this resource.');
  }

  return user;
}

/**
 * Get user's organization ID and role
 * Returns null if user not authenticated or not member of any org
 */
export async function getUserOrg(userId: string): Promise<{
  orgId: string;
  role: string;
} | null> {
  try {
    const supabase = await getSupabaseServer();

    const { data, error } = await supabase
      .from('organization_members')
      .select('org_id, role')
      .eq('user_id', userId)
      .order('joined_at', { ascending: true })
      .limit(1)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      orgId: data.org_id,
      role: data.role,
    };
  } catch (error) {
    console.error('Get user org error:', error);
    return null;
  }
}

/**
 * Check if user has specific role in organization
 */
export async function hasRole(
  userId: string,
  orgId: string,
  requiredRole: 'admin' | 'editor' | 'analyst' | 'viewer'
): Promise<boolean> {
  try {
    const supabase = await getSupabaseServer();

    const { data, error } = await supabase
      .from('organization_members')
      .select('role')
      .eq('user_id', userId)
      .eq('org_id', orgId)
      .single();

    if (error || !data) {
      return false;
    }

    // Role hierarchy: admin > editor > analyst > viewer
    const roleHierarchy: Record<string, number> = {
      viewer: 0,
      analyst: 1,
      editor: 2,
      admin: 3,
    };

    const userRoleLevel = roleHierarchy[data.role] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole] || 0;

    return userRoleLevel >= requiredRoleLevel;
  } catch (error) {
    console.error('Has role check error:', error);
    return false;
  }
}

/**
 * Check if user is admin in their organization
 */
export async function isAdmin(userId: string): Promise<boolean> {
  const orgData = await getUserOrg(userId);
  if (!orgData) return false;

  return orgData.role === 'admin';
}

/**
 * Require specific role for operation
 * Throws error if user doesn't have required role
 */
export async function requireRole(
  userId: string,
  orgId: string,
  requiredRole: 'admin' | 'editor' | 'analyst' | 'viewer'
): Promise<void> {
  const hasRequiredRole = await hasRole(userId, orgId, requiredRole);

  if (!hasRequiredRole) {
    throw new Error(`Insufficient permissions. Required role: ${requiredRole}`);
  }
}
