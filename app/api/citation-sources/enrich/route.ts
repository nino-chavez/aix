/**
 * Citation Source Enrichment API
 * Feature 5: Citation Source Analysis
 *
 * POST /api/citation-sources/enrich
 * Enriches domains with authority metrics from Moz and Ahrefs
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { enrichDomainAuthority } from '@/lib/services/source-authority-service';
import type { SourceEnrichmentInput } from '@/types/citation-source';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow up to 60 seconds for batch enrichment

/**
 * POST /api/citation-sources/enrich
 *
 * Request body:
 * {
 *   organization_id: string;
 *   domains: string[];  // Domains to enrich
 *   force_refresh?: boolean;  // Force API call even if cached (default: false)
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: SourceEnrichmentResult;
 *   meta: {
 *     requestId: string;
 *     timestamp: string;
 *   }
 * }
 */
export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    // 1. Setup Supabase client with cookie-based auth
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // 2. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized',
          code: 'AUTH_REQUIRED',
        },
        { status: 401 }
      );
    }

    // 3. Parse and validate request body
    const body = await request.json();

    const { organization_id, domains, force_refresh = false } = body;

    // Validate required fields
    if (!organization_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: organization_id',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (!domains || !Array.isArray(domains) || domains.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'domains must be a non-empty array',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (domains.length > 100) {
      return NextResponse.json(
        {
          success: false,
          error: 'Maximum 100 domains per request',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // Validate domain format
    for (const domain of domains) {
      if (typeof domain !== 'string' || domain.trim().length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: 'All domains must be non-empty strings',
            code: 'VALIDATION_ERROR',
          },
          { status: 400 }
        );
      }
    }

    // Validate force_refresh
    if (typeof force_refresh !== 'boolean') {
      return NextResponse.json(
        {
          success: false,
          error: 'force_refresh must be a boolean',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // 4. Verify user has access to organization (RLS check)
    const { data: orgAccess, error: orgError } = await supabase
      .from('team_members')
      .select('organization_id')
      .eq('organization_id', organization_id)
      .eq('user_id', user.id)
      .single();

    if (orgError || !orgAccess) {
      return NextResponse.json(
        {
          success: false,
          error: 'You do not have access to this organization',
          code: 'FORBIDDEN',
        },
        { status: 403 }
      );
    }

    // 5. Build enrichment input
    const input: SourceEnrichmentInput = {
      organizationId: organization_id,
      domains: domains.map((d: string) => d.trim()),
      forceRefresh: force_refresh,
    };

    // 6. Enrich domains
    const result = await enrichDomainAuthority(input);

    // 7. Return results
    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Citation source enrichment error:', error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        code: 'INTERNAL_ERROR',
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 500 }
    );
  }
}
