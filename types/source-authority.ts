/**
 * Source Authority Types
 * Phase 8: Source Intelligence - Week 1
 *
 * Type definitions for domain authority and citation source analysis
 */

// =====================================================
// Core Types
// =====================================================

/**
 * Citation Source (application interface, camelCase)
 */
export interface CitationSource {
  id: string;
  organizationId: string;
  domain: string;

  // Authority Metrics
  domainAuthority?: number; // Moz DA (0-100)
  domainRating?: number; // Ahrefs DR (0-100)
  referringDomains?: number; // Total backlinks
  organicTraffic?: number; // Estimated monthly organic traffic

  // Trust Metrics (Majestic)
  trustFlow?: number; // Majestic TF (0-100)
  citationFlow?: number; // Majestic CF (0-100)

  // Spam Detection
  spamScore?: number; // Moz spam score (0-100)

  // Metadata
  lastUpdated: string; // ISO timestamp
  metadata?: Record<string, unknown>;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

/**
 * Citation Source Row (database row, snake_case)
 */
export interface CitationSourceRow {
  id: string;
  organization_id: string;
  domain: string;

  domain_authority?: number;
  domain_rating?: number;
  referring_domains?: number;
  organic_traffic?: number;

  trust_flow?: number;
  citation_flow?: number;

  spam_score?: number;

  last_updated: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

// =====================================================
// External API Response Types
// =====================================================

/**
 * Moz API Response (Links API)
 */
export interface MozDomainMetrics {
  domain_authority: number; // 0-100
  spam_score: number; // 0-100
  external_links_to_subdomain: number; // Referring domains
  page_authority: number; // 0-100 (optional)
}

/**
 * Ahrefs API Response (Domain Rating)
 */
export interface AhrefsDomainMetrics {
  domain_rating: number; // 0-100
  backlinks: number;
  referring_domains: number;
  organic_traffic: number;
}

/**
 * Authority Metrics (unified interface for any provider)
 */
export interface AuthorityMetrics {
  domain: string;
  domainAuthority?: number; // Moz
  domainRating?: number; // Ahrefs
  referringDomains?: number;
  organicTraffic?: number;
  spamScore?: number; // Moz
  provider: 'moz' | 'ahrefs' | 'manual';
  lastUpdated: string; // ISO timestamp
}

// =====================================================
// Analysis Result Types
// =====================================================

/**
 * Authority Analysis Result
 */
export interface AuthorityAnalysis {
  organizationId: string;

  // Overall Metrics
  totalSources: number;
  sourcesWithAuthority: number; // Have DA or DR data
  averageDA: number; // 0-100 (average of all sources with DA)
  medianDA: number; // 0-100 (median of all sources with DA)

  // Authority Distribution
  highAuthorityCount: number; // DA >= 70
  mediumAuthorityCount: number; // DA 40-69
  lowAuthorityCount: number; // DA < 40

  // Top Sources
  topSources: Array<{
    domain: string;
    domainAuthority: number;
    referringDomains: number;
    spamScore: number;
  }>;

  // Opportunities
  opportunities: string[]; // High-DA domains not yet citing

  // Quality Metrics
  averageSpamScore: number; // 0-100 (lower is better)
  highQualityPercentage: number; // % with DA >= 70

  // Recommendations
  recommendations: string[];
}

/**
 * Competitive Authority Comparison
 */
export interface CompetitiveAuthorityComparison {
  brand: {
    domain: string;
    averageDA: number;
    totalSources: number;
    highAuthorityCount: number;
  };
  competitors: Array<{
    domain: string;
    averageDA: number;
    totalSources: number;
    highAuthorityCount: number;
  }>;
  insights: string[];
}

// =====================================================
// Input Types (DTOs)
// =====================================================

/**
 * Create Citation Source Input
 */
export interface CreateCitationSourceInput {
  organizationId: string;
  domain: string;

  // Optional metrics (can be added later)
  domainAuthority?: number;
  domainRating?: number;
  referringDomains?: number;
  organicTraffic?: number;
  trustFlow?: number;
  citationFlow?: number;
  spamScore?: number;

  metadata?: Record<string, unknown>;
}

/**
 * Update Citation Source Input
 */
export interface UpdateCitationSourceInput {
  domainAuthority?: number;
  domainRating?: number;
  referringDomains?: number;
  organicTraffic?: number;
  trustFlow?: number;
  citationFlow?: number;
  spamScore?: number;
  lastUpdated?: string; // ISO timestamp
  metadata?: Record<string, unknown>;
}

// =====================================================
// Filter/Query Types
// =====================================================

/**
 * Citation Source Filters
 */
export interface CitationSourceFilters {
  organizationId: string;
  minDomainAuthority?: number; // Filter by minimum DA
  maxSpamScore?: number; // Filter by maximum spam score
  hasMetrics?: boolean; // Only return sources with DA/DR data
  limit?: number;
  offset?: number;
}

// =====================================================
// Error Types
// =====================================================

export type SourceAuthorityErrorCode =
  | 'DUPLICATE_DOMAIN'
  | 'SOURCE_NOT_FOUND'
  | 'DATABASE_ERROR'
  | 'MOZ_API_ERROR'
  | 'AHREFS_API_ERROR'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INVALID_DOMAIN';

export class SourceAuthorityError extends Error {
  constructor(
    public code: SourceAuthorityErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'SourceAuthorityError';
  }
}

export function createSourceAuthorityError(
  code: SourceAuthorityErrorCode,
  message: string
): SourceAuthorityError {
  return new SourceAuthorityError(code, message);
}

// =====================================================
// Validation Types
// =====================================================

/**
 * Validate Citation Source
 */
export function isValidDomain(domain: string): boolean {
  // Basic domain validation (could be more sophisticated)
  const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/i;
  return domainRegex.test(domain);
}

export function isValidDomainAuthority(da: number | undefined): boolean {
  if (da === undefined) return true;
  return da >= 0 && da <= 100;
}

export function isValidSpamScore(spam: number | undefined): boolean {
  if (spam === undefined) return true;
  return spam >= 0 && spam <= 100;
}
