/**
 * Query Volume Service
 *
 * Estimates search volumes for queries using proxy metrics:
 * - Internal frequency tracking
 * - Related query patterns
 * - Trend velocity analysis
 *
 * Note: This uses proxy metrics, not actual search engine volume data.
 */

import { createClient } from '@/lib/supabase/server';
import { createHash } from 'crypto';
import { getTrendsData } from './google-trends-service';

// =====================================================
// Types
// =====================================================

export interface QueryVolumeEstimate {
  id: string;
  org_id: string;
  query_text: string;
  query_hash: string;
  query_category?: string;
  internal_frequency: number;
  estimated_monthly_volume?: number;
  confidence_score?: number;
  trends_relative_volume?: number;
  related_queries_count: number;
  avg_response_count?: number;
  is_trending: boolean;
  trend_velocity?: number;
  trend_direction?: 'rising' | 'stable' | 'falling';
  first_seen_at: string;
  last_seen_at: string;
  last_estimated_at?: string;
}

export interface QueryVariation {
  id: string;
  org_id: string;
  parent_query_id: string;
  variation_text: string;
  similarity_score: number;
  occurrence_count: number;
  query_id?: string;
  first_seen_at: string;
  last_seen_at: string;
}

export interface TrendingQuery {
  query_id: string;
  query_text: string;
  query_category?: string;
  internal_frequency: number;
  estimated_monthly_volume?: number;
  trends_relative_volume?: number;
  trend_velocity?: number;
  trend_direction?: string;
  related_queries_count: number;
  days_active: number;
  last_seen_at: string;
}

// =====================================================
// Query Volume Service
// =====================================================

export class QueryVolumeService {
  private supabase: Awaited<ReturnType<typeof createClient>>;

  constructor() {
    // Lazy initialization for async createClient()
    this.supabase = null as any;
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Generate normalized query hash for deduplication
   */
  private normalizeQuery(query: string): string {
    // Normalize: lowercase, trim, remove extra spaces
    const normalized = query
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/[^\w\s]/g, ''); // Remove punctuation

    return createHash('md5').update(normalized).digest('hex');
  }

  /**
   * Categorize query based on patterns
   */
  private categorizeQuery(query: string): string | null {
    const lower = query.toLowerCase();

    // Pattern matching for common query types
    if (
      lower.includes('vs') ||
      lower.includes('versus') ||
      lower.includes('compared to')
    ) {
      return 'product_comparison';
    }

    if (lower.startsWith('how to') || lower.startsWith('how do')) {
      return 'how_to';
    }

    if (lower.startsWith('what is') || lower.startsWith('what are')) {
      return 'definition';
    }

    if (
      lower.includes('best') ||
      lower.includes('top') ||
      lower.includes('recommended')
    ) {
      return 'best_of';
    }

    if (lower.includes('review') || lower.includes('reviews')) {
      return 'review';
    }

    if (lower.includes('alternative') || lower.includes('alternatives')) {
      return 'alternatives';
    }

    if (lower.includes('price') || lower.includes('pricing') || lower.includes('cost')) {
      return 'pricing';
    }

    return null;
  }

  /**
   * Track a query observation and update volume estimates
   */
  async trackQuery(
    queryText: string,
    orgId: string
  ): Promise<string> {
    const supabase = await this.getSupabase();
    const queryHash = this.normalizeQuery(queryText);
    const category = this.categorizeQuery(queryText);

    // Update or create query volume estimate
    const { data, error } = await supabase.rpc('update_query_volume', {
      p_org_id: orgId,
      p_query_text: queryText,
      p_query_hash: queryHash,
      p_category: category,
    });

    if (error) {
      console.error('Error tracking query volume:', error);
      throw error;
    }

    const queryVolumeId = data as string;

    // Estimate monthly volume using proxy metrics
    await this.estimateVolume(queryVolumeId);

    return queryVolumeId;
  }

  /**
   * Get Google Trends data for a query
   * @param queryText - Query text to get trends for
   * @returns Relative volume (0-100) or null if unavailable
   */
  private async getGoogleTrends(queryText: string): Promise<number | null> {
    try {
      const trendsData = await getTrendsData(queryText);
      return trendsData?.relativeVolume ?? null;
    } catch (error) {
      console.warn('[Query Volume] Google Trends error:', error);
      return null;
    }
  }

  /**
   * Estimate monthly volume for a query
   * Updates trends_relative_volume from Google Trends if available
   */
  async estimateVolume(queryId: string): Promise<number> {
    const supabase = await this.getSupabase();

    // Get query text first
    const { data: queryData, error: queryError } = await supabase
      .from('query_volume_estimates')
      .select('query_text, trends_relative_volume')
      .eq('id', queryId)
      .single();

    if (queryError || !queryData) {
      console.error('Error getting query for volume estimation:', queryError);
      throw queryError || new Error('Query not found');
    }

    // Fetch Google Trends data if not already cached (or if stale)
    let trendsVolume = queryData.trends_relative_volume;
    if (!trendsVolume) {
      try {
        trendsVolume = await this.getGoogleTrends(queryData.query_text);
        if (trendsVolume !== null) {
          // Update trends_relative_volume in database
          await supabase
            .from('query_volume_estimates')
            .update({ trends_relative_volume: trendsVolume })
            .eq('id', queryId);
        }
      } catch (error) {
        console.warn('[Query Volume] Error fetching Google Trends:', error);
        // Continue with estimation without trends data
      }
    }

    // Call the database function to estimate volume
    const { data, error } = await supabase.rpc('estimate_monthly_volume', {
      p_query_id: queryId,
    });

    if (error) {
      console.error('Error estimating volume:', error);
      throw error;
    }

    return data as number;
  }

  /**
   * Add a query variation to track related queries
   */
  async addQueryVariation(
    parentQueryId: string,
    variationText: string,
    similarityScore: number,
    orgId: string,
    _actualQueryId?: string
  ): Promise<void> {
    const supabase = await this.getSupabase();

    // Check if variation already exists
    const { data: existing } = await supabase
      .from('query_variations')
      .select('id, occurrence_count')
      .eq('parent_query_id', parentQueryId)
      .eq('org_id', orgId)
      .eq('variation_text', variationText)
      .single();

    if (existing) {
      // Update occurrence count
      await supabase
        .from('query_variations')
        .update({
          occurrence_count: existing.occurrence_count + 1,
          last_seen_at: new Date().toISOString(),
        })
        .eq('id', existing.id);
    } else {
      // Insert new variation
      await supabase.from('query_variations').insert({
        org_id: orgId,
        parent_query_id: parentQueryId,
        variation_text: variationText,
        similarity_score: similarityScore,
        occurrence_count: 1,
        query_id: _actualQueryId,
      });

      // Increment related_queries_count on parent
      await supabase.rpc('increment_related_queries', {
        p_query_id: parentQueryId,
      });
    }
  }

  /**
   * Get trending queries
   */
  async getTrendingQueries(
    orgId: string,
    limit = 20,
    lookbackDays = 7
  ): Promise<TrendingQuery[]> {
    const supabase = await this.getSupabase();
    // Note: Function signature is get_trending_queries(p_org_id, p_limit, p_lookback_days)
    // as defined in migration 20251011020000_create_query_volumes.sql
    const { data, error } = await supabase.rpc('get_trending_queries', {
      p_org_id: orgId,
      p_limit: limit,
      p_lookback_days: lookbackDays,
    });

    if (error) {
      console.error('Error getting trending queries:', error);
      throw error;
    }

    return (data || []) as TrendingQuery[];
  }

  /**
   * Get top queries by estimated volume
   */
  async getTopQuerysByVolume(
    orgId: string,
    category?: string,
    limit = 20,
    minConfidence = 0.5
  ): Promise<QueryVolumeEstimate[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_top_queries_by_volume', {
      p_org_id: orgId,
      p_category: category || null,
      p_limit: limit,
      p_min_confidence: minConfidence,
    });

    if (error) {
      console.error('Error getting top queries:', error);
      throw error;
    }

    return (data || []) as QueryVolumeEstimate[];
  }

  /**
   * Get query volume trends over time
   */
  async getVolumeTrends(
    orgId: string,
    queryId?: string,
    interval: 'hour' | 'day' | 'week' | 'month' = 'day',
    startDate?: Date,
    endDate?: Date
  ) {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_query_volume_trends', {
      p_org_id: orgId,
      p_query_id: queryId || null,
      p_interval: interval,
      p_start_date: startDate?.toISOString() || undefined,
      p_end_date: endDate?.toISOString() || undefined,
    });

    if (error) {
      console.error('Error getting volume trends:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get query variations
   */
  async getQueryVariations(
    queryId: string,
    orgId: string,
    minSimilarity = 0.7
  ): Promise<QueryVariation[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_query_variations', {
      p_query_id: queryId,
      p_org_id: orgId,
      p_min_similarity: minSimilarity,
    });

    if (error) {
      console.error('Error getting query variations:', error);
      throw error;
    }

    return (data || []) as QueryVariation[];
  }

  /**
   * Update trending status for queries
   */
  async updateTrendingStatus(orgId: string, lookbackDays = 7): Promise<void> {
    const supabase = await this.getSupabase();

    // Get trending queries
    const trending = await this.getTrendingQueries(orgId, 100, lookbackDays);
    const trendingIds = trending.map((q) => q.query_id);

    // Mark all as not trending first
    await supabase
      .from('query_volume_estimates')
      .update({ is_trending: false })
      .eq('org_id', orgId);

    // Mark trending ones
    if (trendingIds.length > 0) {
      await supabase
        .from('query_volume_estimates')
        .update({ is_trending: true })
        .in('id', trendingIds);
    }

    console.log(`Updated trending status for ${trendingIds.length} queries`);
  }

  /**
   * Backfill volume estimates for existing queries
   */
  async backfillVolumes(orgId: string, limit = 100): Promise<number> {
    const supabase = await this.getSupabase();

    // Get recent queries without volume estimates
    const { data: queries } = await supabase
      .from('llm_queries')
      .select('id, query_text')
      .eq('org_id', orgId)
      .not('query_text', 'is', null)
      .limit(limit)
      .order('created_at', { ascending: false });

    if (!queries || queries.length === 0) {
      return 0;
    }

    let processedCount = 0;

    for (const query of queries) {
      try {
        await this.trackQuery(query.query_text, orgId);
        processedCount++;

        // Rate limit
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Error processing query ${query.id}:`, error);
      }
    }

    return processedCount;
  }

  /**
   * Get query by ID
   */
  async getQuery(queryId: string, orgId: string): Promise<QueryVolumeEstimate | null> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('query_volume_estimates')
      .select('*')
      .eq('id', queryId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      console.error('Error getting query:', error);
      return null;
    }

    return data as QueryVolumeEstimate;
  }

  /**
   * Get all queries for an organization
   */
  async getQueries(
    orgId: string,
    limit = 100,
    offset = 0
  ): Promise<QueryVolumeEstimate[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('query_volume_estimates')
      .select('*')
      .eq('org_id', orgId)
      .order('internal_frequency', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      console.error('Error getting queries:', error);
      throw error;
    }

    return (data || []) as QueryVolumeEstimate[];
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let queryVolumeService: QueryVolumeService | null = null;

export function getQueryVolumeService(): QueryVolumeService {
  if (!queryVolumeService) {
    queryVolumeService = new QueryVolumeService();
  }
  return queryVolumeService;
}
