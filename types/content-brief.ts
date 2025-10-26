/**
 * Content Brief Types
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Types for auto-generated content briefs from competitive gap analysis.
 */

// =====================================================
// Core Types
// =====================================================

export type FunnelStage = 'awareness' | 'consideration' | 'decision';

export type ContentFormat = 'article' | 'guide' | 'faq' | 'comparison' | 'howto' | 'listicle';

export type ContentBriefStatus = 'draft' | 'content_generated' | 'reviewed' | 'published';

/**
 * Competitive insight from gap analysis
 */
export interface CompetitiveInsight {
  leaderDomain: string;
  leaderCitations: number;
  clientCitations: number;
  gap: number; // Points difference
  competitorStrategies?: {
    domain: string;
    wordCount?: number;
    format?: string;
    topics?: string[];
  }[];
}

/**
 * AEO optimization recommendations
 */
export interface AEORecommendations {
  structuredData: string[]; // ['FAQ', 'HowTo', 'Article']
  entities: string[]; // Key entities to mention
  citations: string[]; // Authoritative sources to link
  answerQuality: {
    directAnswer: string; // First paragraph should be direct answer
    depth: 'basic' | 'moderate' | 'comprehensive';
    examples: boolean; // Should include examples
    visualsRecommended: boolean; // Should include images/diagrams
  };
}

/**
 * Content brief from competitive gap analysis
 */
export interface ContentBrief {
  id: string;
  organizationId: string;
  competitiveBenchmarkId?: string;

  // Brief Details
  targetQuery: string;
  funnelStage: FunnelStage;
  keyTopics: string[];
  wordCountMin: number;
  wordCountMax: number;
  contentFormat: ContentFormat;
  priorityScore: number; // 0-100

  // Context
  competitiveInsight?: CompetitiveInsight;
  aeoRecommendations?: AEORecommendations;

  // Status
  status: ContentBriefStatus;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
}

// =====================================================
// Input Types
// =====================================================

/**
 * Input for generating content briefs from competitive benchmark
 */
export interface GenerateContentBriefsInput {
  competitiveBenchmarkId: string;
  organizationId: string;
  maxBriefs?: number; // Default: 10
  minPriorityScore?: number; // Default: 50 (only generate briefs with priority >= 50)
  funnelStageFilter?: FunnelStage[]; // Optional: only generate briefs for specific funnel stages
}

/**
 * Input for creating a manual content brief
 */
export interface CreateContentBriefInput {
  organizationId: string;
  targetQuery: string;
  funnelStage: FunnelStage;
  keyTopics: string[];
  wordCountMin: number;
  wordCountMax: number;
  contentFormat: ContentFormat;
  competitiveInsight?: CompetitiveInsight;
  aeoRecommendations?: AEORecommendations;
}

// =====================================================
// Analysis Types (Internal)
// =====================================================

/**
 * Query gap identified from competitive analysis
 */
export interface QueryGap {
  query: string;
  organizationCitations: number;
  competitorCitations: number;
  gap: number; // Negative = organization losing
  leaderDomain: string;
  leaderCitations: number;
  queryComplexity: 'simple' | 'moderate' | 'complex';
  funnelStage: FunnelStage;
  estimatedValue: number; // Priority score (0-100)
}

/**
 * Brief prioritization factors
 */
export interface BriefPrioritizationFactors {
  gapMagnitude: number; // 0-100 (larger gap = higher score)
  citationFrequency: number; // 0-100 (more competitor citations = higher value)
  funnelStageValue: number; // 0-100 (decision > consideration > awareness)
  contentFeasibility: number; // 0-100 (how feasible is the content to create)
}

// =====================================================
// Export Types
// =====================================================

export type ContentBriefExportFormat = 'json' | 'csv' | 'pdf';

export interface ContentBriefExportOptions {
  format: ContentBriefExportFormat;
  briefIds: string[];
  includeCompetitiveInsight?: boolean; // Default: true
  includeAEORecommendations?: boolean; // Default: true
}

// =====================================================
// Helper Functions
// =====================================================

/**
 * Determine funnel stage from query intent keywords
 */
export function determineFunnelStage(query: string): FunnelStage {
  const lowerQuery = query.toLowerCase();

  // Decision stage keywords
  const decisionKeywords = ['buy', 'price', 'pricing', 'cost', 'best', 'top', 'review', 'vs', 'versus', 'comparison'];
  if (decisionKeywords.some(keyword => lowerQuery.includes(keyword))) {
    return 'decision';
  }

  // Consideration stage keywords
  const considerationKeywords = ['how to', 'guide', 'tutorial', 'tips', 'benefits', 'features', 'advantages'];
  if (considerationKeywords.some(keyword => lowerQuery.includes(keyword))) {
    return 'consideration';
  }

  // Default to awareness
  return 'awareness';
}

/**
 * Recommend word count based on query complexity and competitor data
 */
export function recommendWordCount(
  queryComplexity: 'simple' | 'moderate' | 'complex',
  competitorMedianWordCount?: number
): { min: number; max: number } {
  // Base recommendations
  const baseRanges = {
    simple: { min: 800, max: 1200 },
    moderate: { min: 1500, max: 2000 },
    complex: { min: 2500, max: 3500 },
  };

  const base = baseRanges[queryComplexity];

  // Adjust based on competitor data (aim for 10-20% longer)
  if (competitorMedianWordCount) {
    const targetMin = Math.round(competitorMedianWordCount * 1.1);
    const targetMax = Math.round(competitorMedianWordCount * 1.2);
    return { min: Math.max(base.min, targetMin), max: Math.max(base.max, targetMax) };
  }

  return base;
}

/**
 * Determine query complexity based on query length and keywords
 */
export function determineQueryComplexity(query: string): 'simple' | 'moderate' | 'complex' {
  const wordCount = query.split(' ').length;

  if (wordCount <= 3) return 'simple';
  if (wordCount <= 6) return 'moderate';
  return 'complex';
}

/**
 * Recommend content format based on query type
 */
export function recommendContentFormat(query: string): ContentFormat {
  const lowerQuery = query.toLowerCase();

  if (lowerQuery.includes('how to')) return 'howto';
  if (lowerQuery.includes('vs') || lowerQuery.includes('versus') || lowerQuery.includes('comparison')) return 'comparison';
  if (lowerQuery.includes('best') || lowerQuery.includes('top')) return 'listicle';
  if (lowerQuery.includes('what is') || lowerQuery.includes('what are')) return 'faq';
  if (lowerQuery.includes('guide') || lowerQuery.includes('tutorial')) return 'guide';

  return 'article'; // Default
}

/**
 * Calculate priority score from prioritization factors
 */
export function calculatePriorityScore(factors: BriefPrioritizationFactors): number {
  const weights = {
    gapMagnitude: 0.4,
    citationFrequency: 0.3,
    funnelStageValue: 0.2,
    contentFeasibility: 0.1,
  };

  const score = Math.round(
    factors.gapMagnitude * weights.gapMagnitude +
    factors.citationFrequency * weights.citationFrequency +
    factors.funnelStageValue * weights.funnelStageValue +
    factors.contentFeasibility * weights.contentFeasibility
  );

  return Math.max(0, Math.min(100, score)); // Clamp to 0-100
}

/**
 * Get funnel stage value (decision > consideration > awareness)
 */
export function getFunnelStageValue(stage: FunnelStage): number {
  const values = {
    decision: 100,
    consideration: 60,
    awareness: 30,
  };
  return values[stage];
}

// =====================================================
// Validation
// =====================================================

export function validateContentBriefInput(input: CreateContentBriefInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!input.targetQuery || input.targetQuery.trim().length === 0) {
    errors.push('Target query is required');
  }

  if (input.keyTopics.length === 0) {
    errors.push('At least one key topic is required');
  }

  if (input.wordCountMin <= 0) {
    errors.push('Minimum word count must be positive');
  }

  if (input.wordCountMax < input.wordCountMin) {
    errors.push('Maximum word count must be >= minimum word count');
  }

  if (input.wordCountMax > 10000) {
    errors.push('Maximum word count should not exceed 10,000 words');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
