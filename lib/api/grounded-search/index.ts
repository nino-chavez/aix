/**
 * Grounded Search API
 * Phase 1: Provider-Agnostic Grounded Search Abstraction
 *
 * Public exports for grounded search functionality.
 */

export { GroundedSearchClient } from './grounded-search-client';
export { GeminiGroundedClient } from './gemini-grounded-client';
export { PerplexityGroundedClient } from './perplexity-grounded-client';
export { SimulatedGroundedClient } from './simulated-grounded-client';
export { GroundedSearchFactory } from './grounded-search-factory';

// Re-export types
export type {
  GroundedSearchCapability,
  GroundedSearchResult,
  GroundedSearchOptions,
  CitationPrediction,
  GroundedSearchMethod,
  GroundedSearchConfig,
  ProviderRanking,
} from '@/types/grounded-search';
