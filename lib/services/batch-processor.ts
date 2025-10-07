/**
 * Batch processing for multiple personas
 * Reduces API overhead by grouping requests
 */

import type { QueryRouter, RouterContext } from './query-router';
import type { GeneratedQuery } from '@/types';
import { getAllPersonaIds } from '@/lib/data/personas';

export interface BatchContext {
  industry?: string;
  businessContext: string;
  problem?: string;
  challenge?: string;
  department?: string;
  metric?: string;
  goal?: string;
  additionalContext?: string;
}

export interface BatchResult {
  queries: GeneratedQuery[];
  byPersona: Map<string, GeneratedQuery[]>;
  totalQueries: number;
  totalCost: number;
  processingTimeMs: number;
}

export class BatchProcessor {
  private router: QueryRouter;

  constructor(router: QueryRouter) {
    this.router = router;
  }

  /**
   * Generate queries for all 24 personas in batch
   */
  async processAllPersonas(
    context: BatchContext,
    queriesPerPersona: number = 10
  ): Promise<BatchResult> {
    const startTime = Date.now();
    const personaIds = getAllPersonaIds();

    const results = await this.processPersonas(personaIds, context, queriesPerPersona);

    return {
      ...results,
      processingTimeMs: Date.now() - startTime,
    };
  }

  /**
   * Generate queries for specific personas in batch
   */
  async processPersonas(
    personaIds: string[],
    context: BatchContext,
    queriesPerPersona: number = 10
  ): Promise<Omit<BatchResult, 'processingTimeMs'>> {
    const byPersona = new Map<string, GeneratedQuery[]>();
    let totalCost = 0;

    // Process personas in parallel for efficiency
    const promises = personaIds.map(async (personaId) => {
      const routerContext: RouterContext = {
        personaId,
        ...context,
      };

      const queries = await this.router.generate(routerContext, queriesPerPersona);

      // Estimate cost (actual cost tracked by router's cost tracker)
      const decision = this.router.getDecision(routerContext, queriesPerPersona);
      totalCost += decision.estimatedCost;

      return { personaId, queries };
    });

    const results = await Promise.allSettled(promises);

    // Organize results - handle both fulfilled and rejected promises
    const allQueries: GeneratedQuery[] = [];
    for (const result of results) {
      if (result.status === 'fulfilled') {
        const { personaId, queries } = result.value;
        byPersona.set(personaId, queries);
        allQueries.push(...queries);
      } else {
        // Log error but continue processing other personas
        console.error(`Failed to generate queries for a persona: ${result.reason}`);
      }
    }

    return {
      queries: allQueries,
      byPersona,
      totalQueries: allQueries.length,
      totalCost,
    };
  }

  /**
   * Generate queries for specific persona levels
   * Example: processLevels([1, 2]) for C-Suite and VP/Director
   */
  async processLevels(
    levels: number[],
    context: BatchContext,
    queriesPerPersona: number = 10
  ): Promise<Omit<BatchResult, 'processingTimeMs'>> {
    // Import personas to filter by level
    const { PERSONAS } = await import('@/lib/data/personas');
    const filteredIds = PERSONAS.filter((p) => levels.includes(p.level)).map((p) => p.id);

    return this.processPersonas(filteredIds, context, queriesPerPersona);
  }

  /**
   * Generate queries for specific functions
   * Example: processFunctions(['technical', 'business'])
   */
  async processFunctions(
    functions: ('technical' | 'business' | 'operations' | 'product')[],
    context: BatchContext,
    queriesPerPersona: number = 10
  ): Promise<Omit<BatchResult, 'processingTimeMs'>> {
    const { PERSONAS } = await import('@/lib/data/personas');
    const filteredIds = PERSONAS.filter((p) => functions.includes(p.function)).map(
      (p) => p.id
    );

    return this.processPersonas(filteredIds, context, queriesPerPersona);
  }

  /**
   * Estimate cost for batch processing
   */
  estimateCost(personaCount: number, queriesPerPersona: number): {
    minCost: number;
    maxCost: number;
    avgCost: number;
  } {
    const totalQueries = personaCount * queriesPerPersona;

    // Best case: All template-based ($0)
    const minCost = 0;

    // Worst case: All LLM-based ($0.001/query)
    const maxCost = totalQueries * 0.001;

    // Average case: 80% template, 15% graph, 5% LLM
    const avgCost = totalQueries * 0.05 * 0.001;

    return { minCost, maxCost, avgCost };
  }
}
