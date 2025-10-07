/**
 * Semantic deduplication using embeddings
 * Removes near-duplicate queries to reduce redundancy
 */

import { OpenAIEmbeddingsClient } from '@/lib/api/openai-client';
import type { GeneratedQuery } from '@/types';
import type { CostTracker } from '@/lib/utils/cost-tracker';

export interface DeduplicationResult {
  unique: GeneratedQuery[];
  duplicates: GeneratedQuery[];
  similarityPairs: Array<{
    query1: string;
    query2: string;
    similarity: number;
  }>;
}

export class Deduplicator {
  private openai: OpenAIEmbeddingsClient;
  private costTracker: CostTracker;
  private similarityThreshold: number;

  // Default similarity threshold for semantic duplicates
  private static readonly DEFAULT_SIMILARITY_THRESHOLD = 0.9;

  constructor(
    apiKey: string,
    costTracker: CostTracker,
    similarityThreshold: number = Deduplicator.DEFAULT_SIMILARITY_THRESHOLD
  ) {
    this.openai = new OpenAIEmbeddingsClient(apiKey);
    this.costTracker = costTracker;
    this.similarityThreshold = similarityThreshold;
  }

  /**
   * Remove semantic duplicates from query list
   */
  async deduplicate(queries: GeneratedQuery[]): Promise<DeduplicationResult> {
    if (queries.length === 0) {
      return { unique: [], duplicates: [], similarityPairs: [] };
    }

    // Generate embeddings for all queries
    const queryTexts = queries.map((q) => q.text);
    const embeddings = await this.openai.batchEmbed(queryTexts);

    // Track cost
    const totalCost = embeddings.reduce((sum, e) => sum + e.cost, 0);
    this.costTracker.track({
      provider: 'openai',
      operation: 'deduplication',
      tokensUsed: embeddings.reduce((sum, e) => sum + e.tokensUsed, 0),
      cost: totalCost,
      metadata: { queryCount: queries.length },
    });

    // Find duplicates using cosine similarity
    const unique: GeneratedQuery[] = [];
    const duplicates: GeneratedQuery[] = [];
    const similarityPairs: Array<{
      query1: string;
      query2: string;
      similarity: number;
    }> = [];
    const processedIndices = new Set<number>();

    for (let i = 0; i < queries.length; i++) {
      if (processedIndices.has(i)) continue;

      // Add first occurrence to unique list
      unique.push(queries[i]);
      processedIndices.add(i);

      // Check for similar queries
      for (let j = i + 1; j < queries.length; j++) {
        if (processedIndices.has(j)) continue;

        const similarity = OpenAIEmbeddingsClient.cosineSimilarity(
          embeddings[i].embedding,
          embeddings[j].embedding
        );

        if (similarity >= this.similarityThreshold) {
          // Mark as duplicate
          duplicates.push(queries[j]);
          processedIndices.add(j);

          similarityPairs.push({
            query1: queries[i].text,
            query2: queries[j].text,
            similarity,
          });
        }
      }
    }

    return { unique, duplicates, similarityPairs };
  }

  /**
   * Quick text-based deduplication (exact matches only)
   * No API cost, but less effective
   */
  deduplicateExact(queries: GeneratedQuery[]): DeduplicationResult {
    const seen = new Set<string>();
    const unique: GeneratedQuery[] = [];
    const duplicates: GeneratedQuery[] = [];

    for (const query of queries) {
      const normalized = query.text.toLowerCase().trim();
      if (seen.has(normalized)) {
        duplicates.push(query);
      } else {
        seen.add(normalized);
        unique.push(query);
      }
    }

    return { unique, duplicates, similarityPairs: [] };
  }

  /**
   * Hybrid deduplication: exact first, then semantic
   */
  async deduplicateHybrid(queries: GeneratedQuery[]): Promise<DeduplicationResult> {
    // Step 1: Remove exact duplicates (free)
    const exactResult = this.deduplicateExact(queries);

    // Step 2: Semantic deduplication on remaining unique queries
    const semanticResult = await this.deduplicate(exactResult.unique);

    return {
      unique: semanticResult.unique,
      duplicates: [...exactResult.duplicates, ...semanticResult.duplicates],
      similarityPairs: semanticResult.similarityPairs,
    };
  }

  /**
   * Get estimated cost for deduplication
   */
  estimateCost(queryCount: number): number {
    // OpenAI text-embedding-3-small: $0.02 per 1M tokens
    // Estimate ~10 tokens per query
    const estimatedTokens = queryCount * 10;
    return (estimatedTokens / 1_000_000) * 0.02;
  }
}
