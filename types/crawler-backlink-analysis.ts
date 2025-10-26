/**
 * Crawler & Backlink Analysis Types
 * Phase 8: Source Intelligence - Week 4
 *
 * Type definitions for AI crawler analytics and backlink analysis
 */

// =====================================================
// Crawler Analytics Types
// =====================================================

/**
 * AI crawler types
 */
export type CrawlerType = 'gptbot' | 'claude-web' | 'google-extended' | 'perplexity' | 'other';

/**
 * Crawler log entry
 */
export interface CrawlerLog {
  id: string;
  organizationId: string;
  domain: string;
  crawlerType: CrawlerType;
  userAgent: string;
  ipAddress?: string;
  urlPath: string;
  httpMethod: string;
  statusCode?: number;
  responseTimeMs?: number;
  crawledAt: string; // ISO timestamp
  createdAt: string;
  updatedAt: string;
}

/**
 * Crawler analytics (aggregate metrics)
 */
export interface CrawlerAnalytics {
  organizationId: string;
  domain?: string; // Optional: analytics for specific domain

  // Overall Metrics
  totalCrawls: number;
  uniqueCrawlers: number;
  uniquePages: number;

  // Crawler Distribution
  crawlerDistribution: Array<{
    crawlerType: CrawlerType;
    crawlCount: number;
    percentage: number;
    lastCrawl: string; // ISO timestamp
  }>;

  // Temporal Analysis
  crawlsLast7Days: number;
  crawlsLast30Days: number;
  averageCrawlsPerDay: number;

  // Performance Metrics
  averageResponseTimeMs: number;
  successRate: number; // % of 2xx status codes
  errorRate: number; // % of 4xx/5xx status codes

  // Popular Pages
  topCrawledPages: Array<{
    urlPath: string;
    crawlCount: number;
    crawlers: CrawlerType[];
  }>;

  // Error Analysis
  topErrors: Array<{
    statusCode: number;
    count: number;
    pages: string[];
  }>;

  // Insights
  insights: string[];
}

/**
 * Crawler pattern analysis
 */
export interface CrawlerPattern {
  crawlerType: CrawlerType;

  // Frequency
  crawlFrequency: 'daily' | 'weekly' | 'monthly' | 'irregular';
  averageCrawlInterval: number; // Hours between crawls

  // Depth
  pagesPerSession: number;
  maxDepth: number; // Max URL path depth

  // Behavior
  mostCrawledPaths: string[];
  crawlTimes: Array<{
    hour: number; // 0-23
    crawlCount: number;
  }>;

  // Health
  successRate: number;
  commonErrors: number[];
}

/**
 * Crawler detection result
 */
export interface CrawlerDetectionResult {
  isCrawler: boolean;
  crawlerType: CrawlerType;
  confidence: number; // 0-100
  detectedFrom: 'user-agent' | 'ip-range' | 'behavior';
}

// =====================================================
// Backlink Analysis Types
// =====================================================

/**
 * Backlink
 */
export interface Backlink {
  id: string;
  organizationId: string;

  // Source (linking to us)
  sourceDomain: string;
  sourceUrl: string;

  // Target (our content)
  targetDomain: string;
  targetUrl: string;

  // Link Details
  anchorText?: string;
  isDofollow: boolean;

  // Quality Metrics
  domainRating?: number; // DR from Ahrefs or DA from Moz (0-100)
  urlRating?: number; // UR from Ahrefs (0-100)
  referringDomains?: number;

  // Citation Correlation
  isCited: boolean; // True if also appears as AI citation

  // Provider
  provider: 'ahrefs' | 'moz';

  // Timestamps
  firstSeen: string; // ISO timestamp
  lastChecked: string; // ISO timestamp
  createdAt: string;
  updatedAt: string;
}

/**
 * Backlink profile (aggregate metrics)
 */
export interface BacklinkProfile {
  organizationId: string;
  domain?: string; // Optional: profile for specific domain

  // Overall Metrics
  totalBacklinks: number;
  uniqueReferringDomains: number;
  totalReferringDomains: number; // Sum of referring_domains
  averageDomainRating: number;

  // Quality Distribution
  highQualityBacklinks: number; // DR/DA >= 70
  mediumQualityBacklinks: number; // DR/DA 40-69
  lowQualityBacklinks: number; // DR/DA < 40

  // Link Types
  dofollowBacklinks: number;
  nofollowBacklinks: number;
  dofollowPercentage: number;

  // Citation Correlation
  backlinksCited: number; // Also appear as AI citations
  citationCorrelationRate: number; // % of backlinks that are cited

  // Top Backlinks
  topBacklinks: Array<{
    sourceDomain: string;
    sourceUrl: string;
    anchorText?: string;
    domainRating?: number;
    isCited: boolean;
  }>;

  // Insights
  insights: string[];
}

/**
 * Backlink opportunity (high DR domains not yet citing)
 */
export interface BacklinkOpportunity {
  domain: string;
  domainRating: number;
  hasBacklink: boolean; // True if we have backlink
  isCiting: boolean; // True if citing in AI answers
  referringDomains: number;

  // Opportunity Type
  opportunityType: 'backlink-only' | 'citation-only' | 'neither';

  // Recommendation
  priority: 'high' | 'medium' | 'low';
  recommendation: string;
}

/**
 * Citation-backlink correlation analysis
 */
export interface CitationBacklinkCorrelation {
  organizationId: string;

  // Overlap Analysis
  domainsWithBoth: number; // Have backlink AND cite in AI
  domainsBacklinkOnly: number; // Have backlink but don't cite
  domainsCitationOnly: number; // Cite but no backlink

  // Quality Analysis
  citedBacklinkQuality: number; // Avg DR of backlinks that also cite
  uncitedBacklinkQuality: number; // Avg DR of backlinks that don't cite

  // Opportunities
  highPriorityOpportunities: BacklinkOpportunity[];

  // Insights
  insights: string[];
}

/**
 * Ahrefs backlink data (API response)
 */
export interface AhrefsBacklinkData {
  url_from: string; // Source URL
  url_to: string; // Target URL
  anchor: string; // Anchor text
  domain_rating: number; // DR (0-100)
  url_rating: number; // UR (0-100)
  ahrefs_rank: number;
  first_seen: string; // YYYY-MM-DD
  last_check: string; // YYYY-MM-DD
  http_code: number;
  is_dofollow: boolean;
  is_content: boolean;
  referring_domains: number;
}

/**
 * Moz backlink data (API response)
 */
export interface MozBacklinkData {
  source_url: string;
  target_url: string;
  anchor_text: string;
  domain_authority: number; // DA (0-100)
  page_authority: number; // PA (0-100)
  spam_score: number; // 0-100
  first_seen: string; // Unix timestamp
  last_crawled: string; // Unix timestamp
  is_nofollow: boolean;
  external_links: number;
}

// =====================================================
// Database Types (snake_case)
// =====================================================

/**
 * Crawler log row (database)
 */
export interface CrawlerLogRow {
  id: string;
  organization_id: string;
  domain: string;
  crawler_type: string;
  user_agent: string;
  ip_address?: string;
  url_path: string;
  http_method: string;
  status_code?: number;
  response_time_ms?: number;
  crawled_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * Backlink row (database)
 */
export interface BacklinkRow {
  id: string;
  organization_id: string;
  source_domain: string;
  source_url: string;
  target_domain: string;
  target_url: string;
  anchor_text?: string;
  is_dofollow: boolean;
  domain_rating?: number;
  url_rating?: number;
  referring_domains?: number;
  is_cited: boolean;
  provider: string;
  first_seen: string;
  last_checked: string;
  created_at: string;
  updated_at: string;
}

// =====================================================
// Input/Output Types
// =====================================================

/**
 * Crawler analytics input
 */
export interface CrawlerAnalyticsInput {
  organizationId: string;
  domain?: string; // Optional: analyze specific domain
  dateRangeDays?: number; // Default: 30
}

/**
 * Backlink analysis input
 */
export interface BacklinkAnalysisInput {
  organizationId: string;
  domain?: string; // Optional: analyze specific domain
  forceRefresh?: boolean; // Force API call instead of using cached data
}

/**
 * Backlink fetch input
 */
export interface BacklinkFetchInput {
  domain: string;
  limit?: number; // Max backlinks to fetch
  provider?: 'ahrefs' | 'moz'; // Default: ahrefs
}

/**
 * Crawler log input
 */
export interface CrawlerLogInput {
  organizationId: string;
  domain: string;
  userAgent: string;
  urlPath: string;
  ipAddress?: string;
  httpMethod?: string;
  statusCode?: number;
  responseTimeMs?: number;
  crawledAt?: string;
}

// =====================================================
// Error Types
// =====================================================

export type CrawlerBacklinkErrorCode =
  | 'CRAWLER_NOT_DETECTED'
  | 'INVALID_USER_AGENT'
  | 'API_KEY_MISSING'
  | 'API_REQUEST_FAILED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INVALID_DOMAIN'
  | 'NO_BACKLINKS_FOUND'
  | 'DATABASE_ERROR';

export class CrawlerBacklinkError extends Error {
  constructor(
    public code: CrawlerBacklinkErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'CrawlerBacklinkError';
  }
}

export function createCrawlerBacklinkError(
  code: CrawlerBacklinkErrorCode,
  message: string
): CrawlerBacklinkError {
  return new CrawlerBacklinkError(code, message);
}

// =====================================================
// Helper Functions
// =====================================================

/**
 * Map crawler log row to CrawlerLog
 */
export function mapRowToCrawlerLog(row: CrawlerLogRow): CrawlerLog {
  return {
    id: row.id,
    organizationId: row.organization_id,
    domain: row.domain,
    crawlerType: row.crawler_type as CrawlerType,
    userAgent: row.user_agent,
    ipAddress: row.ip_address,
    urlPath: row.url_path,
    httpMethod: row.http_method,
    statusCode: row.status_code,
    responseTimeMs: row.response_time_ms,
    crawledAt: row.crawled_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Map backlink row to Backlink
 */
export function mapRowToBacklink(row: BacklinkRow): Backlink {
  return {
    id: row.id,
    organizationId: row.organization_id,
    sourceDomain: row.source_domain,
    sourceUrl: row.source_url,
    targetDomain: row.target_domain,
    targetUrl: row.target_url,
    anchorText: row.anchor_text,
    isDofollow: row.is_dofollow,
    domainRating: row.domain_rating,
    urlRating: row.url_rating,
    referringDomains: row.referring_domains,
    isCited: row.is_cited,
    provider: row.provider as 'ahrefs' | 'moz',
    firstSeen: row.first_seen,
    lastChecked: row.last_checked,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Detect crawler type from User-Agent
 */
export function detectCrawlerType(userAgent: string): CrawlerType {
  const ua = userAgent.toLowerCase();

  if (ua.includes('gptbot')) return 'gptbot';
  if (ua.includes('claude') || ua.includes('anthropic')) return 'claude-web';
  if (ua.includes('google-extended')) return 'google-extended';
  if (ua.includes('perplexity')) return 'perplexity';

  return 'other';
}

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
 * Calculate citation correlation rate
 */
export function calculateCitationCorrelationRate(
  backlinksCited: number,
  totalBacklinks: number
): number {
  if (totalBacklinks === 0) return 0;
  return Math.round((backlinksCited / totalBacklinks) * 100);
}

/**
 * Classify backlink opportunity priority
 */
export function classifyOpportunityPriority(
  domainRating: number,
  hasBacklink: boolean,
  isCiting: boolean
): 'high' | 'medium' | 'low' {
  // High DR domain (70+) with backlink but not citing
  if (domainRating >= 70 && hasBacklink && !isCiting) return 'high';

  // High DR domain (70+) without backlink or citation
  if (domainRating >= 70 && !hasBacklink && !isCiting) return 'high';

  // Medium DR domain (40-69) with backlink but not citing
  if (domainRating >= 40 && domainRating < 70 && hasBacklink && !isCiting) return 'medium';

  // Everything else is low priority
  return 'low';
}
