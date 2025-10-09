'use server';

/**
 * Narrative Analysis Actions
 *
 * Server actions for analyzing narrative themes and trends.
 */

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { createClient } from '@/lib/supabase/server';
import { getNarrativeService, type NarrativeTheme } from '@/lib/services/narrative-service';

// =====================================================
// Narrative Query Actions
// =====================================================

/**
 * Get narrative theme distribution for a brand
 */
export async function getNarrativeThemeDistribution(
  brandId: string,
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getNarrativeService();

    const distribution = await service.getThemeDistribution(
      brandId,
      orgId,
      startDate,
      endDate
    );

    return { success: true, data: distribution };
  } catch (error) {
    console.error('Error getting theme distribution:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get theme distribution',
    };
  }
}

/**
 * Get trending narratives
 */
export async function getTrendingNarratives(
  brandId?: string,
  limit = 10,
  lookbackDays = 7
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getNarrativeService();

    const trending = await service.getTrendingNarratives(
      orgId,
      brandId,
      limit,
      lookbackDays
    );

    return { success: true, data: trending };
  } catch (error) {
    console.error('Error getting trending narratives:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get trending narratives',
    };
  }
}

/**
 * Get narrative timeline
 */
export async function getNarrativeTimeline(narrativeId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getNarrativeService();

    const timeline = await service.getNarrativeTimeline(narrativeId, orgId);

    return { success: true, data: timeline };
  } catch (error) {
    console.error('Error getting narrative timeline:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get timeline',
    };
  }
}

/**
 * Compare brand narratives
 */
export async function compareBrandNarratives(
  brandIds: string[],
  theme?: NarrativeTheme,
  startDate?: Date,
  endDate?: Date
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getNarrativeService();

    const comparison = await service.compareBrandNarratives(
      brandIds,
      orgId,
      theme,
      startDate,
      endDate
    );

    return { success: true, data: comparison };
  } catch (error) {
    console.error('Error comparing brand narratives:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to compare narratives',
    };
  }
}

/**
 * Detect narrative shifts
 */
export async function detectNarrativeShifts(
  brandId: string,
  lookbackDays = 30,
  threshold = 0.3
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getNarrativeService();

    const shifts = await service.detectNarrativeShifts(
      brandId,
      orgId,
      lookbackDays,
      threshold
    );

    return { success: true, data: shifts };
  } catch (error) {
    console.error('Error detecting narrative shifts:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to detect shifts',
    };
  }
}

/**
 * Get narratives for a brand
 */
export async function getBrandNarratives(
  brandId: string,
  theme?: NarrativeTheme,
  limit = 50,
  offset = 0
) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    let query = supabase
      .from('narratives')
      .select('*', { count: 'exact' })
      .eq('org_id', orgId)
      .eq('brand_id', brandId);

    if (theme) {
      query = query.eq('theme', theme);
    }

    const { data, error, count } = await query
      .order('occurrence_count', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return { success: true, data, count: count || 0 };
  } catch (error) {
    console.error('Error fetching brand narratives:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch narratives',
    };
  }
}

/**
 * Get narrative instances
 */
export async function getNarrativeInstances(
  narrativeId: string,
  limit = 20,
  offset = 0
) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error, count } = await supabase
      .from('narrative_instances')
      .select('*, llm_responses(provider, query_id)', { count: 'exact' })
      .eq('org_id', orgId)
      .eq('narrative_id', narrativeId)
      .order('extracted_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;

    return { success: true, data, count: count || 0 };
  } catch (error) {
    console.error('Error fetching narrative instances:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to fetch instances',
    };
  }
}

/**
 * Update trending status for narratives
 * Requires: admin or editor role
 */
export async function updateTrendingStatus(lookbackDays = 7) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can update trending status',
      };
    }

    const service = getNarrativeService();
    await service.updateTrendingStatus(orgId, lookbackDays);

    return { success: true };
  } catch (error) {
    console.error('Error updating trending status:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to update trending status',
    };
  }
}

/**
 * Backfill narratives for existing mentions
 * Requires: admin or editor role
 */
export async function backfillNarratives(limit = 100) {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Check permissions
    if (role !== 'admin' && role !== 'editor') {
      return {
        success: false,
        error: 'Only admins and editors can backfill narratives',
      };
    }

    const service = getNarrativeService();
    const processedCount = await service.backfillNarratives(orgId, limit);

    return {
      success: true,
      data: { processed: processedCount },
    };
  } catch (error) {
    console.error('Error backfilling narratives:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to backfill narratives',
    };
  }
}

/**
 * Get narrative statistics
 */
export async function getNarrativeStats(brandId?: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Build query
    let narrativesQuery = supabase
      .from('narratives')
      .select('id, theme, sentiment, is_trending', { count: 'exact' })
      .eq('org_id', orgId);

    const instancesQuery = supabase
      .from('narrative_instances')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', orgId);

    if (brandId) {
      narrativesQuery = narrativesQuery.eq('brand_id', brandId);
      // For instances, we would need to join through narratives
      // Leaving as total count for now
    }

    const [narrativesResult, instancesResult] = await Promise.all([
      narrativesQuery,
      instancesQuery,
    ]);

    // Count by theme
    const themeCount: Record<string, number> = {};
    const sentimentCount = {
      positive: 0,
      neutral: 0,
      negative: 0,
      mixed: 0,
    };
    let trendingCount = 0;

    narrativesResult.data?.forEach((narrative) => {
      themeCount[narrative.theme] = (themeCount[narrative.theme] || 0) + 1;
      if (narrative.sentiment in sentimentCount) {
        sentimentCount[narrative.sentiment as keyof typeof sentimentCount]++;
      }
      if (narrative.is_trending) {
        trendingCount++;
      }
    });

    return {
      success: true,
      data: {
        total_narratives: narrativesResult.count || 0,
        total_instances: instancesResult.count || 0,
        trending_count: trendingCount,
        theme_distribution: themeCount,
        sentiment_breakdown: sentimentCount,
      },
    };
  } catch (error) {
    console.error('Error fetching narrative stats:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch stats',
    };
  }
}
