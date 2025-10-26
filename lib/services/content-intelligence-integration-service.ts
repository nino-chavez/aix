/**
 * Content Intelligence Integration Service
 * Phase 7: Content Intelligence - Integration
 *
 * Orchestrates all content intelligence features for assessment workflow
 */

import {
  createContentItem,
  updateContentItem,
  listContentItems,
} from './content-library-service';
import type { CreateContentItemInput } from '@/types/content-library';
import { classifyContent } from './content-taxonomy-service';
import { extractKeyphrases } from './keyphrase-extraction-service';
import { generateQueriesFromContent } from './content-query-generation-service';
import { generateCrossStageVariations } from './cross-stage-variation-service';
import { analyzeFunnelCoverage, getCoverageSummary } from './funnel-coverage-analysis-service';
import type { ContentItem, FunnelStage } from '@/types/content-library';

// =====================================================
// End-to-End Workflows
// =====================================================

/**
 * Process new content item (full intelligence pipeline)
 *
 * 1. Create content item
 * 2. Classify taxonomy (funnel stage, intent, content type)
 * 3. Extract keyphrases
 * 4. Generate queries from content
 * 5. Return enriched content item
 */
export async function processNewContent(
  input: CreateContentItemInput & { autoClassify?: boolean }
): Promise<ContentItem> {
  const { autoClassify = true, ...contentInput } = input;

  console.log('[Content Intelligence] Processing new content:', {
    title: contentInput.title,
    autoClassify,
  });

  // Step 1: Create initial content item
  let contentItem = await createContentItem(contentInput);

  if (autoClassify && contentInput.bodyText) {
    // Step 2: Auto-classify if enabled and body text provided
    console.log('[Content Intelligence] Auto-classifying content');

    const classification = await classifyContent(contentInput.title, contentInput.bodyText);

    // Step 3: Extract keyphrases
    console.log('[Content Intelligence] Extracting keyphrases');

    const keyphrases = await extractKeyphrases(
      contentInput.title,
      contentInput.bodyText,
      10 // max 10 keyphrases
    );

    // Step 4: Generate queries from content
    console.log('[Content Intelligence] Generating queries');

    const generatedQueries = await generateQueriesFromContent(
      {
        ...contentItem,
        funnelStage: classification.funnelStage,
        primaryIntent: classification.primaryIntent,
        contentType: classification.contentType,
      },
      5 // max 5 queries
    );

    // Step 5: Update content item with enrichments
    contentItem = await updateContentItem(contentItem.id, contentItem.organizationId, {
      funnelStage: classification.funnelStage,
      primaryIntent: classification.primaryIntent,
      contentType: classification.contentType,
      keyphrases,
      generatedQueries,
      metadata: {
        ...contentItem.metadata,
        classificationConfidence: classification.confidence,
        classificationReasoning: classification.reasoning,
        processedAt: new Date().toISOString(),
      },
    });

    console.log('[Content Intelligence] Content processed and enriched');
  }

  return contentItem;
}

/**
 * Generate assessment queries from content library
 *
 * 1. Get all content items
 * 2. Extract all generated queries
 * 3. Apply cross-stage variations
 * 4. Return comprehensive query set
 */
export async function generateAssessmentQueries(
  organizationId: string,
  options?: {
    includeVariations?: boolean;
    queriesPerContent?: number;
    totalLimit?: number;
  }
): Promise<{
  queries: string[];
  byStage: {
    awareness: string[];
    consideration: string[];
    decision: string[];
  };
  sources: Array<{ contentId: string; queryCount: number }>;
}> {
  const {
    includeVariations = true,
    queriesPerContent = 5,
    totalLimit = 100,
  } = options || {};

  console.log('[Content Intelligence] Generating assessment queries:', {
    organizationId,
    includeVariations,
  });

  // Get all content with generated queries
  const allContent = await listContentItems(organizationId);

  const queriesByStage: {
    awareness: string[];
    consideration: string[];
    decision: string[];
  } = {
    awareness: [],
    consideration: [],
    decision: [],
  };

  const sources: Array<{ contentId: string; queryCount: number }> = [];

  // Extract generated queries from content
  for (const content of allContent) {
    if (!content.generatedQueries || content.generatedQueries.length === 0) {
      continue;
    }

    const queries = content.generatedQueries.slice(0, queriesPerContent);

    for (const query of queries) {
      queriesByStage[query.funnelStage].push(query.query);
    }

    sources.push({
      contentId: content.id,
      queryCount: queries.length,
    });
  }

  // Apply cross-stage variations if enabled
  if (includeVariations) {
    console.log('[Content Intelligence] Applying cross-stage variations');

    // Take top queries from each stage and generate variations
    const topQueries = {
      awareness: queriesByStage.awareness.slice(0, 3),
      consideration: queriesByStage.consideration.slice(0, 3),
      decision: queriesByStage.decision.slice(0, 3),
    };

    for (const stage of ['awareness', 'consideration', 'decision'] as FunnelStage[]) {
      for (const query of topQueries[stage]) {
        const variations = await generateCrossStageVariations(query, stage, 5);

        // Add primary variations
        queriesByStage[stage].push(...variations.primary);

        // Add adjacent variations to their respective stages
        for (const adjacentQuery of variations.adjacent) {
          // Determine which stage this belongs to (basic heuristic)
          const targetStage = determineQueryStage(adjacentQuery, stage);
          queriesByStage[targetStage].push(adjacentQuery);
        }

        // Rate limit
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  // Deduplicate queries
  const deduplicated = {
    awareness: [...new Set(queriesByStage.awareness)],
    consideration: [...new Set(queriesByStage.consideration)],
    decision: [...new Set(queriesByStage.decision)],
  };

  // Combine and limit
  const allQueries = [
    ...deduplicated.awareness,
    ...deduplicated.consideration,
    ...deduplicated.decision,
  ].slice(0, totalLimit);

  console.log('[Content Intelligence] Generated', allQueries.length, 'assessment queries');

  return {
    queries: allQueries,
    byStage: deduplicated,
    sources,
  };
}

/**
 * Determine query stage (heuristic)
 */
function determineQueryStage(query: string, currentStage: FunnelStage): FunnelStage {
  const lowerQuery = query.toLowerCase();

  // Decision stage indicators
  const decisionIndicators = ['pricing', 'cost', 'buy', 'purchase', 'how much', 'get started'];
  if (decisionIndicators.some((indicator) => lowerQuery.includes(indicator))) {
    return 'decision';
  }

  // Awareness stage indicators
  const awarenessIndicators = ['what is', 'how does', 'why', 'beginner', 'introduction'];
  if (awarenessIndicators.some((indicator) => lowerQuery.includes(indicator))) {
    return 'awareness';
  }

  // Default to consideration or adjacent to current
  if (currentStage === 'awareness') return 'consideration';
  if (currentStage === 'decision') return 'consideration';

  return 'consideration';
}

/**
 * Generate content recommendations based on coverage gaps
 *
 * 1. Analyze funnel coverage
 * 2. Identify content gaps
 * 3. Generate specific content recommendations
 */
export async function generateContentRecommendations(
  organizationId: string
): Promise<{
  coverage: {
    awareness: number;
    consideration: number;
    decision: number;
  };
  gaps: {
    awareness: string[];
    consideration: string[];
    decision: string[];
  };
  recommendations: Array<{
    stage: FunnelStage;
    contentType: string;
    title: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
  }>;
}> {
  console.log('[Content Intelligence] Generating content recommendations:', organizationId);

  // Get coverage analysis
  const coverage = await analyzeFunnelCoverage(organizationId);

  // Build recommendations
  const recommendations: Array<{
    stage: FunnelStage;
    contentType: string;
    title: string;
    reason: string;
    priority: 'high' | 'medium' | 'low';
  }> = [];

  // Awareness recommendations
  for (const gap of coverage.awareness.gaps.slice(0, 2)) {
    recommendations.push({
      stage: 'awareness',
      contentType: 'blog_post',
      title: gap,
      reason: `Low awareness content coverage (${coverage.awareness.percentage}%)`,
      priority: coverage.awareness.percentage < 20 ? 'high' : 'medium',
    });
  }

  // Consideration recommendations
  for (const gap of coverage.consideration.gaps.slice(0, 2)) {
    recommendations.push({
      stage: 'consideration',
      contentType: 'guide',
      title: gap,
      reason: `Consideration stage gap identified`,
      priority: coverage.consideration.percentage < 30 ? 'high' : 'medium',
    });
  }

  // Decision recommendations
  for (const gap of coverage.decision.gaps.slice(0, 2)) {
    recommendations.push({
      stage: 'decision',
      contentType: 'product_page',
      title: gap,
      reason: `Low decision content coverage (${coverage.decision.percentage}%)`,
      priority: coverage.decision.percentage < 15 ? 'high' : 'medium',
    });
  }

  // Sort by priority
  recommendations.sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  return {
    coverage: {
      awareness: coverage.awareness.percentage,
      consideration: coverage.consideration.percentage,
      decision: coverage.decision.percentage,
    },
    gaps: {
      awareness: coverage.awareness.gaps,
      consideration: coverage.consideration.gaps,
      decision: coverage.decision.gaps,
    },
    recommendations: recommendations.slice(0, 10), // Top 10
  };
}

/**
 * Get content intelligence summary
 */
export async function getContentIntelligenceSummary(
  organizationId: string
): Promise<{
  totalContent: number;
  funnelDistribution: { awareness: number; consideration: number; decision: number };
  isBalanced: boolean;
  primaryGap: FunnelStage | null;
  totalQueries: number;
  queriesByStage: { awareness: number; consideration: number; decision: number };
  topRecommendations: string[];
}> {
  console.log('[Content Intelligence] Getting summary for:', organizationId);

  // Get coverage summary
  const coverageSummary = await getCoverageSummary(organizationId);

  // Get full coverage for recommendations
  const fullCoverage = await analyzeFunnelCoverage(organizationId);

  // Get content items to count queries
  const allContent = await listContentItems(organizationId);

  const queryCounts = {
    awareness: 0,
    consideration: 0,
    decision: 0,
  };

  let totalQueries = 0;

  for (const content of allContent) {
    if (content.generatedQueries) {
      for (const query of content.generatedQueries) {
        queryCounts[query.funnelStage]++;
        totalQueries++;
      }
    }
  }

  return {
    totalContent: coverageSummary.total,
    funnelDistribution: coverageSummary.distribution,
    isBalanced: coverageSummary.isBalanced,
    primaryGap: coverageSummary.primaryGap,
    totalQueries,
    queriesByStage: queryCounts,
    topRecommendations: fullCoverage.recommendations.slice(0, 5),
  };
}
