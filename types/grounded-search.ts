/**
 * Grounded Search Types
 * Phase 1: Provider-Agnostic Grounded Search Abstraction
 *
 * Enables fast, cost-effective citation prediction before expensive multi-provider execution.
 */

import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Core Types
// ============================================================================

/**
 * Provider's capability for grounded search
 */
export interface GroundedSearchCapability {
  hasNativeGrounding: boolean; // True if provider supports real-time web search
  hasNativeCitations: boolean; // True if provider returns structured citations
  confidence: 'high' | 'medium' | 'low'; // Prediction reliability
  costMultiplier: number; // Relative to Gemini Flash (baseline = 1.0)
}

/**
 * Citation prediction for a single source
 */
export interface CitationPrediction {
  domain: string; // Normalized domain (e.g., "example.com")
  url: string; // Full URL
  title?: string; // Page title (if available)
  snippet?: string; // Text snippet (if available)
  predictedPosition: number; // Predicted position in citation list (1-based)
  confidence: number; // 0-100 (how confident this source will be cited)
}

/**
 * Result from grounded search prediction
 */
export interface GroundedSearchResult {
  provider: LLMProvider; // Provider used for prediction
  willCite: boolean; // True if target domain appears in predictions
  citationPredictions: CitationPrediction[]; // All predicted citations
  confidence: number; // 0-100 (overall prediction confidence)
  cost: number; // Cost of prediction in USD
  latencyMs: number; // Prediction latency in milliseconds
  method: GroundedSearchMethod; // Method used for prediction
  metadata?: Record<string, unknown>; // Provider-specific metadata
}

/**
 * Method used for grounded search
 */
export type GroundedSearchMethod =
  | 'native_grounding' // Gemini Google Search tool
  | 'native_citations' // Perplexity built-in citations
  | 'simulated' // LLM-simulated citation prediction
  | 'text_parsed'; // Fallback text parsing (lowest confidence)

/**
 * Options for grounded search
 */
export interface GroundedSearchOptions {
  systemPrompt?: string; // Custom system instruction (for perspective testing)
  maxCitations?: number; // Maximum citations to predict (default: 10)
  temperature?: number; // LLM temperature (for simulation mode)
  timeout?: number; // Timeout in milliseconds
}

// ============================================================================
// Service Types
// ============================================================================

/**
 * Input for citation prediction service
 */
export interface CitationPredictionInput {
  query: string; // User query to test
  organizationDomain: string; // Target domain to check for citations
  organizationId: string; // Organization ID (for API key resolution)
  providers?: LLMProvider[]; // Optional: specific providers to test
  perspective?: string; // Optional: testing perspective (for multi-perspective testing)
}

/**
 * Result from citation prediction service
 */
export interface CitationPredictionResult {
  query: string; // Original query
  willCiteBrand: boolean; // True if brand domain appears in predictions
  predictedCitations: CitationPrediction[]; // All predicted citations
  confidence: number; // 0-100 (prediction confidence)
  provider: LLMProvider; // Provider used for prediction
  method: GroundedSearchMethod; // Method used
  cost: number; // Cost in USD
  recommendation: string; // Human-readable recommendation
  timestamp: Date; // When prediction was made
}

/**
 * Batch citation prediction result
 */
export interface BatchCitationPredictionResult {
  queries: string[]; // Original queries
  results: CitationPredictionResult[]; // Individual results
  aggregate: {
    totalQueries: number;
    successfulPredictions: number;
    averageConfidence: number;
    totalCost: number;
    expectedCitationRate: number; // % of queries expected to cite brand
    recommendation: string;
  };
  executedAt: Date;
}

// ============================================================================
// Error Types
// ============================================================================

export interface GroundedSearchError {
  code:
    | 'PROVIDER_UNAVAILABLE'
    | 'API_KEY_MISSING'
    | 'RATE_LIMIT_EXCEEDED'
    | 'TIMEOUT'
    | 'PARSE_ERROR'
    | 'UNKNOWN_ERROR';
  message: string;
  provider?: LLMProvider;
  details?: Record<string, unknown>;
}

// ============================================================================
// Utility Types
// ============================================================================

/**
 * Provider ranking for grounded search
 */
export interface ProviderRanking {
  provider: LLMProvider;
  capability: GroundedSearchCapability;
  score: number; // Overall suitability score (0-100)
  reasoning: string;
}

/**
 * Grounded search configuration
 */
export interface GroundedSearchConfig {
  preferredProvider?: LLMProvider; // Preferred provider (if available)
  maxBudgetPerPrediction?: number; // Max cost per prediction (USD)
  minConfidence?: number; // Min acceptable confidence (0-100)
  fallbackEnabled?: boolean; // Enable fallback to simulation if native unavailable
  cacheEnabled?: boolean; // Enable caching of predictions
  cacheTTL?: number; // Cache TTL in seconds
}
