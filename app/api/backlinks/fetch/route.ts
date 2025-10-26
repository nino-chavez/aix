/**
 * Backlinks Fetch API
 * Phase 8: Source Intelligence - Week 4
 *
 * POST /api/backlinks/fetch - Fetch and store backlinks from Ahrefs
 */

import { NextRequest, NextResponse } from 'next/server';
import { fetchAndStoreBacklinks } from '@/lib/services/backlink-analysis-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes for API calls

/**
 * POST /api/backlinks/fetch
 *
 * Fetch backlinks from Ahrefs and store in database
 *
 * Request body:
 * {
 *   organizationId: string;
 *   domain: string;
 *   forceRefresh?: boolean;
 * }
 *
 * Response:
 * {
 *   stored: number; // Number of backlinks stored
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

    console.log('[Backlinks Fetch API] Fetching backlinks for:', body.domain);

    const stored = await fetchAndStoreBacklinks(
      body.organizationId,
      body.domain,
      body.forceRefresh || false
    );

    console.log('[Backlinks Fetch API] Stored', stored, 'backlinks');

    return NextResponse.json(
      {
        stored,
        domain: body.domain,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Backlinks Fetch API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to fetch backlinks',
      },
      { status: 500 }
    );
  }
}
