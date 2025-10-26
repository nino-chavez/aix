/**
 * Schema Audit API
 * Feature 7: Structured Data Audit
 *
 * POST /api/schema-audit/analyze
 * Analyzes Schema.org markup, extracts entities, and scores content readiness
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { auditStructuredData } from '@/lib/services/schema-detector-service';
import type { SchemaAuditInput } from '@/types/schema-detection';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow up to 60 seconds for analysis

/**
 * POST /api/schema-audit/analyze
 *
 * Request body:
 * {
 *   organization_id: string;
 *   domain: string;  // Domain to audit
 *   pages_to_crawl?: number;  // Number of pages to analyze (default: 10)
 *   include_subpages?: boolean;  // Crawl beyond homepage (default: true)
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: SchemaAuditResult;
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

    const {
      organization_id,
      domain,
      pages_to_crawl = 10,
      include_subpages = true,
    } = body;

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

    if (!domain) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: domain',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // Validate types
    if (typeof organization_id !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'organization_id must be a string',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (typeof domain !== 'string') {
      return NextResponse.json(
        {
          success: false,
          error: 'domain must be a string',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (typeof pages_to_crawl !== 'number' || pages_to_crawl < 1 || pages_to_crawl > 50) {
      return NextResponse.json(
        {
          success: false,
          error: 'pages_to_crawl must be a number between 1 and 50',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (typeof include_subpages !== 'boolean') {
      return NextResponse.json(
        {
          success: false,
          error: 'include_subpages must be a boolean',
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

    // 5. Build audit input
    const input: SchemaAuditInput = {
      organizationId: organization_id,
      domain: domain.trim(),
      pagesToCrawl: pages_to_crawl,
      includeSubpages: include_subpages,
    };

    // 6. Perform schema audit
    const result = await auditStructuredData(input);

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
    console.error('Schema audit error:', error);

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
