/**
 * Anomaly Detection API
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * POST /api/trends/anomalies - Detect anomalies in metric data
 */

import { NextRequest, NextResponse } from 'next/server';
import { detectAnomalies } from '@/lib/services/trend-analysis-service';
import type { AnomalyDetectionInput } from '@/types/trend-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/trends/anomalies
 *
 * Detect anomalies (spikes, drops, unusual patterns) in metric data
 *
 * Request body:
 * {
 *   organizationId: string;
 *   metric: string; // 'citation_count', 'query_count'
 *   startDate?: string;
 *   endDate?: string;
 *   sensitivity?: number; // 1-10, higher = more sensitive (default: 5)
 *   minSeverity?: 'critical' | 'high' | 'medium' | 'low'; // Default: low
 * }
 *
 * Response: AnomalyDetectionResult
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

    const input: AnomalyDetectionInput = {
      organizationId: body.organizationId,
      metric: body.metric,
      startDate: body.startDate,
      endDate: body.endDate,
      sensitivity: body.sensitivity || 5,
      minSeverity: body.minSeverity || 'low',
    };

    const result = await detectAnomalies(input);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('[Anomaly Detection API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to detect anomalies',
      },
      { status: 500 }
    );
  }
}
