/**
 * AEO (Answer Engine Optimization) Score Types
 * Feature 1: Week 1-2 Implementation
 */

export interface AEOScore {
  overall: number                // 0-100
  visibility: number             // 0-100 (30% weight)
  contentReadiness: number       // 0-100 (25% weight)
  dataQuality: number            // 0-100 (25% weight)
  aiOptimization: number         // 0-100 (20% weight)
  status: 'critical' | 'needsImprovement' | 'good' | 'excellent'
  timestamp: string              // ISO 8601
  metadata?: AEOScoreMetadata
}

export interface AEOScoreMetadata {
  queryCount: number
  dateRange: {
    from: string  // ISO 8601
    to: string    // ISO 8601
  }
  cached: boolean
  calculatedAt: string  // ISO 8601
  version: string       // Score algorithm version (e.g., "1.0.0")
}

export interface VisibilityMetrics {
  citationRate: number           // 0-100 (% of queries with citations)
  mentionFrequency: number       // avg citations per query
  platformCoverage: number       // 0-100 (% of LLM platforms citing brand)
  competitivePosition?: number   // #X of N brands (Week 3+)
}

export interface ContentMetrics {
  structuredData: number         // 0-100 (Schema.org coverage - Week 5-7+)
  factualDensity: number         // 0-100 (facts per 100 words - Week 5-7+)
  crawlability: number           // 0-100 (robots.txt, sitemap - Week 5-7+)
  contentGaps: number            // 0-100 (missing content - Week 8-10+)
}

export interface DataQualityMetrics {
  sourceAuthority: number        // 0-100 (avg DA of citing domains - Week 8+)
  citationDiversity: number      // 0-100 (unique domains / total citations)
  informationAccuracy: number    // 0-100 (default 100 in Week 1-2)
  knowledgeBase: number          // 0-100 (future phase)
}

export interface AIOptimizationMetrics {
  semanticMarkup: number         // 0-100 (Schema.org tags - Week 5-7+)
  faqCoverage: number            // 0-100 (FAQ pages detected - Week 8-10+)
  multimodalContent: number      // 0-100 (images, videos - future)
  responseQuality: number        // 0-100 (LLM evaluation - Week 8-10+)
}

export interface AEOScoreBreakdown {
  score: AEOScore
  visibility: VisibilityMetrics
  contentReadiness: ContentMetrics
  dataQuality: DataQualityMetrics
  aiOptimization: AIOptimizationMetrics
}

export interface AEOScoreCalculationInput {
  organizationId: string
  dateRangeDays?: number         // default 90
  includeFailedQueries?: boolean // default false
  forceRecalculation?: boolean   // bypass cache, default false
}

export interface AEOScoreError {
  code: 'INSUFFICIENT_DATA' | 'AUTH_ERROR' | 'CALCULATION_ERROR' | 'TIMEOUT'
  message: string
  details?: Record<string, unknown>
}

// Week 1-2 specific types
export interface Week1ScoreLimitations {
  contentReadiness: 'STUB'       // Returns 50, requires crawler (Week 5-7)
  aiOptimization: 'STUB'         // Returns 50, requires crawler (Week 5-7)
  sourceAuthority: 'UNAVAILABLE' // Requires Moz/Ahrefs API (Week 8)
  competitiveBenchmark: 'UNAVAILABLE' // Requires competitor data (Week 3)
}

// Query data interface for score calculation
export interface QueryData {
  id: string
  organizationId: string
  queryText: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  createdAt: string
  executions: QueryExecutionData[]
}

export interface QueryExecutionData {
  id: string
  queryId: string
  provider: 'claude' | 'gemini' | 'gpt4' | 'perplexity'
  status: 'pending' | 'running' | 'completed' | 'failed'
  completedAt: string | null
  citations: CitationData[]
}

export interface CitationData {
  id: string
  queryExecutionId: string
  domain: string
  url: string | null
  position: number
  text: string
}

// Score calculation weights (can be adjusted per organization)
export interface AEOScoreWeights {
  visibility: number             // default 0.30
  contentReadiness: number       // default 0.25
  dataQuality: number            // default 0.25
  aiOptimization: number         // default 0.20
}

export const DEFAULT_SCORE_WEIGHTS: AEOScoreWeights = {
  visibility: 0.30,
  contentReadiness: 0.25,
  dataQuality: 0.25,
  aiOptimization: 0.20,
}

// Status determination thresholds
export interface AEOScoreThresholds {
  excellent: number    // default 76
  good: number         // default 51
  needsImprovement: number // default 26
  critical: number     // default 0
}

export const DEFAULT_SCORE_THRESHOLDS: AEOScoreThresholds = {
  excellent: 76,
  good: 51,
  needsImprovement: 26,
  critical: 0,
}

// Helper function for status determination
export function determineScoreStatus(
  score: number,
  thresholds: AEOScoreThresholds = DEFAULT_SCORE_THRESHOLDS
): AEOScore['status'] {
  if (score >= thresholds.excellent) return 'excellent'
  if (score >= thresholds.good) return 'good'
  if (score >= thresholds.needsImprovement) return 'needsImprovement'
  return 'critical'
}
