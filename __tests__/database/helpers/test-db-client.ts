/**
 * Database Test Client
 * Provides utilities for database testing with proper cleanup
 */

import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables for testing');
}

/**
 * Service role client (bypasses RLS)
 */
export const serviceClient = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Create a client for a specific user (enforces RLS)
 * @param userIdOrEmail - Either the user ID or the email address of the user
 */
export async function createUserClient(userIdOrEmail: string): Promise<SupabaseClient> {
  // Determine if we were passed an email or user ID
  const isEmail = userIdOrEmail.includes('@');

  let userEmail: string;

  if (isEmail) {
    userEmail = userIdOrEmail;
  } else {
    // Look up user's email from auth
    const { data: userData, error: userError } = await serviceClient.auth.admin.getUserById(userIdOrEmail);

    if (userError || !userData || !userData.user) {
      throw new Error(`Failed to get user: ${userError?.message}`);
    }

    userEmail = userData.user.email!;
  }

  // Create a new client for this user
  const client = createClient(supabaseUrl!, supabaseAnonKey!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Sign in with email and password (all test users use same password)
  const { data: authData, error: signInError } = await client.auth.signInWithPassword({
    email: userEmail,
    password: 'test-password-123', // Standard test password from createTestUser
  });

  if (signInError || !authData.session) {
    throw new Error(`Failed to sign in: ${signInError?.message}`);
  }

  return client;
}

/**
 * Cleanup helper to remove test data
 */
export async function cleanupTestData(testIds: {
  organizationIds?: string[];
  userIds?: string[];
  queryIds?: string[];
  querySetIds?: string[];
}) {
  const { organizationIds = [], userIds = [], queryIds = [], querySetIds = [] } = testIds;

  // Delete in reverse dependency order
  if (queryIds.length > 0) {
    await serviceClient.from('llm_queries').delete().in('id', queryIds);
  }

  if (querySetIds.length > 0) {
    await serviceClient.from('query_sets').delete().in('id', querySetIds);
  }

  if (organizationIds.length > 0) {
    await serviceClient.from('organizations').delete().in('id', organizationIds);
  }

  if (userIds.length > 0) {
    await serviceClient.auth.admin.deleteUser(userIds[0]); // Auth users
  }
}

/**
 * Generate unique test identifier
 */
export function generateTestId(prefix: string = 'test'): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 10);
  return `${prefix}-${timestamp}-${random}`;
}
