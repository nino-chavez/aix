/**
 * Google Search Console OAuth Callback
 * Handles OAuth callback, exchanges code for tokens, stores encrypted tokens
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { encryptToken } from '@/lib/utils/search-console-encryption';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/search-console/oauth/callback
 * Handles OAuth callback from Google
 */
export async function GET(request: NextRequest) {
  try {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get('code');
    const state = requestUrl.searchParams.get('state');
    const error = requestUrl.searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      const errorDescription = requestUrl.searchParams.get('error_description') || error;
      console.error('OAuth error:', error, errorDescription);
      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=${encodeURIComponent(errorDescription)}`,
          request.url
        )
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/settings?error=Missing authorization code or state',
          request.url
        )
      );
    }

    // 1. Decode state to get org_id and user_id
    let stateData: { org_id: string; user_id: string };
    try {
      stateData = JSON.parse(Buffer.from(state, 'base64url').toString('utf8'));
    } catch {
      return NextResponse.redirect(
        new URL('/dashboard/settings?error=Invalid state parameter', request.url)
      );
    }

    // 2. Authenticate user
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

    if (authError || !user || user.id !== stateData.user_id) {
      return NextResponse.redirect(
        new URL('/dashboard/settings?error=Authentication failed', request.url)
      );
    }

    // 3. Verify user has admin access to organization
    const { data: membership } = await supabase
      .from('team_members')
      .select('role')
      .eq('organization_id', stateData.org_id)
      .eq('user_id', user.id)
      .single();

    if (!membership || !['admin', 'owner'].includes(membership.role)) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/settings?error=Admin access required',
          request.url
        )
      );
    }

    // 4. Exchange authorization code for tokens
    const clientId = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_SEARCH_CONSOLE_CLIENT_SECRET;
    const redirectUri =
      process.env.GOOGLE_SEARCH_CONSOLE_REDIRECT_URI ||
      `${requestUrl.origin}/api/search-console/oauth/callback`;

    if (!clientId || !clientSecret) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/settings?error=OAuth not configured',
          request.url
        )
      );
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json().catch(() => ({}));
      console.error('Token exchange error:', errorData);
      return NextResponse.redirect(
        new URL(
          `/dashboard/settings?error=${encodeURIComponent(
            errorData.error_description || 'Failed to exchange authorization code'
          )}`,
          request.url
        )
      );
    }

    const tokens = await tokenResponse.json();
    const { access_token, refresh_token, expires_in } = tokens;

    if (!access_token || !refresh_token) {
      return NextResponse.redirect(
        new URL(
          '/dashboard/settings?error=Failed to obtain tokens',
          request.url
        )
      );
    }

    // 5. Get user's Search Console properties to determine property URL
    // For now, we'll need the user to specify the property URL
    // In a full implementation, we'd fetch available properties here
    // For now, we'll store tokens and let the user configure property URL separately

    // 6. Encrypt tokens
    const encryptedAccessToken = encryptToken(access_token, stateData.org_id);
    const encryptedRefreshToken = encryptToken(refresh_token, stateData.org_id);

    // 7. Calculate token expiration
    const tokenExpiresAt = expires_in
      ? new Date(Date.now() + expires_in * 1000)
      : null;

    // 8. Store configuration in database
    const { error: dbError } = await supabase
      .from('search_console_configurations')
      .upsert(
        {
          organization_id: stateData.org_id,
          property_url: '', // Will be set when user selects property
          access_token: encryptedAccessToken,
          refresh_token: encryptedRefreshToken,
          token_expires_at: tokenExpiresAt?.toISOString() || null,
          is_active: true,
          sync_error: null,
        },
        {
          onConflict: 'organization_id',
        }
      );

    if (dbError) {
      console.error('Database error:', dbError);
      return NextResponse.redirect(
        new URL(
          '/dashboard/settings?error=Failed to save configuration',
          request.url
        )
      );
    }

    // 9. Redirect to settings page with success
    return NextResponse.redirect(
      new URL(
        '/dashboard/settings?search_console=connected',
        request.url
      )
    );
  } catch (error) {
    console.error('Search Console OAuth callback error:', error);
    return NextResponse.redirect(
      new URL(
        `/dashboard/settings?error=${encodeURIComponent(
          error instanceof Error ? error.message : 'Internal server error'
        )}`,
        request.url
      )
    );
  }
}

