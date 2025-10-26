/**
 * AEO Score Snapshots API
 * Feature 8: ROI Tracking & Attribution
 *
 * POST /api/roi/snapshots
 * Creates a new AEO score snapshot for historical tracking
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { createAEOSnapshot, getLatestSnapshot } from '@/lib/services/historical-trend-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/roi/snapshots
 *
 * Request body:
 * {
 *   organization_id: string;
 *   scores: {
 *     overall: number; // 0-100
 *     visibility: number; // 0-100
 *     content_readiness: number; // 0-100
 *     data_quality: number; // 0-100
 *     ai_optimization: number; // 0-100
 *   };
 *   metadata?: Record<string, any>;
 * }
 *
 * Response:
 * {
 *   success: boolean;
 *   data: AEOScoreSnapshot;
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
    const { organization_id, scores, metadata } = body;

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

    if (!scores) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required field: scores',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    // Validate score values
    const { overall, visibility, content_readiness, data_quality, ai_optimization } = scores;

    if (
      typeof overall !== 'number' ||
      typeof visibility !== 'number' ||
      typeof content_readiness !== 'number' ||
      typeof data_quality !== 'number' ||
      typeof ai_optimization !== 'number'
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'All scores must be numbers',
          code: 'VALIDATION_ERROR',
        },
        { status: 400 }
      );
    }

    if (
      overall < 0 ||
      overall > 100 ||
      visibility < 0 ||
      visibility > 100 ||
      content_readiness < 0 ||
      content_readiness > 100 ||
      data_quality < 0 ||
      data_quality > 100 ||
      ai_optimization < 0 ||
      ai_optimization > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          error: 'All scores must be between 0 and 100',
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

    // 5. Create AEO snapshot
    const snapshot = await createAEOSnapshot(
      organization_id,
      {
        overall,
        visibility,
        contentReadiness: content_readiness,
        dataQuality: data_quality,
        aiOptimization: ai_optimization,
      },
      metadata
    );

    // 6. Return results
    return NextResponse.json(
      {
        success: true,
        data: snapshot,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Create AEO snapshot error:', error);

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

/**
 * GET /api/roi/snapshots?organization_id=<uuid>
 *
 * Get latest AEO score snapshot for organization
 */
export async function GET(request: NextRequest) {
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

    // 3. Get organization_id from query params
    const searchParams = request.nextUrl.searchParams;
    const organization_id = searchParams.get('organization_id');

    if (!organization_id) {
      return NextResponse.json(
        {
          success: false,
          error: 'Missing required query parameter: organization_id',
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

    // 5. Get latest snapshot
    const snapshot = await getLatestSnapshot(organization_id);

    if (!snapshot) {
      return NextResponse.json(
        {
          success: false,
          error: 'No snapshots found for this organization',
          code: 'NOT_FOUND',
        },
        { status: 404 }
      );
    }

    // 6. Return results
    return NextResponse.json(
      {
        success: true,
        data: snapshot,
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Get latest snapshot error:', error);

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
