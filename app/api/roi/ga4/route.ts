/**
 * GA4 Integration API
 * Feature 8: ROI Tracking & Attribution
 *
 * POST /api/roi/ga4
 * Integrates with Google Analytics 4 to fetch AI-referred traffic
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { integrateGA4, testGA4Connection } from '@/lib/services/ga4-integration-service';
import type { GA4IntegrationInput } from '@/types/roi-tracking';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * POST /api/roi/ga4
 *
 * Request body:
 * {
 *   organization_id: string;
 *   ga4_config: {
 *     property_id: string;
 *     measurement_id: string;
 *     credentials_json?: string; // Optional
 *     start_date?: string; // ISO date
 *     timezone?: string;
 *   };
 *   date_range?: {
 *     start: string; // ISO date
 *     end: string; // ISO date
 *   };
 *   test_only?: boolean; // If true, only test connection without fetching data
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: GA4IntegrationResult;
 *   meta: {
 *     requestId: string;
 *     timestamp: string;
 *   }
 * }
 */
export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
    // 1. Setup Supabase client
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
    const { organization_id, ga4_config, date_range, test_only = false } = body;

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

    if (!ga4_config) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: ga4_config',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (!ga4_config.property_id || !ga4_config.measurement_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'ga4_config must include property_id and measurement_id',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // 4. Verify user has access to organization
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

    // 5. Build GA4 integration input
    const input: GA4IntegrationInput = {
      organizationId: organization_id,
      ga4Config: {
        propertyId: ga4_config.property_id,
        measurementId: ga4_config.measurement_id,
        credentialsJson: ga4_config.credentials_json,
        startDate: ga4_config.start_date ? new Date(ga4_config.start_date) : new Date(),
        timezone: ga4_config.timezone || 'America/New_York',
      },
      dateRange: date_range
        ? {
            start: new Date(date_range.start),
            end: new Date(date_range.end),
          }
        : undefined,
    };

    // 6. Test connection only (if requested)
    if (test_only) {
      const testResult = await testGA4Connection(input);

      return NextResponse.json(
        {
          success: testResult.success,
          data: testResult,
          meta: {
            requestId,
            timestamp: new Date().toISOString(),
          },
        },
        { status: testResult.success ? 200 : 400 }
      );
    }

    // 7. Integrate with GA4 and fetch data
    const result = await integrateGA4(input);

    // 8. Return results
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
    console.error('GA4 integration error:', error);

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
