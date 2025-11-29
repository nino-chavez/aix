/**
 * Google Search Console OAuth Initiation
 * Redirects user to Google OAuth consent screen
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/search-console/oauth
 * Initiates OAuth flow by redirecting to Google
 */
export async function GET(request: NextRequest) {
  try {
    // 1. Authenticate user
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      );
    }

    // 2. Get organization ID from query params or user's org
    const requestUrl = new URL(request.url);
    const orgId = requestUrl.searchParams.get('org_id');

    if (!orgId) {
      // Try to get user's organization
      const { data: membership } = await supabase
        .from('team_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!membership?.organization_id) {
        return NextResponse.json(
          {
            success: false,
            error: 'Organization ID required',
            code: 'ORG_REQUIRED',
          },
          { status: 400 }
        );
      }

      // Redirect with org_id
      const redirectUrl = new URL('/api/search-console/oauth', request.url);
      redirectUrl.searchParams.set('org_id', membership.organization_id);
      return NextResponse.redirect(redirectUrl);
    }

    // 3. Verify user has admin access to organization
    const { data: membership } = await supabase
      .from('team_members')
      .select('role')
      .eq('organization_id', orgId)
      .eq('user_id', user.id)
      .single();

    if (!membership || !['admin', 'owner'].includes(membership.role)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Admin access required',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      );
    }

    // 4. Build OAuth URL
    const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID;
    const redirectUri =
      process.env.GOOGLE_SEARCH_CONSOLE_REDIRECT_URI ||
      `${requestUrl.origin}/api/search-console/oauth/callback`;

    if (!clientId) {
      return NextResponse.json(
        {
          success: false,
          error: 'Google Search Console OAuth not configured',
          code: 'CONFIG_ERROR',
        },
        { status: 500 }
      );
    }

    // 5. Generate state parameter (CSRF protection)
    const state = Buffer.from(
      JSON.stringify({ org_id: orgId, user_id: user.id })
    ).toString('base64url');

    // 6. Build Google OAuth URL
    const scopes = ['https://www.googleapis.com/auth/webmasters.readonly'];
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', scopes.join(' '));
    authUrl.searchParams.set('access_type', 'offline'); // Request refresh token
    authUrl.searchParams.set('prompt', 'consent'); // Force consent screen to get refresh token
    authUrl.searchParams.set('state', state);

    // 7. Redirect to Google
    return NextResponse.redirect(authUrl.toString());
  } catch (error) {
    console.error('Search Console OAuth initiation error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
      { status: 500 }
    );
  }
}

