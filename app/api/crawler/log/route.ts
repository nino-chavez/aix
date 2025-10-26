/**
 * Crawler Log API
 * Phase 8: Source Intelligence - Week 4
 *
 * POST /api/crawler/log - Create crawler log entry
 */

import { NextRequest, NextResponse } from 'next/server';
import { createCrawlerLog } from '@/lib/services/crawler-log-service';
import type { CrawlerLogInput } from '@/types/crawler-backlink-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/crawler/log
 *
 * Create a new crawler log entry
 *
 * Request body:
 * {
 *   organizationId: string;
 *   domain: string;
 *   userAgent: string;
 *   urlPath: string;
 *   ipAddress?: string;
 *   httpMethod?: string;
 *   statusCode?: number;
 *   responseTimeMs?: number;
 *   crawledAt?: string;
 * }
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

    if (!body.domain) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'domain is required',
        },
        { status: 400 }
      );
    }

    if (!body.userAgent) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'userAgent is required',
        },
        { status: 400 }
      );
    }

    if (!body.urlPath) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'urlPath is required',
        },
        { status: 400 }
      );
    }

    const input: CrawlerLogInput = {
      organizationId: body.organizationId,
      domain: body.domain,
      userAgent: body.userAgent,
      urlPath: body.urlPath,
      ipAddress: body.ipAddress,
      httpMethod: body.httpMethod,
      statusCode: body.statusCode,
      responseTimeMs: body.responseTimeMs,
      crawledAt: body.crawledAt,
    };

    const log = await createCrawlerLog(input);

    return NextResponse.json(log, { status: 201 });
  } catch (error) {
    console.error('[Crawler Log API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to create crawler log',
      },
      { status: 500 }
    );
  }
}
