/**
 * Query Recommendation Service
 *
 * AI-powered query recommendation engine with multiple generation strategies.
 * Provides personalized query suggestions based on business context, trends, and performance.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export interface QueryRecommendation {
  id: string;
  org_id: string;
  user_id?: string;
  query_text: string;
  rationale?: string;
  recommendation_type: 'trending' | 'similar' | 'ai_generated' | 'rule_based' | 'performance_based';
  confidence_score: number;
  expected_citation_count?: number;
  expected_quality_score?: number;
  target_persona?: string;
  target_industry?: string;
  business_context: Record<string, unknown>;
  source_query_id?: string;
  views_count: number;
  clicks_count: number;
  executions_count: number;
  helpful_count: number;
  not_helpful_count: number;
  status: 'active' | 'dismissed' | 'executed' | 'expired';
  dismissed_at?: string;
  executed_at?: string;
  expires_at?: string;
  generation_method?: string;
  ai_model?: string;
  estimated_cost?: number;
  estimated_tokens?: number;
  generated_at: string;
  created_at: string;
  updated_at: string;
}

export interface RecommendationContext {
  industry?: string;
  goals?: string;
  department?: string;
  persona?: string;
  recentQueries?: string[];
  topPerformingQueries?: Array<{ query_text: string; citation_count: number }>;
}

export interface GenerateRecommendationsInput {
  context: RecommendationContext;
  count?: number;
  types?: Array<'trending' | 'similar' | 'ai_generated' | 'performance_based'>;
}

export interface TrendingQuery {
  query_text: string;
  execution_count: number;
  avg_citation_count: number;
  avg_quality_score: number;
  trend_score: number;
}

export interface SimilarQuery {
  query_id: string;
  query_text: string;
  citation_count: number;
  quality_score: number;
  similarity_score: number;
}

export interface RecommendationStats {
  total_recommendations: number;
  total_views: number;
  total_clicks: number;
  total_executions: number;
  avg_confidence_score: number;
  click_through_rate: number;
  execution_rate: number;
  helpful_rate: number;
}

export interface RecommendationFeedback {
  id: string;
  recommendation_id: string;
  user_id: string;
  org_id: string;
  feedback_type: 'helpful' | 'not_helpful' | 'irrelevant' | 'already_tried';
  comment?: string;
  created_at: string;
}

export interface UserRecommendationPreferences {
  id: string;
  user_id: string;
  org_id: string;
  enabled_types: string[];
  max_recommendations_per_day: number;
  max_recommendations_per_session: number;
  persona_filter?: string[];
  industry_filter?: string[];
  min_confidence_score: number;
  email_notifications: boolean;
  in_app_notifications: boolean;
  created_at: string;
  updated_at: string;
}

// =====================================================
// Query Recommendation Service
// =====================================================

export class QueryRecommendationService {
  private supabase: Awaited<ReturnType<typeof createClient>>;
  private anthropic: Anthropic;

  constructor() {
    this.supabase = null as any;
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    });
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Generate personalized recommendations
   */
  async generateRecommendations(
    input: GenerateRecommendationsInput,
    orgId: string,
    userId?: string
  ): Promise<QueryRecommendation[]> {
    const { context, count = 5, types = ['ai_generated', 'trending', 'performance_based'] } = input;
    const recommendations: QueryRecommendation[] = [];

    // Get AI-generated recommendations
    if (types.includes('ai_generated')) {
      const aiRecs = await this.getAiRecommendations(context, orgId, userId, Math.ceil(count / 2));
      recommendations.push(...aiRecs);
    }

    // Get trending recommendations
    if (types.includes('trending')) {
      const trendingRecs = await this.getTrendingRecommendations(orgId, userId, Math.ceil(count / 4));
      recommendations.push(...trendingRecs);
    }

    // Get performance-based recommendations
    if (types.includes('performance_based')) {
      const perfRecs = await this.getPerformanceBasedRecommendations(orgId, userId, Math.ceil(count / 4));
      recommendations.push(...perfRecs);
    }

    // Sort by confidence score and limit
    return recommendations
      .sort((a, b) => b.confidence_score - a.confidence_score)
      .slice(0, count);
  }

  /**
   * Get AI-powered recommendations using Claude
   */
  private async getAiRecommendations(
    context: RecommendationContext,
    orgId: string,
    userId: string | undefined,
    count: number
  ): Promise<QueryRecommendation[]> {
    const prompt = this.buildAiPrompt(context, count);

    const response = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: count * 200,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Could not parse recommendations from Claude response');
    }

    const aiRecommendations = JSON.parse(jsonMatch[0]);

    // Estimate cost
    const inputTokens = Math.ceil(prompt.length / 4);
    const outputTokens = Math.ceil(content.text.length / 4);
    const estimatedCost = (inputTokens * 0.000003) + (outputTokens * 0.000015);

    // Store recommendations
    const supabase = await this.getSupabase();
    const recommendations = aiRecommendations.map((rec: any) => ({
      org_id: orgId,
      user_id: userId,
      query_text: rec.query_text,
      rationale: rec.rationale,
      recommendation_type: 'ai_generated',
      confidence_score: rec.confidence_score,
      expected_citation_count: rec.expected_citation_count,
      expected_quality_score: rec.expected_quality_score,
      target_persona: rec.target_persona || context.persona,
      target_industry: context.industry,
      business_context: context,
      generation_method: 'claude_api',
      ai_model: 'claude-sonnet-4-5-20250929',
      estimated_cost: estimatedCost / aiRecommendations.length,
      estimated_tokens: (inputTokens + outputTokens) / aiRecommendations.length,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
    }));

    const { data, error } = await supabase
      .from('query_recommendations')
      .insert(recommendations)
      .select();

    if (error) {
      console.error('Error storing AI recommendations:', error);
      return [];
    }

    return (data || []) as QueryRecommendation[];
  }

  /**
   * Build AI prompt for recommendations
   */
  private buildAiPrompt(context: RecommendationContext, count: number): string {
    return `You are an expert in AI and search query optimization. Generate ${count} high-value query recommendations.

Business Context:
${context.industry ? `- Industry: ${context.industry}` : ''}
${context.goals ? `- Goals: ${context.goals}` : ''}
${context.department ? `- Department: ${context.department}` : ''}
${context.persona ? `- Target Persona: ${context.persona}` : ''}

${context.topPerformingQueries && context.topPerformingQueries.length > 0 ? `
Top Performing Queries:
${context.topPerformingQueries.map((q, i) => `${i + 1}. "${q.query_text}" (${q.citation_count} citations)`).join('\n')}
` : ''}

${context.recentQueries && context.recentQueries.length > 0 ? `
Recent Searches:
${context.recentQueries.map((q, i) => `${i + 1}. "${q}"`).join('\n')}
` : ''}

Generate ${count} query recommendations that:
1. Are highly relevant to the business context
2. Have strong citation potential (likely to appear in AI responses)
3. Provide actionable insights
4. Are specific and well-targeted

For each recommendation, provide:
- query_text: The recommended query (string)
- rationale: Why this query is valuable (string, 1-2 sentences)
- confidence_score: Your confidence this will be valuable (number 0-100)
- expected_citation_count: Expected number of citations (number)
- expected_quality_score: Expected quality (number 0-100)
- target_persona: Who would benefit most (string)

Return as a JSON array of objects. Be specific and actionable.`;
  }

  /**
   * Get trending query recommendations
   */
  private async getTrendingRecommendations(
    orgId: string,
    userId: string | undefined,
    count: number
  ): Promise<QueryRecommendation[]> {
    const supabase = await this.getSupabase();
    const { data: trending, error } = await supabase.rpc('get_trending_query_recommendations', {
      p_org_id: orgId,
      p_days: 7,
      p_limit: count,
    });

    if (error || !trending) {
      console.error('Error fetching trending query recommendations:', error);
      return [];
    }

    const recommendations = (trending as Array<{
      query_text: string;
      execution_count: number;
      avg_citation_count: number;
      avg_quality_score: number;
      trend_score: number;
    }>).map((t) => ({
      org_id: orgId,
      user_id: userId,
      query_text: t.query_text,
      rationale: `This query is trending with ${t.execution_count} executions and ${t.avg_citation_count.toFixed(1)} avg citations`,
      recommendation_type: 'trending' as const,
      confidence_score: Math.min(t.trend_score, 100),
      expected_citation_count: Math.round(t.avg_citation_count),
      expected_quality_score: Math.round(t.avg_quality_score),
      business_context: {},
      generation_method: 'trending_analysis',
      expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days
    }));

    const { data, error: insertError } = await supabase
      .from('query_recommendations')
      .insert(recommendations)
      .select();

    if (insertError) {
      console.error('Error storing trending recommendations:', insertError);
      return [];
    }

    return (data || []) as QueryRecommendation[];
  }

  /**
   * Get performance-based recommendations (high-performing queries)
   */
  private async getPerformanceBasedRecommendations(
    orgId: string,
    userId: string | undefined,
    count: number
  ): Promise<QueryRecommendation[]> {
    const supabase = await this.getSupabase();

    // Get high-performing queries from last 30 days
    const { data: queries, error } = await supabase
      .from('llm_queries')
      .select(`
        id,
        query_text,
        persona,
        quality_score,
        citations!inner(id)
      `)
      .eq('org_id', orgId)
      .eq('status', 'completed')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .order('quality_score', { ascending: false })
      .limit(count * 2);

    if (error || !queries) {
      console.error('Error fetching high-performing queries:', error);
      return [];
    }

    // Calculate citation counts and filter
    const queriesWithCounts = queries
      .map((q: any) => ({
        ...q,
        citation_count: q.citations?.length || 0,
      }))
      .filter((q) => q.citation_count >= 3)
      .slice(0, count);

    const recommendations = queriesWithCounts.map((q) => ({
      org_id: orgId,
      user_id: userId,
      query_text: q.query_text,
      rationale: `High-performing query with ${q.citation_count} citations and quality score of ${q.quality_score?.toFixed(0)}`,
      recommendation_type: 'performance_based' as const,
      confidence_score: Math.min((q.quality_score || 0) * 0.8 + q.citation_count * 2, 100),
      expected_citation_count: q.citation_count,
      expected_quality_score: q.quality_score,
      target_persona: q.persona,
      business_context: {},
      source_query_id: q.id,
      generation_method: 'performance_analysis',
      expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days
    }));

    const { data, error: insertError } = await supabase
      .from('query_recommendations')
      .insert(recommendations)
      .select();

    if (insertError) {
      console.error('Error storing performance recommendations:', insertError);
      return [];
    }

    return (data || []) as QueryRecommendation[];
  }

  /**
   * Get similar high-performing queries
   */
  async getSimilarQueries(
    queryId: string,
    orgId: string,
    limit = 5
  ): Promise<SimilarQuery[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_similar_high_performing_queries', {
      p_org_id: orgId,
      p_query_id: queryId,
      p_min_citation_count: 3,
      p_limit: limit,
    });

    if (error) {
      console.error('Error fetching similar queries:', error);
      return [];
    }

    return (data || []) as SimilarQuery[];
  }

  /**
   * Record recommendation interaction
   */
  async recordInteraction(
    recommendationId: string,
    interactionType: 'view' | 'click' | 'execute' | 'dismiss'
  ): Promise<void> {
    const supabase = await this.getSupabase();
    const { error } = await supabase.rpc('record_recommendation_interaction', {
      p_recommendation_id: recommendationId,
      p_interaction_type: interactionType,
    });

    if (error) {
      console.error('Error recording interaction:', error);
    }
  }

  /**
   * Submit feedback on recommendation
   */
  async submitFeedback(
    recommendationId: string,
    feedbackType: 'helpful' | 'not_helpful' | 'irrelevant' | 'already_tried',
    comment: string | undefined,
    orgId: string,
    userId: string
  ): Promise<RecommendationFeedback> {
    const supabase = await this.getSupabase();

    // Insert feedback
    const { data, error } = await supabase
      .from('recommendation_feedback')
      .insert({
        recommendation_id: recommendationId,
        user_id: userId,
        org_id: orgId,
        feedback_type: feedbackType,
        comment,
      })
      .select()
      .single();

    if (error) {
      console.error('Error submitting feedback:', error);
      throw error;
    }

    // Update recommendation counts
    if (feedbackType === 'helpful') {
      await supabase
        .from('query_recommendations')
        .update({ helpful_count: supabase.rpc('increment', { by: 1 }) as any })
        .eq('id', recommendationId);
    } else if (feedbackType === 'not_helpful') {
      await supabase
        .from('query_recommendations')
        .update({ not_helpful_count: supabase.rpc('increment', { by: 1 }) as any })
        .eq('id', recommendationId);
    }

    return data as RecommendationFeedback;
  }

  /**
   * Get recommendation statistics
   */
  async getRecommendationStats(orgId: string, days = 30): Promise<RecommendationStats> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_recommendation_stats', {
      p_org_id: orgId,
      p_days: days,
    });

    if (error || !data || data.length === 0) {
      console.error('Error fetching stats:', error);
      return {
        total_recommendations: 0,
        total_views: 0,
        total_clicks: 0,
        total_executions: 0,
        avg_confidence_score: 0,
        click_through_rate: 0,
        execution_rate: 0,
        helpful_rate: 0,
      };
    }

    return data[0] as RecommendationStats;
  }

  /**
   * List active recommendations for a user
   */
  async listRecommendations(
    orgId: string,
    userId?: string,
    options?: {
      status?: string;
      type?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<QueryRecommendation[]> {
    const supabase = await this.getSupabase();
    let query = supabase
      .from('query_recommendations')
      .select('*')
      .eq('org_id', orgId);

    if (userId) {
      query = query.or(`user_id.eq.${userId},user_id.is.null`);
    }

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    if (options?.type) {
      query = query.eq('recommendation_type', options.type);
    }

    query = query.order('confidence_score', { ascending: false });

    if (options?.limit) {
      query = query.range(
        options.offset || 0,
        (options.offset || 0) + options.limit - 1
      );
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error listing recommendations:', error);
      throw error;
    }

    return (data || []) as QueryRecommendation[];
  }

  /**
   * Expire old recommendations
   */
  async expireOldRecommendations(): Promise<number> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('expire_old_recommendations');

    if (error) {
      console.error('Error expiring recommendations:', error);
      return 0;
    }

    return data || 0;
  }

  /**
   * Get user preferences
   */
  async getUserPreferences(userId: string, orgId: string): Promise<UserRecommendationPreferences | null> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('user_recommendation_preferences')
      .select('*')
      .eq('user_id', userId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No preferences found, return default
        return null;
      }
      console.error('Error fetching preferences:', error);
      return null;
    }

    return data as UserRecommendationPreferences;
  }

  /**
   * Update user preferences
   */
  async updateUserPreferences(
    userId: string,
    orgId: string,
    preferences: Partial<UserRecommendationPreferences>
  ): Promise<UserRecommendationPreferences> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('user_recommendation_preferences')
      .upsert({
        user_id: userId,
        org_id: orgId,
        ...preferences,
      })
      .select()
      .single();

    if (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }

    return data as UserRecommendationPreferences;
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let queryRecommendationService: QueryRecommendationService | null = null;

export function getQueryRecommendationService(): QueryRecommendationService {
  if (!queryRecommendationService) {
    queryRecommendationService = new QueryRecommendationService();
  }
  return queryRecommendationService;
}
