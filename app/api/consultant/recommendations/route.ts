/**
 * Auto-Recommendations API
 * Feature 9: Consultant Dashboard & Tools
 *
 * POST /api/consultant/recommendations
 * Generates recommendations based on AEO scores
 */

import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { generateAutoRecommendations } from '@/lib/services/recommendation-template-service';
import type { AutoRecommendationInput } from '@/types/consultant-dashboard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const requestId = crypto.randomUUID();

  try {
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

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized', code: 'AUTH_REQUIRED' }, { status: 401 });
    }

    const body = await request.json();
    const { organization_id, current_scores, critical_issues = [], service_tier } = body;

    if (!organization_id || !current_scores) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: organization_id, current_scores', code: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const { data: orgAccess } = await supabase
      .from('team_members')
      .select('organization_id')
      .eq('organization_id', organization_id)
      .eq('user_id', user.id)
      .single();

    if (!orgAccess) {
      return NextResponse.json(
        { success: false, error: 'You do not have access to this organization', code: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const input: AutoRecommendationInput = {
      organizationId: organization_id,
      currentScores: current_scores,
      criticalIssues: critical_issues,
      serviceTier: service_tier,
    };

    const result = await generateAutoRecommendations(input);

    return NextResponse.json(
      {
        success: true,
        data: result,
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Auto-recommendations error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
        code: 'INTERNAL_ERROR',
        meta: { requestId, timestamp: new Date().toISOString() },
      },
      { status: 500 }
    );
  }
}
