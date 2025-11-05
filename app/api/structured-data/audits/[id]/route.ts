/**
 * Structured Data Audit by ID API Routes
 * Phase 8: Source Intelligence - Week 2
 *
 * GET /api/structured-data/audits/[id] - Get audit
 * PATCH /api/structured-data/audits/[id] - Update audit
 * DELETE /api/structured-data/audits/[id] - Delete audit
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAudit, updateAudit, deleteAudit } from '@/lib/services/structured-data-audit-service';
import type { UpdateAuditInput } from '@/types/structured-data';

// =====================================================
// GET /api/structured-data/audits/[id]
// Get audit by ID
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

    // Get audit
    const audit = await getAudit(id, organizationId);

    if (!audit) {
      return NextResponse.json({ error: 'Audit not found' }, { status: 404 });
    }

    return NextResponse.json({ audit }, { status: 200 });
  } catch (error) {
    console.error('[Structured Data Audit API] Get error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// =====================================================
// PATCH /api/structured-data/audits/[id]
// Update audit
// =====================================================

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse> {
  try {
    const { id } = await params;
    const body = await request.json();
    const { organizationId, ...rest } = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required field: organizationId' }, { status: 400 });
    }

    // Update audit
    const input: UpdateAuditInput = rest;
    const audit = await updateAudit(id, organizationId, input);

    return NextResponse.json(
      {
        audit,
        message: 'Audit updated successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Structured Data Audit API] Update error:', error);

    if (error instanceof Error) {
      if (error.name === 'StructuredDataError' && error.message.includes('not found')) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// =====================================================
// DELETE /api/structured-data/audits/[id]
// Delete audit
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

    // Delete audit
    await deleteAudit(id, organizationId);

    return NextResponse.json(
      {
        message: 'Audit deleted successfully',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Structured Data Audit API] Delete error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
