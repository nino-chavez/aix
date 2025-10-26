/**
 * Content Brief Service
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Generates prioritized content briefs from competitive gap analysis.
 */

import { createClient } from '@/lib/supabase/server';
import type { CompetitiveBenchmark } from '@/types/competitive-benchmark';
import type {
  ContentBrief,
  GenerateContentBriefsInput,
  CreateContentBriefInput,
  QueryGap,
  BriefPrioritizationFactors,
  CompetitiveInsight,
  AEORecommendations,
} from '@/types/content-brief';
import {
  determineFunnelStage,
  recommendWordCount,
  determineQueryComplexity,
  recommendContentFormat,
  calculatePriorityScore,
  getFunnelStageValue,
} from '@/types/content-brief';

/**
 * Citation data structure from database
 */
interface Citation {
  domain?: string;
  url?: string;
}

interface QueryExecution {
  provider: string;
  citations?: Citation[];
  query?: string;
}

interface QueryWithExecutions {
  id: string;
  query: string;
  query_executions: QueryExecution[];
}

/**
 * Generate content briefs from competitive benchmark
 *
 * Analyzes gaps in competitive benchmark and creates prioritized content briefs.
 */
export async function generateContentBriefs(
  input: GenerateContentBriefsInput
): Promise<ContentBrief[]> {
  const {
    competitiveBenchmarkId,
    organizationId,
    maxBriefs = 10,
    minPriorityScore = 50,
    funnelStageFilter,
  } = input;

  // 1. Fetch competitive benchmark
  const supabase = await createClient();

  const { data: benchmark, error: benchmarkError } = await supabase
    .from('competitive_benchmarks')
    .select('*')
    .eq('id', competitiveBenchmarkId)
    .eq('organization_id', organizationId)
    .single();

  if (benchmarkError || !benchmark) {
    throw new Error(`Failed to fetch competitive benchmark: ${benchmarkError?.message || 'Not found'}`);
  }

  // 2. Fetch queries for gap analysis
  const dateFrom = new Date(benchmark.created_at);
  dateFrom.setDate(dateFrom.getDate() - 90); // 90 days before benchmark

  const { data: queries, error: queriesError } = await supabase
    .from('queries')
    .select('id, query, query_executions(provider, citations)')
    .eq('organization_id', organizationId)
    .eq('status', 'completed')
    .gte('created_at', dateFrom.toISOString())
    .order('created_at', { ascending: false });

  if (queriesError) {
    throw new Error(`Failed to fetch queries: ${queriesError.message}`);
  }

  if (!queries || queries.length === 0) {
    return []; // No queries to analyze
  }

  const typedQueries = queries as unknown as QueryWithExecutions[];

  // 3. Analyze query gaps
  const queryGaps = analyzeQueryGaps(
    benchmark.client_score.domain,
    benchmark.competitor_domains,
    typedQueries
  );

  // 4. Generate and prioritize briefs
  let briefs = queryGaps.map((gap) => createBriefFromGap(gap, organizationId, competitiveBenchmarkId));

  // 5. Filter by funnel stage if specified
  if (funnelStageFilter && funnelStageFilter.length > 0) {
    briefs = briefs.filter((brief) => funnelStageFilter.includes(brief.funnelStage));
  }

  // 6. Filter by minimum priority score
  briefs = briefs.filter((brief) => brief.priorityScore >= minPriorityScore);

  // 7. Sort by priority (descending) and limit
  briefs.sort((a, b) => b.priorityScore - a.priorityScore);
  briefs = briefs.slice(0, maxBriefs);

  // 8. Save briefs to database
  const savedBriefs: ContentBrief[] = [];
  for (const brief of briefs) {
    const { data: savedBrief, error: saveError } = await supabase
      .from('content_briefs')
      .insert({
        organization_id: brief.organizationId,
        competitive_benchmark_id: brief.competitiveBenchmarkId,
        target_query: brief.targetQuery,
        funnel_stage: brief.funnelStage,
        key_topics: brief.keyTopics,
        word_count_min: brief.wordCountMin,
        word_count_max: brief.wordCountMax,
        content_format: brief.contentFormat,
        priority_score: brief.priorityScore,
        competitive_insight: brief.competitiveInsight,
        aeo_recommendations: brief.aeoRecommendations,
        status: 'draft',
      })
      .select()
      .single();

    if (!saveError && savedBrief) {
      savedBriefs.push(mapDatabaseRowToBrief(savedBrief));
    }
  }

  return savedBriefs;
}

/**
 * Analyze query gaps from competitive benchmark
 */
function analyzeQueryGaps(
  organizationDomain: string,
  competitorDomains: string[],
  queries: QueryWithExecutions[]
): QueryGap[] {
  const queryGaps: QueryGap[] = [];

  for (const query of queries) {
    // Count citations for organization and competitors
    let organizationCitations = 0;
    let maxCompetitorCitations = 0;
    let leaderDomain = '';
    const competitorCitationCounts: Record<string, number> = {};

    for (const domain of competitorDomains) {
      competitorCitationCounts[normalizeDomain(domain)] = 0;
    }

    for (const exec of query.query_executions || []) {
      for (const citation of exec.citations || []) {
        if (!citation.domain) continue;

        const normalizedDomain = normalizeDomain(citation.domain);

        // Count organization citations
        if (normalizedDomain === normalizeDomain(organizationDomain)) {
          organizationCitations++;
        }

        // Count competitor citations
        if (normalizedDomain in competitorCitationCounts) {
          competitorCitationCounts[normalizedDomain]++;
        }
      }
    }

    // Find leader
    for (const [domain, count] of Object.entries(competitorCitationCounts)) {
      if (count > maxCompetitorCitations) {
        maxCompetitorCitations = count;
        leaderDomain = domain;
      }
    }

    // Calculate gap (negative = organization losing)
    const gap = organizationCitations - maxCompetitorCitations;

    // Only include queries where organization is losing (gap < 0) or tied with low citations
    if (gap < 0 || (gap === 0 && organizationCitations < 3)) {
      const queryComplexity = determineQueryComplexity(query.query);
      const funnelStage = determineFunnelStage(query.query);

      // Calculate estimated value (priority score)
      const factors: BriefPrioritizationFactors = {
        gapMagnitude: Math.min(100, Math.abs(gap) * 20), // Larger gap = higher score
        citationFrequency: Math.min(100, maxCompetitorCitations * 10), // More competitor citations = higher value
        funnelStageValue: getFunnelStageValue(funnelStage),
        contentFeasibility: queryComplexity === 'simple' ? 90 : queryComplexity === 'moderate' ? 70 : 50,
      };

      const estimatedValue = calculatePriorityScore(factors);

      queryGaps.push({
        query: query.query,
        organizationCitations,
        competitorCitations: maxCompetitorCitations,
        gap,
        leaderDomain,
        leaderCitations: maxCompetitorCitations,
        queryComplexity,
        funnelStage,
        estimatedValue,
      });
    }
  }

  return queryGaps;
}

/**
 * Create content brief from query gap
 */
function createBriefFromGap(
  gap: QueryGap,
  organizationId: string,
  competitiveBenchmarkId: string
): ContentBrief {
  // Determine content parameters
  const wordCountRange = recommendWordCount(gap.queryComplexity);
  const contentFormat = recommendContentFormat(gap.query);

  // Extract key topics from query
  const keyTopics = extractKeyTopics(gap.query);

  // Create competitive insight
  const competitiveInsight: CompetitiveInsight = {
    leaderDomain: gap.leaderDomain,
    leaderCitations: gap.leaderCitations,
    clientCitations: gap.organizationCitations,
    gap: gap.gap,
  };

  // Create AEO recommendations
  const aeoRecommendations: AEORecommendations = {
    structuredData: getStructuredDataRecommendations(contentFormat),
    entities: extractEntities(gap.query),
    citations: ['Industry reports', 'Official documentation', 'Research studies'],
    answerQuality: {
      directAnswer: 'Provide a clear, concise answer in the first paragraph',
      depth: gap.queryComplexity === 'complex' ? 'comprehensive' : gap.queryComplexity === 'moderate' ? 'moderate' : 'basic',
      examples: gap.queryComplexity !== 'simple',
      visualsRecommended: gap.queryComplexity === 'complex',
    },
  };

  return {
    id: '', // Will be set by database
    organizationId,
    competitiveBenchmarkId,
    targetQuery: gap.query,
    funnelStage: gap.funnelStage,
    keyTopics,
    wordCountMin: wordCountRange.min,
    wordCountMax: wordCountRange.max,
    contentFormat,
    priorityScore: gap.estimatedValue,
    competitiveInsight,
    aeoRecommendations,
    status: 'draft',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

/**
 * Extract key topics from query
 */
function extractKeyTopics(query: string): string[] {
  // Remove common words
  const stopWords = ['what', 'is', 'are', 'the', 'a', 'an', 'how', 'to', 'for', 'best', 'top', 'vs', 'versus'];
  const words = query.toLowerCase().split(/\s+/);

  const topics = words
    .filter((word) => word.length > 3 && !stopWords.includes(word))
    .map((word) => word.replace(/[^a-z0-9]/gi, ''))
    .filter(Boolean);

  return topics.slice(0, 5); // Max 5 key topics
}

/**
 * Extract entities (proper nouns, brands) from query
 */
function extractEntities(query: string): string[] {
  // Simple heuristic: capitalized words (excluding first word)
  const words = query.split(/\s+/);
  const entities = words
    .slice(1) // Skip first word
    .filter((word) => /^[A-Z]/.test(word))
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, ''));

  return entities.length > 0 ? entities : ['industry leaders', 'best practices'];
}

/**
 * Get structured data recommendations based on content format
 */
function getStructuredDataRecommendations(format: string): string[] {
  const recommendations: Record<string, string[]> = {
    article: ['Article', 'NewsArticle', 'BlogPosting'],
    guide: ['HowTo', 'Guide'],
    faq: ['FAQPage', 'Question'],
    comparison: ['Comparison', 'ItemList'],
    howto: ['HowTo', 'Step'],
    listicle: ['ItemList', 'ListItem'],
  };

  return recommendations[format] || ['Article'];
}

/**
 * Create manual content brief
 */
export async function createContentBrief(input: CreateContentBriefInput): Promise<ContentBrief> {
  const supabase = await createClient();

  const { data: savedBrief, error } = await supabase
    .from('content_briefs')
    .insert({
      organization_id: input.organizationId,
      target_query: input.targetQuery,
      funnel_stage: input.funnelStage,
      key_topics: input.keyTopics,
      word_count_min: input.wordCountMin,
      word_count_max: input.wordCountMax,
      content_format: input.contentFormat,
      priority_score: 50, // Default priority for manual briefs
      competitive_insight: input.competitiveInsight,
      aeo_recommendations: input.aeoRecommendations,
      status: 'draft',
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create content brief: ${error.message}`);
  }

  return mapDatabaseRowToBrief(savedBrief);
}

/**
 * Get content briefs for organization
 */
export async function getContentBriefs(organizationId: string): Promise<ContentBrief[]> {
  const supabase = await createClient();

  const { data: briefs, error } = await supabase
    .from('content_briefs')
    .select('*')
    .eq('organization_id', organizationId)
    .order('priority_score', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch content briefs: ${error.message}`);
  }

  return (briefs || []).map(mapDatabaseRowToBrief);
}

/**
 * Map database row to ContentBrief type
 */
function mapDatabaseRowToBrief(row: Record<string, unknown>): ContentBrief {
  return {
    id: row.id as string,
    organizationId: row.organization_id as string,
    competitiveBenchmarkId: row.competitive_benchmark_id as string | undefined,
    targetQuery: row.target_query as string,
    funnelStage: row.funnel_stage as 'awareness' | 'consideration' | 'decision',
    keyTopics: row.key_topics as string[],
    wordCountMin: row.word_count_min as number,
    wordCountMax: row.word_count_max as number,
    contentFormat: row.content_format as 'article' | 'guide' | 'faq' | 'comparison' | 'howto' | 'listicle',
    priorityScore: row.priority_score as number,
    competitiveInsight: row.competitive_insight as CompetitiveInsight | undefined,
    aeoRecommendations: row.aeo_recommendations as AEORecommendations | undefined,
    status: row.status as 'draft' | 'content_generated' | 'reviewed' | 'published',
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
    createdBy: row.created_by as string | undefined,
  };
}

/**
 * Normalize domain for comparison
 */
function normalizeDomain(domain: string): string {
  return domain
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/$/, '')
    .split('/')[0];
}
