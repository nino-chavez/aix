/**
 * Citation Quality Aggregate Analysis API
 * Phase 8: Source Intelligence - Week 3
 *
 * GET /api/citation-quality/analyze - Get aggregate quality analysis
 */

import { NextRequest, NextResponse } from 'next/server';
import { analyzeAggregateQuality } from '@/lib/services/citation-quality-scoring-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/citation-quality/analyze?organizationId=xxx
 *
 * Get aggregate citation quality analysis for an organization
 *
 * Query params:
 * - organizationId: string (required)
 *
 * Response:
 * {
 *   organizationId: string;
 *   totalCitations: number;
 *   citationsScored: number;
 *   averageQualityScore: number;
 *   highQualityCitations: number;
 *   mediumQualityCitations: number;
 *   lowQualityCitations: number;
 *   averageDomainAuthorityScore: number;
 *   averageRelevanceScore: number;
 *   averageContextQualityScore: number;
 *   averagePositionScore: number;
 *   qualityByProvider: Record<string, number>;
 *   topQualityCitations: Array<{
 *     query: string;
 *     citingDomain: string;
 *     qualityScore: number;
 *   }>;
 *   recommendations: string[];
 * }
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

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

    console.log('[Citation Quality Analyze API] Analyzing aggregate quality for:', organizationId);

    // Analyze aggregate quality
    const analysis = await analyzeAggregateQuality(organizationId);

    console.log('[Citation Quality Analyze API] Analysis complete:', {
      citationsScored: analysis.citationsScored,
      averageQualityScore: analysis.averageQualityScore,
    });

    return NextResponse.json(analysis, { status: 200 });
  } catch (error) {
    console.error('[Citation Quality Analyze API] Error:', error);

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
        message: error instanceof Error ? error.message : 'Failed to analyze citation quality',
      },
      { status: 500 }
    );
  }
}
