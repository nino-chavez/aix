/**
 * Brand Group Aggregation Service
 *
 * Service for aggregating citations, visibility scores, and metrics
 * across all brands in a brand group.
 */

import { createClient } from '@/lib/supabase/server';

export interface GroupCitationSummary {
  total_citations: number;
  citation_rate: number;
  platform_coverage: string[];
  avg_visibility_score: number;
  share_of_voice: number;
}

export interface GroupMentionTrend {
  period: string;
  mention_count: number;
  citation_count: number;
}

export interface GroupCompetitiveBenchmark {
  group_id: string;
  group_name: string;
  total_citations: number;
  citation_rate: number;
  visibility_score: number;
  share_of_voice: number;
}

/**
 * Aggregate citations across all brands in a group
 */
export async function aggregateGroupCitations(
  groupId: string,
  startDate?: Date,
  endDate?: Date
): Promise<GroupCitationSummary | null> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_group_citation_summary', {
      p_group_id: groupId,
      p_start_date: startDate ? startDate.toISOString() : null,
      p_end_date: endDate ? endDate.toISOString() : null,
    });

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        total_citations: 0,
        citation_rate: 0,
        platform_coverage: [],
        avg_visibility_score: 0,
        share_of_voice: 0,
      };
    }

    const result = data[0];
    return {
      total_citations: Number(result.total_citations || 0),
      citation_rate: Number(result.citation_rate || 0),
      platform_coverage: result.platform_coverage || [],
      avg_visibility_score: Number(result.avg_visibility_score || 0),
      share_of_voice: Number(result.share_of_voice || 0),
    };
  } catch (error) {
    console.error('Error aggregating group citations:', error);
    throw error;
  }
}

/**
 * Calculate aggregated visibility score for a group
 */
export async function calculateGroupVisibilityScore(groupId: string): Promise<number> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_group_visibility_score', {
      p_group_id: groupId,
    });

    if (error) throw error;

    return Number(data || 0);
  } catch (error) {
    console.error('Error calculating group visibility score:', error);
    throw error;
  }
}

/**
 * Get mention trends for a group
 */
export async function getGroupTrends(
  groupId: string,
  interval: 'day' | 'week' | 'month' = 'day'
): Promise<GroupMentionTrend[]> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_group_mention_trends', {
      p_group_id: groupId,
      p_interval: interval,
    });

    if (error) throw error;

    return (data || []).map((row: any) => ({
      period: row.period,
      mention_count: Number(row.mention_count || 0),
      citation_count: Number(row.citation_count || 0),
    }));
  } catch (error) {
    console.error('Error getting group trends:', error);
    throw error;
  }
}

/**
 * Get competitive benchmark comparing a group against other groups
 */
export async function getGroupCompetitiveBenchmark(
  groupId: string,
  competitorGroupIds: string[]
): Promise<{
  targetGroup: GroupCompetitiveBenchmark | null;
  competitors: GroupCompetitiveBenchmark[];
}> {
  try {
    const supabase = await createClient();

    // Get target group data
    const targetCitations = await aggregateGroupCitations(groupId);
    const targetVisibility = await calculateGroupVisibilityScore(groupId);
    const { data: targetGroupData } = await supabase
      .from('brand_groups')
      .select('id, name')
      .eq('id', groupId)
      .single();

    const targetGroup: GroupCompetitiveBenchmark | null = targetGroupData
      ? {
          group_id: targetGroupData.id,
          group_name: targetGroupData.name,
          total_citations: targetCitations?.total_citations || 0,
          citation_rate: targetCitations?.citation_rate || 0,
          visibility_score: targetVisibility,
          share_of_voice: targetCitations?.share_of_voice || 0,
        }
      : null;

    // Get competitor group data
    const competitors: GroupCompetitiveBenchmark[] = [];
    for (const competitorId of competitorGroupIds) {
      const competitorCitations = await aggregateGroupCitations(competitorId);
      const competitorVisibility = await calculateGroupVisibilityScore(competitorId);
      const { data: competitorGroupData } = await supabase
        .from('brand_groups')
        .select('id, name')
        .eq('id', competitorId)
        .single();

      if (competitorGroupData) {
        competitors.push({
          group_id: competitorGroupData.id,
          group_name: competitorGroupData.name,
          total_citations: competitorCitations?.total_citations || 0,
          citation_rate: competitorCitations?.citation_rate || 0,
          visibility_score: competitorVisibility,
          share_of_voice: competitorCitations?.share_of_voice || 0,
        });
      }
    }

    return {
      targetGroup,
      competitors,
    };
  } catch (error) {
    console.error('Error getting competitive benchmark:', error);
    throw error;
  }
}

