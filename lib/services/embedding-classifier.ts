/**
 * Embedding-based journey classifier (30% coverage, ~$0.0000002/query)
 * Uses cosine similarity with example embeddings
 */

import { OpenAIEmbeddingsClient } from '@/lib/api/openai-client';
import type { JourneyStage } from '@/types';
import type { CostTracker } from '@/lib/utils/cost-tracker';

export interface EmbeddingClassificationResult {
  stage: JourneyStage;
  confidence: number;
  similarities: {
    awareness: number;
    consideration: number;
    decision: number;
  };
}

export class EmbeddingClassifier {
  private openai: OpenAIEmbeddingsClient;
  private costTracker: CostTracker;
  private exampleEmbeddings: Map<JourneyStage, number[][]>;

  constructor(apiKey: string, costTracker: CostTracker) {
    this.openai = new OpenAIEmbeddingsClient(apiKey);
    this.costTracker = costTracker;
    this.exampleEmbeddings = new Map();
  }

  /**
   * Initialize with pre-computed example embeddings
   */
  async initialize(examples: { [key in JourneyStage]: string[] }): Promise<void> {
    for (const [stage, queries] of Object.entries(examples) as [JourneyStage, string[]][]) {
      const embeddings = await this.openai.batchEmbed(queries);

      // Track cost
      const totalCost = embeddings.reduce((sum, e) => sum + e.cost, 0);
      this.costTracker.track({
        provider: 'openai',
        operation: 'embedding_initialization',
        tokensUsed: embeddings.reduce((sum, e) => sum + e.tokensUsed, 0),
        cost: totalCost,
        metadata: { stage, count: queries.length },
      });

      this.exampleEmbeddings.set(
        stage,
        embeddings.map((e) => e.embedding)
      );
    }
  }

  /**
   * Classify journey stage using embedding similarity
   */
  async classify(query: string): Promise<EmbeddingClassificationResult> {
    if (this.exampleEmbeddings.size === 0) {
      throw new Error(
        'Classifier not initialized. Call initialize() with example queries for each journey stage (awareness, consideration, decision) before using classify(). ' +
        'Example: await classifier.initialize({ awareness: [...], consideration: [...], decision: [...] })'
      );
    }

    // Generate embedding for query
    const queryEmbedding = await this.openai.embed(query);

    // Track cost
    this.costTracker.track({
      provider: 'openai',
      operation: 'journey_classification',
      tokensUsed: queryEmbedding.tokensUsed,
      cost: queryEmbedding.cost,
      metadata: { query },
    });

    // Calculate average similarity to each stage's examples
    const similarities = {
      awareness: this.averageSimilarity(
        queryEmbedding.embedding,
        this.exampleEmbeddings.get('awareness') || []
      ),
      consideration: this.averageSimilarity(
        queryEmbedding.embedding,
        this.exampleEmbeddings.get('consideration') || []
      ),
      decision: this.averageSimilarity(
        queryEmbedding.embedding,
        this.exampleEmbeddings.get('decision') || []
      ),
    };

    // Find stage with highest similarity
    const stage = (Object.entries(similarities) as [JourneyStage, number][]).reduce(
      (max, [s, sim]) => (sim > max[1] ? [s, sim] : max),
      ['awareness', 0] as [JourneyStage, number]
    )[0];

    // Confidence is the similarity score (0-1)
    const confidence = similarities[stage];

    return {
      stage,
      confidence,
      similarities,
    };
  }

  /**
   * Calculate average cosine similarity to a set of embeddings
   */
  private averageSimilarity(queryEmbedding: number[], examples: number[][]): number {
    if (examples.length === 0) return 0;

    const similarities = examples.map((example) =>
      OpenAIEmbeddingsClient.cosineSimilarity(queryEmbedding, example)
    );

    return similarities.reduce((sum, s) => sum + s, 0) / similarities.length;
  }

  /**
   * Get coverage estimate (30% of queries need embedding classification)
   */
  getCoverage(): number {
    return 0.3;
  }

  /**
   * Check if classifier is initialized
   */
  isInitialized(): boolean {
    return this.exampleEmbeddings.size > 0;
  }
}
