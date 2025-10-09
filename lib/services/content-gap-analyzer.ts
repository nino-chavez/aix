/**
 * Content Gap Analyzer Service
 *
 * Identifies content opportunities based on competitive citation gaps.
 * Analyzes queries where competitors are cited but your domain is not,
 * calculates opportunity scores, and suggests content types to create.
 */

import { createClient } from '@/lib/supabase/server';

// ============================================================================
// Types
// ============================================================================

export interface ContentGap {
  id: string;
  queryText: string;
  queryId: string | null;

  // Your performance
  yourDomain: string | null;
  yourCitations: number;
  yourAvgPosition: number | null;
  yourLastCited: Date | null;

  // Competitor performance
  competitorCitations: number;
  competitorAvgPosition: number | null;
  competitorCount: number;
  topCompetitorDomain: string | null;
  topCompetitorCitations: number | null;

  // Opportunity metrics
  opportunityScore: number;
  difficulty: Difficulty;
  estimatedValue: number | null;

  // Content suggestions
  suggestedContentType: ContentType | null;
  suggestedTopics: string[];
  suggestedKeywords: string[];

  // Metadata
  analyzedAt: Date;
  updatedAt: Date;
}

export enum Difficulty {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

export enum ContentType {
  BLOG_POST = 'blog_post',
  GUIDE = 'guide',
  COMPARISON = 'comparison',
  FAQ = 'faq',
  TUTORIAL = 'tutorial',
  CASE_STUDY = 'case_study',
  WHITEPAPER = 'whitepaper',
}

export interface ContentRecommendation {
  id: string;
  gap: ContentGap;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  actions: RecommendedAction[];
  estimatedEffortHours: number;
  estimatedImpact: string;
}

export interface RecommendedAction {
  action: string;
  estimatedHours: number;
  priority: number;
}

export interface GapAnalysisSummary {
  totalGaps: number;
  avgOpportunityScore: number;
  gapsByDifficulty: Record<Difficulty, number>;
  gapsByContentType: Record<ContentType, number>;
  totalCompetitorCitations: number;
}

export interface AnalyzeGapsParams {
  orgId: string;
  yourDomain: string;
  queryIds?: string[]; // Optional: analyze specific queries
  minCompetitorCitations?: number;
  includeZeroCitations?: boolean;
}

// ============================================================================
// Content Gap Analyzer Service
// ============================================================================

export class ContentGapAnalyzer {
  /**
   * Analyze queries for content gaps
   * Identifies queries where competitors cite but you don't
   */
  async analyzeContentGaps(params: AnalyzeGapsParams): Promise<{
    success: boolean;
    gaps?: ContentGap[];
    summary?: GapAnalysisSummary;
    runId?: string;
    error?: string;
  }> {
    try {
      const supabase = await createClient();
      const startTime = Date.now();

      // Fetch queries to analyze
      const queries = await this.fetchQueriesToAnalyze(params);

      if (queries.length === 0) {
        return {
          success: true,
          gaps: [],
          summary: {
            totalGaps: 0,
            avgOpportunityScore: 0,
            gapsByDifficulty: {} as Record<Difficulty, number>,
            gapsByContentType: {} as Record<ContentType, number>,
            totalCompetitorCitations: 0,
          },
        };
      }

      // Analyze each query for gaps
      const gaps: ContentGap[] = [];

      for (const query of queries) {
        const gap = await this.analyzeQueryForGap({
          queryId: query.id,
          queryText: query.query_text,
          yourDomain: params.yourDomain,
          orgId: params.orgId,
        });

        if (gap) {
          gaps.push(gap);
        }
      }

      // Save gaps to database
      await this.saveGaps(params.orgId, gaps);

      // Generate summary
      const summary = await this.generateSummary(params.orgId);

      // Record analysis run
      const runDuration = Date.now() - startTime;
      const { data: run } = await supabase
        .from('gap_analysis_runs')
        .insert({
          org_id: params.orgId,
          query_count: queries.length,
          analyzed_queries: queries.map((q) => q.id),
          gaps_found: gaps.length,
          gaps_by_difficulty: this.groupByDifficulty(gaps),
          total_opportunity_score: gaps.reduce((sum, g) => sum + g.opportunityScore, 0),
          avg_opportunity_score:
            gaps.length > 0
              ? gaps.reduce((sum, g) => sum + g.opportunityScore, 0) / gaps.length
              : 0,
          top_gaps: gaps.slice(0, 10).map((g) => ({
            query_text: g.queryText,
            opportunity_score: g.opportunityScore,
            difficulty: g.difficulty,
          })),
          run_at: new Date().toISOString(),
          run_duration_ms: runDuration,
          status: 'completed',
        })
        .select()
        .single();

      return {
        success: true,
        gaps,
        summary,
        runId: run?.id,
      };
    } catch (error) {
      console.error('Error analyzing content gaps:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze content gaps',
      };
    }
  }

  /**
   * Analyze a single query for content gap
   */
  private async analyzeQueryForGap(params: {
    queryId: string;
    queryText: string;
    yourDomain: string;
    orgId: string;
  }): Promise<ContentGap | null> {
    const supabase = await createClient();

    // Get all citations for this query across all providers
    const { data: citations } = await supabase
      .from('citations')
      .select(
        `
        *,
        llm_responses!inner(provider)
      `
      )
      .eq('llm_responses.query_id', params.queryId);

    if (!citations || citations.length === 0) {
      return null;
    }

    // Analyze your performance vs competitors
    const yourCitations = citations.filter((c) => c.domain === params.yourDomain);
    const competitorCitations = citations.filter((c) => c.domain !== params.yourDomain);

    // Must have competitor citations to be a gap
    if (competitorCitations.length === 0) {
      return null;
    }

    // Calculate metrics
    const yourMetrics = this.calculateDomainMetrics(yourCitations);
    const competitorMetrics = this.calculateCompetitorMetrics(competitorCitations);

    // Calculate opportunity score
    const opportunityScore = this.calculateOpportunityScore({
      yourCitations: yourMetrics.count,
      competitorCitations: competitorMetrics.totalCitations,
      competitorAvgPosition: competitorMetrics.avgPosition,
      competitorCount: competitorMetrics.uniqueDomains,
    });

    // Determine difficulty
    const difficulty = this.calculateDifficulty({
      competitorAvgPosition: competitorMetrics.avgPosition,
      competitorCount: competitorMetrics.uniqueDomains,
    });

    // Suggest content type
    const suggestedContentType = this.suggestContentType(params.queryText);

    // Extract suggested topics and keywords
    const suggestedTopics = this.extractTopics(params.queryText);
    const suggestedKeywords = this.extractKeywords(params.queryText);

    return {
      id: '', // Will be assigned by database
      queryText: params.queryText,
      queryId: params.queryId,

      yourDomain: params.yourDomain,
      yourCitations: yourMetrics.count,
      yourAvgPosition: yourMetrics.avgPosition,
      yourLastCited: yourMetrics.lastCited,

      competitorCitations: competitorMetrics.totalCitations,
      competitorAvgPosition: competitorMetrics.avgPosition,
      competitorCount: competitorMetrics.uniqueDomains,
      topCompetitorDomain: competitorMetrics.topDomain,
      topCompetitorCitations: competitorMetrics.topDomainCitations,

      opportunityScore,
      difficulty,
      estimatedValue: this.estimateValue(opportunityScore, difficulty),

      suggestedContentType,
      suggestedTopics,
      suggestedKeywords,

      analyzedAt: new Date(),
      updatedAt: new Date(),
    };
  }

  /**
   * Calculate domain-specific metrics
   */
  private calculateDomainMetrics(citations: any[]): {
    count: number;
    avgPosition: number | null;
    lastCited: Date | null;
  } {
    if (citations.length === 0) {
      return { count: 0, avgPosition: null, lastCited: null };
    }

    const positions = citations.filter((c) => c.position != null).map((c) => c.position);
    const avgPosition = positions.length > 0 ? positions.reduce((sum, p) => sum + p, 0) / positions.length : null;

    const dates = citations.map((c) => new Date(c.created_at));
    const lastCited = dates.length > 0 ? new Date(Math.max(...dates.map((d) => d.getTime()))) : null;

    return {
      count: citations.length,
      avgPosition,
      lastCited,
    };
  }

  /**
   * Calculate competitor metrics
   */
  private calculateCompetitorMetrics(citations: any[]): {
    totalCitations: number;
    avgPosition: number | null;
    uniqueDomains: number;
    topDomain: string | null;
    topDomainCitations: number | null;
  } {
    if (citations.length === 0) {
      return {
        totalCitations: 0,
        avgPosition: null,
        uniqueDomains: 0,
        topDomain: null,
        topDomainCitations: null,
      };
    }

    const positions = citations.filter((c) => c.position != null).map((c) => c.position);
    const avgPosition = positions.length > 0 ? positions.reduce((sum, p) => sum + p, 0) / positions.length : null;

    // Count citations by domain
    const domainCounts = new Map<string, number>();
    citations.forEach((c) => {
      domainCounts.set(c.domain, (domainCounts.get(c.domain) || 0) + 1);
    });

    const uniqueDomains = domainCounts.size;

    // Find top competitor
    let topDomain: string | null = null;
    let topDomainCitations = 0;
    domainCounts.forEach((count, domain) => {
      if (count > topDomainCitations) {
        topDomain = domain;
        topDomainCitations = count;
      }
    });

    return {
      totalCitations: citations.length,
      avgPosition,
      uniqueDomains,
      topDomain,
      topDomainCitations,
    };
  }

  /**
   * Calculate opportunity score (0-100)
   * Higher score = bigger opportunity
   */
  private calculateOpportunityScore(params: {
    yourCitations: number;
    competitorCitations: number;
    competitorAvgPosition: number | null;
    competitorCount: number;
  }): number {
    // Competitor strength (higher citations and better position = bigger opportunity)
    let competitorStrength = params.competitorCitations * 2.0;

    if (params.competitorAvgPosition !== null) {
      // Better positions (lower numbers) increase opportunity
      competitorStrength += (5 - params.competitorAvgPosition) * 1.5;
    }

    // Difficulty penalty (more competitors and better positions = harder to win)
    let difficultyPenalty = 0;
    if (params.competitorCount > 5) {
      difficultyPenalty += 10;
    }
    if (params.competitorAvgPosition !== null && params.competitorAvgPosition < 3) {
      difficultyPenalty += 15;
    }

    // Calculate final opportunity
    let opportunity = competitorStrength - difficultyPenalty;

    // Normalize to 0-100 range
    opportunity = Math.max(0, Math.min(100, opportunity));

    return Math.round(opportunity * 100) / 100;
  }

  /**
   * Calculate difficulty level
   */
  private calculateDifficulty(params: {
    competitorAvgPosition: number | null;
    competitorCount: number;
  }): Difficulty {
    const avgPos = params.competitorAvgPosition || 999;

    // High difficulty: Top positions (1-3) AND many competitors (5+)
    if (avgPos <= 3 && params.competitorCount >= 5) {
      return Difficulty.HIGH;
    }

    // Low difficulty: Lower positions (6+) OR few competitors (<3)
    if (avgPos >= 6 || params.competitorCount < 3) {
      return Difficulty.LOW;
    }

    // Medium difficulty: Everything else
    return Difficulty.MEDIUM;
  }

  /**
   * Estimate value on 0-100 scale
   */
  private estimateValue(opportunityScore: number, difficulty: Difficulty): number {
    // Start with opportunity score
    let value = opportunityScore;

    // Adjust based on difficulty
    switch (difficulty) {
      case Difficulty.LOW:
        value *= 1.2; // 20% boost for easy wins
        break;
      case Difficulty.HIGH:
        value *= 0.8; // 20% penalty for hard wins
        break;
      default:
        // Medium stays at base value
        break;
    }

    return Math.round(Math.max(0, Math.min(100, value)));
  }

  /**
   * Suggest content type based on query intent
   */
  private suggestContentType(queryText: string): ContentType {
    const lower = queryText.toLowerCase();

    // Comparison indicators
    if (
      lower.includes('vs') ||
      lower.includes(' or ') ||
      lower.includes('versus') ||
      lower.includes('compare') ||
      lower.includes('difference between')
    ) {
      return ContentType.COMPARISON;
    }

    // Tutorial/How-to indicators
    if (
      lower.startsWith('how to') ||
      lower.includes('tutorial') ||
      lower.includes('step by step') ||
      lower.includes('guide to')
    ) {
      return ContentType.TUTORIAL;
    }

    // FAQ indicators
    if (lower.startsWith('what is') || lower.startsWith('why') || lower.startsWith('when')) {
      return ContentType.FAQ;
    }

    // List/ranking indicators
    if (
      lower.startsWith('best') ||
      lower.startsWith('top') ||
      lower.includes('alternatives') ||
      lower.includes('options')
    ) {
      return ContentType.GUIDE;
    }

    // Default to blog post
    return ContentType.BLOG_POST;
  }

  /**
   * Extract topics from query text
   */
  private extractTopics(queryText: string): string[] {
    // Simple topic extraction (can be enhanced with NLP later)
    const words = queryText.toLowerCase().split(/\s+/);

    // Remove common words
    const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'it', 'this', 'that', 'best', 'top']);
    const topics = words.filter((w) => !stopWords.has(w) && w.length > 3);

    return Array.from(new Set(topics)).slice(0, 5);
  }

  /**
   * Extract keywords from query text
   */
  private extractKeywords(queryText: string): string[] {
    // For now, return the query itself and variations
    return [queryText];
  }

  /**
   * Fetch queries to analyze
   */
  private async fetchQueriesToAnalyze(params: AnalyzeGapsParams): Promise<any[]> {
    const supabase = await createClient();

    let query = supabase
      .from('llm_queries')
      .select('id, query_text')
      .order('created_at', { ascending: false });

    if (params.queryIds && params.queryIds.length > 0) {
      query = query.in('id', params.queryIds);
    }

    const { data } = await query.limit(100); // Limit to prevent excessive analysis

    return data || [];
  }

  /**
   * Save gaps to database
   */
  private async saveGaps(orgId: string, gaps: ContentGap[]): Promise<void> {
    if (gaps.length === 0) return;

    const supabase = await createClient();

    // Upsert gaps (insert or update if exists)
    await supabase.from('citation_gaps').upsert(
      gaps.map((gap) => ({
        org_id: orgId,
        query_text: gap.queryText,
        query_id: gap.queryId,
        your_domain: gap.yourDomain,
        your_citations: gap.yourCitations,
        your_avg_position: gap.yourAvgPosition,
        your_last_cited: gap.yourLastCited?.toISOString(),
        competitor_citations: gap.competitorCitations,
        competitor_avg_position: gap.competitorAvgPosition,
        competitor_count: gap.competitorCount,
        top_competitor_domain: gap.topCompetitorDomain,
        top_competitor_citations: gap.topCompetitorCitations,
        opportunity_score: gap.opportunityScore,
        difficulty: gap.difficulty,
        estimated_value: gap.estimatedValue,
        suggested_content_type: gap.suggestedContentType,
        suggested_topics: gap.suggestedTopics,
        suggested_keywords: gap.suggestedKeywords,
      })),
      {
        onConflict: 'org_id,query_text',
      }
    );
  }

  /**
   * Generate summary statistics
   */
  private async generateSummary(orgId: string): Promise<GapAnalysisSummary> {
    const supabase = await createClient();

    const { data } = await supabase.rpc('get_gap_analysis_summary', {
      p_org_id: orgId,
    });

    if (!data || data.length === 0) {
      return {
        totalGaps: 0,
        avgOpportunityScore: 0,
        gapsByDifficulty: {} as Record<Difficulty, number>,
        gapsByContentType: {} as Record<ContentType, number>,
        totalCompetitorCitations: 0,
      };
    }

    const summary = data[0];

    return {
      totalGaps: summary.total_gaps || 0,
      avgOpportunityScore: summary.avg_opportunity_score || 0,
      gapsByDifficulty: summary.gaps_by_difficulty || {},
      gapsByContentType: summary.gaps_by_content_type || {},
      totalCompetitorCitations: summary.total_competitor_citations || 0,
    };
  }

  /**
   * Group gaps by difficulty
   */
  private groupByDifficulty(gaps: ContentGap[]): Record<Difficulty, number> {
    const groups: Record<Difficulty, number> = {
      [Difficulty.LOW]: 0,
      [Difficulty.MEDIUM]: 0,
      [Difficulty.HIGH]: 0,
    };

    gaps.forEach((gap) => {
      groups[gap.difficulty]++;
    });

    return groups;
  }

  /**
   * Get content gap recommendations
   */
  async getContentGapRecommendations(params: {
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
      const supabase = await createClient();

      // Fetch gaps with filters
      const { data: gapData } = await supabase.rpc('get_content_gaps', {
        p_org_id: params.orgId,
        p_min_opportunity_score: params.minOpportunityScore || 0,
        p_difficulty: params.difficulty || null,
        p_limit: params.limit || 50,
        p_offset: 0,
      });

      if (!gapData) {
        return { success: true, recommendations: [] };
      }

      // Convert to ContentRecommendation format
      const recommendations: ContentRecommendation[] = gapData.map((gap: any) => {
        const contentGap: ContentGap = {
          id: gap.id,
          queryText: gap.query_text,
          queryId: null,
          yourDomain: null,
          yourCitations: gap.your_citations || 0,
          yourAvgPosition: null,
          yourLastCited: null,
          competitorCitations: gap.competitor_citations,
          competitorAvgPosition: null,
          competitorCount: gap.competitor_count,
          topCompetitorDomain: gap.top_competitor_domain,
          topCompetitorCitations: null,
          opportunityScore: gap.opportunity_score,
          difficulty: gap.difficulty,
          estimatedValue: null,
          suggestedContentType: gap.suggested_content_type,
          suggestedTopics: [],
          suggestedKeywords: [],
          analyzedAt: new Date(),
          updatedAt: new Date(),
        };

        return this.buildRecommendation(contentGap);
      });

      return { success: true, recommendations };
    } catch (error) {
      console.error('Error fetching content gap recommendations:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to fetch recommendations',
      };
    }
  }

  /**
   * Build content recommendation from gap
   */
  private buildRecommendation(gap: ContentGap): ContentRecommendation {
    const contentType = gap.suggestedContentType || ContentType.BLOG_POST;
    const title = `Create ${contentType.replace('_', ' ')}: ${gap.queryText}`;

    const priority =
      gap.opportunityScore >= 80
        ? 'urgent'
        : gap.opportunityScore >= 60
        ? 'high'
        : gap.opportunityScore >= 40
        ? 'medium'
        : 'low';

    const actions = this.buildRecommendedActions(gap);

    const estimatedEffortHours = actions.reduce((sum, a) => sum + a.estimatedHours, 0);

    const estimatedImpact = `Targeting ${gap.competitorCitations} competitor citations. ${gap.competitorCount} competitors currently rank for this query.`;

    return {
      id: gap.id,
      gap,
      title,
      description: estimatedImpact,
      priority: priority as any,
      actions,
      estimatedEffortHours,
      estimatedImpact,
    };
  }

  /**
   * Build recommended actions for a gap
   */
  private buildRecommendedActions(gap: ContentGap): RecommendedAction[] {
    const actions: RecommendedAction[] = [];

    // Research competitors
    actions.push({
      action: `Research top ${gap.competitorCount} competitors for "${gap.queryText}"`,
      estimatedHours: 2,
      priority: 1,
    });

    // Create content
    const contentHours =
      gap.suggestedContentType === ContentType.GUIDE || gap.suggestedContentType === ContentType.TUTORIAL
        ? 8
        : gap.suggestedContentType === ContentType.COMPARISON
        ? 6
        : 4;

    actions.push({
      action: `Write comprehensive ${gap.suggestedContentType?.replace('_', ' ')} content`,
      estimatedHours: contentHours,
      priority: 2,
    });

    // Optimize for citations
    actions.push({
      action: 'Optimize content for AI citation (clear structure, authoritative sources)',
      estimatedHours: 2,
      priority: 3,
    });

    // Promote
    if (gap.difficulty !== Difficulty.LOW) {
      actions.push({
        action: 'Promote content to build authority and backlinks',
        estimatedHours: 4,
        priority: 4,
      });
    }

    return actions;
  }
}

// Export singleton instance
export const contentGapAnalyzer = new ContentGapAnalyzer();
