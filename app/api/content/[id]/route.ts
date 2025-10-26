/**
 * Content Alias API Route
 * Phase 5, Week 15-16: API Integration
 *
 * Provides cleaner URL structure as alias to /api/content/generations/[id]
 * GET /api/content/[id] - Get content generation
 * PATCH /api/content/[id] - Update content generation (auto-save)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getContentGeneration, updateContentGeneration } from '@/lib/services/content-generation-service';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * GET /api/content/[id]?organizationId=xxx
 * Get content generation by ID
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId query parameter is required' },
        { status: 400 }
      );
    }

    const generation = await getContentGeneration(id, organizationId);

    // Return simplified structure for editor UI
    return NextResponse.json({
      id: generation.id,
      content: generation.contentDraft,
      aeoScore: generation.aeoReadinessEstimate
        ? {
            overall: generation.aeoReadinessEstimate.overall,
            visibility: generation.aeoReadinessEstimate.visibility,
            contentReadiness: generation.aeoReadinessEstimate.contentReadiness,
            dataQuality: generation.aeoReadinessEstimate.dataQuality,
            aiOptimization: generation.aeoReadinessEstimate.aiOptimization,
            status:
              generation.aeoReadinessEstimate.overall >= 76
                ? 'excellent'
                : generation.aeoReadinessEstimate.overall >= 51
                ? 'good'
                : generation.aeoReadinessEstimate.overall >= 26
                ? 'needsImprovement'
                : 'critical',
            timestamp: generation.updatedAt.toISOString(),
          }
        : null,
      wordCount: generation.wordCount,
      createdAt: generation.createdAt.toISOString(),
      updatedAt: generation.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('Failed to fetch content generation:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isNotFound = errorMessage.includes('not found') || errorMessage.includes('Not found');

    return NextResponse.json(
      {
        error: 'Failed to fetch content generation',
        message: errorMessage,
      },
      { status: isNotFound ? 404 : 500 }
    );
  }
}

/**
 * PATCH /api/content/[id]
 * Update content generation (auto-save from editor)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const { organizationId, content }: { organizationId?: string; content?: string } = body;

    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId is required' },
        { status: 400 }
      );
    }

    if (content === undefined) {
      return NextResponse.json(
        { error: 'content is required' },
        { status: 400 }
      );
    }

    const updatedGeneration = await updateContentGeneration(id, organizationId, {
      contentDraft: content,
    });

    // Return simplified structure
    return NextResponse.json({
      id: updatedGeneration.id,
      content: updatedGeneration.contentDraft,
      wordCount: updatedGeneration.wordCount,
      updatedAt: updatedGeneration.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('Failed to update content generation:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const isNotFound = errorMessage.includes('not found') || errorMessage.includes('Not found');

    return NextResponse.json(
      {
        error: 'Failed to update content generation',
        message: errorMessage,
      },
      { status: isNotFound ? 404 : 500 }
    );
  }
}
