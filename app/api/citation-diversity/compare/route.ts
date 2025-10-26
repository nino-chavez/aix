/**
 * Citation Diversity Competitive Comparison API
 * Phase 8: Source Intelligence - Week 3
 *
 * POST /api/citation-diversity/compare - Compare diversity with competitors
 */

import { NextRequest, NextResponse } from 'next/server';
import { compareCompetitiveDiversity } from '@/lib/services/citation-diversity-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/citation-diversity/compare
 *
 * Compare citation diversity with competitors
 *
 * Request body:
 * {
 *   organizationId: string;
 *   organizationDomain: string;
 *   competitorOrganizationIds: string[];
 *   competitorDomains: string[];
 *   dateRangeDays?: number; (default: 30)
 * }
 *
 * Response:
 * {
 *   brand: {
 *     domain: string;
 *     uniqueDomains: number;
 *     diversityScore: number;
 *     totalCitations: number;
 *   };
 *   competitors: Array<{
 *     domain: string;
 *     uniqueDomains: number;
 *     diversityScore: number;
 *     totalCitations: number;
 *   }>;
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

    if (!body.organizationDomain) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'organizationDomain is required',
        },
        { status: 400 }
      );
    }

    if (!body.competitorOrganizationIds || !Array.isArray(body.competitorOrganizationIds)) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'competitorOrganizationIds must be an array',
        },
        { status: 400 }
      );
    }

    if (!body.competitorDomains || !Array.isArray(body.competitorDomains)) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'competitorDomains must be an array',
        },
        { status: 400 }
      );
    }

    if (body.competitorOrganizationIds.length !== body.competitorDomains.length) {
      return NextResponse.json(
        {
          error: 'VALIDATION_ERROR',
          message: 'competitorOrganizationIds and competitorDomains must have the same length',
        },
        { status: 400 }
      );
    }

    console.log('[Citation Diversity Compare API] Comparing diversity for:', body.organizationId);

    // Compare diversity
    const comparison = await compareCompetitiveDiversity(
      body.organizationId,
      body.organizationDomain,
      body.competitorOrganizationIds,
      body.competitorDomains,
      body.dateRangeDays || 30
    );

    console.log('[Citation Diversity Compare API] Comparison complete:', {
      brandDiversity: comparison.brand.diversityScore,
      competitors: comparison.competitors.length,
    });

    return NextResponse.json(comparison, { status: 200 });
  } catch (error) {
    console.error('[Citation Diversity Compare API] Error:', error);

    if (error instanceof Error && error.name === 'CitationAnalysisError') {
      return NextResponse.json(
        {
          error: (error as any).code || 'CITATION_ANALYSIS_ERROR',
          message: error.message,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: 'INTERNAL_SERVER_ERROR',
        message: error instanceof Error ? error.message : 'Failed to compare citation diversity',
      },
      { status: 500 }
    );
  }
}
