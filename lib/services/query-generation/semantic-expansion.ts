/**
 * Semantic Query Expansion using LLM
 * Feature 3: Week 4-6 Implementation
 *
 * PRIMARY query generation method - generates natural, diverse queries
 * Ported from SemanticIQ's semantic_query_expansion
 */

import type { QueryTaxonomy, QueryCollection } from '@/types/query-generation';
import { createLLMClient } from '@/lib/api/llm-client-factory';

/**
 * Generate semantically diverse queries using LLM
 *
 * This is the PRIMARY query generation method that produces high-quality,
 * natural-sounding queries that real users might type.
 *
 * @param keyphrases - Seed keyphrases/topics to expand
 * @param taxonomy - Query taxonomy (funnel + intent)
 * @param queriesPerKeyphrase - Number of variations per keyphrase
 * @param collectionContext - Optional collection context for query generation
 * @returns List of expanded queries
 */
export async function semanticQueryExpansion(
  keyphrases: string[],
  taxonomy: QueryTaxonomy,
  queriesPerKeyphrase: number = 5,
  collectionContext: QueryCollection | null = null
): Promise<string[]> {
  const { funnel, intent } = taxonomy;

  // Limit to first 8 keyphrases to avoid overly long prompts
  const limitedKeyphrases = keyphrases.slice(0, 8);

  // Build context-aware expansion prompt
  const expansionPrompt = buildExpansionPrompt(
    limitedKeyphrases,
    funnel,
    intent,
    queriesPerKeyphrase,
    collectionContext
  );

  try {
    // Get LLM client (prefer Claude for high-quality generation)
    const client = await createLLMClient('claude');

    // Generate queries using LLM
    const response = await client.query(expansionPrompt, {
      maxTokens: 2000,
      temperature: 0.8, // Higher temperature for diversity
    });

    // Parse LLM response into individual queries
    const expandedQueries = parseQueryResponse(response.text);

    console.log(
      `[SemanticExpansion] Generated ${expandedQueries.length} queries from ${limitedKeyphrases.length} keyphrases`
    );

    return expandedQueries;
  } catch (error) {
    console.error('[SemanticExpansion] LLM expansion failed:', error);
    console.log('[SemanticExpansion] Falling back to empty result (templates will fill gap)');
    return [];
  }
}

/**
 * Build expansion prompt for LLM
 */
function buildExpansionPrompt(
  keyphrases: string[],
  funnel: string,
  intent: string,
  queriesPerKeyphrase: number,
  collectionContext: QueryCollection | null = null
): string {
  const keyphraseList = keyphrases.map((kp, i) => `${i + 1}. ${kp}`).join('\n');

  let collectionContextSection = '';
  if (collectionContext) {
    collectionContextSection = `
Collection Context:
- Collection: ${collectionContext.name}
${collectionContext.description ? `- Description: ${collectionContext.description}` : ''}
- Focus: Generate queries that align with this collection's purpose and theme.
`;
  }

  return `You are a search query expansion expert. Generate diverse, natural search queries that real users might type when researching this topic.

Context:
- Funnel stage: ${funnel}
- User intent: ${intent}
- Core topics: ${keyphrases.slice(0, 5).join(', ')}${collectionContextSection}

Task: For each keyphrase below, generate ${queriesPerKeyphrase} semantically diverse search queries that:
1. Reflect different user knowledge levels (beginner to expert)
2. Capture different question types (what, how, why, which, should)
3. Include related terms and synonyms
4. Match the ${funnel} stage and ${intent} intent${collectionContext ? '\n5. Align with the collection context and theme' : ''}

Keyphrases:
${keyphraseList}

Output format (one query per line):
[keyphrase_number]. [query]

Example:
1. how much do solar panels cost for a 2000 sq ft home
1. are solar panels worth it in 2025
1. solar panel installation tax credits and rebates
2. solar panel efficiency comparison chart
2. what is the best solar panel brand`;
}

/**
 * Parse LLM response into clean query list
 */
function parseQueryResponse(response: string): string[] {
  const queries: string[] = [];
  const lines = response.trim().split('\n');

  for (const line of lines) {
    const trimmed = line.trim();

    // Skip empty lines and comments
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    // Remove numbering prefix (e.g., "1. " or "2. ")
    let query = trimmed;
    if (/^\d+\.\s/.test(trimmed)) {
      query = trimmed.replace(/^\d+\.\s+/, '').trim();
    }

    // Filter very short queries (likely parsing errors)
    if (query && query.length > 10) {
      queries.push(query.toLowerCase());
    }
  }

  return queries;
}
