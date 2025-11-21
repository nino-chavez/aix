/**
 * Grounded Search Factory
 * Phase 1: Provider Selection and Client Creation
 *
 * Intelligently selects optimal provider and creates appropriate grounded search client.
 */

import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { ProviderRanking, GroundedSearchConfig } from '@/types/grounded-search';
import { GeminiGroundedClient } from './gemini-grounded-client';
import { PerplexityGroundedClient } from './perplexity-grounded-client';
import { SimulatedGroundedClient } from './simulated-grounded-client';
import type { GroundedSearchClient } from './grounded-search-client';
import { createLLMClient } from '@/lib/api/llm-client-factory';

/**
 * Grounded Search Factory
 *
 * Creates grounded search clients with automatic provider selection and API key resolution.
 */
export class GroundedSearchFactory {
  /**
   * Select optimal provider for grounded search
   *
   * Priority: Cost → Confidence → Latency
   *
   * @param availableProviders - Providers available to organization
   * @param config - Optional configuration
   * @returns Selected provider
   */
  static selectOptimalProvider(
    availableProviders: LLMProvider[],
    config?: GroundedSearchConfig
  ): LLMProvider {
    if (availableProviders.length === 0) {
      throw new Error('No providers available for grounded search');
    }

    // If preferred provider specified and available, use it
    if (config?.preferredProvider && availableProviders.includes(config.preferredProvider)) {
      return config.preferredProvider;
    }

    // Rank providers by suitability
    const rankings = this.rankProviders(availableProviders, config);

    // Return highest-ranked provider
    return rankings[0].provider;
  }

  /**
   * Rank providers by suitability for grounded search
   *
   * @param providers - Available providers
   * @param config - Optional configuration
   * @returns Ranked providers (best first)
   */
  static rankProviders(
    providers: LLMProvider[],
    config?: GroundedSearchConfig
  ): ProviderRanking[] {
    const maxBudget = config?.maxBudgetPerPrediction ?? 0.01; // Default: $0.01 per prediction
    const minConfidence = config?.minConfidence ?? 60; // Default: 60% min confidence

    const rankings: ProviderRanking[] = [];

    for (const provider of providers) {
      const capability = this.getProviderCapability(provider);

      // Calculate estimated cost (based on average query)
      const estimatedCost = this.estimateProviderCost(provider);

      // Filter by budget
      if (estimatedCost > maxBudget) {
        continue;
      }

      // Filter by minimum confidence
      const confidenceScore = this.confidenceToScore(capability.confidence);
      if (confidenceScore < minConfidence) {
        continue;
      }

      // Calculate overall score
      // Formula: (confidence × 0.5) + (cost_efficiency × 0.3) + (native_support × 0.2)
      const costEfficiency = Math.max(0, 100 - capability.costMultiplier * 10);
      const nativeSupport = capability.hasNativeGrounding ? 100 : 50;

      const score = Math.round(
        confidenceScore * 0.5 + costEfficiency * 0.3 + nativeSupport * 0.2
      );

      rankings.push({
        provider,
        capability,
        score,
        reasoning: this.generateRankingReasoning(provider, capability, estimatedCost),
      });
    }

    // Sort by score descending
    rankings.sort((a, b) => b.score - a.score);

    // If no providers pass filters, rank all by score
    if (rankings.length === 0) {
      console.warn('No providers pass budget/confidence filters, ranking all providers');
      return this.rankProviders(providers, {
        ...config,
        maxBudgetPerPrediction: Infinity,
        minConfidence: 0,
      });
    }

    return rankings;
  }

  /**
   * Create grounded search client for provider
   *
   * @param provider - LLM provider
   * @param options - Configuration options
   * @returns Grounded search client
   */
  static async createClient(
    provider: LLMProvider,
    options: {
      orgId?: string;
      apiKey?: string;
      model?: string;
    }
  ): Promise<GroundedSearchClient> {
    const apiKey = options.apiKey || (await this.resolveApiKey(provider, options.orgId));

    switch (provider) {
      case 'gemini': {
        const model = options.model || 'gemini-2.5-flash';
        return new GeminiGroundedClient(apiKey, model);
      }

      case 'perplexity': {
        const model = options.model || 'sonar';
        return new PerplexityGroundedClient(apiKey, model);
      }

      case 'claude': {
        const claudeClient = await createLLMClient('claude', {
          orgId: options.orgId,
          feature: 'grounded_search',
        });
        return new SimulatedGroundedClient(claudeClient, 'claude');
      }

      case 'gpt4': {
        const gpt4Client = await createLLMClient('gpt4', {
          orgId: options.orgId,
          feature: 'grounded_search',
        });
        return new SimulatedGroundedClient(gpt4Client, 'gpt4');
      }

      default:
        throw new Error(`Unsupported provider for grounded search: ${provider}`);
    }
  }

  /**
   * Create multiple clients for comparison testing
   *
   * @param providers - Providers to create clients for
   * @param options - Configuration options
   * @returns Map of provider to client
   */
  static async createMultipleClients(
    providers: LLMProvider[],
    options: {
      orgId?: string;
    }
  ): Promise<Map<LLMProvider, GroundedSearchClient>> {
    const clients = new Map<LLMProvider, GroundedSearchClient>();

    await Promise.all(
      providers.map(async (provider) => {
        try {
          const client = await this.createClient(provider, options);
          clients.set(provider, client);
        } catch (error) {
          console.error(`Failed to create ${provider} grounded search client:`, error);
        }
      })
    );

    return clients;
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Get provider capability (without instantiation)
   */
  private static getProviderCapability(provider: LLMProvider) {
    // Return capability metadata without creating client
    switch (provider) {
      case 'gemini':
        return {
          hasNativeGrounding: true,
          hasNativeCitations: true,
          confidence: 'high' as const,
          costMultiplier: 1.0,
        };
      case 'perplexity':
        return {
          hasNativeGrounding: true,
          hasNativeCitations: true,
          confidence: 'high' as const,
          costMultiplier: 13.3,
        };
      case 'claude':
        return {
          hasNativeGrounding: false,
          hasNativeCitations: false,
          confidence: 'medium' as const,
          costMultiplier: 40,
        };
      case 'gpt4':
        return {
          hasNativeGrounding: false,
          hasNativeCitations: false,
          confidence: 'medium' as const,
          costMultiplier: 33.3,
        };
    }
  }

  /**
   * Estimate cost for provider (average query)
   */
  private static estimateProviderCost(provider: LLMProvider): number {
    // Rough estimation based on 100-word query + 500 token output
    const avgInputTokens = 100;
    const avgOutputTokens = 500;

    const pricing: Record<LLMProvider, { input: number; output: number }> = {
      gemini: { input: 0.075, output: 0.3 },
      perplexity: { input: 1.0, output: 1.0 },
      claude: { input: 3.0, output: 15.0 },
      gpt4: { input: 2.5, output: 10.0 },
    };

    const p = pricing[provider];
    return (avgInputTokens / 1_000_000) * p.input + (avgOutputTokens / 1_000_000) * p.output;
  }

  /**
   * Convert confidence level to numeric score
   */
  private static confidenceToScore(confidence: 'high' | 'medium' | 'low'): number {
    const scores = {
      high: 90,
      medium: 65,
      low: 40,
    };
    return scores[confidence];
  }

  /**
   * Generate ranking reasoning
   */
  private static generateRankingReasoning(
    provider: LLMProvider,
    capability: ReturnType<typeof this.getProviderCapability>,
    estimatedCost: number
  ): string {
    const parts: string[] = [];

    if (capability.hasNativeGrounding) {
      parts.push('Native grounding support');
    }

    if (capability.confidence === 'high') {
      parts.push('high confidence (90-95%)');
    } else if (capability.confidence === 'medium') {
      parts.push('medium confidence (65%)');
    }

    parts.push(`~$${estimatedCost.toFixed(4)} per prediction`);

    if (capability.costMultiplier === 1.0) {
      parts.push('(cheapest option)');
    }

    return `${provider}: ${parts.join(', ')}`;
  }

  /**
   * Resolve API key for provider
   */
  private static async resolveApiKey(provider: LLMProvider, orgId?: string): Promise<string> {
    // Try organization-specific encrypted key first
    if (orgId) {
      try {
        const { getOrganizationApiKey } = await import('@/lib/services/api-key-service');
        const orgApiKey = await getOrganizationApiKey(orgId, provider);
        if (orgApiKey) {
          return orgApiKey;
        }
      } catch (error) {
        console.warn(`Failed to get org-specific API key for ${provider}:`, error);
      }
    }

    // Fallback to environment variables
    const envKeys: Record<LLMProvider, string> = {
      gemini: process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || '',
      perplexity: process.env.PERPLEXITY_API_KEY || '',
      claude: process.env.ANTHROPIC_API_KEY || '',
      gpt4: process.env.OPENAI_API_KEY || '',
    };

    const apiKey = envKeys[provider];

    if (!apiKey) {
      throw new Error(
        `No API key found for ${provider}. Set ${provider.toUpperCase()}_API_KEY environment variable or configure organization-specific key.`
      );
    }

    return apiKey;
  }
}
