/**
 * TypeScript Types for Competitive Benchmarking
 * Feature 2: Week 3 Implementation
 *
 * Defines types for competitor analysis, share of voice, and gap analysis
 */

/**
 * Individual competitor's AEO score and metrics
 */
export interface CompetitorScore {
  domain: string;
  overall: number; // 0-100
  visibility: number; // 0-100
  contentReadiness: number; // 0-100
  dataQuality: number; // 0-100
  aiOptimization: number; // 0-100
  status: 'critical' | 'needsImprovement' | 'good' | 'excellent';
  citationCount: number;
  mentionShare: number; // % of total mentions (0-100)
}

/**
 * Market position metrics
 */
export interface MarketPosition {
  rank: number; // Current position (1-based)
  totalCompetitors: number; // Total number of competitors analyzed
  percentile: number; // Percentile rank (0-100)
}

/**
 * Gap analysis metrics
 */
export interface GapAnalysis {
  gapToLeader: number; // Points difference to #1 competitor
  gapToAverage: number; // Points difference to industry average
  gapToTop3Average: number; // Points difference to top 3 average
  leaderDomain: string; // Domain of #1 competitor
  industryAverage: number; // Average score across all competitors
  top3Average: number; // Average score of top 3 competitors
}

/**
 * Share of voice metrics
 */
export interface ShareOfVoice {
  organizationCitations: number; // Total citations for organization
  totalCitations: number; // Total citations across all competitors
  mentionShare: number; // % of total mentions (0-100)
  herfindahlIndex: number; // Market concentration (0-10000, higher = more concentrated)
}

/**
 * Complete competitive benchmark result
 */
export interface CompetitiveBenchmark {
  organization: {
    domain: string;
    score: {
      overall: number;
      visibility: number;
      contentReadiness: number;
      dataQuality: number;
      aiOptimization: number;
      status: 'critical' | 'needsImprovement' | 'good' | 'excellent';
    };
    citationCount: number;
  };
  competitors: CompetitorScore[];
  marketPosition: MarketPosition;
  shareOfVoice: ShareOfVoice;
  gapAnalysis: GapAnalysis;
  metadata: {
    queryCount: number;
    dateRange: {
      from: string;
      to: string;
    };
    timestamp: string;
  };
}

/**
 * Input parameters for competitive analysis
 */
export interface CompetitiveBenchmarkInput {
  organizationId: string;
  organizationDomain: string; // Primary domain for the organization
  competitorDomains: string[]; // List of competitor domains to analyze
  dateRangeDays?: number; // Default: 90
}

/**
 * Breakdown for display purposes
 */
export interface CompetitiveBenchmarkBreakdown {
  benchmark: CompetitiveBenchmark;
}
