/**
 * Backlink Citation Correlation API
 * Phase 8: Source Intelligence - Week 4
 *
 * POST /api/backlinks/correlate - Correlate backlinks with AI citations
 */

import { NextRequest, NextResponse } from 'next/server';
import { correlateBacklinksWithCitations } from '@/lib/services/backlink-analysis-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/backlinks/correlate
 *
 * Correlate backlinks with AI citations to identify opportunities
 *
 * Request body:
 * {
 *   organizationId: string;
 * }
 *
 * Response: CitationBacklinkCorrelation
 * {
 *   organizationId: string;
 *   domainsWithBoth: number;
 *   domainsBacklinkOnly: number;
 *   domainsCitationOnly: number;
 *   citedBacklinkQuality: number;
 *   uncitedBacklinkQuality: number;
 *   highPriorityOpportunities: BacklinkOpportunity[];
 *   insights: string[];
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

    console.log('[Backlinks Correlate API] Correlating backlinks with citations for:', body.organizationId);

    const correlation = await correlateBacklinksWithCitations(body.organizationId);

    console.log('[Backlinks Correlate API] Correlation complete:', {
      domainsWithBoth: correlation.domainsWithBoth,
      opportunities: correlation.highPriorityOpportunities.length,
    });

    return NextResponse.json(correlation, { status: 200 });
  } catch (error) {
    console.error('[Backlinks Correlate API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to correlate backlinks with citations',
      },
      { status: 500 }
    );
  }
}
