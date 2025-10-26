/**
 * Multi-Metric Trend Analysis API
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * POST /api/trends/multi - Analyze trends for multiple metrics
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeMultiMetricTrend } from '@/lib/services/trend-analysis-service';
import type { MultiMetricTrendInput } from '@/types/trend-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/trends/multi
 *
 * Analyze trends for multiple metrics
 *
 * Request body:
 * {
 *   organizationId: string;
 *   metrics: string[]; // ['citation_count', 'query_count']
 *   startDate?: string;
 *   endDate?: string;
 *   granularity?: 'daily' | 'weekly' | 'monthly';
 * }
 *
 * Response: MultiMetricTrendAnalysis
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

    if (!body.metrics || !Array.isArray(body.metrics) || body.metrics.length === 0) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'metrics must be a non-empty array',
        },
        { status: 400 }
      );
    }

    const input: MultiMetricTrendInput = {
      organizationId: body.organizationId,
      metrics: body.metrics,
      startDate: body.startDate,
      endDate: body.endDate,
      granularity: body.granularity || 'daily',
    };

    const analysis = await analyzeMultiMetricTrend(input);

    return NextResponse.json(analysis, { status: 200 });
  } catch (error) {
    console.error('[Multi-Metric Trend API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to analyze multi-metric trends',
      },
      { status: 500 }
    );
  }
}
