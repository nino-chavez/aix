/**
 * Citation Analysis Types
 * Phase 8: Source Intelligence - Week 3
 *
 * Type definitions for citation diversity and quality analysis
 */

// =====================================================
// Citation Diversity Types
// =====================================================

/**
 * Citation diversity metrics
 */
export interface CitationDiversityMetrics {
  organizationId: string;

  // Overall Metrics
  totalCitations: number;
  uniqueDomains: number;
  diversityScore: number; // 0-100

  // Domain Distribution
  topDomains: Array<{
    domain: string;
    citationCount: number;
    percentage: number; // % of total citations
  }>;

  // Time-based Analysis
  newDomains: string[]; // New in this period
  lostDomains: string[]; // No longer citing
  consistentDomains: string[]; // Citing in both periods

  // Geographic Diversity (optional)
  geographicDiversity?: Record<string, number>; // { 'US': 50, 'UK': 20 }

  // Recommendations
  recommendations: string[];
}

/**
 * Competitive diversity comparison
 */
export interface CompetitiveDiversityComparison {
  brand: {
    domain: string;
    uniqueDomains: number;
    diversityScore: number;
    totalCitations: number;
  };
  competitors: Array<{
    domain: string;
    uniqueDomains: number;
    diversityScore: number;
    totalCitations: number;
  }>;
  insights: string[];
}

/**
 * Diversity analysis input
 */
export interface DiversityAnalysisInput {
  organizationId: string;
  dateRangeDays?: number; // Default: 30
  previousPeriodDays?: number; // For new/lost domain detection
}

// =====================================================
// Citation Quality Types
// =====================================================

/**
 * Citation quality score
 */
export interface CitationQualityScore {
  citationId: string; // Reference to query result
  query: string;
  citedDomain: string;
  citingDomain: string; // Source that cited the brand

  // Component Scores (0-100)
  domainAuthorityScore: number; // From DA (40%)
  relevanceScore: number; // LLM-based query relevance (30%)
  contextQualityScore: number; // LLM-based context quality (20%)
  positionScore: number; // Position in answer (10%)

  // Overall Quality Score (0-100)
  overallQualityScore: number;

  // LLM Analysis
  relevanceReasoning?: string;
  contextReasoning?: string;

  // Metadata
  scoredAt: string; // ISO timestamp
  scoringVersion: string; // Algorithm version
}

/**
 * Citation context for LLM analysis
 */
export interface CitationContext {
  query: string;
  answerText: string; // Full answer
  citationText: string; // Surrounding text (context)
  citedUrl: string;
  position: number; // Position in citation list (0-indexed)
  totalCitations: number;
}

/**
 * LLM relevance analysis result
 */
export interface RelevanceAnalysisResult {
  relevanceScore: number; // 0-100
  reasoning: string;
  isHighlyRelevant: boolean; // > 70
}

/**
 * LLM context quality analysis result
 */
export interface ContextQualityAnalysisResult {
  contextQualityScore: number; // 0-100
  reasoning: string;
  contextType: 'primary-source' | 'supporting-evidence' | 'passing-mention';
}

/**
 * Aggregate quality analysis
 */
export interface AggregateQualityAnalysis {
  organizationId: string;

  // Overall Metrics
  totalCitations: number;
  citationsScored: number;
  averageQualityScore: number; // 0-100

  // Quality Distribution
  highQualityCitations: number; // Score >= 70
  mediumQualityCitations: number; // Score 40-69
  lowQualityCitations: number; // Score < 40

  // Component Score Averages
  averageDomainAuthorityScore: number;
  averageRelevanceScore: number;
  averageContextQualityScore: number;
  averagePositionScore: number;

  // By Provider
  qualityByProvider: Record<string, number>; // { claude: 85, gpt4: 78 }

  // Top Quality Citations
  topQualityCitations: Array<{
    query: string;
    citingDomain: string;
    qualityScore: number;
  }>;

  // Recommendations
  recommendations: string[];
}

/**
 * Quality scoring input
 */
export interface QualityScoringInput {
  organizationId: string;
  citationIds?: string[]; // Score specific citations, or all if not provided
  forceRescore?: boolean; // Re-score even if already scored
}

/**
 * Batch quality scoring result
 */
export interface BatchQualityScoringResult {
  scored: number;
  skipped: number; // Already scored
  failed: number;
  errors: Array<{
    citationId: string;
    error: string;
  }>;
}

// =====================================================
// Combined Analysis Types
// =====================================================

/**
 * Complete citation analysis (diversity + quality)
 */
export interface CompleteCitationAnalysis {
  organizationId: string;

  // Diversity Metrics
  diversity: CitationDiversityMetrics;

  // Quality Metrics
  quality: AggregateQualityAnalysis;

  // Combined Insights
  overallScore: number; // 0-100 (50% diversity, 50% quality)
  recommendations: string[];
}

// =====================================================
// Database Types
// =====================================================

/**
 * Citation quality score row (for migration)
 */
export interface CitationQualityScoreRow {
  id: string;
  organization_id: string;
  query_result_id: string; // Foreign key to query_results
  query: string;
  cited_domain: string;
  citing_domain: string;

  // Scores
  domain_authority_score: number;
  relevance_score: number;
  context_quality_score: number;
  position_score: number;
  overall_quality_score: number;

  // LLM Analysis
  relevance_reasoning?: string;
  context_reasoning?: string;

  // Metadata
  scored_at: string;
  scoring_version: string;
  created_at: string;
  updated_at: string;
}

// =====================================================
// Error Types
// =====================================================

export type CitationAnalysisErrorCode =
  | 'NO_CITATIONS_FOUND'
  | 'LLM_ANALYSIS_FAILED'
  | 'INVALID_CITATION_ID'
  | 'DATABASE_ERROR';

export class CitationAnalysisError extends Error {
  constructor(
    public code: CitationAnalysisErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'CitationAnalysisError';
  }
}

export function createCitationAnalysisError(
  code: CitationAnalysisErrorCode,
  message: string
): CitationAnalysisError {
  return new CitationAnalysisError(code, message);
}

// =====================================================
// Helper Functions
// =====================================================

/**
 * Extract domain from URL
 */
export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * Calculate diversity score
 *
 * Algorithm:
 * - Unique ratio: 50% (uniqueDomains / totalCitations)
 * - Absolute unique count: 30% (min(uniqueDomains / 50, 1))
 * - Growth: 20% (newDomains / 10)
 */
export function calculateDiversityScore(
  uniqueDomains: number,
  totalCitations: number,
  newDomains: number
): number {
  if (totalCitations === 0) return 0;

  const uniqueRatio = (uniqueDomains / totalCitations) * 50;
  const absoluteScore = Math.min((uniqueDomains / 50) * 30, 30);
  const growthScore = Math.min((newDomains / 10) * 20, 20);

  return Math.round(uniqueRatio + absoluteScore + growthScore);
}

/**
 * Calculate position score (earlier = better)
 */
export function calculatePositionScore(position: number, totalCitations: number): number {
  if (totalCitations === 0) return 0;

  // Position 0 (first) = 100, last position = 0
  const positionPercentile = 1 - position / totalCitations;
  return Math.round(positionPercentile * 100);
}

/**
 * Calculate overall quality score
 *
 * Algorithm:
 * - Domain Authority: 40%
 * - Relevance: 30%
 * - Context Quality: 20%
 * - Position: 10%
 */
export function calculateOverallQualityScore(components: {
  domainAuthorityScore: number;
  relevanceScore: number;
  contextQualityScore: number;
  positionScore: number;
}): number {
  const score =
    components.domainAuthorityScore * 0.4 +
    components.relevanceScore * 0.3 +
    components.contextQualityScore * 0.2 +
    components.positionScore * 0.1;

  return Math.round(score);
}
