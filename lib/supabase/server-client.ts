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

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is missing. Check environment variables.');
  }

  if (!supabaseKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is missing. Check environment variables in Vercel.');
  }

  // Validate that this looks like a service role key (starts with 'eyJ' and is long)
  // Service role keys are JWT tokens, typically 200+ characters
  if (!supabaseKey.startsWith('eyJ') || supabaseKey.length < 200) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY appears to be invalid. ' +
      'Ensure you are using the service_role key (not the anon key) from Supabase Dashboard → Settings → API. ' +
      `Key starts with: ${supabaseKey.substring(0, 10)}...`
    );
  }

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
