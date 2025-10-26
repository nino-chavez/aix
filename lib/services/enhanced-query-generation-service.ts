/**
 * Enhanced Query Generation Service
 * Feature 3: Week 4-6 Implementation
 *
 * SEMANTIC-FIRST query generation with optional template gap-filling
 *
 * Pipeline:
 * 1. Cross-stage allocation (80% primary, 20% adjacent)
 * 2. Semantic expansion for each stage (LLM-based)
 * 3. Optional template gap-filling
 * 4. Deduplication (text + semantic)
 *
 * Based on SemanticIQ's proven approach (9/10 quality vs 6/10 for templates-only)
 */

import type {
  QueryGenerationInput,
  QueryGenerationResult,
  GeneratedQuery,
  QueryTaxonomy,
} from '@/types/query-generation';
import { distributeCrossStageAllocation, formatStageAllocation } from './query-generation/stage-variation';
import { semanticQueryExpansion } from './query-generation/semantic-expansion';
import { getQueryTemplates, generateTemplateQueries } from './query-generation/templates';
import { deduplicateQueries } from './query-generation/deduplication';

/**
 * Generate enhanced queries using semantic-first approach
 *
 * @param input - Query generation parameters
 * @returns Generated queries with metadata
 */
export async function generateEnhancedQueries(
  input: QueryGenerationInput
): Promise<QueryGenerationResult> {
  const startTime = Date.now();

  const {
    keyphrases,
    taxonomy,
    targetCount = 80,
    queriesPerKeyphrase = 5,
    crossStageRatio = 0.2,
    useTemplateGapFilling = false,
  } = input;

  console.log(`[QueryGeneration] Starting generation (target: ${targetCount} queries)`);
  console.log(`[QueryGeneration] Primary taxonomy: ${taxonomy.funnel} / ${taxonomy.intent}`);
  console.log(`[QueryGeneration] Keyphrases: ${keyphrases.slice(0, 5).join(', ')}${keyphrases.length > 5 ? '...' : ''}`);
  console.log(`[QueryGeneration] Template gap-filling: ${useTemplateGapFilling ? 'ENABLED' : 'DISABLED'}`);

  // Step 1: Calculate cross-stage allocation
  const allocation = distributeCrossStageAllocation(
    taxonomy.funnel,
    taxonomy.intent,
    targetCount,
    crossStageRatio
  );

  console.log('[QueryGeneration] Stage allocation:');
  console.log(formatStageAllocation(allocation, taxonomy.funnel));

  // Step 2: Generate queries for each stage
  let allQueries: GeneratedQuery[] = [];
  let semanticCount = 0;
  let templateCount = 0;

  for (const [stageKey, { taxonomy: stageTaxonomy, count }] of allocation) {
    console.log(`[QueryGeneration] Generating ${count} queries for ${stageKey}...`);

    // Semantic expansion (PRIMARY)
    const semanticQueries = await semanticQueryExpansion(
      keyphrases,
      stageTaxonomy,
      queriesPerKeyphrase
    );

    semanticCount += semanticQueries.length;

    // Convert to GeneratedQuery objects
    const semanticGenerated: GeneratedQuery[] = semanticQueries.map((text) => ({
      text,
      taxonomy: stageTaxonomy,
      source: 'semantic' as const,
    }));

    allQueries.push(...semanticGenerated);

    // Template gap-filling (OPTIONAL)
    if (useTemplateGapFilling && semanticQueries.length < count) {
      const gap = count - semanticQueries.length;
      console.log(`[QueryGeneration] Filling ${gap} query gap with templates for ${stageKey}...`);

      const templates = getQueryTemplates(stageTaxonomy.funnel, stageTaxonomy.intent);
      const templateQueries = generateTemplateQueries(templates, keyphrases.slice(0, 8));

      // Take only what we need to fill the gap
      const fillerQueries = templateQueries.slice(0, gap);
      templateCount += fillerQueries.length;

      const templateGenerated: GeneratedQuery[] = fillerQueries.map((text) => ({
        text,
        taxonomy: stageTaxonomy,
        source: 'template' as const,
      }));

      allQueries.push(...templateGenerated);
    }
  }

  console.log(`[QueryGeneration] Generated ${allQueries.length} queries before deduplication`);
  console.log(`  - Semantic: ${semanticCount}`);
  console.log(`  - Template: ${templateCount}`);

  // Step 3: Deduplicate
  const queryTexts = allQueries.map((q) => q.text);
  const dedupedTexts = await deduplicateQueries(queryTexts, 0.92);

  // Rebuild GeneratedQuery array with deduped queries (preserve original metadata)
  const dedupedQueries: GeneratedQuery[] = [];
  const seenTexts = new Set<string>();

  for (const query of allQueries) {
    if (dedupedTexts.includes(query.text) && !seenTexts.has(query.text)) {
      dedupedQueries.push(query);
      seenTexts.add(query.text);
    }
  }

  // Step 4: Trim to target count if needed
  const finalQueries = dedupedQueries.slice(0, targetCount);

  const generationTime = Date.now() - startTime;

  console.log(`[QueryGeneration] Final count: ${finalQueries.length} queries`);
  console.log(`[QueryGeneration] Generation time: ${generationTime}ms`);

  // Calculate stage counts
  const primaryStageCount = finalQueries.filter(
    (q) => q.taxonomy.funnel === taxonomy.funnel
  ).length;
  const adjacentStageCount = finalQueries.length - primaryStageCount;

  // Build stage allocation object
  const stageAllocationObj: { [key: string]: number } = {};
  for (const [stageKey] of allocation) {
    const actualCount = finalQueries.filter(
      (q) => `${q.taxonomy.funnel}/${q.taxonomy.intent}` === stageKey
    ).length;
    stageAllocationObj[stageKey] = actualCount;
  }

  return {
    queries: finalQueries,
    metadata: {
      totalGenerated: allQueries.length,
      semanticCount,
      templateCount,
      deduplicatedCount: allQueries.length - dedupedQueries.length,
      primaryStageCount,
      adjacentStageCount,
      targetCount,
      actualCount: finalQueries.length,
      generationTime,
    },
    stageAllocation: stageAllocationObj,
  };
}

/**
 * Helper function to generate queries for a simple single-stage scenario
 * (no cross-stage variation)
 */
export async function generateSimpleQueries(
  keyphrases: string[],
  taxonomy: QueryTaxonomy,
  targetCount: number = 50
): Promise<string[]> {
  console.log('[QueryGeneration] Simple mode (single-stage, no variation)');

  const result = await generateEnhancedQueries({
    organizationId: '', // Not needed for simple generation
    domain: '',
    keyphrases,
    taxonomy,
    targetCount,
    queriesPerKeyphrase: 5,
    crossStageRatio: 0, // No cross-stage variation
    useTemplateGapFilling: false,
  });

  return result.queries.map((q) => q.text);
}
