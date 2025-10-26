/**
 * Crawler Pattern API
 * Phase 8: Source Intelligence - Week 4
 *
 * GET /api/crawler/pattern - Analyze crawler pattern for specific crawler type
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeCrawlerPattern } from '@/lib/services/crawler-log-service';
import type { CrawlerType } from '@/types/crawler-backlink-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/crawler/pattern?organizationId=xxx&crawlerType=gptbot&dateRangeDays=30
 *
 * Analyze crawler pattern for specific crawler type
 *
 * Query params:
 * - organizationId: string (required)
 * - crawlerType: CrawlerType (required)
 * - dateRangeDays: number (optional, default: 30)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');
    const crawlerType = searchParams.get('crawlerType');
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

    if (!crawlerType) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'crawlerType query parameter is required',
        },
        { status: 400 }
      );
    }

    // Validate crawler type
    const validCrawlerTypes: CrawlerType[] = ['gptbot', 'claude-web', 'google-extended', 'perplexity', 'other'];
    if (!validCrawlerTypes.includes(crawlerType as CrawlerType)) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: `Invalid crawlerType. Must be one of: ${validCrawlerTypes.join(', ')}`,
        },
        { status: 400 }
      );
    }

    const pattern = await analyzeCrawlerPattern(
      organizationId,
      crawlerType as CrawlerType,
      dateRangeDays ? parseInt(dateRangeDays, 10) : 30
    );

    return NextResponse.json(pattern, { status: 200 });
  } catch (error) {
    console.error('[Crawler Pattern API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to analyze crawler pattern',
      },
      { status: 500 }
    );
  }
}
