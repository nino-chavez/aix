/**
 * Crawler Analytics API
 * Feature 6: AI Crawler Analytics
 *
 * POST /api/crawler-analytics/analyze
 * Analyzes AI bot access and crawlability for a domain
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { analyzeCrawlerAccess } from '@/lib/services/crawler-analytics-service';
import type { CrawlerAnalyticsInput } from '@/types/crawler-analytics';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow up to 60 seconds for analysis

/**
 * POST /api/crawler-analytics/analyze
 *
 * Request body:
 * {
 *   organization_id: string;
 *   domain: string;  // Domain to analyze (e.g., example.com)
 *   check_paths?: string[];  // Paths to check (default: ['/'])
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: CrawlerAnalyticsResult;
 *   meta: {
 *     requestId: string;
 *     timestamp: string;
 *   }
 * }
 */
export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    // 1. Setup Supabase client with cookie-based auth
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

    const { organization_id, domain, check_paths = ['/'] } = body;

    // Validate required fields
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

    if (!domain) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: domain',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // Validate types
    if (typeof organization_id !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'organization_id must be a string',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (typeof domain !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'domain must be a string',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (check_paths !== undefined && !Array.isArray(check_paths)) {
      return NextResponse.json(
        {
          success: false,
          error: 'check_paths must be an array',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // 4. Verify user has access to organization (RLS check)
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

    // 5. Build analysis input
    const input: CrawlerAnalyticsInput = {
      organizationId: organization_id,
      domain: domain.trim(),
      checkPaths: check_paths,
    };

    // 6. Analyze crawler access
    const result = await analyzeCrawlerAccess(input);

    // 7. Return results
    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Crawler analytics error:', error);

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
