/**
 * Server-side Authentication Utilities
 * For use in server actions to verify user authentication
 */

import { cookies } from 'next/headers';
import { createClient } from '@supabase/supabase-js';

/**
 * Get current authenticated user from server action
 * Returns user if authenticated, null otherwise
 */
export async function getAuthenticatedUser() {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Supabase configuration missing');
    }

    // Create client with cookies for session management
    const cookieStore = await cookies();
    const authToken = cookieStore.get('sb-access-token')?.value;

    if (!authToken) {
      return null;
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get user from session
    const { data: { user }, error } = await supabase.auth.getUser(authToken);

    if (error || !user) {
      return null;
    }

    return user;
  } catch (error) {
    console.error('Get authenticated user error:', error);
    return null;
  }
}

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
 * Check if user has admin role
 * For future use when role-based access control is implemented
 */
export async function isAdmin(): Promise<boolean> {
  const user = await getAuthenticatedUser();

  if (!user) {
    return false;
  }

  // TODO: Implement role checking when user roles are added
  // For now, check user metadata or a separate admin_users table
  // const { data } = await supabase
  //   .from('admin_users')
  //   .select('id')
  //   .eq('user_id', user.id)
  //   .single();

  // return !!data;

  return false;
}
