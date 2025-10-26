/**
 * Citation Diversity Analysis API
 * Phase 8: Source Intelligence - Week 3
 *
 * POST /api/citation-diversity/analyze - Analyze citation diversity
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeCitationDiversity } from '@/lib/services/citation-diversity-service';
import type { DiversityAnalysisInput } from '@/types/citation-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/citation-diversity/analyze
 *
 * Analyze citation diversity for an organization
 *
 * Request body:
 * {
 *   organizationId: string;
 *   dateRangeDays?: number; (default: 30)
 *   previousPeriodDays?: number; (default: 30)
 * }
 *
 * Response:
 * {
 *   organizationId: string;
 *   totalCitations: number;
 *   uniqueDomains: number;
 *   diversityScore: number;
 *   topDomains: Array<{ domain: string; citationCount: number; percentage: number }>;
 *   newDomains: string[];
 *   lostDomains: string[];
 *   consistentDomains: string[];
 *   recommendations: string[];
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

    const input: DiversityAnalysisInput = {
      organizationId: body.organizationId,
      dateRangeDays: body.dateRangeDays || 30,
      previousPeriodDays: body.previousPeriodDays || 30,
    };

    console.log('[Citation Diversity API] Analyzing diversity for:', input.organizationId);

    // Analyze diversity
    const metrics = await analyzeCitationDiversity(input);

    console.log('[Citation Diversity API] Analysis complete:', {
      uniqueDomains: metrics.uniqueDomains,
      diversityScore: metrics.diversityScore,
    });

    return NextResponse.json(metrics, { status: 200 });
  } catch (error) {
    console.error('[Citation Diversity API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to analyze citation diversity',
      },
      { status: 500 }
    );
  }
}
