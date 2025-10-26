/**
 * TypeScript Types for Content Gap Analysis
 * Feature 4: Week 6-7 Implementation
 *
 * Identifies high-value content opportunities by analyzing query coverage
 */

import type { FunnelStage, UserIntent } from './query-generation';

/**
 * Coverage status for a query
 */
export type CoverageStatus = 'covered' | 'partial' | 'missing' | 'competitor_only';

/**
 * Priority level for gap resolution
 */
export type GapPriority = 'critical' | 'high' | 'medium' | 'low';

/**
 * Single query gap analysis
 */
export interface QueryGap {
  query: string;
  taxonomy: {
    funnel: FunnelStage;
    intent: UserIntent;
  };
  coverage: {
    status: CoverageStatus;
    organizationMentions: number; // Your mentions in AI answers
    competitorMentions: number; // Competitor mentions total
    totalMentions: number; // Total mentions across all brands
    coverageScore: number; // 0-100 (organization mentions / total mentions * 100)
  };
  competitors: {
    domain: string;
    mentions: number;
    citationRate: number; // % of queries where they appear
  }[];
  priority: GapPriority;
  estimatedSearchVolume?: number; // Proxy estimate (future enhancement)
  topicCluster?: string; // Topic group this query belongs to
  recommendedAction: string; // e.g., "Create new article", "Expand existing content"
}

/**
 * Topic cluster grouping
 */
export interface TopicCluster {
  id: string;
  name: string;
  queries: string[];
  funnel: FunnelStage;
  intent: UserIntent;
  gapCount: number; // Number of queries with missing/partial coverage
  averageCoverageScore: number; // 0-100
  competitorStrength: number; // 0-100 (how well competitors cover this topic)
  priority: GapPriority;
  recommendedContentType: string; // e.g., "Long-form guide", "Comparison article"
}

/**
 * Content gap analysis input
 */
export interface ContentGapAnalysisInput {
  organizationId: string;
  organizationDomain: string;
  competitorDomains: string[];
  queries: string[]; // Generated queries to analyze
  dateRangeDays?: number; // Default: 90
  minGapThreshold?: number; // Minimum coverage score to consider a gap (default: 30)
}

/**
 * Content gap analysis result
 */
export interface ContentGapAnalysisResult {
  gaps: QueryGap[];
  topicClusters: TopicCluster[];
  summary: {
    totalQueries: number;
    coveredQueries: number;
    partialQueries: number;
    missingQueries: number;
    competitorOnlyQueries: number;
    averageCoverageScore: number;
    criticalGaps: number;
    highPriorityGaps: number;
  };
  recommendations: {
    immediate: string[]; // Critical gaps to address now
    shortTerm: string[]; // High-priority gaps (next 30 days)
    longTerm: string[]; // Medium/low priority (next 90 days)
  };
  metadata: {
    analyzedAt: string;
    dateRange: {
      from: string;
      to: string;
    };
    queryCount: number;
    competitorCount: number;
  };
}

/**
 * Content production plan item
 */
export interface ContentProductionItem {
  topic: string;
  topicCluster: string;
  queries: string[]; // Queries this content addresses
  funnel: FunnelStage;
  intent: UserIntent;
  priority: GapPriority;
  estimatedImpact: number; // 0-100 (based on gaps filled + competitor strength)
  recommendedFormat: string; // e.g., "2000-word guide", "FAQ page", "Comparison table"
  targetWordCount: number;
  suggestedTitle: string;
  keyPoints: string[]; // Main topics to cover
}

/**
 * Content production plan
 */
export interface ContentProductionPlan {
  items: ContentProductionItem[];
  summary: {
    totalPieces: number;
    criticalPieces: number;
    highPriorityPieces: number;
    estimatedTotalWords: number;
    estimatedTimeWeeks: number; // Based on production velocity
  };
  timeline: {
    immediate: ContentProductionItem[]; // Next 2 weeks
    shortTerm: ContentProductionItem[]; // 2-6 weeks
    longTerm: ContentProductionItem[]; // 6-12 weeks
  };
}
