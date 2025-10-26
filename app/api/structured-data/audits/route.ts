/**
 * Structured Data Audits List API Routes
 * Phase 8: Source Intelligence - Week 2
 *
 * GET /api/structured-data/audits - List audits
 */

import { NextRequest, NextResponse } from 'next/server';
import { listAudits } from '@/lib/services/structured-data-audit-service';
import type { AuditFilters } from '@/types/structured-data';

// =====================================================
// GET /api/structured-data/audits
// List audits with filters
// =====================================================

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const organizationId = searchParams.get('organizationId');
    const schemaType = searchParams.get('schemaType');
    const isValid = searchParams.get('isValid');
    const minQualityScore = searchParams.get('minQualityScore');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required parameter: organizationId' }, { status: 400 });
    }

    // Build filters
    const filters: AuditFilters = {
      organizationId,
      schemaType: schemaType as any,
      isValid: isValid === 'true' ? true : isValid === 'false' ? false : undefined,
      minQualityScore: minQualityScore ? parseInt(minQualityScore, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    };

    // List audits
    const audits = await listAudits(filters);

    return NextResponse.json(
      {
        audits,
        count: audits.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Structured Data Audits API] List error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
