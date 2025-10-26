/**
 * Content Generation Update API Route
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * GET /api/content/generations/[id] - Get content generation by ID
 * PATCH /api/content/generations/[id] - Update content generation (edit draft, quality score, status)
 */

import { NextRequest, NextResponse } from 'next/server';
import { getContentGeneration, updateContentGeneration } from '@/lib/services/content-generation-service';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * GET /api/content/generations/[id]?organizationId=xxx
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

    return NextResponse.json({
      success: true,
      generation,
    });
  } catch (error) {
    console.error('Failed to fetch content generation:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch content generation',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/content/generations/[id]
 * Update content generation
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const body = await request.json();

    const { organizationId, contentDraft, qualityScore, status } = body;

    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId is required' },
        { status: 400 }
      );
    }

    // Validate updates
    const updates: { contentDraft?: string; qualityScore?: number; status?: string } = {};

    if (contentDraft !== undefined) {
      updates.contentDraft = contentDraft;
    }

    if (qualityScore !== undefined) {
      if (qualityScore < 0 || qualityScore > 100) {
        return NextResponse.json(
          { error: 'qualityScore must be between 0 and 100' },
          { status: 400 }
        );
      }
      updates.qualityScore = qualityScore;
    }

    if (status !== undefined) {
      const validStatuses = ['draft', 'reviewed', 'approved', 'published'];
      if (!validStatuses.includes(status)) {
        return NextResponse.json(
          { error: `status must be one of: ${validStatuses.join(', ')}` },
          { status: 400 }
        );
      }
      updates.status = status;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: 'No valid updates provided' },
        { status: 400 }
      );
    }

    const updatedGeneration = await updateContentGeneration(id, organizationId, updates);

    return NextResponse.json({
      success: true,
      generation: updatedGeneration,
    });
  } catch (error) {
    console.error('Failed to update content generation:', error);
    return NextResponse.json(
      {
        error: 'Failed to update content generation',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
