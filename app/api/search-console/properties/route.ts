/**
 * Search Console Properties API
 * Lists available Search Console properties for connected account
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { listProperties } from '@/lib/services/search-console-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * GET /api/search-console/properties?organization_id=xxx
 *
 * Returns list of available Search Console properties
 */
export async function GET(request: NextRequest) {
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

    // 3. Get organization_id from query params
    const requestUrl = new URL(request.url);
    const organization_id = requestUrl.searchParams.get('organization_id');

    if (!organization_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required parameter: organization_id',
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

    // 5. List properties
    const properties = await listProperties(organization_id);

    // 6. Return results
    return NextResponse.json(
      {
        success: true,
        data: properties,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Search Console properties API error:', error);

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

