/**
 * Query Deduplication using Semantic Similarity
 * Feature 3: Week 4-6 Implementation
 *
 * Two-stage deduplication:
 * 1. Text-based (exact matches, case variations)
 * 2. Semantic similarity using embeddings
 *
 * Ported from SemanticIQ's deduplicate_queries
 */

import { getOpenAIEmbeddings } from '@/lib/api/openai-client';

/**
 * Deduplicate queries using text matching and semantic similarity
 *
 * Preserves query order (earlier queries take precedence)
 *
 * @param queries - List of queries to deduplicate
 * @param semanticThreshold - Cosine similarity threshold (default: 0.92)
 * @returns Deduplicated query list
 */
export async function deduplicateQueries(
  queries: string[],
  semanticThreshold: number = 0.92
): Promise<string[]> {
  if (queries.length <= 1) {
    return queries;
  }

  // Stage 1: Fast text-based deduplication
  const textDeduped = textBasedDeduplication(queries);

  console.log(
    `[Deduplication] Text dedup: ${queries.length} → ${textDeduped.length} queries`
  );

  if (textDeduped.length <= 1) {
    return textDeduped;
  }

  // Stage 2: Semantic deduplication using embeddings
  try {
    const semanticDeduped = await semanticDeduplication(textDeduped, semanticThreshold);

    console.log(
      `[Deduplication] Semantic dedup: ${textDeduped.length} → ${semanticDeduped.length} queries (threshold: ${semanticThreshold})`
    );

    return semanticDeduped;
  } catch (error) {
    console.error('[Deduplication] Semantic dedup failed:', error);
    console.log('[Deduplication] Falling back to text-only deduplication');
    return textDeduped;
  }
}

/**
 * Stage 1: Text-based deduplication (exact matches, case variations)
 */
function textBasedDeduplication(queries: string[]): string[] {
  const seen = new Set<string>();
  const deduped: string[] = [];

  for (const query of queries) {
    const normalized = query.toLowerCase().trim();

    if (!seen.has(normalized)) {
      seen.add(normalized);
      deduped.push(query);
    }
  }

  return deduped;
}

/**
 * Stage 2: Semantic deduplication using embedding similarity
 */
async function semanticDeduplication(
  queries: string[],
  threshold: number
): Promise<string[]> {
  // Get embeddings for all queries
  const embeddings = await getOpenAIEmbeddings(queries);

  const keptQueries: string[] = [queries[0]]; // Always keep first query
  const keptEmbeddings: number[][] = [embeddings[0]];

  for (let i = 1; i < queries.length; i++) {
    const currentEmbedding = embeddings[i];

    // Calculate similarity against all kept queries
    const similarities = keptEmbeddings.map((keptEmbed) =>
      cosineSimilarity(currentEmbedding, keptEmbed)
    );

    const maxSimilarity = Math.max(...similarities);

    // Keep if sufficiently different from all existing queries
    if (maxSimilarity < threshold) {
      keptQueries.push(queries[i]);
      keptEmbeddings.push(currentEmbedding);
    } else {
      console.log(
        `[Deduplication] Removed duplicate: "${queries[i]}" (similarity: ${maxSimilarity.toFixed(3)})`
      );
    }
  }

  return keptQueries;
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error('Vectors must have same length');
  }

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
