/**
 * Backlink Profile API
 * Phase 8: Source Intelligence - Week 4
 *
 * GET /api/backlinks/profile - Get backlink profile for organization
 */

import { NextRequest, NextResponse } from 'next/server';
import { getBacklinkProfile } from '@/lib/services/backlink-analysis-service';
import type { BacklinkAnalysisInput } from '@/types/crawler-backlink-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/backlinks/profile?organizationId=xxx&domain=example.com&forceRefresh=false
 *
 * Get backlink profile (aggregate metrics) for an organization
 *
 * Query params:
 * - organizationId: string (required)
 * - domain: string (optional)
 * - forceRefresh: boolean (optional, default: false)
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');
    const domain = searchParams.get('domain');
    const forceRefresh = searchParams.get('forceRefresh');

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

    const input: BacklinkAnalysisInput = {
      organizationId,
      domain: domain || undefined,
      forceRefresh: forceRefresh === 'true',
    };

    const profile = await getBacklinkProfile(input);

    return NextResponse.json(profile, { status: 200 });
  } catch (error) {
    console.error('[Backlink Profile API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to get backlink profile',
      },
      { status: 500 }
    );
  }
}
