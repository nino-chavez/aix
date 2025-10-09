import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getServerSupabase } from '@/lib/supabase/server-client';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { data } = await supabase.auth.exchangeCodeForSession(code);

    // Handle new user profile creation (application logic, not database trigger)
    if (data.user) {
      await ensureUserProfile(data.user);
    }
  }

  // URL to redirect to after sign in process completes
  return NextResponse.redirect(new URL('/onboarding', request.url));
}

/**
 * Ensure user profile exists for authenticated user
 * Uses service role to bypass RLS for initial profile creation
 */
async function ensureUserProfile(user: { id: string; user_metadata: Record<string, any> }) {
  try {
    // Use service role client to bypass RLS
    const adminClient = getServerSupabase();

    // Check if profile already exists
    const { data: existingProfile } = await adminClient
      .from('user_profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    // Create profile if it doesn't exist
    if (!existingProfile) {
      const { error } = await adminClient
        .from('user_profiles')
        .insert({
          id: user.id,
          full_name: user.user_metadata.full_name || null,
          avatar_url: user.user_metadata.avatar_url || null,
        });

      if (error) {
        console.error('Failed to create user profile:', error);
        // Don't throw - allow auth to proceed even if profile creation fails
        // We can retry later or handle via separate process
      }
    }
  } catch (error) {
    console.error('Error in ensureUserProfile:', error);
    // Don't throw - allow auth flow to continue
  }
}
