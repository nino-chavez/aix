/**
 * Content Library Item API Routes
 * Phase 7: Content Intelligence - Week 1
 *
 * GET    /api/content-library/[id] - Get content item by ID
 * PATCH  /api/content-library/[id] - Update content item
 * DELETE /api/content-library/[id] - Delete content item
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getContentItem,
  updateContentItem,
  deleteContentItem,
} from '@/lib/services/content-library-service';
import type { UpdateContentItemInput } from '@/types/content-library';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * GET /api/content-library/[id]
 * Get content item by ID
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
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

    const contentItem = await getContentItem(id, organizationId);

    return NextResponse.json(contentItem);
  } catch (error) {
    console.error('Failed to get content item:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorCode = (error as any).code;

    let status = 500;
    if (errorCode === 'CONTENT_NOT_FOUND') status = 404;

    return NextResponse.json(
      {
        error: 'Failed to get content item',
        message: errorMessage,
      },
      { status }
    );
  }
}

/**
 * PATCH /api/content-library/[id]
 * Update content item
 */
export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const body = await request.json();

    const { organizationId, ...updates }: { organizationId?: string } & UpdateContentItemInput =
      body;

    if (!organizationId) {
      return NextResponse.json({ error: 'organizationId is required' }, { status: 400 });
    }

    const updatedItem = await updateContentItem(id, organizationId, updates);

    return NextResponse.json(updatedItem);
  } catch (error) {
    console.error('Failed to update content item:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorCode = (error as any).code;

    let status = 500;
    if (errorCode === 'CONTENT_NOT_FOUND') status = 404;
    if (errorCode === 'DUPLICATE_URL') status = 409;
    if (errorCode === 'INVALID_INPUT') status = 400;

    return NextResponse.json(
      {
        error: 'Failed to update content item',
        message: errorMessage,
      },
      { status }
    );
  }
}

/**
 * DELETE /api/content-library/[id]
 * Delete content item
 */
export async function DELETE(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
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

    await deleteContentItem(id, organizationId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to delete content item:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorCode = (error as any).code;

    let status = 500;
    if (errorCode === 'CONTENT_NOT_FOUND') status = 404;

    return NextResponse.json(
      {
        error: 'Failed to delete content item',
        message: errorMessage,
      },
      { status }
    );
  }
}
