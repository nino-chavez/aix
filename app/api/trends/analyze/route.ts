/**
 * Single Metric Trend Analysis API
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * POST /api/trends/analyze - Analyze trend for a single metric
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeSingleMetricTrend } from '@/lib/services/trend-analysis-service';
import type { TrendAnalysisInput } from '@/types/trend-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/trends/analyze
 *
 * Analyze trend for a single metric
 *
 * Request body:
 * {
 *   organizationId: string;
 *   metric: string; // 'citation_count', 'query_count'
 *   startDate?: string; // ISO date (default: 30 days ago)
 *   endDate?: string; // ISO date (default: now)
 *   granularity?: 'daily' | 'weekly' | 'monthly'; // Default: daily
 * }
 *
 * Response: TrendAnalysis
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();

    // Validate required fields
    if (!body.organizationId) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'organizationId is required',
        },
        { status: 400 }
      );
    }

    if (!body.metric) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'metric is required',
        },
        { status: 400 }
      );
    }

    const input: TrendAnalysisInput = {
      organizationId: body.organizationId,
      metric: body.metric,
      startDate: body.startDate,
      endDate: body.endDate,
      granularity: body.granularity || 'daily',
    };

    const trend = await analyzeSingleMetricTrend(input);

    return NextResponse.json(trend, { status: 200 });
  } catch (error) {
    console.error('[Trend Analysis API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to analyze trend',
      },
      { status: 500 }
    );
  }
}
