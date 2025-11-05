/**
 * Citation Source by ID API Routes
 * Phase 8: Source Intelligence - Week 1
 *
 * GET /api/source-authority/sources/[id] - Get citation source
 * PATCH /api/source-authority/sources/[id] - Update citation source
 * DELETE /api/source-authority/sources/[id] - Delete citation source
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  getCitationSource,
  updateCitationSource,
  deleteCitationSource,
  updateCitationSourceAuthority,
} from '@/lib/services/citation-source-service';
import type { UpdateCitationSourceInput } from '@/types/source-authority';

// =====================================================
// GET /api/source-authority/sources/[id]
// Get citation source by ID
// =====================================================

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required parameter: organizationId' }, { status: 400 });
    }

    // Get source
    const source = await getCitationSource(id, organizationId);

    if (!source) {
      return NextResponse.json({ error: 'Citation source not found' }, { status: 404 });
    }

    return NextResponse.json({ source }, { status: 200 });
  } catch (error) {
    console.error('[Citation Source API] Get error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// =====================================================
// PATCH /api/source-authority/sources/[id]
// Update citation source
// =====================================================

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const body = await request.json();
    const { organizationId, refreshFromMoz, ...rest } = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required field: organizationId' }, { status: 400 });
    }

    let source;

    if (refreshFromMoz) {
      // Refresh authority data from Moz
      source = await updateCitationSourceAuthority(id, organizationId);
    } else {
      // Update with provided data
      const input: UpdateCitationSourceInput = rest;
      source = await updateCitationSource(id, organizationId, input);
    }

    return NextResponse.json(
      {
        source,
        message: 'Citation source updated successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Citation Source API] Update error:', error);

    if (error instanceof Error) {
      if (error.name === 'SourceAuthorityError' && error.message.includes('not found')) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// =====================================================
// DELETE /api/source-authority/sources/[id]
// Delete citation source
// =====================================================

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required parameter: organizationId' }, { status: 400 });
    }

    // Delete source
    await deleteCitationSource(id, organizationId);

    return NextResponse.json(
      {
        message: 'Citation source deleted successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Citation Source API] Delete error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
