/**
 * POST /api/content-gaps/analyze
 * Analyze content gaps by comparing organization vs competitor coverage
 *
 * Feature 4: Week 6-7 Implementation
 * Returns gaps, topic clusters, summary statistics, and recommendations
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { analyzeContentGaps } from '@/lib/services/content-gap-service';
import type { ContentGapAnalysisInput } from '@/types/content-gap';

/**
 * POST /api/content-gaps/analyze
 * Request Body: {
 *   organization_id: string,
 *   organization_domain: string,
 *   competitor_domains: string[],
 *   queries: string[],
 *   date_range_days?: number,
 *   min_gap_threshold?: number
 * }
 */
export async function POST(request: Request) {
  const startTime = Date.now();

  try {
    // 1. Setup Supabase client with auth
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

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
        ...(token && {
          global: {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        }),
      }
    );

    // 2. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('[Content Gap API] Auth failed:', authError);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Parse and validate request body
    const body = await request.json();
    const {
      organization_id,
      organization_domain,
      competitor_domains,
      queries,
      date_range_days,
      min_gap_threshold,
    } = body;

    // Validate required fields
    if (!organization_id) {
      return NextResponse.json(
        {
          error: 'organization_id is required',
          code: 'MISSING_PARAMETER',
        },
        { status: 400 }
      );
    }

    if (!organization_domain) {
      return NextResponse.json(
        {
          error: 'organization_domain is required',
          code: 'MISSING_PARAMETER',
        },
        { status: 400 }
      );
    }

    if (!competitor_domains || !Array.isArray(competitor_domains) || competitor_domains.length === 0) {
      return NextResponse.json(
        {
          error: 'competitor_domains must be a non-empty array',
          code: 'INVALID_PARAMETER',
        },
        { status: 400 }
      );
    }

    if (!queries || !Array.isArray(queries) || queries.length === 0) {
      return NextResponse.json(
        {
          error: 'queries must be a non-empty array',
          code: 'INVALID_PARAMETER',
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
      console.warn('[Content Gap API] User lacks access to organization:', {
        userId: user.id,
        organizationId: organization_id,
      });
      return NextResponse.json(
        {
          error: 'You do not have access to this organization',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      );
    }

    // 5. Prepare analysis input
    const input: ContentGapAnalysisInput = {
      organizationId: organization_id,
      organizationDomain: organization_domain,
      competitorDomains: competitor_domains,
      queries,
      dateRangeDays: date_range_days,
      minGapThreshold: min_gap_threshold,
    };

    // 6. Analyze content gaps
    console.log('[Content Gap API] Starting analysis:', {
      organizationId: organization_id,
      userId: user.id,
      organizationDomain: organization_domain,
      competitorCount: competitor_domains.length,
      queryCount: queries.length,
      dateRange: date_range_days || 90,
    });

    const result = await analyzeContentGaps(input);

    const duration = Date.now() - startTime;

    console.log('[Content Gap API] Success:', {
      organizationId: organization_id,
      userId: user.id,
      gapsFound: result.gaps.length,
      topicClusters: result.topicClusters.length,
      criticalGaps: result.summary.criticalGaps,
      highPriorityGaps: result.summary.highPriorityGaps,
      averageCoverage: result.summary.averageCoverageScore,
      duration: `${duration}ms`,
    });

    // 7. Return analysis results
    return NextResponse.json({
      success: true,
      data: result,
      meta: {
        analyzedAt: result.metadata.analyzedAt,
        analysisTime: `${duration}ms`,
      },
    });
  } catch (error: unknown) {
    console.error('[Content Gap API] Error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      const err = error as Error & { code?: string; details?: Record<string, unknown> };

      if (err.code === 'DATABASE_ERROR') {
        return NextResponse.json(
          {
            error: 'Failed to fetch query execution data',
            code: 'DATABASE_ERROR',
            details: err.details,
            message: 'Unable to retrieve query data from database.',
          },
          { status: 500 }
        );
      }

      if (err.code === 'EMBEDDING_ERROR') {
        return NextResponse.json(
          {
            error: 'Failed to generate embeddings for clustering',
            code: 'EMBEDDING_ERROR',
            details: err.details,
            message: 'Topic clustering failed. Results may not include clusters.',
          },
          { status: 500 }
        );
      }

      if (err.code === 'INSUFFICIENT_DATA') {
        return NextResponse.json(
          {
            error: 'Insufficient query execution data',
            code: 'INSUFFICIENT_DATA',
            details: err.details,
            message: 'Not enough completed queries in the specified date range.',
          },
          { status: 400 }
        );
      }

      if (err.code === 'TIMEOUT') {
        return NextResponse.json(
          {
            error: 'Content gap analysis timed out',
            code: 'TIMEOUT',
            message: 'Analysis took too long. Try reducing query count or date range.',
          },
          { status: 504 }
        );
      }
    }

    // Generic error response
    return NextResponse.json(
      {
        error: 'Internal server error',
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred during content gap analysis.',
      },
      { status: 500 }
    );
  }
}
