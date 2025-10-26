/**
 * Citation Source Analysis API
 * Feature 5: Citation Source Analysis
 *
 * POST /api/citation-sources/analyze
 * Analyzes citation sources with authority metrics and diversity scoring
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { analyzeCitationSources } from '@/lib/services/citation-source-analysis-service';
import type { CitationSourceAnalysisInput } from '@/types/citation-source';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/citation-sources/analyze
 *
 * Request body:
 * {
 *   organization_id: string;
 *   query_ids?: string[];  // Specific queries to analyze
 *   date_range_days?: number;  // Analyze queries from last N days (default: 90)
 *   min_citations?: number;  // Only analyze queries with at least N citations (default: 1)
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: CitationSourceAnalysisResult;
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

    const {
      organization_id,
      query_ids,
      date_range_days = 90,
      min_citations = 1,
    } = body;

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

    if (query_ids !== undefined && !Array.isArray(query_ids)) {
      return NextResponse.json(
        {
          success: false,
          error: 'query_ids must be an array',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (
      typeof date_range_days !== 'number' ||
      date_range_days < 1 ||
      date_range_days > 365
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'date_range_days must be a number between 1 and 365',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (
      typeof min_citations !== 'number' ||
      min_citations < 0 ||
      min_citations > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'min_citations must be a number between 0 and 100',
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
    const input: CitationSourceAnalysisInput = {
      organizationId: organization_id,
      queryIds: query_ids,
      dateRangeDays: date_range_days,
      minCitations: min_citations,
    };

    // 6. Analyze citation sources
    const result = await analyzeCitationSources(input);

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
    console.error('Citation source analysis error:', error);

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
