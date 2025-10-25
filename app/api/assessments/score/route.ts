/**
 * POST /api/assessments/score
 * Calculate AEO Readiness Score for an organization
 *
 * Feature 1: Week 1-2 Implementation
 * Returns overall score (0-100) + 4 sub-scores (visibility, content, data, AI)
 */

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { calculateAEOScore, MINIMUM_QUERIES_REQUIRED } from '@/lib/services/aeo-score-service';
import type { AEOScoreCalculationInput } from '@/types/aeo-score';

/**
 * POST /api/assessments/score
 * Request Body: { organization_id: string, date_range_days?: number }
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
      console.error('[AEO Score API] Auth failed:', authError);
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Parse and validate request body
    const body = await request.json();
    const { organization_id, date_range_days, force_recalculation } = body;

    if (!organization_id) {
      return NextResponse.json(
        {
          error: 'organization_id is required',
          code: 'MISSING_PARAMETER',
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
      console.warn('[AEO Score API] User lacks access to organization:', {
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

    // 5. Prepare calculation input
    const input: AEOScoreCalculationInput = {
      organizationId: organization_id,
      dateRangeDays: date_range_days,
      forceRecalculation: force_recalculation,
    };

    // 6. Calculate AEO score
    const score = await calculateAEOScore(input);

    const duration = Date.now() - startTime;

    console.log('[AEO Score API] Success:', {
      organizationId: organization_id,
      userId: user.id,
      score: score.overall,
      status: score.status,
      duration: `${duration}ms`,
    });

    // 7. Return score
    return NextResponse.json({
      success: true,
      data: score,
      meta: {
        calculatedAt: score.timestamp,
        calculationTime: `${duration}ms`,
      },
    });
  } catch (error: unknown) {
    console.error('[AEO Score API] Error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      const err = error as Error & { code?: string; details?: Record<string, unknown> };

      if (err.code === 'INSUFFICIENT_DATA') {
        return NextResponse.json(
          {
            error: err.message,
            code: 'INSUFFICIENT_DATA',
            details: err.details,
            message: `Minimum ${MINIMUM_QUERIES_REQUIRED} completed queries required to calculate AEO score.`,
          },
          { status: 400 }
        );
      }

      if (err.code === 'AUTH_ERROR') {
        return NextResponse.json(
          {
            error: err.message,
            code: 'AUTH_ERROR',
          },
          { status: 401 }
        );
      }

      if (err.code === 'CALCULATION_ERROR') {
        return NextResponse.json(
          {
            error: 'Failed to calculate AEO score',
            code: 'CALCULATION_ERROR',
            details: err.details,
          },
          { status: 500 }
        );
      }

      if (err.code === 'TIMEOUT') {
        return NextResponse.json(
          {
            error: 'Score calculation timed out',
            code: 'TIMEOUT',
            message: 'Calculation took too long. Please try again or contact support.',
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
        message: 'An unexpected error occurred while calculating the AEO score.',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/assessments/score?organization_id=xxx
 * Get cached AEO score (if available)
 * TODO: Week 2+ - Implement caching layer (Redis)
 */
export async function GET() {
  // TODO: Week 2+ - Implement GET endpoint with caching
  return NextResponse.json(
    {
      error: 'Not implemented yet',
      code: 'NOT_IMPLEMENTED',
      message: 'GET endpoint will be available in Week 2 with caching support.',
    },
    { status: 501 }
  );
}
