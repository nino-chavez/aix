/**
 * Structured Data Audit API Routes
 * Phase 8: Source Intelligence - Week 2
 *
 * POST /api/structured-data/audit - Audit URL(s)
 * GET /api/structured-data/audit - Get aggregate analysis
 */

import { NextRequest, NextResponse } from 'next/server';
import { auditUrl, auditUrls, analyzeAggregateResults } from '@/lib/services/structured-data-audit-service';

// =====================================================
// POST /api/structured-data/audit
// Audit single URL or multiple URLs
// =====================================================

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { organizationId, url, urls, options } = body;

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required field: organizationId' }, { status: 400 });
    }

    if (!url && !urls) {
      return NextResponse.json({ error: 'Missing required field: url or urls' }, { status: 400 });
    }

    // Single URL audit
    if (url) {
      const audit = await auditUrl(url, organizationId, options);

      return NextResponse.json(
        {
          audit,
          message: 'URL audited successfully',
        },
        { status: 201 }
      );
    }

    // Multiple URLs audit
    if (urls && Array.isArray(urls)) {
      const audits = await auditUrls({
        organizationId,
        urls,
        options,
      });

      return NextResponse.json(
        {
          audits,
          count: audits.length,
          message: `${audits.length} URLs audited successfully`,
        },
        { status: 201 }
      );
    }

    return NextResponse.json({ error: 'Invalid request format' }, { status: 400 });
  } catch (error) {
    console.error('[Structured Data Audit API] Error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// =====================================================
// GET /api/structured-data/audit
// Get aggregate analysis for organization
// =====================================================

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required parameter: organizationId' }, { status: 400 });
    }

    // Get aggregate analysis
    const analysis = await analyzeAggregateResults(organizationId);

    return NextResponse.json({ analysis }, { status: 200 });
  } catch (error) {
    console.error('[Structured Data Audit API] Error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
