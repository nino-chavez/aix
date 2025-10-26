/**
 * ROI Dashboard API
 * Feature 8: ROI Tracking & Attribution
 *
 * POST /api/roi/dashboard
 * Generates comprehensive ROI dashboard with all metrics
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { generateROIDashboard } from '@/lib/services/roi-calculation-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/roi/dashboard
 *
 * Request body:
 * {
 *   organization_id: string;
 *   date_range: {
 *     start: string; // ISO date
 *     end: string; // ISO date
 *   };
 *   investment?: {
 *     assessment_cost: number;
 *     strategy_cost: number;
 *     implementation_cost: number;
 *     total_cost: number;
 *   };
 *   baseline?: {
 *     ai_traffic_sessions: number;
 *     ai_traffic_revenue: number;
 *     aeo_score: number;
 *   };
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: ROIDashboard;
 *   meta: {
 *     requestId: string;
 *     timestamp: string;
 *   }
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
    const { organization_id, date_range, investment, baseline } = body;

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

    if (!date_range || !date_range.start || !date_range.end) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: date_range (start and end required)',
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

    // 5. Build date range
    const dateRangeObj = {
      start: new Date(date_range.start),
      end: new Date(date_range.end),
    };

    // 6. Build optional investment and baseline data
    const investmentData = investment
      ? {
          assessmentCost: investment.assessment_cost,
          strategyCost: investment.strategy_cost,
          implementationCost: investment.implementation_cost,
          totalCost: investment.total_cost,
        }
      : undefined;

    const baselineData = baseline
      ? {
          aiTrafficSessions: baseline.ai_traffic_sessions,
          aiTrafficRevenue: baseline.ai_traffic_revenue,
          aeoScore: baseline.aeo_score,
        }
      : undefined;

    // 7. Generate comprehensive ROI dashboard
    const dashboard = await generateROIDashboard(organization_id, dateRangeObj, investmentData, baselineData);

    // 8. Return results
    return NextResponse.json(
      {
        success: true,
        data: dashboard,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('ROI dashboard error:', error);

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
