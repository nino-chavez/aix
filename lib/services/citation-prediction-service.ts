/**
 * Citation Prediction Service
 * Phase 1: Pre-Validation Testing Before Multi-LLM Execution
 *
 * Provides fast, cost-effective citation prediction using grounded search.
 * Helps determine if a query is worth executing across all providers.
 */

import type { LLMProvider } from '@/lib/api/llm-client-base';
import type {
  CitationPredictionInput,
  CitationPredictionResult,
  BatchCitationPredictionResult,
  GroundedSearchConfig,
} from '@/types/grounded-search';
import { GroundedSearchFactory } from '@/lib/api/grounded-search/grounded-search-factory';
import { createClient } from '@/lib/supabase/server';

/**
 * Citation Prediction Service
 *
 * Pre-validates queries to predict citation likelihood before expensive multi-provider execution.
 */
export class CitationPredictionService {
  /**
   * Predict if query will generate brand citations
   *
   * Uses cheapest, fastest provider (default: Gemini Flash) for prediction.
   *
   * @param params - Prediction parameters
   * @returns Prediction result with recommendations
   */
  async predictQueryCitations(
    params: CitationPredictionInput
  ): Promise<CitationPredictionResult> {
    const { query, organizationDomain, organizationId, providers, perspective } = params;

    // Get available providers for organization
    const availableProviders =
      providers || (await this.getOrganizationProviders(organizationId));

    if (availableProviders.length === 0) {
      throw new Error('No LLM providers configured for this organization');
    }

    // Select optimal provider for prediction (prioritize cost)
    const selectedProvider = GroundedSearchFactory.selectOptimalProvider(availableProviders, {
      maxBudgetPerPrediction: 0.001, // $0.001 max per prediction
      minConfidence: 60, // 60% minimum confidence
    });

    // Create grounded search client
    const client = await GroundedSearchFactory.createClient(selectedProvider, {
      orgId: organizationId,
    });

    // Execute prediction
    const result = await client.predictCitations(query, organizationDomain, {
      systemPrompt: perspective, // Optional perspective for multi-perspective testing
    });

    // Generate recommendation
    const recommendation = this.generateRecommendation(result.willCite, result.confidence);

    // Log prediction for analytics
    await this.logPrediction({
      organizationId,
      query,
      provider: selectedProvider,
      willCite: result.willCite,
      confidence: result.confidence,
      cost: result.cost,
      method: result.method,
    });

    return {
      query,
      willCiteBrand: result.willCite,
      predictedCitations: result.citationPredictions,
      confidence: result.confidence,
      provider: selectedProvider,
      method: result.method,
      cost: result.cost,
      recommendation,
      timestamp: new Date(),
    };
  }

  /**
   * Predict citations for batch of queries
   *
   * @param params - Batch prediction parameters
   * @returns Aggregated results
   */
  async predictBatchCitations(params: {
    queries: string[];
    organizationDomain: string;
    organizationId: string;
    providers?: LLMProvider[];
  }): Promise<BatchCitationPredictionResult> {
    const { queries, organizationDomain, organizationId, providers } = params;

    // Predict each query
    const results = await Promise.all(
      queries.map((query) =>
        this.predictQueryCitations({
          query,
          organizationDomain,
          organizationId,
          providers,
        })
      )
    );

    // Calculate aggregate metrics
    const successfulPredictions = results.filter((r) => r.confidence >= 60).length;
    const averageConfidence = Math.round(
      results.reduce((sum, r) => sum + r.confidence, 0) / results.length
    );
    const totalCost = results.reduce((sum, r) => sum + r.cost, 0);
    const expectedCitations = results.filter((r) => r.willCiteBrand).length;
    const expectedCitationRate = (expectedCitations / results.length) * 100;

    // Generate aggregate recommendation
    const recommendation = this.generateBatchRecommendation(
      expectedCitationRate,
      averageConfidence,
      results.length
    );

    return {
      queries,
      results,
      aggregate: {
        totalQueries: queries.length,
        successfulPredictions,
        averageConfidence,
        totalCost,
        expectedCitationRate,
        recommendation,
      },
      executedAt: new Date(),
    };
  }

  /**
   * Compare predictions across multiple providers
   *
   * Useful for validation and confidence boosting.
   *
   * @param params - Prediction parameters
   * @returns Results from each provider
   */
  async compareProviderPredictions(params: {
    query: string;
    organizationDomain: string;
    organizationId: string;
    providers: LLMProvider[];
  }): Promise<Map<LLMProvider, CitationPredictionResult>> {
    const { query, organizationDomain, organizationId, providers } = params;

    const results = new Map<LLMProvider, CitationPredictionResult>();

    await Promise.all(
      providers.map(async (provider) => {
        try {
          const result = await this.predictQueryCitations({
            query,
            organizationDomain,
            organizationId,
            providers: [provider], // Force specific provider
          });
          results.set(provider, result);
        } catch (error) {
          console.error(`Failed to predict with ${provider}:`, error);
        }
      })
    );

    return results;
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Generate recommendation based on prediction
   */
  private generateRecommendation(willCite: boolean, confidence: number): string {
    if (willCite && confidence >= 80) {
      return 'HIGH QUALITY: Query likely to generate brand citations. Recommended for execution.';
    }

    if (willCite && confidence >= 60) {
      return 'MEDIUM QUALITY: Query may generate brand citations. Consider refining for better results.';
    }

    if (!willCite && confidence >= 70) {
      return 'LOW QUALITY: Query unlikely to generate brand citations (high confidence). Recommend regeneration with different intent or keywords.';
    }

    return 'UNCERTAIN: Prediction confidence is low. Consider testing with actual execution or refining query.';
  }

  /**
   * Generate batch recommendation
   */
  private generateBatchRecommendation(
    expectedCitationRate: number,
    averageConfidence: number,
    totalQueries: number
  ): string {
    if (expectedCitationRate >= 70 && averageConfidence >= 75) {
      return `EXCELLENT: ${expectedCitationRate.toFixed(0)}% of queries expected to generate citations. Batch is optimized for execution.`;
    }

    if (expectedCitationRate >= 50 && averageConfidence >= 65) {
      return `GOOD: ${expectedCitationRate.toFixed(0)}% of queries expected to generate citations. Consider refining low-performing queries.`;
    }

    if (expectedCitationRate >= 30) {
      return `NEEDS IMPROVEMENT: Only ${expectedCitationRate.toFixed(0)}% of queries expected to generate citations. Recommend regenerating low-quality queries before execution.`;
    }

    return `POOR: Only ${expectedCitationRate.toFixed(0)}% of queries expected to generate citations. Batch requires significant improvement before execution to avoid wasting budget.`;
  }

  /**
   * Get available LLM providers for organization
   */
  private async getOrganizationProviders(organizationId: string): Promise<LLMProvider[]> {
    const supabase = await createClient();

    // Get organization settings
    const { data: org, error } = await supabase
      .from('organizations')
      .select('settings')
      .eq('id', organizationId)
      .single();

    if (error || !org) {
      // Default providers if no org-specific configuration
      return ['gemini', 'perplexity', 'claude', 'gpt4'];
    }

    const settings = org.settings as { enabledProviders?: LLMProvider[] } | null;

    return settings?.enabledProviders || ['gemini', 'perplexity', 'claude', 'gpt4'];
  }

  /**
   * Log prediction for analytics
   */
  private async logPrediction(params: {
    organizationId: string;
    query: string;
    provider: LLMProvider;
    willCite: boolean;
    confidence: number;
    cost: number;
    method: string;
  }): Promise<void> {
    try {
      const supabase = await createClient();

      await supabase.from('citation_predictions').insert({
        organization_id: params.organizationId,
        query_text: params.query,
        provider: params.provider,
        will_cite: params.willCite,
        confidence: params.confidence,
        cost: params.cost,
        method: params.method,
        predicted_at: new Date().toISOString(),
      });
    } catch (error) {
      // Non-critical: log but don't throw
      console.error('Failed to log citation prediction:', error);
    }
  }
}
