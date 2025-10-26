/**
 * Content Library API Routes
 * Phase 7: Content Intelligence - Week 1
 *
 * POST /api/content-library - Create content item
 * GET  /api/content-library - List content items (with filters)
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  createContentItem,
  listContentItems,
} from '@/lib/services/content-library-service';
import type {
  CreateContentItemInput,
  ListContentItemsFilters,
  ContentType,
  FunnelStage,
  PrimaryIntent,
} from '@/types/content-library';

/**
 * POST /api/content-library
 * Create new content item
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();

    const {
      organizationId,
      title,
      url,
      contentType,
      funnelStage,
      primaryIntent,
      bodyText,
      excerpt,
      wordCount,
      keyphrases,
      generatedQueries,
      metadata,
    }: CreateContentItemInput = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'organizationId is required' }, { status: 400 });
    }

    if (!title) {
      return NextResponse.json({ error: 'title is required' }, { status: 400 });
    }

    if (!url) {
      return NextResponse.json({ error: 'url is required' }, { status: 400 });
    }

    if (!contentType) {
      return NextResponse.json({ error: 'contentType is required' }, { status: 400 });
    }

    if (!funnelStage) {
      return NextResponse.json({ error: 'funnelStage is required' }, { status: 400 });
    }

    if (!primaryIntent) {
      return NextResponse.json({ error: 'primaryIntent is required' }, { status: 400 });
    }

    // Create content item
    const contentItem = await createContentItem({
      organizationId,
      title,
      url,
      contentType,
      funnelStage,
      primaryIntent,
      bodyText,
      excerpt,
      wordCount,
      keyphrases,
      generatedQueries,
      metadata,
    });

    return NextResponse.json(contentItem, { status: 201 });
  } catch (error) {
    console.error('Failed to create content item:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorCode = (error as any).code;

    let status = 500;
    if (errorCode === 'DUPLICATE_URL') status = 409;
    if (errorCode === 'INVALID_INPUT') status = 400;

    return NextResponse.json(
      {
        error: 'Failed to create content item',
        message: errorMessage,
      },
      { status }
    );
  }
}

/**
 * GET /api/content-library
 * List content items with optional filters
 */
export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);

    const organizationId = searchParams.get('organizationId');
    const funnelStage = searchParams.get('funnelStage') as FunnelStage | null;
    const contentType = searchParams.get('contentType') as ContentType | null;
    const primaryIntent = searchParams.get('primaryIntent') as PrimaryIntent | null;
    const search = searchParams.get('search');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId query parameter is required' },
        { status: 400 }
      );
    }

    // Build filters
    const filters: ListContentItemsFilters = {};

    if (funnelStage) filters.funnelStage = funnelStage;
    if (contentType) filters.contentType = contentType;
    if (primaryIntent) filters.primaryIntent = primaryIntent;
    if (search) filters.search = search;
    if (limit) filters.limit = parseInt(limit, 10);
    if (offset) filters.offset = parseInt(offset, 10);

    // List content items
    const contentItems = await listContentItems(organizationId, filters);

    return NextResponse.json({
      items: contentItems,
      count: contentItems.length,
    });
  } catch (error) {
    console.error('Failed to list content items:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    return NextResponse.json(
      {
        error: 'Failed to list content items',
        message: errorMessage,
      },
      { status: 500 }
    );
  }
}
