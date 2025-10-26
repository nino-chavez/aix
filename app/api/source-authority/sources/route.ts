/**
 * Citation Sources API Routes
 * Phase 8: Source Intelligence - Week 1
 *
 * GET /api/source-authority/sources - List citation sources
 * POST /api/source-authority/sources - Create citation source
 */

import { NextRequest, NextResponse } from 'next/server';
import {
  listCitationSources,
  createCitationSource,
  getOrCreateCitationSource,
} from '@/lib/services/citation-source-service';
import type { CreateCitationSourceInput, CitationSourceFilters } from '@/types/source-authority';

// =====================================================
// GET /api/source-authority/sources
// List citation sources with filters
// =====================================================

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const organizationId = searchParams.get('organizationId');
    const minDomainAuthority = searchParams.get('minDomainAuthority');
    const maxSpamScore = searchParams.get('maxSpamScore');
    const hasMetrics = searchParams.get('hasMetrics');
    const limit = searchParams.get('limit');
    const offset = searchParams.get('offset');

    // Validate required fields
    if (!organizationId) {
      return NextResponse.json({ error: 'Missing required parameter: organizationId' }, { status: 400 });
    }

    // Build filters
    const filters: CitationSourceFilters = {
      organizationId,
      minDomainAuthority: minDomainAuthority ? parseInt(minDomainAuthority, 10) : undefined,
      maxSpamScore: maxSpamScore ? parseInt(maxSpamScore, 10) : undefined,
      hasMetrics: hasMetrics === 'true',
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    };

    // List sources
    const sources = await listCitationSources(filters);

    return NextResponse.json(
      {
        sources,
        count: sources.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Citation Sources API] List error:', error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// =====================================================
// POST /api/source-authority/sources
// Create citation source (or get/create with Moz fetch)
// =====================================================

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const { organizationId, domain, fetchFromMoz, ...rest } = body;

    // Validate required fields
    if (!organizationId || !domain) {
      return NextResponse.json({ error: 'Missing required fields: organizationId, domain' }, { status: 400 });
    }

    let source;

    if (fetchFromMoz) {
      // Get or create with Moz fetch
      source = await getOrCreateCitationSource(domain, organizationId);
    } else {
      // Create without Moz fetch
      const input: CreateCitationSourceInput = {
        organizationId,
        domain,
        ...rest,
      };

      source = await createCitationSource(input);
    }

    return NextResponse.json(
      {
        source,
        message: 'Citation source created successfully',
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Citation Sources API] Create error:', error);

    if (error instanceof Error) {
      // Handle specific error codes
      if (error.name === 'SourceAuthorityError') {
        const statusCode = error.message.includes('already exists') ? 409 : 400;
        return NextResponse.json({ error: error.message }, { status: statusCode });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
