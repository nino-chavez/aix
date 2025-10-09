/**
 * Server-side Supabase Client
 * Uses service role key to bypass RLS for admin operations
 */

import { createClient } from '@supabase/supabase-js';

/**
 * Get Supabase client with service role key
 * IMPORTANT: Only use in server actions (never expose to client)
 */
export function getServerSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase configuration missing. Check environment variables.');
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
