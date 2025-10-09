/**
 * Citation Insights Engine
 * AI-powered pattern recognition, trend analysis, and automated insight generation
 */

import { getServerSupabase } from '@/lib/supabase/server-client';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Types
// ============================================================================

export enum TrendPattern {
  STRONG_UPWARD = 'strong_upward',
  WEAK_UPWARD = 'weak_upward',
  STABLE = 'stable',
  WEAK_DOWNWARD = 'weak_downward',
  STRONG_DOWNWARD = 'strong_downward',
  VOLATILE = 'volatile',
}

export enum InsightType {
  OPPORTUNITY = 'opportunity',
  THREAT = 'threat',
  OPTIMIZATION = 'optimization',
  ALERT = 'alert',
  TREND = 'trend',
}

export type InsightSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface CitationInsight {
  id: string;
  type: InsightType;
  severity: InsightSeverity;
  title: string;
  description: string;
  evidence: string[];
  recommendations: string[];
  confidence: number; // 0-100
  priority: number; // 0-100
  queryId: string;
  provider: LLMProvider;
  createdAt: Date;
}

export interface PatternAnalysis {
  trend: TrendPattern;
  trendStrength: number; // 0-100
  volatility: number; // 0-100
  consistency: number; // 0-100
  dataPoints: number;
  confidence: number; // 0-100
}

export interface Anomaly {
  type: 'spike' | 'drop' | 'volatility' | 'displacement';
  severity: InsightSeverity;
  description: string;
  value: number;
  expectedValue: number;
  deviation: number; // Standard deviations from mean
  timestamp: Date;
}

export interface TrendPrediction {
  pattern: TrendPattern;
  predictedDirection: 'up' | 'down' | 'stable';
  confidence: number; // 0-100
  expectedChange: number; // Predicted change (e.g., +3 positions)
  forecastPeriod: number; // Days ahead
}

export interface Recommendation {
  action: string;
  category: 'content' | 'seo' | 'competition' | 'positioning' | 'monitoring';
  description: string;
  impact: number; // 0-10
  effort: number; // 1-10
  urgency: number; // 0-10
  priority: number; // Calculated: (impact × confidence × urgency) / effort
  confidence: number; // 0-100
}

// ============================================================================
// Citation Insights Engine
// ============================================================================

export class CitationInsightsEngine {
  /**
   * Analyze citation patterns
   */
  async analyzePatterns(params: {
    queryId: string;
    provider: LLMProvider;
    lookbackDays?: number;
  }): Promise<{ success: boolean; analysis?: PatternAnalysis; error?: string }> {
    try {
      const lookbackDays = params.lookbackDays || 30;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - lookbackDays);

      const supabase = getServerSupabase();

      // Get citation changes over time
      const { data, error } = await supabase
        .from('citation_changes')
        .select('*')
        .eq('query_id', params.queryId)
        .eq('provider', params.provider)
        .gte('detected_at', startDate.toISOString())
        .order('detected_at', { ascending: true });

      if (error) {
        throw new Error(`Failed to fetch citation changes: ${error.message}`);
      }

      if (!data || data.length === 0) {
        // Not enough data
        return {
          success: true,
          analysis: {
            trend: TrendPattern.STABLE,
            trendStrength: 0,
            volatility: 0,
            consistency: 0,
            dataPoints: 0,
            confidence: 0,
          },
        };
      }

      // Extract position changes over time
      const positionData = data
        .filter((c) => c.new_position !== null)
        .map((c) => ({
          date: new Date(c.detected_at),
          position: c.new_position,
        }));

      // Calculate trend
      const trend = this.calculateTrend(positionData);

      // Calculate volatility (from volatility table if available)
      const volatilityResult = await supabase
        .from('citation_volatility')
        .select('volatility_score')
        .eq('query_id', params.queryId)
        .eq('provider', params.provider)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const volatility = volatilityResult.data?.volatility_score || 0;

      // Calculate consistency (inverse of volatility)
      const consistency = Math.max(0, 100 - volatility);

      // Calculate confidence
      const confidence = this.calculateConfidence({
        dataPoints: data.length,
        r2: trend.r2,
        recency: 0, // Current data
      });

      const analysis: PatternAnalysis = {
        trend: trend.pattern,
        trendStrength: Math.abs(trend.slope) * 10, // Normalize slope to 0-100
        volatility: parseFloat(volatility),
        consistency,
        dataPoints: data.length,
        confidence,
      };

      return {
        success: true,
        analysis,
      };
    } catch (error) {
      console.error('Analyze patterns error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to analyze patterns',
      };
    }
  }

  /**
   * Generate insights from citation data
   */
  async generateInsights(params: {
    queryId: string;
    provider: LLMProvider;
  }): Promise<{ success: boolean; insights?: CitationInsight[]; error?: string }> {
    try {
      const insights: CitationInsight[] = [];

      // Get pattern analysis
      const analysisResult = await this.analyzePatterns(params);
      if (!analysisResult.success || !analysisResult.analysis) {
        return { success: true, insights: [] };
      }

      const analysis = analysisResult.analysis;

      // Generate trend insights
      if (analysis.trend === TrendPattern.STRONG_DOWNWARD) {
        insights.push({
          id: `insight-${Date.now()}-1`,
          type: InsightType.THREAT,
          severity: 'high',
          title: 'Declining Citation Performance Detected',
          description: `Citations are showing a strong downward trend over the past ${analysis.dataPoints} data points. Immediate action recommended.`,
          evidence: [
            `Trend pattern: ${analysis.trend}`,
            `Trend strength: ${analysis.trendStrength.toFixed(1)}`,
            `Confidence: ${analysis.confidence.toFixed(0)}%`,
          ],
          recommendations: [
            'Review and update content to improve relevance',
            'Analyze competitor content that gained citations',
            'Check for technical SEO issues',
            'Consider content refresh or republishing',
          ],
          confidence: analysis.confidence,
          priority: 90,
          queryId: params.queryId,
          provider: params.provider,
          createdAt: new Date(),
        });
      }

      if (analysis.trend === TrendPattern.STRONG_UPWARD) {
        insights.push({
          id: `insight-${Date.now()}-2`,
          type: InsightType.OPPORTUNITY,
          severity: 'medium',
          title: 'Strong Upward Citation Trend',
          description: `Citations are improving consistently. Continue current strategy and consider scaling.`,
          evidence: [
            `Trend pattern: ${analysis.trend}`,
            `Trend strength: ${analysis.trendStrength.toFixed(1)}`,
            `Confidence: ${analysis.confidence.toFixed(0)}%`,
          ],
          recommendations: [
            'Document what changed to replicate success',
            'Scale content production in this topic area',
            'Monitor competitors to maintain advantage',
            'Build on this momentum with related content',
          ],
          confidence: analysis.confidence,
          priority: 70,
          queryId: params.queryId,
          provider: params.provider,
          createdAt: new Date(),
        });
      }

      // Generate volatility insights
      if (analysis.volatility > 60) {
        insights.push({
          id: `insight-${Date.now()}-3`,
          type: InsightType.ALERT,
          severity: analysis.volatility > 80 ? 'high' : 'medium',
          title: 'High Citation Volatility Detected',
          description: `Citation rankings are highly volatile (score: ${analysis.volatility.toFixed(0)}). This indicates unstable positioning.`,
          evidence: [
            `Volatility score: ${analysis.volatility.toFixed(0)}`,
            `Consistency score: ${analysis.consistency.toFixed(0)}`,
            `Data points analyzed: ${analysis.dataPoints}`,
          ],
          recommendations: [
            'Increase monitoring frequency to catch changes early',
            'Stabilize content quality and freshness',
            'Review and strengthen backlink profile',
            'Analyze competitor behavior patterns',
          ],
          confidence: 85,
          priority: 75,
          queryId: params.queryId,
          provider: params.provider,
          createdAt: new Date(),
        });
      }

      // Get recent significant changes
      const supabase = getServerSupabase();
      const { data: recentChanges } = await supabase
        .from('citation_changes')
        .select('*')
        .eq('query_id', params.queryId)
        .eq('provider', params.provider)
        .in('severity', ['critical', 'significant'])
        .gte('detected_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
        .limit(5);

      if (recentChanges && recentChanges.length > 0) {
        const lostCitations = recentChanges.filter((c) => c.change_type === 'lost');
        const gainedCitations = recentChanges.filter((c) => c.change_type === 'gained');

        if (lostCitations.length >= 2) {
          insights.push({
            id: `insight-${Date.now()}-4`,
            type: InsightType.THREAT,
            severity: lostCitations.some((c) => c.severity === 'critical') ? 'critical' : 'high',
            title: 'Multiple Citation Losses Detected',
            description: `Lost ${lostCitations.length} citations in the past week, including ${lostCitations.filter((c) => c.severity === 'critical').length} critical losses.`,
            evidence: lostCitations.slice(0, 3).map((c) => `Lost ${c.domain} (was #${c.old_position})`),
            recommendations: [
              'Investigate content changes or issues',
              'Check for technical problems (404s, slow load)',
              'Analyze competitor content that replaced yours',
              'Review backlink quality and quantity',
            ],
            confidence: 90,
            priority: 95,
            queryId: params.queryId,
            provider: params.provider,
            createdAt: new Date(),
          });
        }

        if (gainedCitations.length >= 2) {
          insights.push({
            id: `insight-${Date.now()}-5`,
            type: InsightType.OPPORTUNITY,
            severity: 'low',
            title: 'New Citations Gained',
            description: `Gained ${gainedCitations.length} new citations in the past week. Positive momentum detected.`,
            evidence: gainedCitations.slice(0, 3).map((c) => `Gained ${c.domain} at #${c.new_position}`),
            recommendations: [
              'Continue current content strategy',
              'Build on this momentum',
              'Monitor for sustained presence',
            ],
            confidence: 80,
            priority: 50,
            queryId: params.queryId,
            provider: params.provider,
            createdAt: new Date(),
          });
        }
      }

      return {
        success: true,
        insights,
      };
    } catch (error) {
      console.error('Generate insights error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate insights',
      };
    }
  }

  /**
   * Get prioritized recommendations
   */
  async getRecommendations(params: {
    insights: CitationInsight[];
  }): Promise<{ success: boolean; recommendations?: Recommendation[]; error?: string }> {
    try {
      const recommendations: Recommendation[] = [];

      params.insights.forEach((insight) => {
        insight.recommendations.forEach((rec) => {
          const recommendation: Recommendation = {
            action: rec,
            category: this.categorizeRecommendation(rec),
            description: rec,
            impact: this.estimateImpact(insight.severity),
            effort: this.estimateEffort(rec),
            urgency: this.estimateUrgency(insight.severity, insight.type),
            priority: 0, // Will be calculated below
            confidence: insight.confidence,
          };

          // Calculate priority: (impact × confidence × urgency) / effort
          recommendation.priority =
            ((recommendation.impact * (recommendation.confidence / 100) * recommendation.urgency) /
              recommendation.effort) *
            10;

          recommendations.push(recommendation);
        });
      });

      // Sort by priority descending
      recommendations.sort((a, b) => b.priority - a.priority);

      return {
        success: true,
        recommendations,
      };
    } catch (error) {
      console.error('Get recommendations error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get recommendations',
      };
    }
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Calculate trend using linear regression
   */
  private calculateTrend(data: { date: Date; position: number }[]): {
    slope: number;
    r2: number;
    pattern: TrendPattern;
  } {
    if (data.length < 2) {
      return { slope: 0, r2: 0, pattern: TrendPattern.STABLE };
    }

    // Convert dates to days since first data point
    const firstDate = data[0].date.getTime();
    const points = data.map((d) => ({
      x: (d.date.getTime() - firstDate) / (1000 * 60 * 60 * 24),
      y: d.position,
    }));

    // Calculate means
    const xMean = points.reduce((sum, p) => sum + p.x, 0) / points.length;
    const yMean = points.reduce((sum, p) => sum + p.y, 0) / points.length;

    // Calculate slope and intercept
    let numerator = 0;
    let denominator = 0;

    points.forEach((p) => {
      numerator += (p.x - xMean) * (p.y - yMean);
      denominator += (p.x - xMean) ** 2;
    });

    const slope = denominator !== 0 ? numerator / denominator : 0;

    // Calculate R²
    const yPredicted = points.map((p) => xMean + slope * (p.x - xMean));
    const ssTotal = points.reduce((sum, p) => sum + (p.y - yMean) ** 2, 0);
    const ssResidual = points.reduce(
      (sum, p, i) => sum + (p.y - yPredicted[i]) ** 2,
      0
    );
    const r2 = ssTotal !== 0 ? 1 - ssResidual / ssTotal : 0;

    // Classify pattern (remember: lower position = better, so negative slope = improvement)
    let pattern: TrendPattern;

    if (Math.abs(slope) < 0.1) {
      pattern = TrendPattern.STABLE;
    } else if (slope < -0.5) {
      pattern = TrendPattern.STRONG_UPWARD; // Position decreasing = getting better
    } else if (slope < 0) {
      pattern = TrendPattern.WEAK_UPWARD;
    } else if (slope > 0.5) {
      pattern = TrendPattern.STRONG_DOWNWARD; // Position increasing = getting worse
    } else {
      pattern = TrendPattern.WEAK_DOWNWARD;
    }

    // Check for volatility
    if (r2 < 0.5) {
      pattern = TrendPattern.VOLATILE;
    }

    return { slope, r2, pattern };
  }

  /**
   * Calculate prediction confidence
   */
  private calculateConfidence(params: {
    dataPoints: number;
    r2: number;
    recency: number;
  }): number {
    const dataConfidence = Math.min(params.dataPoints / 30, 1); // 30+ points = 100%
    const fitConfidence = params.r2; // R² directly represents fit quality
    const recencyConfidence = Math.max(0, 1 - params.recency / 30); // Decay over 30 days

    return dataConfidence * fitConfidence * recencyConfidence * 100;
  }

  /**
   * Categorize recommendation
   */
  private categorizeRecommendation(
    recommendation: string
  ): Recommendation['category'] {
    const lower = recommendation.toLowerCase();

    if (lower.includes('content') || lower.includes('publish') || lower.includes('update')) {
      return 'content';
    }
    if (lower.includes('seo') || lower.includes('technical') || lower.includes('backlink')) {
      return 'seo';
    }
    if (lower.includes('competitor') || lower.includes('monitor')) {
      return 'competition';
    }
    if (lower.includes('position') || lower.includes('strategy')) {
      return 'positioning';
    }
    return 'monitoring';
  }

  /**
   * Estimate impact based on severity
   */
  private estimateImpact(severity: InsightSeverity): number {
    const impacts = {
      low: 3,
      medium: 6,
      high: 8,
      critical: 10,
    };
    return impacts[severity];
  }

  /**
   * Estimate effort for recommendation
   */
  private estimateEffort(recommendation: string): number {
    const lower = recommendation.toLowerCase();

    // High effort
    if (lower.includes('rebuild') || lower.includes('major')) {
      return 8;
    }

    // Medium effort
    if (lower.includes('update') || lower.includes('review') || lower.includes('analyze')) {
      return 5;
    }

    // Low effort
    if (lower.includes('monitor') || lower.includes('check') || lower.includes('document')) {
      return 2;
    }

    return 4; // Default medium-low effort
  }

  /**
   * Estimate urgency based on severity and type
   */
  private estimateUrgency(severity: InsightSeverity, type: InsightType): number {
    if (type === InsightType.ALERT || type === InsightType.THREAT) {
      return severity === 'critical' ? 10 : severity === 'high' ? 8 : 6;
    }

    if (type === InsightType.OPPORTUNITY) {
      return severity === 'high' ? 7 : severity === 'medium' ? 5 : 3;
    }

    return 4; // Default medium urgency
  }
}
