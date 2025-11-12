/**
 * Server actions for query performance metrics
 * P1-016: Query Performance Metrics
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';
import type { LLMProvider } from '@/lib/api/llm-client-base';

export interface QueryPerformanceMetrics {
  queryId: string;
  queryText: string;
  executionCount: number;
  avgCost: number;
  totalCost: number;
  avgLatency: number;
  minLatency: number;
  maxLatency: number;
  avgCitations: number;
  successRate: number;
  failureRate: number;
  providers: Array<{
    provider: LLMProvider;
    executionCount: number;
    avgCost: number;
    avgLatency: number;
    successRate: number;
  }>;
  trends: {
    costTrend: number; // Percentage change vs previous period
    latencyTrend: number; // Percentage change vs previous period
    citationTrend: number; // Percentage change vs previous period
  };
  firstExecuted: string;
  lastExecuted: string;
}

/**
 * Get performance metrics for a specific query
 */
export async function getQueryPerformanceMetrics(queryId: string, days: number = 30): Promise<{
  success: boolean;
  data?: QueryPerformanceMetrics;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Get the query
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select('id, query_text, created_at')
      .eq('id', queryId)
      .single();

    if (queryError || !query) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const previousStartDate = new Date();
    previousStartDate.setDate(previousStartDate.getDate() - (days * 2));
    const previousEndDate = startDate;

    // Find all executions of this query text
    const { data: allQueries } = await supabase
      .from('llm_queries')
      .select('id, created_at')
      .eq('query_text', query.query_text)
      .gte('created_at', previousStartDate.toISOString())
      .order('created_at', { ascending: true });

    const queryIds = (allQueries || []).map((q: any) => q.id);

    if (queryIds.length === 0) {
      return {
        success: true,
        data: {
          queryId: query.id,
          queryText: query.query_text,
          executionCount: 0,
          avgCost: 0,
          totalCost: 0,
          avgLatency: 0,
          minLatency: 0,
          maxLatency: 0,
          avgCitations: 0,
          successRate: 0,
          failureRate: 0,
          providers: [],
          trends: {
            costTrend: 0,
            latencyTrend: 0,
            citationTrend: 0,
          },
          firstExecuted: query.created_at,
          lastExecuted: query.created_at,
        },
      };
    }

    // Get all responses for these queries
    const { data: responses } = await supabase
      .from('llm_responses')
      .select('query_id, provider, cost, latency_ms, status, id')
      .in('query_id', queryIds);

    // Get citation counts
    const responseIds = (responses || []).map((r: any) => r.id);
    const citationCounts = new Map<string, number>();

    if (responseIds.length > 0) {
      const { data: citations } = await supabase
        .from('citations')
        .select('response_id')
        .in('response_id', responseIds);

      (citations || []).forEach((citation: any) => {
        const count = citationCounts.get(citation.response_id) || 0;
        citationCounts.set(citation.response_id, count + 1);
      });
    }

    // Separate current period and previous period
    const currentPeriodQueries = (allQueries || []).filter((q: any) => {
      const qDate = new Date(q.created_at);
      return qDate >= startDate && qDate <= endDate;
    });

    const previousPeriodQueries = (allQueries || []).filter((q: any) => {
      const qDate = new Date(q.created_at);
      return qDate >= previousStartDate && qDate < previousEndDate;
    });

    const currentQueryIds = currentPeriodQueries.map((q: any) => q.id);
    const previousQueryIds = previousPeriodQueries.map((q: any) => q.id);

    const currentResponses = (responses || []).filter((r: any) =>
      currentQueryIds.includes(r.query_id)
    );
    const previousResponses = (responses || []).filter((r: any) =>
      previousQueryIds.includes(r.query_id)
    );

    // Calculate metrics for current period
    const executionCount = currentPeriodQueries.length;
    const totalCost = currentResponses.reduce((sum: number, r: any) => sum + parseFloat(r.cost || 0), 0);
    const avgCost = executionCount > 0 ? totalCost / executionCount : 0;

    const latencies = currentResponses.map((r: any) => r.latency_ms || 0).filter((l: number) => l > 0);
    const avgLatency = latencies.length > 0
      ? Math.round(latencies.reduce((sum: number, l: number) => sum + l, 0) / latencies.length)
      : 0;
    const minLatency = latencies.length > 0 ? Math.min(...latencies) : 0;
    const maxLatency = latencies.length > 0 ? Math.max(...latencies) : 0;

    const totalCitations = currentResponses.reduce((sum: number, r: any) => {
      return sum + (citationCounts.get(r.id) || 0);
    }, 0);
    const avgCitations = executionCount > 0 ? totalCitations / executionCount : 0;

    const successful = currentResponses.filter((r: any) => r.status === 'success').length;
    const failed = currentResponses.filter((r: any) => r.status === 'failed').length;
    const totalResponses = currentResponses.length;
    const successRate = totalResponses > 0 ? (successful / totalResponses) * 100 : 0;
    const failureRate = totalResponses > 0 ? (failed / totalResponses) * 100 : 0;

    // Calculate provider-specific metrics
    const providerMetrics = new Map<LLMProvider, {
      executionCount: number;
      totalCost: number;
      totalLatency: number;
      successful: number;
      total: number;
    }>();

    currentResponses.forEach((r: any) => {
      const provider = r.provider as LLMProvider;
      const existing = providerMetrics.get(provider) || {
        executionCount: 0,
        totalCost: 0,
        totalLatency: 0,
        successful: 0,
        total: 0,
      };

      existing.total++;
      existing.totalCost += parseFloat(r.cost || 0);
      existing.totalLatency += r.latency_ms || 0;
      if (r.status === 'success') {
        existing.successful++;
      }

      providerMetrics.set(provider, existing);
    });

    // Calculate execution count per provider (unique queries)
    currentPeriodQueries.forEach((q: any) => {
      const queryResponses = currentResponses.filter((r: any) => r.query_id === q.id);
      const providers = Array.from(new Set(queryResponses.map((r: any) => r.provider as LLMProvider)));

      providers.forEach((provider) => {
        const existing = providerMetrics.get(provider) || {
          executionCount: 0,
          totalCost: 0,
          totalLatency: 0,
          successful: 0,
          total: 0,
        };
        existing.executionCount++;
        providerMetrics.set(provider, existing);
      });
    });

    const providers = Array.from(providerMetrics.entries()).map(([provider, metrics]) => ({
      provider,
      executionCount: metrics.executionCount,
      avgCost: metrics.total > 0 ? metrics.totalCost / metrics.total : 0,
      avgLatency: metrics.total > 0 ? Math.round(metrics.totalLatency / metrics.total) : 0,
      successRate: metrics.total > 0 ? (metrics.successful / metrics.total) * 100 : 0,
    }));

    // Calculate trends
    const previousTotalCost = previousResponses.reduce((sum: number, r: any) => sum + parseFloat(r.cost || 0), 0);
    const previousAvgCost = previousPeriodQueries.length > 0 ? previousTotalCost / previousPeriodQueries.length : 0;
    const costTrend = previousAvgCost > 0 ? ((avgCost - previousAvgCost) / previousAvgCost) * 100 : 0;

    const previousLatencies = previousResponses.map((r: any) => r.latency_ms || 0).filter((l: number) => l > 0);
    const previousAvgLatency = previousLatencies.length > 0
      ? previousLatencies.reduce((sum: number, l: number) => sum + l, 0) / previousLatencies.length
      : 0;
    const latencyTrend = previousAvgLatency > 0 ? ((avgLatency - previousAvgLatency) / previousAvgLatency) * 100 : 0;

    const previousTotalCitations = previousResponses.reduce((sum: number, r: any) => {
      return sum + (citationCounts.get(r.id) || 0);
    }, 0);
    const previousAvgCitations = previousPeriodQueries.length > 0 ? previousTotalCitations / previousPeriodQueries.length : 0;
    const citationTrend = previousAvgCitations > 0 ? ((avgCitations - previousAvgCitations) / previousAvgCitations) * 100 : 0;

    // Get first and last execution dates
    const firstExecuted = allQueries && allQueries.length > 0
      ? allQueries[0].created_at
      : query.created_at;
    const lastExecuted = allQueries && allQueries.length > 0
      ? allQueries[allQueries.length - 1].created_at
      : query.created_at;

    return {
      success: true,
      data: {
        queryId: query.id,
        queryText: query.query_text,
        executionCount,
        avgCost,
        totalCost,
        avgLatency,
        minLatency,
        maxLatency,
        avgCitations,
        successRate,
        failureRate,
        providers,
        trends: {
          costTrend,
          latencyTrend,
          citationTrend,
        },
        firstExecuted,
        lastExecuted,
      },
    };
  } catch (error) {
    console.error('Get query performance metrics error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

