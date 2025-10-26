/**
 * Citation Quality Scoring API
 * Phase 8: Source Intelligence - Week 3
 *
 * POST /api/citation-quality/score - Score citation quality (single or batch)
 */

import { NextRequest, NextResponse } from 'next/server';
import { scoreCitation, batchScoreCitations } from '@/lib/services/citation-quality-scoring-service';
import type { QualityScoringInput } from '@/types/citation-analysis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes for batch processing

/**
 * POST /api/citation-quality/score
 *
 * Score citation quality (single citation or batch)
 *
 * Single citation:
 * {
 *   citationId: string;
 *   organizationId: string;
 * }
 *
 * Batch citations:
 * {
 *   organizationId: string;
 *   citationIds?: string[]; (all if not provided)
 *   forceRescore?: boolean; (default: false)
 * }
 *
 * Response (single):
 * {
 *   citationId: string;
 *   query: string;
 *   citedDomain: string;
 *   citingDomain: string;
 *   domainAuthorityScore: number;
 *   relevanceScore: number;
 *   contextQualityScore: number;
 *   positionScore: number;
 *   overallQualityScore: number;
 *   relevanceReasoning?: string;
 *   contextReasoning?: string;
 *   scoredAt: string;
 *   scoringVersion: string;
 * }
 *
 * Response (batch):
 * {
 *   scored: number;
 *   skipped: number;
 *   failed: number;
 *   errors: Array<{ citationId: string; error: string }>;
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

    // Determine if single or batch scoring
    const isSingle = !!body.citationId;

    if (isSingle) {
      // Single citation scoring
      console.log('[Citation Quality API] Scoring single citation:', body.citationId);

      const score = await scoreCitation(body.citationId, body.organizationId);

      console.log('[Citation Quality API] Citation scored:', {
        citationId: score.citationId,
        overallQualityScore: score.overallQualityScore,
      });

      return NextResponse.json(score, { status: 200 });
    } else {
      // Batch scoring
      const input: QualityScoringInput = {
        organizationId: body.organizationId,
        citationIds: body.citationIds,
        forceRescore: body.forceRescore || false,
      };

      console.log('[Citation Quality API] Batch scoring citations for:', input.organizationId);

      const result = await batchScoreCitations(input);

      console.log('[Citation Quality API] Batch scoring complete:', {
        scored: result.scored,
        skipped: result.skipped,
        failed: result.failed,
      });

      return NextResponse.json(result, { status: 200 });
    }
  } catch (error) {
    console.error('[Citation Quality API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to score citation quality',
      },
      { status: 500 }
    );
  }
}
