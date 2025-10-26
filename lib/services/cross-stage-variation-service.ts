/**
 * Cross-Stage Query Variation Service
 * Phase 7: Content Intelligence - Week 4
 *
 * Generate query variations across adjacent funnel stages (80% primary, 20% adjacent)
 */

import Anthropic from '@anthropic-ai/sdk';
import type { QueryVariation, FunnelStage } from '@/types/content-library';

// =====================================================
// LLM Client
// =====================================================

function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY environment variable is required');
  }

  return new Anthropic({ apiKey });
}

// =====================================================
// Cross-Stage Variation Function
// =====================================================

/**
 * Generate cross-stage query variations (80% primary, 20% adjacent)
 */
export async function generateCrossStageVariations(
  baseQuery: string,
  primaryStage: FunnelStage,
  totalQueries: number = 10
): Promise<QueryVariation> {
  console.log('[Cross-Stage Variation] Generating variations:', {
    baseQuery,
    primaryStage,
    totalQueries,
  });

  // Calculate distribution (80/20 split)
  const primaryCount = Math.ceil(totalQueries * 0.8); // 80%
  const adjacentCount = totalQueries - primaryCount; // 20%

  // Determine adjacent stages
  const adjacentStages = getAdjacentStages(primaryStage);

  // Generate primary stage variations
  const primaryVariations = await generateStageSpecificVariations(
    baseQuery,
    primaryStage,
    primaryCount
  );

  // Generate adjacent stage variations
  const adjacentVariations: string[] = [];

  if (adjacentStages.length > 0) {
    const perStageCount = Math.ceil(adjacentCount / adjacentStages.length);

    for (const stage of adjacentStages) {
      const variations = await generateStageSpecificVariations(baseQuery, stage, perStageCount);
      adjacentVariations.push(...variations);

      // Rate limit: wait 1 second between stages
      if (adjacentStages.indexOf(stage) < adjacentStages.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  // Trim to exact count
  const trimmedAdjacent = adjacentVariations.slice(0, adjacentCount);

  // Calculate distribution
  const distribution = calculateDistribution(
    primaryStage,
    adjacentStages,
    primaryCount,
    trimmedAdjacent.length
  );

  console.log('[Cross-Stage Variation] Variations generated:', {
    primary: primaryVariations.length,
    adjacent: trimmedAdjacent.length,
    distribution,
  });

  return {
    primary: primaryVariations,
    adjacent: trimmedAdjacent,
    distribution,
  };
}

/**
 * Get adjacent funnel stages
 */
function getAdjacentStages(stage: FunnelStage): FunnelStage[] {
  switch (stage) {
    case 'awareness':
      return ['consideration']; // Can only move forward to consideration
    case 'consideration':
      return ['awareness', 'decision']; // Can move backward or forward
    case 'decision':
      return ['consideration']; // Can only move backward to consideration
  }
}

/**
 * Generate stage-specific query variations
 */
async function generateStageSpecificVariations(
  baseQuery: string,
  stage: FunnelStage,
  count: number
): Promise<string[]> {
  const anthropic = getAnthropicClient();

  console.log('[Cross-Stage Variation] Generating for stage:', { stage, count });

  const stageContext = {
    awareness: 'User is learning about the topic/problem (educational focus)',
    consideration: 'User is evaluating different solutions (comparison focus)',
    decision: 'User is ready to make a purchase decision (transactional focus)',
  }[stage];

  const stageExamples = {
    awareness: `- "What is [topic]?"
   - "How does [concept] work?"
   - "Why do I need [solution]?"
   - "When should I consider [approach]?"`,
    consideration: `- "What are the best [solutions] for [use case]?"
   - "How do [option A] and [option B] compare?"
   - "Which [product] is right for me?"
   - "What features should I look for in [category]?"`,
    decision: `- "How much does [product] cost?"
   - "Where can I buy [solution]?"
   - "What's the pricing for [service]?"
   - "How do I get started with [product]?"`,
  }[stage];

  const prompt = `Generate ${count} natural question variations for this query, adapted to the ${stage} stage of the buyer journey:

**Base Query:** "${baseQuery}"

**Stage:** ${stage}
**Context:** ${stageContext}

**Example Question Patterns for ${stage} stage:**
${stageExamples}

---

**Instructions:**
1. Generate ${count} variations that are appropriate for someone in the ${stage} stage
2. Make them sound natural and conversational (not keyword-stuffed)
3. Each question should feel authentic for that stage
4. Maintain relevance to the base query
5. Use different phrasings for variety

**Respond ONLY with a JSON array of strings:**
["variation 1", "variation 2", "variation 3", ...]

**Return exactly ${count} variations.**`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 600,
      temperature: 0.4, // Higher temperature for variety
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse JSON response
    const variations = JSON.parse(content.text);

    if (!Array.isArray(variations)) {
      throw new Error('Response is not an array');
    }

    // Validate and trim
    const validVariations = variations
      .filter((v) => typeof v === 'string' && v.trim().length > 0)
      .slice(0, count);

    console.log('[Cross-Stage Variation] Generated', validVariations.length, 'variations for', stage);

    return validVariations;
  } catch (error) {
    console.error('[Cross-Stage Variation] Generation error:', error);

    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse variations response: ${error.message}`);
    }

    throw error;
  }
}

/**
 * Calculate distribution of queries across stages
 */
function calculateDistribution(
  primaryStage: FunnelStage,
  adjacentStages: FunnelStage[],
  primaryCount: number,
  adjacentCount: number
): QueryVariation['distribution'] {
  const distribution = {
    awareness: 0,
    consideration: 0,
    decision: 0,
  };

  // Add primary stage count
  distribution[primaryStage] = primaryCount;

  // Distribute adjacent count equally
  if (adjacentStages.length > 0 && adjacentCount > 0) {
    const perStage = Math.ceil(adjacentCount / adjacentStages.length);

    for (const stage of adjacentStages) {
      distribution[stage] = perStage;
    }
  }

  return distribution;
}

/**
 * Generate balanced variations across all stages
 * (useful for comprehensive coverage)
 */
export async function generateBalancedVariations(
  baseQuery: string,
  totalQueries: number = 12
): Promise<{
  awareness: string[];
  consideration: string[];
  decision: string[];
}> {
  console.log('[Cross-Stage Variation] Generating balanced variations:', {
    baseQuery,
    totalQueries,
  });

  // Distribute evenly: 33% each stage
  const perStage = Math.ceil(totalQueries / 3);

  const [awareness, consideration, decision] = await Promise.all([
    generateStageSpecificVariations(baseQuery, 'awareness', perStage),
    generateStageSpecificVariations(baseQuery, 'consideration', perStage),
    generateStageSpecificVariations(baseQuery, 'decision', perStage),
  ]);

  console.log('[Cross-Stage Variation] Balanced variations generated:', {
    awareness: awareness.length,
    consideration: consideration.length,
    decision: decision.length,
  });

  return {
    awareness,
    consideration,
    decision,
  };
}

/**
 * Batch generate variations for multiple base queries
 */
export async function batchGenerateVariations(
  baseQueries: Array<{ query: string; primaryStage: FunnelStage }>,
  queriesPerBase: number = 10
): Promise<Array<{ baseQuery: string; variations: QueryVariation }>> {
  console.log('[Cross-Stage Variation] Batch generating for', baseQueries.length, 'queries');

  const results: Array<{ baseQuery: string; variations: QueryVariation }> = [];

  // Rate limit: 1 request per 2 seconds (each base query makes 1-2 LLM calls)
  for (const { query, primaryStage } of baseQueries) {
    const variations = await generateCrossStageVariations(query, primaryStage, queriesPerBase);
    results.push({
      baseQuery: query,
      variations,
    });

    // Wait 2 seconds between base queries
    if (baseQueries.indexOf({ query, primaryStage }) < baseQueries.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }

  console.log('[Cross-Stage Variation] Batch generation complete');

  return results;
}
