/**
 * Main Query Generation Service
 * Orchestrates all components with caching and cost tracking
 */

import { QueryRouter } from './query-router';
import { LLMGenerator } from './llm-generator';
import { JourneyClassifier } from './journey-classifier';
import { Deduplicator } from './deduplicator';
import { BatchProcessor } from './batch-processor';
import { Cache } from '@/lib/utils/cache';
import { CostTracker } from '@/lib/utils/cost-tracker';
import type { GeneratedQuery } from '@/types';
import { EXAMPLE_QUERIES } from '@/lib/data/example-embeddings';
import {
  QueryGenerationRequestSchema,
  formatValidationErrors,
} from './validation-schemas';
import { ZodError } from 'zod';

export interface QueryGenerationRequest {
  personaIds: string[]; // One or more personas
  businessContext: string;
  industry?: string;
  problem?: string;
  challenge?: string;
  department?: string;
  metric?: string;
  goal?: string;
  queriesPerPersona?: number;
  deduplicate?: boolean;
  useCache?: boolean;
}

export interface QueryGenerationResponse {
  queries: GeneratedQuery[];
  byPersona: Map<string, GeneratedQuery[]>;
  stats: {
    totalQueries: number;
    uniqueQueries: number;
    duplicatesRemoved: number;
    cacheHits: number;
    cacheMisses: number;
    totalCost: number;
    processingTimeMs: number;
  };
}

export class QueryGenerationService {
  private router: QueryRouter;
  private classifier: JourneyClassifier;
  private deduplicator: Deduplicator;
  private batchProcessor: BatchProcessor;
  private cache: Cache<GeneratedQuery[]>;
  private costTracker: CostTracker;
  private initialized: boolean = false;

  constructor(geminiApiKey: string, openaiApiKey: string) {
    this.costTracker = new CostTracker();
    this.cache = new Cache<GeneratedQuery[]>();

    // Initialize components
    const llmGen = new LLMGenerator(geminiApiKey, this.costTracker);
    this.router = new QueryRouter(llmGen);
    this.classifier = new JourneyClassifier(
      geminiApiKey,
      openaiApiKey,
      this.costTracker
    );
    this.deduplicator = new Deduplicator(openaiApiKey, this.costTracker);
    this.batchProcessor = new BatchProcessor(this.router);
  }

  /**
   * Initialize service (load embeddings for classifier)
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    await this.classifier.initialize(EXAMPLE_QUERIES);
    this.initialized = true;
  }

  /**
   * Generate queries with full pipeline
   */
  async generate(request: QueryGenerationRequest): Promise<QueryGenerationResponse> {
    // Validate input
    try {
      QueryGenerationRequestSchema.parse(request);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new Error(formatValidationErrors(error));
      }
      throw error;
    }

    if (!this.initialized) {
      await this.initialize();
    }

    const startTime = Date.now();
    const {
      personaIds,
      businessContext,
      industry,
      problem,
      challenge,
      department,
      metric,
      goal,
      queriesPerPersona = 10,
      deduplicate = true,
      useCache = true,
    } = request;

    // Generate cache key
    const cacheKey = this.generateCacheKey(request);

    // Check cache first
    if (useCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        const cacheStats = this.cache.getStats();
        return {
          queries: cached,
          byPersona: this.groupByPersona(cached),
          stats: {
            totalQueries: cached.length,
            uniqueQueries: cached.length,
            duplicatesRemoved: 0,
            cacheHits: cacheStats.hits,
            cacheMisses: cacheStats.misses,
            totalCost: 0,
            processingTimeMs: Date.now() - startTime,
          },
        };
      }
    }

    // Generate queries using batch processor
    const batchResult = await this.batchProcessor.processPersonas(
      personaIds,
      {
        businessContext,
        industry,
        problem,
        challenge,
        department,
        metric,
        goal,
      },
      queriesPerPersona
    );

    let queries = batchResult.queries;
    let duplicatesRemoved = 0;

    // Deduplicate if requested
    if (deduplicate && queries.length > 0) {
      const dedupeResult = await this.deduplicator.deduplicateHybrid(queries);
      queries = dedupeResult.unique;
      duplicatesRemoved = dedupeResult.duplicates.length;
    }

    // Classify journey stages for all queries
    for (const query of queries) {
      const classification = await this.classifier.classify(query.text);
      query.journeyStage = classification.stage;
    }

    // Cache results
    if (useCache) {
      this.cache.set(cacheKey, queries);
    }

    const cacheStats = this.cache.getStats();

    return {
      queries,
      byPersona: batchResult.byPersona,
      stats: {
        totalQueries: batchResult.totalQueries,
        uniqueQueries: queries.length,
        duplicatesRemoved,
        cacheHits: cacheStats.hits,
        cacheMisses: cacheStats.misses,
        totalCost: batchResult.totalCost,
        processingTimeMs: Date.now() - startTime,
      },
    };
  }

  /**
   * Get cost summary
   */
  getCostSummary(): ReturnType<CostTracker['getSummary']> {
    return this.costTracker.getSummary();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): ReturnType<Cache<GeneratedQuery[]>['getStats']> {
    return this.cache.getStats();
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Generate cache key from request
   */
  private generateCacheKey(request: QueryGenerationRequest): string {
    const parts = [
      request.personaIds.sort().join(','),
      request.businessContext,
      request.industry || '',
      request.problem || '',
      request.challenge || '',
      request.department || '',
      request.queriesPerPersona || 10,
    ];
    return parts.join('|');
  }

  /**
   * Group queries by persona
   */
  private groupByPersona(queries: GeneratedQuery[]): Map<string, GeneratedQuery[]> {
    const grouped = new Map<string, GeneratedQuery[]>();
    for (const query of queries) {
      const personaQueries = grouped.get(query.persona) || [];
      personaQueries.push(query);
      grouped.set(query.persona, personaQueries);
    }
    return grouped;
  }
}
