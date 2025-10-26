/**
 * Forecast API
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * POST /api/trends/forecast - Generate forecast for metric
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateForecast } from '@/lib/services/trend-analysis-service';
import type { TimeGranularity } from '@/types/trend-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/trends/forecast
 *
 * Generate forecast for a metric using historical data
 *
 * Request body:
 * {
 *   organizationId: string;
 *   metric: string; // 'citation_count', 'query_count'
 *   forecastPeriods?: number; // Number of periods ahead (default: 7)
 *   granularity?: 'daily' | 'weekly' | 'monthly'; // Default: daily
 * }
 *
 * Response: Forecast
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

    const forecast = await generateForecast(
      body.organizationId,
      body.metric,
      body.forecastPeriods || 7,
      (body.granularity as TimeGranularity) || 'daily'
    );

    return NextResponse.json(forecast, { status: 200 });
  } catch (error) {
    console.error('[Forecast API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to generate forecast',
      },
      { status: 500 }
    );
  }
}
