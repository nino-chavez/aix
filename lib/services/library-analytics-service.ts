/**
 * Library Analytics Service
 * Handles usage tracking, metrics aggregation, and analytics for query sets and templates
 */

import { createClient } from '@/lib/supabase/server';

export type ItemType = 'query_set' | 'prompt_template';
export type EventType = 'view' | 'execute' | 'export' | 'share' | 'copy';
export type PeriodType = 'daily' | 'weekly' | 'monthly';

interface LibraryUsageEvent {
  organization_id: string;
  item_type: ItemType;
  item_id: string;
  item_name: string;
  event_type: EventType;
  user_id: string | null;
  execution_id: string | null;
  provider: string | null;
  success: boolean;
  error_message: string | null;
  duration_ms: number | null;
  token_count: number | null;
  cost_usd: number | null;
  metadata: Record<string, any>;
}

interface LibraryDailyMetrics {
  id: string;
  organization_id: string;
  metric_date: string;
  item_type: ItemType;
  item_id: string;
  item_name: string;
  view_count: number;
  execute_count: number;
  export_count: number;
  share_count: number;
  copy_count: number;
  total_executions: number;
  successful_executions: number;
  failed_executions: number;
  avg_duration_ms: number | null;
  total_token_count: number;
  total_cost_usd: number;
  unique_users: number;
  user_ids: string[];
  created_at: string;
  updated_at: string;
}

interface LibraryPerformanceTrends {
  id: string;
  organization_id: string;
  period_type: PeriodType;
  period_start: string;
  period_end: string;
  item_type: ItemType;
  item_id: string;
  total_usage: number;
  trend_direction: 'up' | 'down' | 'stable';
  percent_change?: number;
  created_at: string;
}

// ============================================================================
// Usage Event Tracking
// ============================================================================

interface TrackUsageEventParams {
  itemType: ItemType;
  itemId: string;
  itemName: string;
  eventType: EventType;
  userId?: string;
  executionId?: string;
  provider?: string;
  success?: boolean;
  errorMessage?: string;
  durationMs?: number;
  tokenCount?: number;
  costUsd?: number;
  metadata?: Record<string, any>;
}

/**
 * Track a usage event for a library item
 */
export async function trackLibraryUsageEvent(
  organizationId: string,
  params: TrackUsageEventParams
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const event: LibraryUsageEvent = {
      organization_id: organizationId,
      item_type: params.itemType,
      item_id: params.itemId,
      item_name: params.itemName,
      event_type: params.eventType,
      user_id: params.userId || null,
      execution_id: params.executionId || null,
      provider: params.provider || null,
      success: params.success ?? true,
      error_message: params.errorMessage || null,
      duration_ms: params.durationMs || null,
      token_count: params.tokenCount || null,
      cost_usd: params.costUsd || null,
      metadata: params.metadata || {},
    };

    const { error } = await supabase
      .from('library_usage_events')
      .insert(event);

    if (error) {
      console.error('Failed to track usage event:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error tracking usage event:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Track multiple usage events in batch
 */
export async function trackLibraryUsageEventsBatch(
  organizationId: string,
  events: TrackUsageEventParams[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const eventRecords: LibraryUsageEvent[] = events.map((params) => ({
      organization_id: organizationId,
      item_type: params.itemType,
      item_id: params.itemId,
      item_name: params.itemName,
      event_type: params.eventType,
      user_id: params.userId || null,
      execution_id: params.executionId || null,
      provider: params.provider || null,
      success: params.success ?? true,
      error_message: params.errorMessage || null,
      duration_ms: params.durationMs || null,
      token_count: params.tokenCount || null,
      cost_usd: params.costUsd || null,
      metadata: params.metadata || {},
    }));

    const { error } = await supabase
      .from('library_usage_events')
      .insert(eventRecords);

    if (error) {
      console.error('Failed to track usage events batch:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error tracking usage events batch:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Metrics Retrieval
// ============================================================================

interface GetDailyMetricsParams {
  itemType?: ItemType;
  itemId?: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
}

/**
 * Get daily metrics for library items
 */
export async function getLibraryDailyMetrics(
  organizationId: string,
  params: GetDailyMetricsParams
): Promise<{ success: boolean; data?: LibraryDailyMetrics[]; error?: string }> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('library_daily_metrics')
      .select('*')
      .eq('organization_id', organizationId)
      .gte('metric_date', params.startDate)
      .lte('metric_date', params.endDate)
      .order('metric_date', { ascending: false });

    if (params.itemType) {
      query = query.eq('item_type', params.itemType);
    }

    if (params.itemId) {
      query = query.eq('item_id', params.itemId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to get daily metrics:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error getting daily metrics:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

interface GetPerformanceTrendsParams {
  itemType?: ItemType;
  itemId?: string;
  periodType: PeriodType;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
}

/**
 * Get performance trends for library items
 */
export async function getLibraryPerformanceTrends(
  organizationId: string,
  params: GetPerformanceTrendsParams
): Promise<{ success: boolean; data?: LibraryPerformanceTrends[]; error?: string }> {
  try {
    const supabase = await createClient();

    let query = supabase
      .from('library_performance_trends')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('period_type', params.periodType)
      .gte('period_start', params.startDate)
      .lte('period_start', params.endDate)
      .order('period_start', { ascending: false });

    if (params.itemType) {
      query = query.eq('item_type', params.itemType);
    }

    if (params.itemId) {
      query = query.eq('item_id', params.itemId);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to get performance trends:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error getting performance trends:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Top Performers & Rankings
// ============================================================================

export interface TopPerformer {
  id: string;
  name: string;
  itemType: ItemType;
  totalExecutions: number;
  successRate: number;
  avgDurationMs: number;
  totalCost: number;
  uniqueUsers: number;
}

/**
 * Get top performing library items for a date range
 */
export async function getTopPerformers(
  organizationId: string,
  params: {
    itemType?: ItemType;
    startDate: string;
    endDate: string;
    limit?: number;
    sortBy?: 'executions' | 'success_rate' | 'cost' | 'users';
  }
): Promise<{ success: boolean; data?: TopPerformer[]; error?: string }> {
  try {
    const supabase = await createClient();

    const limit = params.limit || 10;
    const sortBy = params.sortBy || 'executions';

    let query = supabase
      .from('library_daily_metrics')
      .select('*')
      .eq('organization_id', organizationId)
      .gte('metric_date', params.startDate)
      .lte('metric_date', params.endDate);

    if (params.itemType) {
      query = query.eq('item_type', params.itemType);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to get top performers:', error);
      return { success: false, error: error.message };
    }

    if (!data || data.length === 0) {
      return { success: true, data: [] };
    }

    // Aggregate by item
    const aggregated = data.reduce((acc, metric) => {
      const key = `${metric.item_type}:${metric.item_id}`;

      if (!acc[key]) {
        acc[key] = {
          id: metric.item_id,
          name: metric.item_name,
          itemType: metric.item_type as ItemType,
          totalExecutions: 0,
          successRate: 0,
          avgDurationMs: 0,
          totalCost: 0,
          uniqueUsers: 0,
          successCount: 0,
          totalCount: 0,
          durationSum: 0,
          durationCount: 0,
        };
      }

      acc[key].totalExecutions += metric.total_executions || 0;
      acc[key].successCount += metric.successful_executions || 0;
      acc[key].totalCount += metric.total_executions || 0;
      acc[key].totalCost += parseFloat(metric.total_cost_usd?.toString() || '0');
      acc[key].uniqueUsers = Math.max(acc[key].uniqueUsers, metric.unique_users || 0);

      if (metric.avg_duration_ms) {
        acc[key].durationSum += metric.avg_duration_ms;
        acc[key].durationCount += 1;
      }

      return acc;
    }, {} as Record<string, any>);

    // Calculate final metrics
    const performers: TopPerformer[] = Object.values(aggregated).map((item: any) => ({
      id: item.id,
      name: item.name,
      itemType: item.itemType,
      totalExecutions: item.totalExecutions,
      successRate: item.totalCount > 0 ? (item.successCount / item.totalCount) * 100 : 0,
      avgDurationMs: item.durationCount > 0 ? item.durationSum / item.durationCount : 0,
      totalCost: item.totalCost,
      uniqueUsers: item.uniqueUsers,
    }));

    // Sort based on criteria
    performers.sort((a, b) => {
      switch (sortBy) {
        case 'success_rate':
          return b.successRate - a.successRate;
        case 'cost':
          return b.totalCost - a.totalCost;
        case 'users':
          return b.uniqueUsers - a.uniqueUsers;
        case 'executions':
        default:
          return b.totalExecutions - a.totalExecutions;
      }
    });

    return { success: true, data: performers.slice(0, limit) };
  } catch (error) {
    console.error('Error getting top performers:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Aggregation Functions (for cron jobs)
// ============================================================================

/**
 * Trigger daily metrics aggregation for a specific date
 */
export async function aggregateDailyMetrics(
  targetDate?: string // ISO date string, defaults to today
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase.rpc('aggregate_library_daily_metrics', {
      target_date: targetDate || new Date().toISOString().split('T')[0],
    });

    if (error) {
      console.error('Failed to aggregate daily metrics:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error aggregating daily metrics:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Calculate performance trends for a specific period
 */
export async function calculatePerformanceTrends(params: {
  periodType: PeriodType;
  periodStart: string; // ISO date string
}): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase.rpc('calculate_library_performance_trends', {
      target_period_type: params.periodType,
      target_period_start: params.periodStart,
    });

    if (error) {
      console.error('Failed to calculate performance trends:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error calculating performance trends:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Summary Statistics
// ============================================================================

export interface LibrarySummaryStats {
  totalItems: number;
  totalExecutions: number;
  avgSuccessRate: number;
  totalCost: number;
  uniqueUsers: number;
  topItems: TopPerformer[];
  trendData: {
    executionTrend: number; // Percentage change
    costTrend: number; // Percentage change
    userGrowth: number; // Percentage change
  };
}

/**
 * Get summary statistics for library analytics
 */
export async function getLibrarySummaryStats(
  organizationId: string,
  params: {
    itemType?: ItemType;
    startDate: string;
    endDate: string;
  }
): Promise<{ success: boolean; data?: LibrarySummaryStats; error?: string }> {
  try {
    // Get daily metrics
    const metricsResult = await getLibraryDailyMetrics(organizationId, params);
    if (!metricsResult.success) {
      return { success: false, error: metricsResult.error };
    }

    const metrics = metricsResult.data || [];

    // Calculate summary
    const totalExecutions = metrics.reduce((sum, m) => sum + (m.total_executions || 0), 0);
    const totalSuccess = metrics.reduce((sum, m) => sum + (m.successful_executions || 0), 0);
    const totalCost = metrics.reduce((sum, m) => sum + parseFloat(m.total_cost_usd?.toString() || '0'), 0);
    const uniqueItems = new Set(metrics.map((m) => m.item_id)).size;
    const allUsers = new Set(
      metrics.flatMap((m) => (m.user_ids as string[]) || [])
    );

    // Get top performers
    const topResult = await getTopPerformers(organizationId, {
      ...params,
      limit: 5,
    });

    const summary: LibrarySummaryStats = {
      totalItems: uniqueItems,
      totalExecutions,
      avgSuccessRate: totalExecutions > 0 ? (totalSuccess / totalExecutions) * 100 : 0,
      totalCost,
      uniqueUsers: allUsers.size,
      topItems: topResult.data || [],
      trendData: {
        executionTrend: 0, // TODO: Calculate from previous period
        costTrend: 0,
        userGrowth: 0,
      },
    };

    return { success: true, data: summary };
  } catch (error) {
    console.error('Error getting summary stats:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
