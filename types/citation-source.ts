/**
 * Type definitions for Citation Source Analysis (Feature 5)
 *
 * Domain authority metrics, trust scoring, and citation diversity analysis
 */

/**
 * Domain authority metrics from external APIs
 */
export interface DomainCitation {
  id: string;
  organizationId: string;
  domain: string;
  domainAuthority: number | null; // Moz DA (0-100)
  domainRating: number | null; // Ahrefs DR (0-100)
  trustScore: number | null; // Composite score (0-100)
  industryRelevance: string | null;
  spamScore: number | null; // Moz spam score (0-100, lower is better)
  totalCitations: number;
  metadata: DomainMetadata;
  lastUpdated: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Additional domain metadata from Moz/Ahrefs APIs
 */
export interface DomainMetadata {
  // Moz metrics
  mozRank?: number;
  externalBacklinks?: number;
  linkingRootDomains?: number;

  // Ahrefs metrics
  ahrefsRank?: number;
  organicTraffic?: number;
  organicKeywords?: number;
  referringDomains?: number;
  doFollowBacklinks?: number;

  // Additional context
  primaryLanguage?: string;
  countryCode?: string;
  lastCrawled?: string;

  [key: string]: any; // Allow additional API data
}

/**
 * Authority tier classification
 */
export type AuthorityTier = 'elite' | 'high' | 'medium' | 'low' | 'unknown';

/**
 * Citation source with enriched authority data
 */
export interface EnrichedCitationSource {
  domain: string;
  authorityMetrics: {
    domainAuthority: number | null;
    domainRating: number | null;
    trustScore: number | null;
    spamScore: number | null;
    tier: AuthorityTier;
  };
  citationStats: {
    totalCitations: number;
    averagePosition: number; // Average position in LLM responses
    citationRate: number; // Percentage of queries where cited (0-100)
    citationVelocity?: number; // Citations per day over last 30 days
  };
  industryRelevance: string | null;
  lastUpdated: Date;
}

/**
 * Citation diversity metrics for a query or query set
 */
export interface CitationDiversityMetrics {
  totalSources: number;
  uniqueDomains: number;
  authorityDistribution: {
    elite: number; // Count of citations from elite domains (DA/DR > 80)
    high: number; // Count of citations from high-authority domains (60-80)
    medium: number; // Count of citations from medium-authority domains (40-59)
    low: number; // Count of citations from low-authority domains (< 40)
    unknown: number; // Count of citations from unknown domains
  };
  averageTrustScore: number;
  topSources: EnrichedCitationSource[]; // Top 10 sources by citation count
  diversityScore: number; // 0-100, higher = more diverse sources
}

/**
 * Source analysis for a specific query
 */
export interface QuerySourceAnalysis {
  queryId: string;
  queryText: string;
  totalCitations: number;
  sources: EnrichedCitationSource[];
  diversityMetrics: CitationDiversityMetrics;
  authorityScore: number; // 0-100, weighted by citation authority
  recommendations: string[];
}

/**
 * Aggregate source analysis across multiple queries
 */
export interface AggregateSourceAnalysis {
  organizationId: string;
  dateRangeDays: number;
  totalQueries: number;
  totalCitations: number;
  overallDiversityMetrics: CitationDiversityMetrics;
  averageAuthorityScore: number;
  topPerformingDomains: EnrichedCitationSource[];
  weakestDomains: EnrichedCitationSource[];
  recommendations: SourceRecommendation[];
}

/**
 * Recommendation for improving citation sources
 */
export interface SourceRecommendation {
  type: 'build_backlinks' | 'improve_content' | 'target_high_authority' | 'increase_diversity';
  priority: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  targetDomains?: string[];
  expectedImpact: string;
}

/**
 * Input for source authority enrichment
 */
export interface SourceEnrichmentInput {
  organizationId: string;
  domains: string[];
  forceRefresh?: boolean; // Force API call even if cached data exists
}

/**
 * Result of source enrichment
 */
export interface SourceEnrichmentResult {
  enrichedDomains: DomainCitation[];
  cacheHits: number;
  apiCalls: number;
  errors: { domain: string; error: string }[];
  totalCost: number; // Estimated API cost in USD
}

/**
 * Moz API response types
 */
export interface MozMetrics {
  domain: string;
  domainAuthority: number;
  spamScore: number;
  mozRank: number;
  externalBacklinks: number;
  linkingRootDomains: number;
}

/**
 * Ahrefs API response types
 */
export interface AhrefsMetrics {
  domain: string;
  domainRating: number;
  ahrefsRank: number;
  organicTraffic: number;
  organicKeywords: number;
  referringDomains: number;
  doFollowBacklinks: number;
}

/**
 * Citation source analysis input
 */
export interface CitationSourceAnalysisInput {
  organizationId: string;
  queryIds?: string[]; // Specific queries to analyze, or all if omitted
  dateRangeDays?: number; // Analyze queries from last N days
  minCitations?: number; // Only analyze queries with at least N citations
}

/**
 * Citation source analysis result
 */
export interface CitationSourceAnalysisResult {
  organizationId: string;
  dateRangeDays: number;
  queriesAnalyzed: number;
  queryAnalyses: QuerySourceAnalysis[];
  aggregateAnalysis: AggregateSourceAnalysis;
  generatedAt: Date;
}
