/**
 * Competitive Analysis Types
 * Phase 1, Week 3: Competitive Benchmarking
 */

import type { AEOScore } from './aeo-score';

// =====================================================
// Core Types
// =====================================================

export interface CompetitiveBenchmark {
  id: string;
  organizationId: string;
  competitorDomains: string[];
  benchmarkDate: Date;
  clientScore: AEOScore;
  competitorScores: CompetitorScore[];
  rankings: CompetitiveRankings;
  gaps: CompetitiveGaps;
  shareOfVoice?: ShareOfVoice;
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
}

export interface CompetitorScore {
  domain: string;
  organizationName?: string;
  score: AEOScore;
  citationCount?: number;
}

// =====================================================
// Rankings
// =====================================================

export interface CompetitiveRankings {
  overall: DimensionRanking;
  visibility: DimensionRanking;
  contentReadiness: DimensionRanking;
  dataQuality: DimensionRanking;
  aiOptimization: DimensionRanking;
}

export interface DimensionRanking {
  clientRank: number;           // #X (e.g., 6)
  totalBrands: number;          // of N (e.g., 6)
  clientScore: number;          // Client's score (0-100)
  leaderScore: number;          // #1 competitor's score
  leaderDomain: string;         // Domain of #1 competitor
  averageScore: number;         // Industry average
  top3AverageScore: number;     // Average of top 3 competitors
  allScores: BrandScore[];      // All brands sorted by score
}

export interface BrandScore {
  domain: string;
  organizationName?: string;
  score: number;
  rank: number;
  isClient: boolean;
}

// =====================================================
// Gap Analysis
// =====================================================

export interface CompetitiveGaps {
  overall: DimensionGaps;
  visibility: DimensionGaps;
  contentReadiness: DimensionGaps;
  dataQuality: DimensionGaps;
  aiOptimization: DimensionGaps;
}

export interface DimensionGaps {
  toLeader: number;             // Points to #1
  toAverage: number;            // Points to industry average
  toTop3Average: number;        // Points to top 3 average
  percentileRank: number;       // 0-100 (where client stands)
}

// =====================================================
// Share of Voice
// =====================================================

export interface ShareOfVoice {
  totalCitations: number;
  clientCitations: number;
  clientShare: number;          // % (0-100)
  clientRank: number;           // #X of N
  brandShares: BrandShare[];
}

export interface BrandShare {
  domain: string;
  organizationName?: string;
  citationCount: number;
  share: number;                // % (0-100)
  rank: number;
  isClient: boolean;
}

// =====================================================
// Input Types
// =====================================================

export interface CompetitiveBenchmarkInput {
  organizationId: string;
  competitorDomains: string[];  // 5-10 competitor domains
  dateRangeDays?: number;       // Default 90
  includeShareOfVoice?: boolean; // Default true
}

export interface CompetitiveBenchmarkOptions {
  forceRecalculation?: boolean; // Bypass cache
  includeHistoricalComparison?: boolean; // Compare to previous benchmark
}

// =====================================================
// Historical Comparison
// =====================================================

export interface CompetitiveTrend {
  currentBenchmark: CompetitiveBenchmark;
  previousBenchmark?: CompetitiveBenchmark;
  trends: {
    rankChange: number;         // +/- positions
    scoreChange: number;        // +/- points
    gapToLeaderChange: number;  // +/- points
    shareOfVoiceChange: number; // +/- percentage points
    trendDirection: 'improving' | 'declining' | 'stable';
  };
}

// =====================================================
// Error Types
// =====================================================

export interface CompetitiveBenchmarkError {
  code: 'INSUFFICIENT_DATA' | 'INVALID_COMPETITORS' | 'CALCULATION_ERROR' | 'TIMEOUT';
  message: string;
  details?: Record<string, unknown>;
}

// =====================================================
// Validation
// =====================================================

export function validateCompetitorDomains(domains: string[]): boolean {
  if (!Array.isArray(domains)) return false;
  if (domains.length < 1 || domains.length > 20) return false;

  // Check each domain is valid
  const domainRegex = /^[a-z0-9]+([\-\.]{1}[a-z0-9]+)*\.[a-z]{2,}$/i;
  return domains.every((domain) => domainRegex.test(domain));
}

// =====================================================
// Helper Functions
// =====================================================

export function calculatePercentileRank(score: number, allScores: number[]): number {
  const sortedScores = [...allScores].sort((a, b) => a - b);
  const index = sortedScores.findIndex((s) => s >= score);

  if (index === -1) {
    // Score is higher than all others
    return 100;
  }

  return Math.round((index / sortedScores.length) * 100);
}

export function determineTrendDirection(
  current: number,
  previous: number,
  threshold: number = 3
): 'improving' | 'declining' | 'stable' {
  const change = current - previous;

  if (change > threshold) return 'improving';
  if (change < -threshold) return 'declining';
  return 'stable';
}

// =====================================================
// Display Helpers
// =====================================================

export function formatRank(rank: number, total: number): string {
  return `#${rank} of ${total}`;
}

export function formatGap(gap: number): string {
  if (gap === 0) return 'No gap';
  return gap > 0 ? `+${gap} points` : `${gap} points`;
}

export function formatShare(share: number): string {
  return `${share.toFixed(1)}%`;
}
