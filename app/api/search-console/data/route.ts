/**
 * Search Console Data API
 * Fetches search query data from Google Search Console
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSearchConsoleData } from '@/lib/services/search-console-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/search-console/data
 *
 * Request body:
 * {
 *   organization_id: string;
 *   property_url?: string; // Optional, uses configured property if not provided
 *   start_date?: string; // ISO date string, defaults to 30 days ago
 *   end_date?: string; // ISO date string, defaults to today
 * }
 */
export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    // 1. Setup Supabase client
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

    // 2. Authenticate user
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

    // 3. Parse and validate request body
    const body = await request.json();
    const { organization_id, property_url, start_date, end_date } = body;

    if (!organization_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: organization_id',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // 4. Verify user has access to organization
    const { data: orgAccess, error: orgError } = await supabase
      .from('team_members')
      .select('organization_id')
      .eq('organization_id', organization_id)
      .eq('user_id', user.id)
      .single();

    if (orgError || !orgAccess) {
      return NextResponse.json(
        {
          success: false,
          error: 'You do not have access to this organization',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      );
    }

    // 5. Fetch Search Console data
    const data = await getSearchConsoleData(
      property_url || '',
      organization_id,
      start_date,
      end_date
    );

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: 'Search Console not configured for this organization',
          code: 'NOT_CONFIGURED',
        },
        { status: 404 }
      );
    }

    // 6. Return results
    return NextResponse.json(
      {
        success: true,
        data,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Search Console data API error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        code: 'INTERNAL_ERROR',
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 500 }
    );
  }
}

