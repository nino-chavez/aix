/**
 * Crawler Analytics API
 * Phase 8: Source Intelligence - Week 4
 *
 * GET /api/crawler/analytics - Get crawler analytics for organization
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCrawlerAnalytics } from '@/lib/services/crawler-log-service';
import type { CrawlerAnalyticsInput } from '@/types/crawler-backlink-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/crawler/analytics?organizationId=xxx&domain=example.com&dateRangeDays=30
 *
 * Get crawler analytics for an organization
 *
 * Query params:
 * - organizationId: string (required)
 * - domain: string (optional)
 * - dateRangeDays: number (optional, default: 30)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');
    const domain = searchParams.get('domain');
    const dateRangeDays = searchParams.get('dateRangeDays');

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

    const input: CrawlerAnalyticsInput = {
      organizationId,
      domain: domain || undefined,
      dateRangeDays: dateRangeDays ? parseInt(dateRangeDays, 10) : 30,
    };

    const analytics = await getCrawlerAnalytics(input);

    return NextResponse.json(analytics, { status: 200 });
  } catch (error) {
    console.error('[Crawler Analytics API] Error:', error);

    if (error instanceof Error && error.name === 'CrawlerBacklinkError') {
      return NextResponse.json(
        {
          error: (error as any).code || 'CRAWLER_BACKLINK_ERROR',
          message: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: 'INTERNAL_SERVER_ERROR',
        message: error instanceof Error ? error.message : 'Failed to get crawler analytics',
      },
      { status: 500 }
    );
  }
}
