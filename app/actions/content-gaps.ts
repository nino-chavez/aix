/**
 * Server Actions for Content Gap Analysis
 *
 * Provides public API for content gap analysis, recommendations,
 * and gap management.
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { contentGapAnalyzer } from '@/lib/services/content-gap-analyzer';
import type {
  ContentGap,
  ContentRecommendation,
  GapAnalysisSummary,
  Difficulty,
} from '@/lib/services/content-gap-analyzer';
import { createClient } from '@/lib/supabase/server';

// ============================================================================
// Content Gap Analysis
// ============================================================================

/**
 * Analyze queries for content gaps
 */
export async function analyzeContentGaps(params: {
  orgId: string;
  yourDomain: string;
  queryIds?: string[];
}): Promise<{
  success: boolean;
  gaps?: ContentGap[];
  summary?: GapAnalysisSummary;
  runId?: string;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const result = await contentGapAnalyzer.analyzeContentGaps({
      orgId: params.orgId,
      yourDomain: params.yourDomain,
      queryIds: params.queryIds,
      minCompetitorCitations: 1,
      includeZeroCitations: true,
    });

    return result;
  } catch (error) {
    console.error('Error in analyzeContentGaps action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze content gaps',
    };
  }
}

/**
 * Get content gap recommendations with filtering
 */
export async function getContentGapRecommendations(params: {
  orgId: string;
  limit?: number;
  minOpportunityScore?: number;
  difficulty?: Difficulty;
}): Promise<{
  success: boolean;
  recommendations?: ContentRecommendation[];
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const result = await contentGapAnalyzer.getContentGapRecommendations(params);
    return result;
  } catch (error) {
    console.error('Error in getContentGapRecommendations action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get recommendations',
    };
  }
}

/**
 * Get gap analysis summary statistics
 */
export async function getGapAnalysisSummary(params: {
  orgId: string;
}): Promise<{
  success: boolean;
  summary?: GapAnalysisSummary;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    const { data } = await supabase.rpc('get_gap_analysis_summary', {
      p_org_id: params.orgId,
    });

    if (!data || data.length === 0) {
      return {
        success: true,
        summary: {
          totalGaps: 0,
          avgOpportunityScore: 0,
          gapsByDifficulty: {} as Record<Difficulty, number>,
          gapsByContentType: {} as Record<string, number>,
          totalCompetitorCitations: 0,
        },
      };
    }

    const summary = data[0];

    return {
      success: true,
      summary: {
        totalGaps: summary.total_gaps || 0,
        avgOpportunityScore: summary.avg_opportunity_score || 0,
        gapsByDifficulty: summary.gaps_by_difficulty || {},
        gapsByContentType: summary.gaps_by_content_type || {},
        totalCompetitorCitations: summary.total_competitor_citations || 0,
      },
    };
  } catch (error) {
    console.error('Error in getGapAnalysisSummary action:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get summary',
    };
  }
}

// ============================================================================
// Gap Management
// ============================================================================

/**
 * Dismiss a content gap
 */
export async function dismissContentGap(params: {
  gapId: string;
  reason?: string;
}): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    const { error } = await supabase
      .from('citation_gaps')
      .update({
        is_dismissed: true,
        dismissed_at: new Date().toISOString(),
        dismissed_reason: params.reason,
      })
      .eq('id', params.gapId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error dismissing content gap:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to dismiss gap',
    };
  }
}

/**
 * Restore a dismissed content gap
 */
export async function restoreContentGap(params: {
  gapId: string;
}): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    const { error } = await supabase
      .from('citation_gaps')
      .update({
        is_dismissed: false,
        dismissed_at: null,
        dismissed_reason: null,
      })
      .eq('id', params.gapId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error restoring content gap:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to restore gap',
    };
  }
}

// ============================================================================
// Export
// ============================================================================

/**
 * Export content gaps to CSV
 */
export async function exportContentGaps(params: {
  orgId: string;
  difficulty?: Difficulty;
  minOpportunityScore?: number;
}): Promise<{
  success: boolean;
  csv?: string;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    const { data: gaps } = await supabase.rpc('get_content_gaps', {
      p_org_id: params.orgId,
      p_min_opportunity_score: params.minOpportunityScore || 0,
      p_difficulty: params.difficulty || null,
      p_limit: 1000,
      p_offset: 0,
    });

    if (!gaps || gaps.length === 0) {
      return {
        success: true,
        csv: 'Query,Opportunity Score,Difficulty,Suggested Content Type,Your Citations,Competitor Citations,Top Competitor\n',
      };
    }

    // Build CSV
    const headers = [
      'Query',
      'Opportunity Score',
      'Difficulty',
      'Suggested Content Type',
      'Your Citations',
      'Competitor Citations',
      'Competitor Count',
      'Top Competitor',
    ];

    const rows = gaps.map((gap: any) => {
      return [
        `"${gap.query_text}"`,
        gap.opportunity_score,
        gap.difficulty,
        gap.suggested_content_type || '',
        gap.your_citations || 0,
        gap.competitor_citations,
        gap.competitor_count,
        gap.top_competitor_domain || '',
      ];
    });

    const csv = [
      headers.join(','),
      ...rows.map((row: any[]) => row.join(',')),
    ].join('\n');

    return { success: true, csv };
  } catch (error) {
    console.error('Error exporting content gaps:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export gaps',
    };
  }
}

// ============================================================================
// Content Recommendations Management
// ============================================================================

/**
 * Create a content recommendation from a gap
 */
export async function createContentRecommendation(params: {
  orgId: string;
  gapId: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  actions: { action: string; estimatedHours: number }[];
  estimatedEffortHours: number;
  estimatedImpact: string;
}): Promise<{
  success: boolean;
  recommendationId?: string;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('content_recommendations')
      .insert({
        org_id: params.orgId,
        gap_id: params.gapId,
        title: params.title,
        description: params.description,
        priority: params.priority,
        actions: params.actions,
        estimated_effort_hours: params.estimatedEffortHours,
        estimated_impact: params.estimatedImpact,
        status: 'pending',
      })
      .select()
      .single();

    if (error) throw error;

    return { success: true, recommendationId: data.id };
  } catch (error) {
    console.error('Error creating content recommendation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create recommendation',
    };
  }
}

/**
 * Update recommendation status
 */
export async function updateRecommendationStatus(params: {
  recommendationId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  assignedTo?: string;
  dueDate?: string;
}): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    const supabase = await createClient();

    const updates: any = {
      status: params.status,
    };

    if (params.assignedTo) {
      updates.assigned_to = params.assignedTo;
    }

    if (params.dueDate) {
      updates.due_date = params.dueDate;
    }

    if (params.status === 'completed') {
      updates.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('content_recommendations')
      .update(updates)
      .eq('id', params.recommendationId);

    if (error) throw error;

    return { success: true };
  } catch (error) {
    console.error('Error updating recommendation status:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update status',
    };
  }
}
