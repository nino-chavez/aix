/**
 * Server Actions for Cost Management
 * Handles cost analytics, forecasting, and budget management
 */

'use server';

import type { LLMProvider } from '@/lib/api/llm-client-base';
import { getEnhancedServiceRoleClient } from '@/lib/supabase/enhanced-service-client';
import { requireAuth } from '@/lib/auth/server-auth';

interface CostDashboardParams {
  startDate: Date;
  endDate: Date;
  userId?: string;
  workspaceId?: string;
  provider?: LLMProvider;
}

interface CostSummary {
  totalCost: number;
  totalQueries: number;
  totalCitations: number;
  totalTokens: number;
  costPerQuery: number;
  costPerCitation: number;
  avgTokensPerQuery: number;
}

interface ProviderBreakdown {
  provider: LLMProvider;
  queryCount: number;
  totalCost: number;
  avgCost: number;
  totalTokens: number;
  percentage: number;
}

interface TimeSeriesDataPoint {
  date: string;
  cost: number;
  queryCount: number;
  avgCost: number;
}

interface DailyForecastPoint {
  date: string;
  cost: number;
}

interface CostForecastSummary {
  method: 'linear_trend';
  generatedAt: string;
  next7Days: number;
  next30Days: number;
  projectedMonthEnd: number;
  trendPerDay: number;
  averageDailySpend: number;
  currentPeriodTotal: number;
  previousPeriodTotal: number;
  periodDelta: number;
  periodDeltaPercentage: number;
  monthToDateTotal: number;
  forecastSeries: DailyForecastPoint[];
}

interface CostDashboardResponse {
  success: boolean;
  data?: {
    summary: CostSummary;
    byProvider: ProviderBreakdown[];
    timeSeries: TimeSeriesDataPoint[];
    recentCosts: Array<{
      id: string;
      provider: LLMProvider;
      cost: number;
      queryText: string;
      createdAt: string;
    }>;
    forecast?: CostForecastSummary;
  };
  error?: string;
}

/**
 * Get comprehensive cost dashboard data
 */
export async function getCostDashboard(
  params: CostDashboardParams
): Promise<CostDashboardResponse> {
  try {
    // Require authentication
    await requireAuth();

    const serviceClient = getEnhancedServiceRoleClient();
    const { startDate, endDate, userId, workspaceId, provider } = params;

    const periodDurationMs = endDate.getTime() - startDate.getTime();
    const previousPeriodEnd = new Date(startDate.getTime() - 1);
    const previousPeriodStart = new Date(previousPeriodEnd.getTime() - periodDurationMs);

    const result = await serviceClient.executeWithElevatedPrivileges(
      async (supabase) => {
        const fetchCosts = async (rangeStart: Date, rangeEnd: Date) => {
          let query = supabase
            .from('cost_tracking')
            .select('*')
            .gte('created_at', rangeStart.toISOString())
            .lte('created_at', rangeEnd.toISOString())
            .order('created_at', { ascending: false });

          if (userId) {
            query = query.eq('user_id', userId);
          }

          if (workspaceId) {
            query = query.eq('workspace_id', workspaceId);
          }

          if (provider) {
            query = query.eq('provider', provider);
          }

          return query;
        };

        const [currentResult, previousResult] = await Promise.all([
          fetchCosts(startDate, endDate),
          fetchCosts(previousPeriodStart, previousPeriodEnd),
        ]);

        if (currentResult.error) {
          throw new Error(`Database query failed: ${currentResult.error.message}`);
        }

        if (previousResult.error) {
          throw new Error(`Previous period query failed: ${previousResult.error.message}`);
        }

        return {
          currentCosts: currentResult.data || [],
          previousCosts: previousResult.data || [],
        };
      },
      'get_cost_dashboard'
    );

    if (!result.success) {
      throw new Error(result.error.message || 'Failed to fetch cost data');
    }

    const { currentCosts: costs, previousCosts } = result.data;

    if (!costs || costs.length === 0) {
      return {
        success: true,
        data: {
          summary: {
            totalCost: 0,
            totalQueries: 0,
            totalCitations: 0,
            totalTokens: 0,
            costPerQuery: 0,
            costPerCitation: 0,
            avgTokensPerQuery: 0,
          },
          byProvider: [],
          timeSeries: [],
          recentCosts: [],
          forecast: {
            method: 'linear_trend',
            generatedAt: new Date().toISOString(),
            next7Days: 0,
            next30Days: 0,
            projectedMonthEnd: 0,
            trendPerDay: 0,
            averageDailySpend: 0,
            currentPeriodTotal: 0,
            previousPeriodTotal: previousCosts?.reduce((sum: number, c: any) => sum + Number(c.cost_usd), 0) || 0,
            periodDelta: 0,
            periodDeltaPercentage: 0,
            monthToDateTotal: 0,
            forecastSeries: [],
          },
        },
      };
    }

    // Calculate summary metrics
    const totalCost = costs.reduce((sum, c) => sum + Number(c.cost_usd), 0);
    const totalQueries = costs.length;
    const totalTokens = costs.reduce((sum, c) => sum + (c.tokens_total || 0), 0);
    const costPerQuery = totalQueries > 0 ? totalCost / totalQueries : 0;
    const avgTokensPerQuery = totalQueries > 0 ? totalTokens / totalQueries : 0;

    // Get citation count from metadata
    const totalCitations = costs.reduce((sum, c) => {
      const metadata = c.metadata as { citation_count?: number };
      return sum + (metadata?.citation_count || 0);
    }, 0);
    const costPerCitation = totalCitations > 0 ? totalCost / totalCitations : 0;

    // Breakdown by provider
    const providerMap = new Map<LLMProvider, {
      count: number;
      total: number;
      tokens: number;
    }>();

    costs.forEach((cost) => {
      const existing = providerMap.get(cost.provider) || {
        count: 0,
        total: 0,
        tokens: 0,
      };
      providerMap.set(cost.provider, {
        count: existing.count + 1,
        total: existing.total + Number(cost.cost_usd),
        tokens: existing.tokens + (cost.tokens_total || 0),
      });
    });

    const byProvider: ProviderBreakdown[] = Array.from(providerMap.entries())
      .map(([provider, stats]) => ({
        provider,
        queryCount: stats.count,
        totalCost: stats.total,
        avgCost: stats.count > 0 ? stats.total / stats.count : 0,
        totalTokens: stats.tokens,
        percentage: totalCost > 0 ? (stats.total / totalCost) * 100 : 0,
      }))
      .sort((a, b) => b.totalCost - a.totalCost);

    // Time series (daily aggregates)
    const timeSeriesMap = new Map<string, {
      cost: number;
      count: number;
    }>();

    costs.forEach((cost) => {
      const date = new Date(cost.created_at).toISOString().split('T')[0];
      const existing = timeSeriesMap.get(date) || { cost: 0, count: 0 };
      timeSeriesMap.set(date, {
        cost: existing.cost + Number(cost.cost_usd),
        count: existing.count + 1,
      });
    });

    const timeSeries: TimeSeriesDataPoint[] = Array.from(timeSeriesMap.entries())
      .map(([date, stats]) => ({
        date,
        cost: stats.cost,
        queryCount: stats.count,
        avgCost: stats.count > 0 ? stats.cost / stats.count : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const previousPeriodTotal = previousCosts.reduce((sum: number, cost: any) => sum + Number(cost.cost_usd), 0);
    const periodDelta = totalCost - previousPeriodTotal;
    const periodDeltaPercentage = previousPeriodTotal > 0
      ? (periodDelta / previousPeriodTotal) * 100
      : 0;

    // Simple trend forecast (linear regression)
    let forecast: CostForecastSummary | undefined;

    if (timeSeries.length >= 1) {
      const sortedSeries = timeSeries;
      const n = sortedSeries.length;
      const firstDate = new Date(sortedSeries[0].date);
      const oneDayMs = 24 * 60 * 60 * 1000;
      const dayOffsets = sortedSeries.map((point) => {
        const pointDate = new Date(point.date);
        return Math.floor((pointDate.getTime() - firstDate.getTime()) / oneDayMs);
      });
      const lastOffset = dayOffsets[dayOffsets.length - 1];
      const costsArray = sortedSeries.map((point) => point.cost);

      const sumX = dayOffsets.reduce((sum, value) => sum + value, 0);
      const sumY = costsArray.reduce((sum, value) => sum + value, 0);
      const sumXY = dayOffsets.reduce((sum, value, idx) => sum + value * costsArray[idx], 0);
      const sumX2 = dayOffsets.reduce((sum, value) => sum + value * value, 0);

      const denominator = n * sumX2 - sumX * sumX;
      const slope = denominator !== 0 ? (n * sumXY - sumX * sumY) / denominator : 0;
      const intercept = n > 0 ? (sumY - slope * sumX) / n : 0;

      const lastDate = new Date(sortedSeries[n - 1].date);
      const daysInMonth = new Date(lastDate.getFullYear(), lastDate.getMonth() + 1, 0).getDate();
      const dayOfMonth = lastDate.getDate();
      const daysRemainingInMonth = Math.max(daysInMonth - dayOfMonth, 0);
      const forecastHorizon = Math.max(30, daysRemainingInMonth);

      const forecastSeries: DailyForecastPoint[] = Array.from({ length: forecastHorizon }, (_, idx) => {
        const futureOffset = lastOffset + idx + 1;
        const predicted = Math.max(0, intercept + slope * futureOffset);
        const date = new Date(lastDate);
        date.setDate(date.getDate() + idx + 1);
        return {
          date: date.toISOString().split('T')[0],
          cost: predicted,
        };
      });

      const next7Days = forecastSeries.slice(0, 7).reduce((sum, point) => sum + point.cost, 0);
      const next30Days = forecastSeries.slice(0, 30).reduce((sum, point) => sum + point.cost, 0);

      const monthForecast = forecastSeries.slice(0, daysRemainingInMonth).reduce((sum, point) => sum + point.cost, 0);
      const monthStart = new Date(lastDate.getFullYear(), lastDate.getMonth(), 1);
      const actualMonthToDate = sortedSeries
        .filter((point) => new Date(point.date) >= monthStart)
        .reduce((sum, point) => sum + point.cost, 0);

      const projectedMonthEnd = actualMonthToDate + monthForecast;
      const periodLengthDays = Math.max(lastOffset + 1, 1);
      const averageDailySpend = totalCost / periodLengthDays;

      forecast = {
        method: 'linear_trend',
        generatedAt: new Date().toISOString(),
        next7Days,
        next30Days,
        projectedMonthEnd,
        trendPerDay: slope,
        averageDailySpend,
        currentPeriodTotal: totalCost,
        previousPeriodTotal,
        periodDelta,
        periodDeltaPercentage,
        monthToDateTotal: actualMonthToDate,
        forecastSeries,
      };
    }

    // Recent costs (top 10)
    const recentCosts = costs.slice(0, 10).map((cost) => ({
      id: cost.id,
      provider: cost.provider,
      cost: Number(cost.cost_usd),
      queryText: cost.query_text.substring(0, 100) + (cost.query_text.length > 100 ? '...' : ''),
      createdAt: cost.created_at,
    }));

    return {
      success: true,
      data: {
        summary: {
          totalCost,
          totalQueries,
          totalCitations,
          totalTokens,
          costPerQuery,
          costPerCitation,
          avgTokensPerQuery,
        },
        byProvider,
        timeSeries,
        recentCosts,
        forecast,
      },
    };
  } catch (error) {
    console.error('Get cost dashboard error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get cost dashboard',
    };
  }
}

/**
 * Get cost trends over time with comparison to previous period
 */
export async function getCostTrends(params: {
  startDate: Date;
  endDate: Date;
  groupBy?: 'day' | 'week' | 'month';
}): Promise<{
  success: boolean;
  data?: {
    current: TimeSeriesDataPoint[];
    previous: TimeSeriesDataPoint[];
    percentageChange: number;
  };
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const { startDate, endDate } = params;

    // Calculate previous period
    const periodLength = endDate.getTime() - startDate.getTime();
    const previousStart = new Date(startDate.getTime() - periodLength);
    const previousEnd = new Date(startDate.getTime());

    // Get current period data
    const currentResult = await getCostDashboard({ startDate, endDate });

    // Get previous period data
    const previousResult = await getCostDashboard({
      startDate: previousStart,
      endDate: previousEnd,
    });

    if (!currentResult.success || !previousResult.success) {
      throw new Error('Failed to fetch cost trends');
    }

    const currentTotal = currentResult.data?.summary.totalCost || 0;
    const previousTotal = previousResult.data?.summary.totalCost || 0;

    const percentageChange = previousTotal > 0
      ? ((currentTotal - previousTotal) / previousTotal) * 100
      : 0;

    return {
      success: true,
      data: {
        current: currentResult.data?.timeSeries || [],
        previous: previousResult.data?.timeSeries || [],
        percentageChange,
      },
    };
  } catch (error) {
    console.error('Get cost trends error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get cost trends',
    };
  }
}

/**
 * Export cost data as CSV
 */
export async function exportCostData(params: {
  startDate: Date;
  endDate: Date;
  provider?: LLMProvider;
}): Promise<{
  success: boolean;
  data?: string; // CSV content
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const serviceClient = getEnhancedServiceRoleClient();
    const { startDate, endDate, provider } = params;

    const result = await serviceClient.executeWithElevatedPrivileges(
      async (supabase) => {
        let query = supabase
          .from('cost_tracking')
          .select('*')
          .gte('created_at', startDate.toISOString())
          .lte('created_at', endDate.toISOString())
          .order('created_at', { ascending: false });

        if (provider) {
          query = query.eq('provider', provider);
        }

        const { data: costs, error } = await query;

        if (error) {
          throw new Error(`Database query failed: ${error.message}`);
        }

        return costs;
      },
      'export_cost_data'
    );

    if (!result.success) {
      throw new Error(result.error.message || 'Failed to fetch cost data');
    }

    const costs = result.data;

    if (!costs || costs.length === 0) {
      return {
        success: true,
        data: 'Date,Provider,Model,Query,Cost (USD),Tokens Input,Tokens Output,Total Tokens\n',
      };
    }

    // Build CSV
    const headers = [
      'Date',
      'Provider',
      'Model',
      'Query Type',
      'Query',
      'Cost (USD)',
      'Tokens Input',
      'Tokens Output',
      'Total Tokens',
      'Input Cost/Token',
      'Output Cost/Token',
    ].join(',');

    const rows = costs.map((cost) => {
      const queryText = cost.query_text.replace(/"/g, '""'); // Escape quotes
      return [
        new Date(cost.created_at).toISOString(),
        cost.provider,
        cost.model,
        cost.query_type,
        `"${queryText}"`,
        cost.cost_usd,
        cost.tokens_input,
        cost.tokens_output,
        cost.tokens_total,
        cost.input_cost_per_token,
        cost.output_cost_per_token,
      ].join(',');
    });

    const csv = [headers, ...rows].join('\n');

    return {
      success: true,
      data: csv,
    };
  } catch (error) {
    console.error('Export cost data error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export cost data',
    };
  }
}

/**
 * Get cost breakdown by a specific dimension
 */
export async function getCostBreakdown(params: {
  startDate: Date;
  endDate: Date;
  groupBy: 'provider' | 'query_type' | 'date';
}): Promise<{
  success: boolean;
  data?: Array<{
    label: string;
    cost: number;
    queryCount: number;
    percentage: number;
  }>;
  error?: string;
}> {
  try {
    // Require authentication
    await requireAuth();

    const result = await getCostDashboard(params);

    if (!result.success || !result.data) {
      throw new Error('Failed to fetch cost data');
    }

    const { groupBy } = params;

    if (groupBy === 'provider') {
      return {
        success: true,
        data: result.data.byProvider.map((p) => ({
          label: p.provider,
          cost: p.totalCost,
          queryCount: p.queryCount,
          percentage: p.percentage,
        })),
      };
    }

    if (groupBy === 'date') {
      const total = result.data.summary.totalCost;
      return {
        success: true,
        data: result.data.timeSeries.map((d) => ({
          label: d.date,
          cost: d.cost,
          queryCount: d.queryCount,
          percentage: total > 0 ? (d.cost / total) * 100 : 0,
        })),
      };
    }

    // For query_type, we need to fetch directly
    const serviceClient = getEnhancedServiceRoleClient();

    const queryResult = await serviceClient.executeWithElevatedPrivileges(
      async (supabase) => {
        const { data: costs, error } = await supabase
          .from('cost_tracking')
          .select('query_type, cost_usd')
          .gte('created_at', params.startDate.toISOString())
          .lte('created_at', params.endDate.toISOString());

        if (error || !costs) {
          throw new Error('Failed to fetch query type breakdown');
        }

        return costs;
      },
      'get_cost_breakdown_by_query_type'
    );

    if (!queryResult.success) {
      throw new Error(queryResult.error.message || 'Failed to fetch query type breakdown');
    }

    const costs = queryResult.data;

    const typeMap = new Map<string, { cost: number; count: number }>();
    let total = 0;

    costs.forEach((cost) => {
      const type = cost.query_type || 'unknown';
      const existing = typeMap.get(type) || { cost: 0, count: 0 };
      const costValue = Number(cost.cost_usd);
      typeMap.set(type, {
        cost: existing.cost + costValue,
        count: existing.count + 1,
      });
      total += costValue;
    });

    const data = Array.from(typeMap.entries()).map(([type, stats]) => ({
      label: type,
      cost: stats.cost,
      queryCount: stats.count,
      percentage: total > 0 ? (stats.cost / total) * 100 : 0,
    }));

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Get cost breakdown error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get cost breakdown',
    };
  }
}
