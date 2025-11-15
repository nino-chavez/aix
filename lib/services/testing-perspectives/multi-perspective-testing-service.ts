/**
 * Multi-Perspective Testing Service
 * Phase 3: Tests queries across different AI search behavior personas
 *
 * Enables segmented visibility analysis by testing how different user types
 * would experience AI search results for a given query.
 */

import {
  TestingPerspective,
  type PerspectiveTestResult,
  type MultiPerspectiveResult,
  type BatchMultiPerspectiveResult,
  type SegmentAnalysis,
} from '@/types/testing-perspective';
import { PERSPECTIVE_CONFIGS } from './perspective-configs';
import { CitationPredictionService } from '@/lib/services/citation-prediction-service';
import type { LLMProvider } from '@/lib/api/llm-client-base';

export class MultiPerspectiveTestingService {
  private citationService: CitationPredictionService;

  constructor() {
    this.citationService = new CitationPredictionService();
  }

  /**
   * Execute query across multiple testing perspectives
   * Returns segmented visibility metrics
   *
   * @param query - Search query to test
   * @param perspectives - Which perspectives to test (defaults to all 5)
   * @param organizationId - Organization ID for API keys
   * @param organizationDomain - Target domain to check for citations
   * @param provider - Optional: specific LLM provider to use
   */
  async executeMultiPerspective(params: {
    query: string;
    perspectives?: TestingPerspective[];
    organizationId: string;
    organizationDomain: string;
    provider?: LLMProvider;
  }): Promise<MultiPerspectiveResult> {
    const {
      query,
      perspectives = Object.values(TestingPerspective) as TestingPerspective[],
      organizationId,
      organizationDomain,
      provider = 'gemini', // Default to Gemini for native grounding
    } = params;

    console.log(`[Multi-Perspective] Testing query across ${perspectives.length} perspectives`);

    // Execute query for each perspective in parallel
    const perspectiveResults = await Promise.all(
      perspectives.map(async (perspective) => {
        return await this.testSinglePerspective({
          query,
          perspective,
          organizationId,
          organizationDomain,
          provider,
        });
      })
    );

    // Analyze segmentation
    const segmentAnalysis = this.analyzeSegmentation(perspectiveResults, organizationDomain);

    const totalCost = perspectiveResults.reduce((sum, r) => sum + r.cost, 0);

    console.log(
      `[Multi-Perspective] Complete - Visibility: ${segmentAnalysis.visibilityRate.toFixed(1)}%, Cost: $${totalCost.toFixed(4)}`
    );

    return {
      query,
      organizationDomain,
      perspectiveResults,
      segmentAnalysis,
      totalCost,
      executedAt: new Date(),
    };
  }

  /**
   * Test query from a single perspective
   * @private
   */
  private async testSinglePerspective(params: {
    query: string;
    perspective: TestingPerspective;
    organizationId: string;
    organizationDomain: string;
    provider: LLMProvider;
  }): Promise<PerspectiveTestResult> {
    const { query, perspective, organizationId, organizationDomain, provider } = params;

    const config = PERSPECTIVE_CONFIGS[perspective];
    const startTime = Date.now();

    try {
      // Use citation prediction service with perspective-specific system prompt
      // Note: We'd need to extend the citation prediction service to support system prompts
      // For now, we'll use standard prediction and note this limitation
      const prediction = await this.citationService.predictQueryCitations({
        query,
        organizationDomain,
        organizationId,
        providers: [provider],
        perspective: config.name,
      });

      const latencyMs = Date.now() - startTime;

      return {
        perspective,
        config,
        willCite: prediction.willCiteBrand,
        citationPredictions: prediction.predictedCitations || [],
        confidence: prediction.confidence,
        cost: prediction.cost,
        latencyMs,
      };
    } catch (error) {
      console.error(`[Multi-Perspective] Error testing ${perspective}:`, error);

      // Return failed result
      return {
        perspective,
        config,
        willCite: false,
        citationPredictions: [],
        confidence: 0,
        cost: 0,
        latencyMs: Date.now() - startTime,
      };
    }
  }

  /**
   * Analyze segmentation patterns across perspectives
   * @private
   */
  private analyzeSegmentation(
    results: PerspectiveTestResult[],
    _organizationDomain: string
  ): SegmentAnalysis {
    // Calculate visibility by segment
    const visibleIn = results.filter((r) => r.willCite).map((r) => r.perspective);
    const invisibleIn = results.filter((r) => !r.willCite).map((r) => r.perspective);

    const visibilityRate = (visibleIn.length / results.length) * 100;

    // Calculate visibility percentage for each segment
    const segmentVisibility: Record<TestingPerspective, number> = {} as Record<
      TestingPerspective,
      number
    >;
    for (const result of results) {
      segmentVisibility[result.perspective] = result.willCite ? 100 : 0;
    }

    // Generate insights based on visibility patterns
    const insights = this.generateInsights(visibleIn, invisibleIn);

    // Generate recommendations
    const recommendations = this.generateRecommendations(results, invisibleIn);

    return {
      visibilityRate,
      visibleIn,
      invisibleIn,
      segmentVisibility,
      insights,
      recommendations,
    };
  }

  /**
   * Generate actionable insights based on visibility patterns
   * @private
   */
  private generateInsights(
    visibleIn: TestingPerspective[],
    invisibleIn: TestingPerspective[]
  ): string[] {
    const insights: string[] = [];

    // Pattern 1: Strong commercial, weak technical
    if (
      visibleIn.includes(TestingPerspective.COMMERCIAL) &&
      invisibleIn.includes(TestingPerspective.TECHNICAL)
    ) {
      insights.push(
        '✅ Strong commercial visibility but weak technical presence. Consider creating technical documentation, API references, and developer resources.'
      );
    }

    // Pattern 2: Strong technical, weak commercial
    if (
      visibleIn.includes(TestingPerspective.TECHNICAL) &&
      invisibleIn.includes(TestingPerspective.COMMERCIAL)
    ) {
      insights.push(
        '✅ Strong technical visibility but weak commercial presence. Add pricing pages, customer testimonials, and case studies to capture buying-intent searches.'
      );
    }

    // Pattern 3: Weak educational
    if (invisibleIn.includes(TestingPerspective.EDUCATIONAL)) {
      insights.push(
        '⚠️ Weak educational visibility. Create tutorials, how-to guides, and beginner-friendly content to reach learners and skill builders.'
      );
    }

    // Pattern 4: Weak competitive
    if (invisibleIn.includes(TestingPerspective.COMPETITIVE)) {
      insights.push(
        '⚠️ Low competitive visibility. Ensure your brand appears in comparison articles, market reports, and "alternatives to X" content.'
      );
    }

    // Pattern 5: Excellent coverage
    if (visibleIn.length === 5) {
      insights.push(
        '🎯 Excellent visibility across all perspectives! Your content strategy is well-balanced and reaches diverse audiences.'
      );
    }

    // Pattern 6: Poor coverage
    if (visibleIn.length <= 1) {
      insights.push(
        '🚨 Critical visibility gap across most perspectives. Immediate content strategy overhaul recommended to improve discoverability.'
      );
    }

    return insights;
  }

  /**
   * Generate prioritized recommendations
   * @private
   */
  private generateRecommendations(
    _results: PerspectiveTestResult[],
    invisibleIn: TestingPerspective[]
  ): Array<{
    perspective: TestingPerspective;
    priority: 'high' | 'medium' | 'low';
    action: string;
    reasoning: string;
  }> {
    const recommendations: Array<{
      perspective: TestingPerspective;
      priority: 'high' | 'medium' | 'low';
      action: string;
      reasoning: string;
    }> = [];

    // Generate recommendations for invisible perspectives
    for (const perspective of invisibleIn) {
      const config = PERSPECTIVE_CONFIGS[perspective];

      // Determine priority based on perspective
      let priority: 'high' | 'medium' | 'low' = 'medium';
      if (
        perspective === TestingPerspective.COMMERCIAL ||
        perspective === TestingPerspective.STANDARD
      ) {
        priority = 'high'; // Commercial and standard are highest priority
      } else if (perspective === TestingPerspective.COMPETITIVE) {
        priority = 'low'; // Competitive is lower priority
      }

      // Generate action based on perspective
      const actions: Record<TestingPerspective, string> = {
        [TestingPerspective.STANDARD]:
          'Create authoritative, well-structured content that answers common questions. Focus on SEO best practices and diverse content types (articles, guides, FAQs).',
        [TestingPerspective.COMMERCIAL]:
          'Add dedicated product/service pages, pricing information, customer testimonials, case studies, and G2/Capterra review profiles.',
        [TestingPerspective.TECHNICAL]:
          'Publish technical documentation, API references, code examples on GitHub, Stack Overflow presence, and engineering blog posts.',
        [TestingPerspective.EDUCATIONAL]:
          'Create step-by-step tutorials, how-to guides, video courses, and beginner-friendly explanations of key concepts.',
        [TestingPerspective.COMPETITIVE]:
          'Ensure presence in comparison articles, industry analyst reports, and third-party review aggregators. Create "vs" content.',
      };

      recommendations.push({
        perspective,
        priority,
        action: actions[perspective],
        reasoning: `Target audience (${config.targetAudience}) not seeing your brand in ${config.name} searches.`,
      });
    }

    // Sort by priority (high > medium > low)
    recommendations.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });

    return recommendations;
  }

  /**
   * Test multiple queries across all perspectives
   * Provides aggregate insights for content strategy
   */
  async executeBatchMultiPerspective(params: {
    queries: string[];
    perspectives?: TestingPerspective[];
    organizationId: string;
    organizationDomain: string;
    provider?: LLMProvider;
  }): Promise<BatchMultiPerspectiveResult> {
    const { queries, organizationId: _organizationId, organizationDomain } = params;

    console.log(
      `[Batch Multi-Perspective] Testing ${queries.length} queries across perspectives`
    );

    // Test each query
    const queryResults = await Promise.all(
      queries.map(async (query) => {
        return await this.executeMultiPerspective({
          ...params,
          query,
        });
      })
    );

    // Calculate aggregate statistics
    const aggregate = this.calculateBatchAggregate(queryResults);

    return {
      queries,
      organizationDomain,
      queryResults,
      aggregate,
    };
  }

  /**
   * Calculate aggregate statistics for batch results
   * @private
   */
  private calculateBatchAggregate(results: MultiPerspectiveResult[]): {
    averageVisibilityRate: number;
    perspectiveVisibility: Record<TestingPerspective, number>;
    strongestPerspectives: TestingPerspective[];
    weakestPerspectives: TestingPerspective[];
    totalCost: number;
    insights: string[];
    recommendations: Array<{
      perspective: TestingPerspective;
      priority: 'high' | 'medium' | 'low';
      action: string;
      impact: string;
    }>;
  } {
    // Calculate average visibility rate
    const averageVisibilityRate =
      results.reduce((sum, r) => sum + r.segmentAnalysis.visibilityRate, 0) / results.length;

    // Calculate average visibility per perspective
    const perspectiveVisibility: Record<TestingPerspective, number> = {} as Record<
      TestingPerspective,
      number
    >;
    const perspectives = Object.values(TestingPerspective) as TestingPerspective[];

    for (const perspective of perspectives) {
      const visibilityScores = results.map((r) => r.segmentAnalysis.segmentVisibility[perspective]);
      perspectiveVisibility[perspective] =
        visibilityScores.reduce((sum, v) => sum + v, 0) / visibilityScores.length;
    }

    // Identify strongest and weakest perspectives
    const sorted = Object.entries(perspectiveVisibility).sort(([, a], [, b]) => b - a);
    const strongestPerspectives = sorted
      .filter(([, v]) => v >= 70)
      .map(([p]) => p as TestingPerspective);
    const weakestPerspectives = sorted
      .filter(([, v]) => v < 50)
      .map(([p]) => p as TestingPerspective);

    // Calculate total cost
    const totalCost = results.reduce((sum, r) => sum + r.totalCost, 0);

    // Generate batch-level insights
    const insights = this.generateBatchInsights(perspectiveVisibility, averageVisibilityRate);

    // Generate batch-level recommendations
    const recommendations = this.generateBatchRecommendations(
      perspectiveVisibility,
      weakestPerspectives
    );

    return {
      averageVisibilityRate,
      perspectiveVisibility,
      strongestPerspectives,
      weakestPerspectives,
      totalCost,
      insights,
      recommendations,
    };
  }

  /**
   * Generate batch-level insights
   * @private
   */
  private generateBatchInsights(
    perspectiveVisibility: Record<TestingPerspective, number>,
    averageVisibilityRate: number
  ): string[] {
    const insights: string[] = [];

    // Overall visibility insight
    if (averageVisibilityRate >= 80) {
      insights.push(
        `🎯 Excellent overall visibility (${averageVisibilityRate.toFixed(1)}%) - strong presence across most perspectives.`
      );
    } else if (averageVisibilityRate >= 60) {
      insights.push(
        `✅ Good overall visibility (${averageVisibilityRate.toFixed(1)}%) - opportunity to strengthen weak segments.`
      );
    } else if (averageVisibilityRate >= 40) {
      insights.push(
        `⚠️ Moderate visibility (${averageVisibilityRate.toFixed(1)}%) - significant content gaps across multiple perspectives.`
      );
    } else {
      insights.push(
        `🚨 Critical visibility gap (${averageVisibilityRate.toFixed(1)}%) - urgent content strategy intervention needed.`
      );
    }

    // Perspective-specific insights
    const commercial = perspectiveVisibility[TestingPerspective.COMMERCIAL];
    const technical = perspectiveVisibility[TestingPerspective.TECHNICAL];

    if (commercial >= 70 && technical < 50) {
      insights.push(
        '📊 Strong commercial positioning but weak technical resources - developers may not discover your brand.'
      );
    }

    if (technical >= 70 && commercial < 50) {
      insights.push(
        '💻 Strong technical resources but weak commercial presence - may struggle to convert buying-intent searches.'
      );
    }

    return insights;
  }

  /**
   * Generate batch-level recommendations
   * @private
   */
  private generateBatchRecommendations(
    perspectiveVisibility: Record<TestingPerspective, number>,
    weakestPerspectives: TestingPerspective[]
  ): Array<{
    perspective: TestingPerspective;
    priority: 'high' | 'medium' | 'low';
    action: string;
    impact: string;
  }> {
    const recommendations: Array<{
      perspective: TestingPerspective;
      priority: 'high' | 'medium' | 'low';
      action: string;
      impact: string;
    }> = [];

    for (const perspective of weakestPerspectives) {
      const visibility = perspectiveVisibility[perspective];
      const config = PERSPECTIVE_CONFIGS[perspective];

      let priority: 'high' | 'medium' | 'low' = 'medium';
      if (perspective === TestingPerspective.COMMERCIAL) priority = 'high';
      if (perspective === TestingPerspective.STANDARD) priority = 'high';

      const actions: Record<TestingPerspective, string> = {
        [TestingPerspective.STANDARD]:
          'Focus on SEO-optimized content answering common questions',
        [TestingPerspective.COMMERCIAL]: 'Add pricing, testimonials, and review profiles',
        [TestingPerspective.TECHNICAL]: 'Create docs, code examples, GitHub presence',
        [TestingPerspective.EDUCATIONAL]: 'Publish tutorials and how-to guides',
        [TestingPerspective.COMPETITIVE]: 'Ensure presence in comparison content',
      };

      recommendations.push({
        perspective,
        priority,
        action: actions[perspective],
        impact: `Could improve visibility from ${visibility.toFixed(0)}% to 70%+ in ${config.name} searches`,
      });
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }
}
