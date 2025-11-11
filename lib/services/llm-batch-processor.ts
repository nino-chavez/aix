/**
 * Batch processor for executing queries across multiple LLMs
 * Handles parallel execution, rate limiting, and progress tracking
 */

import type { BaseLLMClient } from '@/lib/api/llm-client-base';
import type { LLMResponse, LLMProvider } from '@/lib/api/llm-client-base';
import {
  CitationParser,
  type ParsedCitation,
} from '@/lib/parsers/citation-parser';

export interface BatchQuery {
  id: string;
  text: string;
  personaId?: string;
  journeyStage?: string;
  metadata?: Record<string, unknown>;
}

export interface BatchResult {
  queryId: string;
  query: string;
  responses: Map<LLMProvider, LLMResponse>;
  citations: Map<LLMProvider, ParsedCitation[]>;
  totalCost: number;
  totalLatencyMs: number;
  executedAt: Date;
}

export interface BatchProgress {
  totalQueries: number;
  completedQueries: number;
  failedQueries: number;
  percentComplete: number;
  estimatedTimeRemainingMs: number;
}

export interface BatchProcessorConfig {
  providers: LLMProvider[];
  concurrentQueriesPerProvider?: number;
  retryFailedQueries?: boolean;
  extractCitations?: boolean;
  onProgress?: (progress: BatchProgress) => void;
  webSearchConfig?: {
    claudeEnabled?: boolean;
    geminiEnabled?: boolean;
    claudeMaxSearches?: number;
  };
  persona?: 'consumer' | 'enterprise-buyer' | 'researcher' | 'journalist' | 'default';
}

export class LLMBatchProcessor {
  private clients: Map<LLMProvider, BaseLLMClient>;
  private config: BatchProcessorConfig;

  constructor(
    clients: Map<LLMProvider, BaseLLMClient>,
    config: BatchProcessorConfig
  ) {
    this.clients = clients;
    this.config = {
      concurrentQueriesPerProvider: 3,
      retryFailedQueries: true,
      extractCitations: true,
      ...config,
    };
  }

  /**
   * Execute batch of queries across all configured LLMs
   */
  async processBatch(queries: BatchQuery[]): Promise<BatchResult[]> {
    const results: BatchResult[] = [];
    const startTime = Date.now();
    let completedCount = 0;
    let failedCount = 0;

    for (const query of queries) {
      try {
        const result = await this.processQuery(query);
        results.push(result);
        completedCount++;
      } catch (error) {
        console.error(`Failed to process query ${query.id}: ${error}`);
        failedCount++;
      }

      // Report progress
      if (this.config.onProgress) {
        const avgTimePerQuery =
          (Date.now() - startTime) / (completedCount + failedCount);
        const remainingQueries =
          queries.length - (completedCount + failedCount);

        this.config.onProgress({
          totalQueries: queries.length,
          completedQueries: completedCount,
          failedQueries: failedCount,
          percentComplete:
            ((completedCount + failedCount) / queries.length) * 100,
          estimatedTimeRemainingMs: avgTimePerQuery * remainingQueries,
        });
      }
    }

    return results;
  }

  /**
   * Process a single query across all LLMs in parallel
   */
  private async processQuery(query: BatchQuery): Promise<BatchResult> {
    const responses = new Map<LLMProvider, LLMResponse>();
    const citations = new Map<LLMProvider, ParsedCitation[]>();
    const startTime = Date.now();

    // Execute query across all providers in parallel
    const providerPromises = Array.from(this.clients.entries()).map(
      async ([provider, client]) => {
        try {
          // Build query options with web search config
          const queryOptions: any = {
            persona: this.config.persona,
          };

          // Add web search configuration per provider
          if (this.config.webSearchConfig) {
            // Claude: use webSearchEnabled and claudeMaxSearchUses
            if (provider === 'claude') {
              queryOptions.webSearchEnabled = this.config.webSearchConfig.claudeEnabled !== false; // Default true
              queryOptions.claudeMaxSearchUses = this.config.webSearchConfig.claudeMaxSearches || 5;
            }
            // Gemini: use webSearchEnabled
            else if (provider === 'gemini') {
              queryOptions.webSearchEnabled = this.config.webSearchConfig.geminiEnabled !== false; // Default true
            }
            // GPT-4 and Perplexity: web search always enabled
          }

          const response = await client.query(query.text, queryOptions);
          responses.set(provider, response);

          // Extract citations if enabled
          if (this.config.extractCitations) {
            // Use native citations if available (Perplexity)
            if (response.citations && response.citations.length > 0) {
              citations.set(provider, response.citations as ParsedCitation[]);
            } else {
              // Parse citations from response text
              const parsed = CitationParser.parse(response.text);
              citations.set(provider, parsed);
            }
          }
        } catch (error) {
          console.error(
            `Provider ${provider} failed for query ${query.id}: ${error}`
          );
          // Don't throw - allow other providers to complete
        }
      }
    );

    await Promise.all(providerPromises);

    // Calculate totals
    const totalCost = Array.from(responses.values()).reduce(
      (sum, r) => sum + r.cost,
      0
    );
    const totalLatencyMs = Date.now() - startTime;

    return {
      queryId: query.id,
      query: query.text,
      responses,
      citations,
      totalCost,
      totalLatencyMs,
      executedAt: new Date(),
    };
  }

  /**
   * Get aggregate statistics for a batch
   */
  static getAggregateStats(results: BatchResult[]): {
    totalQueries: number;
    totalResponses: number;
    totalCitations: number;
    totalCost: number;
    avgLatencyMs: number;
    byProvider: Map<
      LLMProvider,
      {
        responses: number;
        citations: number;
        cost: number;
        avgLatencyMs: number;
      }
    >;
  } {
    const byProvider = new Map<
      LLMProvider,
      {
        responses: number;
        citations: number;
        cost: number;
        avgLatencyMs: number;
      }
    >();

    let totalCitations = 0;
    let totalCost = 0;
    let totalLatencyMs = 0;
    let totalResponses = 0;

    results.forEach((result) => {
      totalCost += result.totalCost;
      totalLatencyMs += result.totalLatencyMs;

      result.responses.forEach((response, provider) => {
        totalResponses++;

        if (!byProvider.has(provider)) {
          byProvider.set(provider, {
            responses: 0,
            citations: 0,
            cost: 0,
            avgLatencyMs: 0,
          });
        }

        const stats = byProvider.get(provider)!;
        stats.responses++;
        stats.cost += response.cost;
        stats.avgLatencyMs =
          (stats.avgLatencyMs * (stats.responses - 1) + response.latencyMs) /
          stats.responses;
      });

      result.citations.forEach((cites, provider) => {
        totalCitations += cites.length;

        const stats = byProvider.get(provider)!;
        stats.citations += cites.length;
      });
    });

    return {
      totalQueries: results.length,
      totalResponses,
      totalCitations,
      totalCost,
      avgLatencyMs: totalLatencyMs / results.length,
      byProvider,
    };
  }

  /**
   * Export results to JSON
   */
  static exportToJSON(results: BatchResult[]): string {
    const exportData = results.map((result) => ({
      queryId: result.queryId,
      query: result.query,
      responses: Array.from(result.responses.entries()).map(
        ([provider, response]) => ({
          provider,
          text: response.text,
          cost: response.cost,
          latencyMs: response.latencyMs,
          model: response.model,
        })
      ),
      citations: Array.from(result.citations.entries()).map(
        ([provider, cites]) => ({
          provider,
          citations: cites,
        })
      ),
      totalCost: result.totalCost,
      totalLatencyMs: result.totalLatencyMs,
      executedAt: result.executedAt,
    }));

    return JSON.stringify(exportData, null, 2);
  }
}
