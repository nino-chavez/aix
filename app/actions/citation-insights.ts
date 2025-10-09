/**
 * Citation Insights Server Actions
 * Public API for AI-powered insights and recommendations
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { CitationInsightsEngine } from '@/lib/services/citation-insights-engine';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type {
  PatternAnalysis,
  CitationInsight,
  Recommendation,
  TrendPattern,
  InsightType,
  InsightSeverity,
} from '@/lib/services/citation-insights-engine';

// ============================================================================
// Types
// ============================================================================

export type {
  PatternAnalysis,
  CitationInsight,
  Recommendation,
  TrendPattern,
  InsightType,
  InsightSeverity,
};

// ============================================================================
// Insights Actions
// ============================================================================

/**
 * Analyze citation patterns
 */
export async function analyzePatterns(params: {
  queryId: string;
  provider: LLMProvider;
  lookbackDays?: number;
}): Promise<{ success: boolean; analysis?: PatternAnalysis; error?: string }> {
  try {
    await getUserOrgContext();
    const engine = new CitationInsightsEngine();
    return await engine.analyzePatterns(params);
  } catch (error) {
    console.error('Analyze patterns error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to analyze patterns',
    };
  }
}

/**
 * Generate automated insights
 */
export async function generateInsights(params: {
  queryId: string;
  provider: LLMProvider;
}): Promise<{ success: boolean; insights?: CitationInsight[]; error?: string }> {
  try {
    await getUserOrgContext();
    const engine = new CitationInsightsEngine();
    return await engine.generateInsights(params);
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
export async function getRecommendations(params: {
  insights: CitationInsight[];
}): Promise<{ success: boolean; recommendations?: Recommendation[]; error?: string }> {
  try {
    await getUserOrgContext();
    const engine = new CitationInsightsEngine();
    return await engine.getRecommendations(params);
  } catch (error) {
    console.error('Get recommendations error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get recommendations',
    };
  }
}
