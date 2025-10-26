/**
 * Content Brief Detail API Route
 * Phase 5, Week 15-16: API Integration
 *
 * GET /api/content/briefs/[id] - Get specific content brief by ID
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

/**
 * GET /api/content/briefs/[id]?organizationId=xxx
 * Get specific content brief by ID
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const organizationId = searchParams.get('organizationId');

    if (!organizationId) {
      return NextResponse.json(
        { error: 'organizationId query parameter is required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data: brief, error } = await supabase
      .from('content_briefs')
      .select('*')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single();

    if (error || !brief) {
      return NextResponse.json(
        { error: 'Content brief not found', message: error?.message },
        { status: 404 }
      );
    }

    // Map database columns to camelCase for UI
    return NextResponse.json({
      id: brief.id,
      organizationId: brief.organization_id,
      competitiveBenchmarkId: brief.competitive_benchmark_id,
      targetQuery: brief.target_query,
      funnelStage: brief.funnel_stage,
      keyTopics: brief.key_topics,
      wordCountMin: brief.word_count_min,
      wordCountMax: brief.word_count_max,
      contentFormat: brief.content_format,
      priorityScore: brief.priority_score,
      competitiveInsight: brief.competitive_insight,
      aeoRecommendations: brief.aeo_recommendations,
      status: brief.status,
      createdAt: brief.created_at,
      updatedAt: brief.updated_at,
      createdBy: brief.created_by,
    });
  } catch (error) {
    console.error('Failed to fetch content brief:', error);
    return NextResponse.json(
      {
        error: 'Failed to fetch content brief',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
