import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Sign Out Route Handler
 *
 * Handles user sign out by:
 * 1. Clearing Supabase session
 * 2. Removing auth cookies
 * 3. Redirecting to login page
 */
export async function GET(request: NextRequest) {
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

  // Sign out from Supabase
  await supabase.auth.signOut();

  // Redirect to login page
  return NextResponse.redirect(new URL('/login', request.url));
}

/**
 * POST method for client-side signout via form
 */
export async function POST(request: NextRequest) {
  return GET(request);
}
