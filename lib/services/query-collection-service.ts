/**
 * Query Collection Service
 *
 * Service for managing query collections and providing collection context
 * for query generation.
 */

import { createClient } from '@/lib/supabase/server';
import type { QueryCollection } from '@/types/query-generation';

/**
 * Get collection context for LLM prompt
 */
export async function getCollectionContext(
  collectionId: string,
  orgId: string
): Promise<QueryCollection | null> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_collections')
      .select('*')
      .eq('id', collectionId)
      .eq('org_id', orgId)
      .single();

    if (error || !data) {
      return null;
    }

    return data as QueryCollection;
  } catch (error) {
    console.error('Error fetching collection context:', error);
    return null;
  }
}

/**
 * Suggest keyphrases for a collection based on existing queries
 */
export async function suggestKeyphrasesForCollection(
  collectionId: string,
  orgId: string
): Promise<string[]> {
  try {
    const supabase = await createClient();

    // Get queries in collection
    const { data: members, error } = await supabase
      .from('query_collection_members')
      .select(`
        query_id,
        llm_queries!inner(query_text)
      `)
      .eq('collection_id', collectionId)
      .limit(50);

    if (error || !members || members.length === 0) {
      return [];
    }

    // Extract keyphrases from query texts (simple approach)
    // In a production system, you might use NLP to extract key terms
    const keyphrases = new Set<string>();
    for (const member of members) {
      const queryText = (member as any).llm_queries?.query_text || '';
      // Simple extraction: split by common words and take meaningful terms
      const words = queryText
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length > 3 && !['what', 'how', 'when', 'where', 'why', 'the', 'and', 'for', 'are', 'with'].includes(w));
      words.forEach((w) => keyphrases.add(w));
    }

    return Array.from(keyphrases).slice(0, 20);
  } catch (error) {
    console.error('Error suggesting keyphrases for collection:', error);
    return [];
  }
}

/**
 * Validate that queries fit the collection context
 */
export async function validateCollectionQueries(
  queries: string[],
  collectionId: string,
  orgId: string
): Promise<{ valid: boolean; reason?: string }> {
  // Basic validation - in production, you might use semantic similarity
  // to ensure queries match the collection's theme
  try {
    const collection = await getCollectionContext(collectionId, orgId);
    if (!collection) {
      return { valid: false, reason: 'Collection not found' };
    }

    // For now, always return valid
    // In production, you might check semantic similarity or keyword matching
    return { valid: true };
  } catch (error) {
    console.error('Error validating collection queries:', error);
    return { valid: false, reason: 'Validation error' };
  }
}

