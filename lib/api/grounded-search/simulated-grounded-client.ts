/**
 * Simulated Grounded Search Client
 * Phase 1: LLM-Based Citation Simulation (Claude/GPT-4 Fallback)
 *
 * Uses LLM to simulate what citations it WOULD provide if answering the query.
 * Lower confidence (65%) but works for providers without native grounding.
 */

import { GroundedSearchClient } from './grounded-search-client';
import type { BaseLLMClient } from '@/lib/api/llm-client-base';
import type {
  GroundedSearchCapability,
  GroundedSearchResult,
  GroundedSearchOptions,
  CitationPrediction,
} from '@/types/grounded-search';

/**
 * Simulated Grounded Search Client
 *
 * Uses LLM to predict which sources it would cite when answering a query.
 * Works for Claude and GPT-4 (providers without native grounding).
 */
export class SimulatedGroundedClient extends GroundedSearchClient {
  private baseClient: BaseLLMClient;
  private provider: 'claude' | 'gpt4';

  constructor(baseClient: BaseLLMClient, provider: 'claude' | 'gpt4') {
    super();
    this.baseClient = baseClient;
    this.provider = provider;
  }

  /**
   * Get capability metadata
   */
  getCapability(): GroundedSearchCapability {
    const costMultiplier = this.provider === 'claude' ? 40 : 33.3; // Relative to Gemini Flash

    return {
      hasNativeGrounding: false,
      hasNativeCitations: false,
      confidence: 'medium', // 65% confidence (simulation is less reliable)
      costMultiplier,
    };
  }

  /**
   * Predict citations using LLM simulation
   */
  async predictCitations(
    query: string,
    targetDomain: string,
    options?: GroundedSearchOptions
  ): Promise<GroundedSearchResult> {
    this.validateQuery(query);
    this.validateDomain(targetDomain);

    const startTime = Date.now();

    try {
      // Build simulation prompt
      const simulationPrompt = this.buildSimulationPrompt(query, options);

      // Execute LLM query
      const response = await this.baseClient.query(simulationPrompt, {
        temperature: options?.temperature ?? 0.3, // Lower temperature for consistency
        maxTokens: 1500,
        systemPrompt: options?.systemPrompt,
      });

      // Parse simulated citations from JSON response
      const predictions = this.parseSimulatedCitations(response.text, options?.maxCitations || 10);

      // Check if target domain appears in predictions
      const willCite = predictions.some((p) => this.domainsMatch(targetDomain, p.domain));

      return {
        provider: this.provider,
        willCite,
        citationPredictions: predictions,
        confidence: 65, // Lower confidence (simulation, not real grounding)
        cost: response.cost,
        latencyMs: response.latencyMs,
        method: 'simulated',
        metadata: {
          model: response.model,
          tokensUsed: response.tokensUsed,
          rawResponse: response.text,
        },
      };
    } catch (error) {
      const latencyMs = Date.now() - startTime;

      throw new Error(
        `Simulated grounded search failed: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /**
   * Build prompt for citation simulation
   */
  private buildSimulationPrompt(query: string, options?: GroundedSearchOptions): string {
    return `You are simulating an answer engine's citation behavior.

Given this user query: "${query}"

Task: Predict the top ${options?.maxCitations || 10} sources you would cite if answering this query with real-time web search.

Consider:
1. Authoritative sources (official sites, established publications, expert blogs)
2. Recent information (prefer 2024-2025 content when relevant)
3. Diverse source types (mix of official docs, news, blogs, forums)
4. Relevance to the specific query intent

Return a JSON array ONLY (no other text) with this exact structure:
[
  {
    "url": "https://example.com/article",
    "domain": "example.com",
    "title": "Article Title",
    "confidence": 85
  }
]

Rules:
- Return EXACTLY ${options?.maxCitations || 10} sources (or fewer if query is very specific)
- confidence: 0-100 (how confident you are this source would be cited)
- Order by relevance (most relevant first)
- Use realistic, actual URLs that likely exist
- NO markdown, NO explanation, ONLY the JSON array

JSON array:`;
  }

  /**
   * Parse simulated citations from LLM response
   */
  private parseSimulatedCitations(responseText: string, maxCitations: number): CitationPrediction[] {
    try {
      // Remove markdown code blocks if present
      let jsonText = responseText.trim();
      jsonText = jsonText.replace(/^```json?\s*/i, '').replace(/\s*```$/,'' );

      // Find JSON array in response
      const jsonMatch = jsonText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) {
        console.warn('No JSON array found in simulated response:', responseText);
        return [];
      }

      const parsed = JSON.parse(jsonMatch[0]);

      if (!Array.isArray(parsed)) {
        console.warn('Parsed result is not an array:', parsed);
        return [];
      }

      // Convert to CitationPrediction format
      return parsed
        .map((item, index) => {
          if (!item.url || !item.domain) {
            return null;
          }

          return {
            domain: this.normalizeDomain(item.domain),
            url: item.url,
            title: item.title || undefined,
            predictedPosition: index + 1,
            confidence: Math.min(100, Math.max(0, item.confidence || 65)), // Clamp to 0-100
          };
        })
        .filter((p): p is CitationPrediction => p !== null)
        .slice(0, maxCitations);
    } catch (error) {
      console.error('Failed to parse simulated citations:', error);
      console.error('Response text:', responseText);
      return [];
    }
  }

  /**
   * Estimate cost for a query (before execution)
   */
  estimateCost(query: string): number {
    return this.baseClient.estimateCost(query, 1000);
  }
}
