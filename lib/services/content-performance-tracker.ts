/**
 * Content Performance Tracker Service
 *
 * Tracks citation performance for content assets (blog posts, guides, etc.)
 * and generates refresh recommendations when content decays.
 */

import { createClient } from '@/lib/supabase/server';

// ============================================================================
// Types
// ============================================================================

export type ContentType =
  | 'blog_post'
  | 'guide'
  | 'product_page'
  | 'faq'
  | 'comparison'
  | 'tutorial'
  | 'case_study'
  | 'whitepaper';

export type TrendType =
  | 'trending_up'
  | 'stable'
  | 'trending_down'
  | 'decaying';

export type RefreshReason =
  | 'decaying_citations'
  | 'outdated_stats'
  | 'competitor_outranking'
  | 'seasonal_update'
  | 'topic_gap'
  | 'low_performance';

export type RefreshPriority = 'low' | 'medium' | 'high' | 'urgent';
export type RefreshStatus = 'pending' | 'in_progress' | 'completed' | 'dismissed';

export interface ContentAsset {
  id: string;
  org_id: string;
  url: string;
  title: string;
  description?: string;
  content_type: ContentType;
  published_at?: string;
  last_updated_at?: string;
  author_id?: string;
  word_count?: number;
  target_queries: string[];
  primary_topic?: string;
  tags: string[];
  created_at: string;
  updated_at: string;
  is_archived: boolean;
}

export interface PerformanceSnapshot {
  id: string;
  content_id: string;
  total_citations: number;
  unique_queries_cited: number;
  citation_rate: number;
  avg_citation_position: number;
  citations_by_provider: Record<string, number>;
  trend: TrendType;
  trend_percentage?: number;
  trend_direction?: number;
  last_cited_query?: string;
  last_cited_at?: string;
  last_cited_provider?: string;
  snapshot_date: string;
  snapshot_type: 'weekly' | 'monthly' | 'on_demand';
  period_start?: string;
  period_end?: string;
}

export interface RefreshRecommendation {
  id: string;
  content_id: string;
  org_id: string;
  reason: RefreshReason;
  priority: RefreshPriority;
  suggested_actions: Array<{
    action: string;
    estimated_hours?: number;
  }>;
  estimated_effort_hours?: number;
  estimated_impact?: string;
  analysis_data?: Record<string, any>;
  status: RefreshStatus;
  assigned_to?: string;
  due_date?: string;
  created_at: string;
  updated_at: string;
  dismissed_at?: string;
  dismissed_reason?: string;
  completed_at?: string;
}

export interface ContentPerformanceSummary {
  total_content: number;
  avg_citation_rate: number;
  trending_up: number;
  trending_down: number;
  needs_refresh: number;
}

export interface ContentPerformanceDetail {
  content: ContentAsset;
  latest_snapshot?: PerformanceSnapshot;
  recommendations: RefreshRecommendation[];
}

// ============================================================================
// Service Class
// ============================================================================

export class ContentPerformanceTracker {
  /**
   * Register a new content asset
   */
  async registerContent(params: {
    org_id: string;
    url: string;
    title: string;
    description?: string;
    content_type: ContentType;
    published_at?: Date;
    author_id?: string;
    word_count?: number;
    target_queries?: string[];
    primary_topic?: string;
    tags?: string[];
  }): Promise<{ success: boolean; content?: ContentAsset; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('content_assets')
        .insert({
          org_id: params.org_id,
          url: params.url,
          title: params.title,
          description: params.description,
          content_type: params.content_type,
          published_at: params.published_at?.toISOString(),
          author_id: params.author_id,
          word_count: params.word_count,
          target_queries: params.target_queries || [],
          primary_topic: params.primary_topic,
          tags: params.tags || [],
        })
        .select()
        .single();

      if (error) {
        console.error('Error registering content:', error);
        return { success: false, error: error.message };
      }

      return { success: true, content: data };
    } catch (err) {
      console.error('Error registering content:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Update content last_updated_at timestamp
   */
  async updateContentTimestamp(
    contentId: string,
    lastUpdated: Date
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const supabase = await createClient();

      const { error } = await supabase
        .from('content_assets')
        .update({ last_updated_at: lastUpdated.toISOString() })
        .eq('id', contentId);

      if (error) {
        console.error('Error updating content timestamp:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      console.error('Error updating content timestamp:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Create a performance snapshot for content
   */
  async createSnapshot(params: {
    content_id: string;
    snapshot_type: 'weekly' | 'monthly' | 'on_demand';
    period_start?: Date;
    period_end?: Date;
  }): Promise<{ success: boolean; snapshot?: PerformanceSnapshot; error?: string }> {
    try {
      const supabase = await createClient();

      // Get content and target queries
      const { data: content, error: contentError } = await supabase
        .from('content_assets')
        .select('*')
        .eq('id', params.content_id)
        .single();

      if (contentError || !content) {
        return { success: false, error: 'Content not found' };
      }

      // Calculate performance metrics
      const metrics = await this.calculateContentMetrics(
        content.id,
        content.url,
        content.target_queries,
        params.period_start,
        params.period_end
      );

      // Get previous snapshot to calculate trend
      const { data: previousSnapshot } = await supabase
        .from('content_performance_snapshots')
        .select('*')
        .eq('content_id', params.content_id)
        .order('snapshot_date', { ascending: false })
        .limit(1)
        .single();

      const trend = this.calculateTrend(
        metrics.citation_rate,
        previousSnapshot?.citation_rate
      );

      // Insert snapshot
      const { data: snapshot, error } = await supabase
        .from('content_performance_snapshots')
        .insert({
          content_id: params.content_id,
          total_citations: metrics.total_citations,
          unique_queries_cited: metrics.unique_queries_cited,
          citation_rate: metrics.citation_rate,
          avg_citation_position: metrics.avg_citation_position,
          citations_by_provider: metrics.citations_by_provider,
          trend: trend.trend,
          trend_percentage: trend.trend_percentage,
          trend_direction: trend.trend_direction,
          last_cited_query: metrics.last_cited_query,
          last_cited_at: metrics.last_cited_at,
          last_cited_provider: metrics.last_cited_provider,
          snapshot_date: new Date().toISOString().split('T')[0],
          snapshot_type: params.snapshot_type,
          period_start: params.period_start?.toISOString().split('T')[0],
          period_end: params.period_end?.toISOString().split('T')[0],
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating snapshot:', error);
        return { success: false, error: error.message };
      }

      // Check if refresh recommendation needed
      await this.checkForRefreshNeeded(content, snapshot);

      return { success: true, snapshot };
    } catch (err) {
      console.error('Error creating snapshot:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Calculate content performance metrics
   */
  private async calculateContentMetrics(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    contentId: string,
    contentUrl: string,
    targetQueries: string[],
    periodStart?: Date,
    periodEnd?: Date
  ): Promise<{
    total_citations: number;
    unique_queries_cited: number;
    citation_rate: number;
    avg_citation_position: number;
    citations_by_provider: Record<string, number>;
    last_cited_query?: string;
    last_cited_at?: string;
    last_cited_provider?: string;
  }> {
    const supabase = await createClient();

    // Build query to find citations for this URL
    let query = supabase
      .from('citations')
      .select(`
        id,
        url,
        title,
        position,
        created_at,
        llm_responses!inner (
          id,
          provider,
          llm_queries!inner (
            id,
            query_text
          )
        )
      `)
      .ilike('url', `%${contentUrl}%`);

    if (periodStart) {
      query = query.gte('created_at', periodStart.toISOString());
    }
    if (periodEnd) {
      query = query.lte('created_at', periodEnd.toISOString());
    }

    const { data: citations, error } = await query;

    if (error || !citations) {
      return {
        total_citations: 0,
        unique_queries_cited: 0,
        citation_rate: 0,
        avg_citation_position: 0,
        citations_by_provider: {},
      };
    }

    // Calculate metrics
    const total_citations = citations.length;
    const uniqueQueries = new Set(
      citations.map((c: any) => c.llm_responses.llm_queries.query_text)
    );
    const unique_queries_cited = uniqueQueries.size;
    const citation_rate = targetQueries.length > 0
      ? (unique_queries_cited / targetQueries.length) * 100
      : 0;

    const positions = citations
      .map((c: any) => c.position)
      .filter((p: number | null) => p !== null);
    const avg_citation_position = positions.length > 0
      ? positions.reduce((sum: number, p: number) => sum + p, 0) / positions.length
      : 0;

    // Citations by provider
    const citations_by_provider: Record<string, number> = {};
    citations.forEach((c: any) => {
      const provider = c.llm_responses.provider;
      citations_by_provider[provider] = (citations_by_provider[provider] || 0) + 1;
    });

    // Last cited info
    const lastCitation = citations[0]; // Already ordered by created_at desc
    const last_cited_query = lastCitation?.llm_responses?.llm_queries?.query_text;
    const last_cited_at = lastCitation?.created_at;
    const last_cited_provider = lastCitation?.llm_responses?.provider;

    return {
      total_citations,
      unique_queries_cited,
      citation_rate: Math.round(citation_rate * 100) / 100,
      avg_citation_position: Math.round(avg_citation_position * 100) / 100,
      citations_by_provider,
      last_cited_query,
      last_cited_at,
      last_cited_provider,
    };
  }

  /**
   * Calculate trend from current vs previous snapshot
   */
  private calculateTrend(
    currentRate: number,
    previousRate?: number
  ): {
    trend: TrendType;
    trend_percentage?: number;
    trend_direction?: number;
  } {
    if (!previousRate) {
      return { trend: 'stable' };
    }

    const change = currentRate - previousRate;
    const percentChange = (change / previousRate) * 100;

    let trend: TrendType;
    let trend_direction: number;

    if (percentChange > 20) {
      trend = 'trending_up';
      trend_direction = 1;
    } else if (percentChange < -20) {
      trend = 'decaying';
      trend_direction = -1;
    } else if (percentChange < -10) {
      trend = 'trending_down';
      trend_direction = -1;
    } else {
      trend = 'stable';
      trend_direction = 0;
    }

    return {
      trend,
      trend_percentage: Math.round(percentChange * 100) / 100,
      trend_direction,
    };
  }

  /**
   * Check if content needs refresh and create recommendation
   */
  private async checkForRefreshNeeded(
    content: ContentAsset,
    snapshot: PerformanceSnapshot
  ): Promise<void> {
    const supabase = await createClient();

    const recommendations: Array<{
      reason: RefreshReason;
      priority: RefreshPriority;
      suggested_actions: Array<{ action: string; estimated_hours?: number }>;
      estimated_impact: string;
      analysis_data: Record<string, any>;
    }> = [];

    // Check for decaying citations
    if (snapshot.trend === 'decaying') {
      recommendations.push({
        reason: 'decaying_citations',
        priority: 'high',
        suggested_actions: [
          { action: 'Review content freshness and update statistics', estimated_hours: 2 },
          { action: 'Add new examples or case studies', estimated_hours: 3 },
          { action: 'Check for broken links or outdated information', estimated_hours: 1 },
        ],
        estimated_impact: 'Restore citation rate to previous levels',
        analysis_data: {
          current_rate: snapshot.citation_rate,
          trend_percentage: snapshot.trend_percentage,
          total_citations: snapshot.total_citations,
        },
      });
    }

    // Check for outdated content (>90 days since last update)
    const daysSinceUpdate = content.last_updated_at
      ? Math.floor(
          (Date.now() - new Date(content.last_updated_at).getTime()) / (1000 * 60 * 60 * 24)
        )
      : 999;

    if (daysSinceUpdate > 90) {
      recommendations.push({
        reason: 'outdated_stats',
        priority: daysSinceUpdate > 180 ? 'urgent' : 'medium',
        suggested_actions: [
          { action: 'Update statistics and data points', estimated_hours: 1 },
          { action: 'Refresh examples with recent ones', estimated_hours: 2 },
          { action: 'Add section on recent developments', estimated_hours: 2 },
        ],
        estimated_impact: 'Improve relevance and citation likelihood',
        analysis_data: {
          days_since_update: daysSinceUpdate,
          last_updated: content.last_updated_at,
        },
      });
    }

    // Check for low performance (<30% citation rate)
    if (snapshot.citation_rate < 30 && content.target_queries.length > 0) {
      recommendations.push({
        reason: 'low_performance',
        priority: 'medium',
        suggested_actions: [
          { action: 'Analyze why content is not being cited', estimated_hours: 1 },
          { action: 'Improve content depth and coverage', estimated_hours: 4 },
          { action: 'Add FAQ section addressing target queries', estimated_hours: 2 },
        ],
        estimated_impact: 'Increase citation rate above 50%',
        analysis_data: {
          citation_rate: snapshot.citation_rate,
          target_queries_count: content.target_queries.length,
          unique_queries_cited: snapshot.unique_queries_cited,
        },
      });
    }

    // Create recommendations in database
    for (const rec of recommendations) {
      await supabase.from('content_refresh_recommendations').insert({
        content_id: content.id,
        org_id: content.org_id,
        reason: rec.reason,
        priority: rec.priority,
        suggested_actions: rec.suggested_actions,
        estimated_effort_hours: rec.suggested_actions.reduce(
          (sum, a) => sum + (a.estimated_hours || 0),
          0
        ),
        estimated_impact: rec.estimated_impact,
        analysis_data: rec.analysis_data,
        status: 'pending',
      });
    }
  }

  /**
   * Get performance summary for organization
   */
  async getPerformanceSummary(
    orgId: string,
    contentType?: ContentType
  ): Promise<{ success: boolean; summary?: ContentPerformanceSummary; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase.rpc('get_content_performance_summary', {
        p_org_id: orgId,
        p_content_type: contentType || null,
      });

      if (error) {
        console.error('Error getting performance summary:', error);
        return { success: false, error: error.message };
      }

      return { success: true, summary: data[0] };
    } catch (err) {
      console.error('Error getting performance summary:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Get all content with performance data
   */
  async getContentPerformance(
    orgId: string,
    options?: {
      content_type?: ContentType;
      limit?: number;
      order_by?: 'citations' | 'citation_rate' | 'trend';
    }
  ): Promise<{ success: boolean; content?: ContentPerformanceDetail[]; error?: string }> {
    try {
      const supabase = await createClient();

      // Get top performing content
      const { data, error } = await supabase.rpc('get_top_performing_content', {
        p_org_id: orgId,
        p_limit: options?.limit || 20,
        p_order_by: options?.order_by || 'citations',
      });

      if (error) {
        console.error('Error getting content performance:', error);
        return { success: false, error: error.message };
      }

      // For each content, get recommendations
      const contentDetails: ContentPerformanceDetail[] = [];

      for (const item of data || []) {
        const { data: contentData } = await supabase
          .from('content_assets')
          .select('*')
          .eq('id', item.content_id)
          .single();

        const { data: recommendations } = await supabase
          .from('content_refresh_recommendations')
          .select('*')
          .eq('content_id', item.content_id)
          .eq('status', 'pending')
          .order('priority', { ascending: false });

        if (contentData) {
          contentDetails.push({
            content: contentData,
            latest_snapshot: {
              id: item.content_id,
              content_id: item.content_id,
              total_citations: item.total_citations,
              unique_queries_cited: 0,
              citation_rate: item.citation_rate,
              avg_citation_position: 0,
              citations_by_provider: {},
              trend: item.trend,
              snapshot_date: new Date().toISOString().split('T')[0],
              snapshot_type: 'on_demand',
              last_cited_at: item.last_cited_at,
            },
            recommendations: recommendations || [],
          });
        }
      }

      return { success: true, content: contentDetails };
    } catch (err) {
      console.error('Error getting content performance:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Get stale content that needs refresh
   */
  async getStaleContent(
    orgId: string,
    daysThreshold: number = 90
  ): Promise<{
    success: boolean;
    content?: Array<{
      content_id: string;
      title: string;
      url: string;
      days_since_update: number;
      reason: string;
    }>;
    error?: string
  }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase.rpc('detect_stale_content', {
        p_org_id: orgId,
        p_days_threshold: daysThreshold,
      });

      if (error) {
        console.error('Error detecting stale content:', error);
        return { success: false, error: error.message };
      }

      return { success: true, content: data || [] };
    } catch (err) {
      console.error('Error detecting stale content:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const contentPerformanceTracker = new ContentPerformanceTracker();
