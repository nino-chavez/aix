/**
 * Citation Volatility Calculator Service
 * Calculates volatility scores and stability classifications for queries
 */

import { getServerSupabase } from '@/lib/supabase/server-client';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

export type Stability =
  | 'very_stable'
  | 'stable'
  | 'moderate'
  | 'volatile'
  | 'highly_volatile';

export interface VolatilityMetrics {
  volatilityScore: number; // 0-100
  changeFrequency: number; // Number of changes in period
  gainedCount: number;
  lostCount: number;
  rankChangeCount: number;
  uniqueDomains: number;
  avgPositionChange: number;
  stability: Stability;
}

export interface VolatilityRecord {
  id: string;
  queryId: string;
  queryText: string;
  provider: LLMProvider;
  periodStart: string;
  periodEnd: string;
  periodDays: number;
  volatilityScore: number;
  changeFrequency: number;
  gainedCount: number;
  lostCount: number;
  rankChangeCount: number;
  uniqueDomains: number;
  avgPositionChange: number;
  stability: Stability;
  calculatedAt: string;
  createdAt: string;
}

export interface VolatilityCalculationResult {
  success: boolean;
  metrics?: VolatilityMetrics;
  recordId?: string;
  error?: string;
}

// ============================================================================
// Citation Volatility Calculator Service
// ============================================================================

export class CitationVolatilityCalculator {
  /**
   * Calculate volatility metrics for a query over a time period
   */
  async calculateVolatility(params: {
    queryId: string;
    queryText: string;
    provider: LLMProvider;
    periodStart: Date;
    periodEnd: Date;
  }): Promise<VolatilityCalculationResult> {
    try {
      const supabase = getServerSupabase();

      // Get all changes in the period
      const { data: changes, error: changesError } = await supabase
        .from('citation_changes')
        .select('*')
        .eq('query_id', params.queryId)
        .eq('provider', params.provider)
        .gte('detected_at', params.periodStart.toISOString())
        .lte('detected_at', params.periodEnd.toISOString());

      if (changesError) {
        throw new Error(`Failed to fetch changes: ${changesError.message}`);
      }

      // Calculate period length in days
      const periodMs = params.periodEnd.getTime() - params.periodStart.getTime();
      const periodDays = Math.max(1, Math.ceil(periodMs / (1000 * 60 * 60 * 24)));

      // Calculate metrics from changes
      const metrics = this.calculateMetricsFromChanges(changes || [], periodDays);

      return {
        success: true,
        metrics,
      };
    } catch (error) {
      console.error('Calculate volatility error:', error);
      return {
        success: false,
        error:
          error instanceof Error ? error.message : 'Failed to calculate volatility',
      };
    }
  }

  /**
   * Calculate and record volatility metrics
   */
  async calculateAndRecordVolatility(params: {
    queryId: string;
    queryText: string;
    provider: LLMProvider;
    periodStart: Date;
    periodEnd: Date;
  }): Promise<VolatilityCalculationResult> {
    try {
      // Calculate metrics
      const result = await this.calculateVolatility(params);

      if (!result.success || !result.metrics) {
        return result;
      }

      // Record to database
      const supabase = getServerSupabase();

      const { data, error } = await supabase
        .from('citation_volatility')
        .insert({
          query_id: params.queryId,
          query_text: params.queryText,
          provider: params.provider,
          period_start: params.periodStart.toISOString(),
          period_end: params.periodEnd.toISOString(),
          volatility_score: result.metrics.volatilityScore,
          change_frequency: result.metrics.changeFrequency,
          gained_count: result.metrics.gainedCount,
          lost_count: result.metrics.lostCount,
          rank_change_count: result.metrics.rankChangeCount,
          unique_domains: result.metrics.uniqueDomains,
          avg_position_change: result.metrics.avgPositionChange,
          stability: result.metrics.stability,
        })
        .select('id')
        .single();

      if (error) {
        throw new Error(`Failed to record volatility: ${error.message}`);
      }

      return {
        success: true,
        metrics: result.metrics,
        recordId: data.id,
      };
    } catch (error) {
      console.error('Calculate and record volatility error:', error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to calculate and record volatility',
      };
    }
  }

  /**
   * Get latest volatility record for a query
   */
  async getLatestVolatility(
    queryId: string,
    provider: LLMProvider
  ): Promise<{
    success: boolean;
    volatility?: VolatilityRecord;
    error?: string;
  }> {
    try {
      const supabase = getServerSupabase();

      const { data, error } = await supabase
        .from('citation_volatility')
        .select('*')
        .eq('query_id', queryId)
        .eq('provider', provider)
        .order('period_end', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        throw new Error(`Failed to get latest volatility: ${error.message}`);
      }

      if (!data) {
        return { success: true, volatility: undefined };
      }

      const volatility: VolatilityRecord = {
        id: data.id,
        queryId: data.query_id,
        queryText: data.query_text,
        provider: data.provider,
        periodStart: data.period_start,
        periodEnd: data.period_end,
        periodDays: data.period_days,
        volatilityScore: parseFloat(data.volatility_score),
        changeFrequency: data.change_frequency,
        gainedCount: data.gained_count,
        lostCount: data.lost_count,
        rankChangeCount: data.rank_change_count,
        uniqueDomains: data.unique_domains,
        avgPositionChange: parseFloat(data.avg_position_change),
        stability: data.stability,
        calculatedAt: data.calculated_at,
        createdAt: data.created_at,
      };

      return {
        success: true,
        volatility,
      };
    } catch (error) {
      console.error('Get latest volatility error:', error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get latest volatility',
      };
    }
  }

  /**
   * Get volatility history for a query
   */
  async getVolatilityHistory(params: {
    queryId: string;
    provider?: LLMProvider;
    limit?: number;
    offset?: number;
  }): Promise<{
    success: boolean;
    history?: VolatilityRecord[];
    error?: string;
  }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('citation_volatility')
        .select('*')
        .eq('query_id', params.queryId)
        .order('period_end', { ascending: false });

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      if (params.limit) {
        query = query.limit(params.limit);
      }

      if (params.offset) {
        query = query.range(
          params.offset,
          params.offset + (params.limit || 10) - 1
        );
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Failed to get volatility history: ${error.message}`);
      }

      const history: VolatilityRecord[] = (data || []).map((row) => ({
        id: row.id,
        queryId: row.query_id,
        queryText: row.query_text,
        provider: row.provider,
        periodStart: row.period_start,
        periodEnd: row.period_end,
        periodDays: row.period_days,
        volatilityScore: parseFloat(row.volatility_score),
        changeFrequency: row.change_frequency,
        gainedCount: row.gained_count,
        lostCount: row.lost_count,
        rankChangeCount: row.rank_change_count,
        uniqueDomains: row.unique_domains,
        avgPositionChange: parseFloat(row.avg_position_change),
        stability: row.stability,
        calculatedAt: row.calculated_at,
        createdAt: row.created_at,
      }));

      return {
        success: true,
        history,
      };
    } catch (error) {
      console.error('Get volatility history error:', error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get volatility history',
      };
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Calculate metrics from changes array
   */
  private calculateMetricsFromChanges(
    changes: any[],
    periodDays: number
  ): VolatilityMetrics {
    // Count changes by type
    const gainedCount = changes.filter((c) => c.change_type === 'gained').length;
    const lostCount = changes.filter((c) => c.change_type === 'lost').length;
    const rankChangeCount = changes.filter(
      (c) =>
        c.change_type === 'rank_up' ||
        c.change_type === 'rank_down' ||
        c.change_type === 'rank_stable'
    ).length;

    const changeFrequency = changes.length;

    // Count unique domains affected
    const uniqueDomains = new Set(changes.map((c) => c.domain)).size;

    // Calculate average position change (for rank changes only)
    const rankChanges = changes.filter((c) => c.position_change !== null);
    const avgPositionChange =
      rankChanges.length > 0
        ? rankChanges.reduce(
            (sum, c) => sum + Math.abs(c.position_change || 0),
            0
          ) / rankChanges.length
        : 0;

    // Calculate volatility score
    const volatilityScore = this.calculateVolatilityScore({
      changeFrequency,
      uniqueDomains,
      avgPositionChange,
      periodDays,
    });

    // Classify stability
    const stability = this.classifyStability(volatilityScore);

    return {
      volatilityScore,
      changeFrequency,
      gainedCount,
      lostCount,
      rankChangeCount,
      uniqueDomains,
      avgPositionChange,
      stability,
    };
  }

  /**
   * Calculate volatility score (0-100)
   *
   * Score components:
   * - Change frequency: 0-40 points (changes per day)
   * - Domain churn: 0-30 points (unique domains affected)
   * - Position volatility: 0-30 points (average position change)
   */
  private calculateVolatilityScore(params: {
    changeFrequency: number;
    uniqueDomains: number;
    avgPositionChange: number;
    periodDays: number;
  }): number {
    const { changeFrequency, uniqueDomains, avgPositionChange, periodDays } =
      params;

    // Normalize change frequency (changes per day)
    const changesPerDay =
      periodDays > 0 ? changeFrequency / periodDays : changeFrequency;

    // Change score (max 40 points)
    // 0 changes/day = 0, 1 change/day = 20, 2+ changes/day = 40
    const changeScore = Math.min(changesPerDay * 20, 40);

    // Domain churn score (max 30 points)
    // 0 domains = 0, 5 domains = 10, 10 domains = 20, 15+ domains = 30
    const domainChurnScore = Math.min(uniqueDomains * 2, 30);

    // Position volatility score (max 30 points)
    // 0 avg change = 0, 1 avg change = 10, 2 avg change = 20, 3+ avg change = 30
    const positionScore = Math.min(Math.abs(avgPositionChange) * 10, 30);

    // Total score (0-100)
    const totalScore = changeScore + domainChurnScore + positionScore;

    return Math.min(Math.round(totalScore), 100);
  }

  /**
   * Classify stability based on volatility score
   *
   * Score ranges:
   * - 0-20: Very stable
   * - 21-40: Stable
   * - 41-60: Moderate
   * - 61-80: Volatile
   * - 81-100: Highly volatile
   */
  private classifyStability(volatilityScore: number): Stability {
    if (volatilityScore <= 20) return 'very_stable';
    if (volatilityScore <= 40) return 'stable';
    if (volatilityScore <= 60) return 'moderate';
    if (volatilityScore <= 80) return 'volatile';
    return 'highly_volatile';
  }

  /**
   * Get queries with highest volatility
   */
  async getMostVolatileQueries(params: {
    provider?: LLMProvider;
    limit?: number;
    minScore?: number;
  }): Promise<{
    success: boolean;
    queries?: VolatilityRecord[];
    error?: string;
  }> {
    try {
      const supabase = getServerSupabase();

      let query = supabase
        .from('citation_volatility')
        .select('*')
        .order('volatility_score', { ascending: false });

      if (params.provider) {
        query = query.eq('provider', params.provider);
      }

      if (params.minScore !== undefined) {
        query = query.gte('volatility_score', params.minScore);
      }

      if (params.limit) {
        query = query.limit(params.limit);
      } else {
        query = query.limit(20); // Default limit
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(
          `Failed to get most volatile queries: ${error.message}`
        );
      }

      const queries: VolatilityRecord[] = (data || []).map((row) => ({
        id: row.id,
        queryId: row.query_id,
        queryText: row.query_text,
        provider: row.provider,
        periodStart: row.period_start,
        periodEnd: row.period_end,
        periodDays: row.period_days,
        volatilityScore: parseFloat(row.volatility_score),
        changeFrequency: row.change_frequency,
        gainedCount: row.gained_count,
        lostCount: row.lost_count,
        rankChangeCount: row.rank_change_count,
        uniqueDomains: row.unique_domains,
        avgPositionChange: parseFloat(row.avg_position_change),
        stability: row.stability,
        calculatedAt: row.calculated_at,
        createdAt: row.created_at,
      }));

      return {
        success: true,
        queries,
      };
    } catch (error) {
      console.error('Get most volatile queries error:', error);
      return {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to get most volatile queries',
      };
    }
  }
}
