import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getEnhancedServiceRoleClient } from '@/lib/supabase/enhanced-service-client';
import type { User } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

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

  let authenticatedUser: User | null = null;

  if (code) {
    const { data } = await supabase.auth.exchangeCodeForSession(code);

    // Handle new user profile creation (application logic, not database trigger)
    if (data.user) {
      await ensureUserProfile(data.user);
      authenticatedUser = data.user;
    }
  }

  if (!authenticatedUser) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    authenticatedUser = user;
  }

  let redirectPath = '/onboarding';

  if (authenticatedUser) {
    const { data: membership } = await supabase
      .from('organization_members')
      .select('org_id')
      .eq('user_id', authenticatedUser.id)
      .maybeSingle();

    if (membership?.org_id) {
      redirectPath = '/dashboard/analytics';
    }
  }

  // URL to redirect to after sign in process completes
  return NextResponse.redirect(new URL(redirectPath, request.url));
}

/**
 * Ensure user profile exists for authenticated user
 * Uses enhanced service role client with retry logic and proper error handling
 */
async function ensureUserProfile(user: User) {
  try {
    // Use enhanced service role client with retry logic
    const serviceClient = getEnhancedServiceRoleClient();

    // Execute profile creation with elevated privileges
    const result = await serviceClient.executeWithElevatedPrivileges(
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
      'ensure_user_profile_oauth'
    );

    if (!result.success) {
      console.error('Failed to create user profile:', result.error);
      // Don't throw - allow auth to proceed even if profile creation fails
      // We can retry later or handle via separate process
    }
  } catch (error) {
    console.error('Error in ensureUserProfile:', error);
    // Don't throw - allow auth flow to continue
  }
}
