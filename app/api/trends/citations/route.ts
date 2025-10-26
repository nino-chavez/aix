/**
 * Citation Volume Trend API
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * GET /api/trends/citations - Get citation volume trend analysis
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeCitationVolumeTrend } from '@/lib/services/trend-analysis-service';
import type { TimeGranularity } from '@/types/trend-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/trends/citations?organizationId=xxx&startDate=...&endDate=...&granularity=daily
 *
 * Get comprehensive citation volume trend analysis
 *
 * Query params:
 * - organizationId: string (required)
 * - startDate: string (optional, ISO date)
 * - endDate: string (optional, ISO date)
 * - granularity: 'daily' | 'weekly' | 'monthly' (optional, default: daily)
 *
 * Response: CitationVolumeTrend
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const granularity = searchParams.get('granularity');

    // Validate required params
    if (!organizationId) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'organizationId query parameter is required',
        },
        { status: 400 }
      );
    }

    const trend = await analyzeCitationVolumeTrend(
      organizationId,
      startDate || undefined,
      endDate || undefined,
      (granularity as TimeGranularity) || 'daily'
    );

    return NextResponse.json(trend, { status: 200 });
  } catch (error) {
    console.error('[Citation Volume Trend API] Error:', error);

    if (error instanceof Error && error.name === 'TrendAnalysisError') {
      return NextResponse.json(
        {
          error: (error as any).code || 'TREND_ANALYSIS_ERROR',
          message: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: 'INTERNAL_SERVER_ERROR',
        message: error instanceof Error ? error.message : 'Failed to analyze citation volume trend',
      },
      { status: 500 }
    );
  }
}
