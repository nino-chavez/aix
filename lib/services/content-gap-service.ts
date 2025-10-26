/**
 * Content Gap Analysis Service
 * Feature 4: Week 6-7 Implementation
 *
 * Identifies high-value content opportunities by analyzing:
 * 1. Query coverage (organization vs competitors)
 * 2. Topic clusters (semantic grouping)
 * 3. Priority recommendations
 */

import { createClient } from '@/lib/supabase/server';
import type {
  ContentGapAnalysisInput,
  ContentGapAnalysisResult,
  QueryGap,
  CoverageStatus,
  GapPriority,
  TopicCluster,
} from '@/types/content-gap';
import { getOpenAIEmbeddings } from '@/lib/api/openai-client';

/**
 * Analyze content gaps for an organization
 */
export async function analyzeContentGaps(
  input: ContentGapAnalysisInput
): Promise<ContentGapAnalysisResult> {
  const {
    organizationId,
    organizationDomain,
    competitorDomains,
    queries,
    dateRangeDays = 90,
    minGapThreshold = 30,
  } = input;

  console.log(`[ContentGap] Analyzing ${queries.length} queries for gaps...`);

  // 1. Get query execution data from database
  const queryData = await getQueryExecutionData(organizationId, dateRangeDays);

  console.log(`[ContentGap] Found ${queryData.length} completed query executions`);

  // 2. Analyze coverage for each query
  const gaps: QueryGap[] = [];

  for (const query of queries) {
    const gap = await analyzeQueryCoverage(
      query,
      organizationDomain,
      competitorDomains,
      queryData
    );

    // Only include if coverage is below threshold
    if (gap.coverage.coverageScore < minGapThreshold) {
      gaps.push(gap);
    }
  }

  console.log(`[ContentGap] Identified ${gaps.length} gaps (threshold: ${minGapThreshold}%)`);

  // 3. Group queries into topic clusters
  const topicClusters = await clusterQueriesByTopic(gaps);

  console.log(`[ContentGap] Grouped into ${topicClusters.length} topic clusters`);

  // 4. Calculate summary statistics
  const summary = calculateSummary(gaps, queries.length);

  // 5. Generate recommendations
  const recommendations = generateRecommendations(gaps);

  return {
    gaps,
    topicClusters,
    summary,
    recommendations,
    metadata: {
      analyzedAt: new Date().toISOString(),
      dateRange: {
        from: new Date(Date.now() - dateRangeDays * 24 * 60 * 60 * 1000).toISOString(),
        to: new Date().toISOString(),
      },
      queryCount: queries.length,
      competitorCount: competitorDomains.length,
    },
  };
}

/**
 * Get query execution data from database
 */
async function getQueryExecutionData(
  organizationId: string,
  dateRangeDays: number
): Promise<any[]> {
  const supabase = await createClient();
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - dateRangeDays);

  const { data, error } = await supabase
    .from('queries')
    .select('query_text, query_executions(provider, citations)')
    .eq('organization_id', organizationId)
    .eq('status', 'completed')
    .gte('created_at', dateFrom.toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch query data: ${error.message}`);
  }

  return data || [];
}

/**
 * Analyze coverage for a single query
 */
async function analyzeQueryCoverage(
  query: string,
  organizationDomain: string,
  competitorDomains: string[],
  queryData: any[]
): Promise<QueryGap> {
  // Find matching query in execution data (fuzzy match)
  const matchingQuery = findMatchingQuery(query, queryData);

  let organizationMentions = 0;
  let competitorMentions = 0;
  let totalMentions = 0;
  const competitorCounts: Record<string, number> = {};

  if (matchingQuery) {
    // Count mentions from citations
    for (const execution of matchingQuery.query_executions || []) {
      for (const citation of execution.citations || []) {
        const domain = normalizeDomain(citation.domain || '');

        if (domain === normalizeDomain(organizationDomain)) {
          organizationMentions++;
          totalMentions++;
        } else if (competitorDomains.some((c) => normalizeDomain(c) === domain)) {
          competitorMentions++;
          totalMentions++;
          competitorCounts[domain] = (competitorCounts[domain] || 0) + 1;
        }
      }
    }
  }

  // Calculate coverage score
  const coverageScore =
    totalMentions > 0 ? Math.round((organizationMentions / totalMentions) * 100) : 0;

  // Determine coverage status
  const status: CoverageStatus =
    organizationMentions === 0 && competitorMentions > 0
      ? 'competitor_only'
      : coverageScore >= 60
        ? 'covered'
        : coverageScore >= 30
          ? 'partial'
          : 'missing';

  // Build competitor list
  const competitors = Object.entries(competitorCounts).map(([domain, mentions]) => ({
    domain,
    mentions,
    citationRate: totalMentions > 0 ? (mentions / totalMentions) * 100 : 0,
  }));

  // Calculate priority
  const priority = calculatePriority(status, competitorMentions);

  // Generate recommended action
  const recommendedAction =
    status === 'missing'
      ? 'Create new comprehensive article'
      : status === 'partial'
        ? 'Expand existing content with more depth'
        : status === 'competitor_only'
          ? 'Create competitive content to capture citations'
          : 'Maintain current content quality';

  return {
    query,
    taxonomy: {
      funnel: 'consideration', // TODO: Extract from query metadata
      intent: 'compare_options',
    },
    coverage: {
      status,
      organizationMentions,
      competitorMentions,
      totalMentions,
      coverageScore,
    },
    competitors,
    priority,
    recommendedAction,
  };
}

/**
 * Find matching query in execution data (fuzzy match)
 */
function findMatchingQuery(targetQuery: string, queryData: any[]): any | null {
  const normalized = targetQuery.toLowerCase().trim();

  // First try exact match
  for (const q of queryData) {
    if (q.query_text.toLowerCase().trim() === normalized) {
      return q;
    }
  }

  // Then try substring match
  for (const q of queryData) {
    const queryText = q.query_text.toLowerCase().trim();
    if (queryText.includes(normalized) || normalized.includes(queryText)) {
      return q;
    }
  }

  return null;
}

/**
 * Cluster queries by topic using semantic similarity
 */
async function clusterQueriesByTopic(gaps: QueryGap[]): Promise<TopicCluster[]> {
  if (gaps.length === 0) {
    return [];
  }

  const queries = gaps.map((g) => g.query);

  try {
    // Get embeddings for all queries
    const embeddings = await getOpenAIEmbeddings(queries);

    // Simple clustering: group queries with similarity > 0.75
    const clusters: Map<string, QueryGap[]> = new Map();
    const assigned = new Set<number>();

    for (let i = 0; i < gaps.length; i++) {
      if (assigned.has(i)) continue;

      const cluster: QueryGap[] = [gaps[i]];
      assigned.add(i);

      // Find similar queries
      for (let j = i + 1; j < gaps.length; j++) {
        if (assigned.has(j)) continue;

        const similarity = cosineSimilarity(embeddings[i], embeddings[j]);

        if (similarity > 0.75) {
          cluster.push(gaps[j]);
          assigned.add(j);
        }
      }

      // Use first query as cluster name
      clusters.set(gaps[i].query, cluster);
    }

    // Convert to TopicCluster objects
    const topicClusters: TopicCluster[] = [];
    let clusterIndex = 0;

    for (const [name, clusterGaps] of clusters) {
      const gapCount = clusterGaps.length;
      const averageCoverageScore =
        clusterGaps.reduce((sum, g) => sum + g.coverage.coverageScore, 0) / gapCount;

      const competitorStrength =
        clusterGaps.reduce((sum, g) => sum + g.coverage.competitorMentions, 0) /
        Math.max(gapCount, 1);

      // Determine priority (most common priority in cluster)
      const priorityCounts: Record<GapPriority, number> = {
        critical: 0,
        high: 0,
        medium: 0,
        low: 0,
      };
      clusterGaps.forEach((g) => priorityCounts[g.priority]++);
      const priority = (Object.entries(priorityCounts).sort((a, b) => b[1] - a[1])[0][0] ||
        'medium') as GapPriority;

      // Extract common funnel and intent
      const funnel = clusterGaps[0].taxonomy.funnel;
      const intent = clusterGaps[0].taxonomy.intent;

      topicClusters.push({
        id: `cluster-${++clusterIndex}`,
        name: extractTopicName(name),
        queries: clusterGaps.map((g) => g.query),
        funnel,
        intent,
        gapCount,
        averageCoverageScore: Math.round(averageCoverageScore),
        competitorStrength: Math.min(Math.round(competitorStrength * 10), 100),
        priority,
        recommendedContentType: recommendContentType(funnel, intent, gapCount),
      });
    }

    return topicClusters.sort((a, b) => {
      // Sort by priority then gap count
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
      return priorityDiff !== 0 ? priorityDiff : b.gapCount - a.gapCount;
    });
  } catch (error) {
    console.error('[ContentGap] Clustering failed:', error);
    return [];
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  return denominator === 0 ? 0 : dotProduct / denominator;
}

/**
 * Calculate priority based on coverage and competition
 */
function calculatePriority(
  status: CoverageStatus,
  competitorMentions: number
): GapPriority {
  if (status === 'competitor_only' && competitorMentions >= 5) {
    return 'critical'; // Competitors dominating, urgent opportunity
  }

  if (status === 'missing' && competitorMentions >= 3) {
    return 'high'; // Missing with strong competition
  }

  if (status === 'partial' || (status === 'missing' && competitorMentions > 0)) {
    return 'medium'; // Partial coverage or some competition
  }

  return 'low'; // Low coverage, low competition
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

/**
 * Extract topic name from query
 */
function extractTopicName(query: string): string {
  // Simple heuristic: take first 3-5 words
  const words = query.split(' ').filter((w) => w.length > 3);
  return words.slice(0, Math.min(5, words.length)).join(' ');
}

/**
 * Recommend content type based on taxonomy and gap count
 */
function recommendContentType(
  funnel: string,
  intent: string,
  gapCount: number
): string {
  if (gapCount >= 10) {
    return 'Comprehensive guide (3000+ words)';
  }

  if (funnel === 'awareness') {
    return 'Educational article (1500-2000 words)';
  }

  if (funnel === 'consideration' && intent === 'compare_options') {
    return 'Comparison article with table';
  }

  if (funnel === 'evaluation') {
    return 'Detailed review with pros/cons';
  }

  return 'Standard article (1000-1500 words)';
}

/**
 * Calculate summary statistics
 */
function calculateSummary(gaps: QueryGap[], totalQueries: number) {
  const coveredQueries = totalQueries - gaps.length;
  const partialQueries = gaps.filter((g) => g.coverage.status === 'partial').length;
  const missingQueries = gaps.filter((g) => g.coverage.status === 'missing').length;
  const competitorOnlyQueries = gaps.filter(
    (g) => g.coverage.status === 'competitor_only'
  ).length;

  const averageCoverageScore =
    gaps.length > 0
      ? Math.round(gaps.reduce((sum, g) => sum + g.coverage.coverageScore, 0) / gaps.length)
      : 100;

  const criticalGaps = gaps.filter((g) => g.priority === 'critical').length;
  const highPriorityGaps = gaps.filter((g) => g.priority === 'high').length;

  return {
    totalQueries,
    coveredQueries,
    partialQueries,
    missingQueries,
    competitorOnlyQueries,
    averageCoverageScore,
    criticalGaps,
    highPriorityGaps,
  };
}

/**
 * Generate prioritized recommendations
 */
function generateRecommendations(gaps: QueryGap[]) {
  const critical = gaps.filter((g) => g.priority === 'critical');
  const high = gaps.filter((g) => g.priority === 'high');
  const medium = gaps.filter((g) => g.priority === 'medium');

  return {
    immediate: critical.slice(0, 5).map((g) => `${g.query} - ${g.recommendedAction}`),
    shortTerm: high.slice(0, 10).map((g) => `${g.query} - ${g.recommendedAction}`),
    longTerm: medium.slice(0, 15).map((g) => `${g.query} - ${g.recommendedAction}`),
  };
}
