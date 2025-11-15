/**
 * Response Comparison Service
 * P1-011: Enhance Response Comparison Across Providers
 * 
 * Analyzes and compares responses from different LLM providers
 */

import type { LLMProvider } from '@/lib/api/llm-client-base';

export interface ResponseComparison {
  queryId: string;
  queryText: string;
  responses: Array<{
    id: string;
    provider: LLMProvider;
    model: string;
    responseText: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
    }>;
  }>;
  
  // Comparison metrics
  metrics: {
    similarity: number; // Overall similarity score (0-100)
    citationOverlap: number; // Percentage of shared citations
    uniqueCitations: Array<{
      provider: LLMProvider;
      citations: Array<{ url: string; domain: string }>;
    }>;
    sharedCitations: Array<{ url: string; domain: string }>;
    wordCount: Record<LLMProvider, number>;
    avgResponseLength: number;
    providerDifferences: Array<{
      provider: LLMProvider;
      uniquePoints: string[]; // Key unique points (extracted heuristically)
    }>;
  };
}

/**
 * Calculate text similarity (simple cosine similarity approximation)
 */
function calculateTextSimilarity(text1: string, text2: string): number {
  // Simple word-based similarity
  const words1 = new Set(text1.toLowerCase().split(/\s+/).filter(w => w.length > 3));
  const words2 = new Set(text2.toLowerCase().split(/\s+/).filter(w => w.length > 3));

  const intersection = new Set([...words1].filter(w => words2.has(w)));
  const union = new Set([...words1, ...words2]);

  if (union.size === 0) return 0;
  return (intersection.size / union.size) * 100;
}

/**
 * Compare responses for a single query
 */
export function compareQueryResponses(query: {
  id: string;
  queryText: string;
  responses: Array<{
    id: string;
    provider: LLMProvider;
    model: string;
    responseText: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
    }>;
  }>;
}): ResponseComparison {
  const responses = query.responses;

  if (responses.length < 2) {
    // Not enough responses to compare
    return {
      queryId: query.id,
      queryText: query.queryText,
      responses,
      metrics: {
        similarity: 100,
        citationOverlap: 100,
        uniqueCitations: [],
        sharedCitations: [],
        wordCount: {} as Record<LLMProvider, number>,
        avgResponseLength: 0,
        providerDifferences: [],
      },
    };
  }

  // Calculate word counts
  const wordCount: Record<LLMProvider, number> = {} as Record<LLMProvider, number>;
  responses.forEach((r) => {
    wordCount[r.provider] = r.responseText.split(/\s+/).filter((w) => w.length > 0).length;
  });

  const avgResponseLength =
    Object.values(wordCount).reduce((sum, count) => sum + count, 0) / responses.length;

  // Calculate pairwise similarities
  const similarities: number[] = [];
  for (let i = 0; i < responses.length; i++) {
    for (let j = i + 1; j < responses.length; j++) {
      const sim = calculateTextSimilarity(
        responses[i].responseText,
        responses[j].responseText
      );
      similarities.push(sim);
    }
  }

  const avgSimilarity =
    similarities.length > 0
      ? similarities.reduce((sum, s) => sum + s, 0) / similarities.length
      : 100;

  // Analyze citations
  const allCitations = new Map<string, { url: string; domain: string; providers: LLMProvider[] }>();
  
  responses.forEach((r) => {
    r.citations.forEach((citation) => {
      const key = citation.url;
      if (!allCitations.has(key)) {
        allCitations.set(key, {
          url: citation.url,
          domain: citation.domain,
          providers: [],
        });
      }
      allCitations.get(key)!.providers.push(r.provider);
    });
  });

  // Find shared and unique citations
  const sharedCitations: Array<{ url: string; domain: string }> = [];
  const uniqueCitationsMap = new Map<LLMProvider, Array<{ url: string; domain: string }>>();

  allCitations.forEach((citation, _url) => {
    if (citation.providers.length === responses.length) {
      // Citation appears in all responses
      sharedCitations.push({ url: citation.url, domain: citation.domain });
    } else if (citation.providers.length === 1) {
      // Unique to one provider
      const provider = citation.providers[0];
      if (!uniqueCitationsMap.has(provider)) {
        uniqueCitationsMap.set(provider, []);
      }
      uniqueCitationsMap.get(provider)!.push({ url: citation.url, domain: citation.domain });
    }
  });

  const uniqueCitations = Array.from(uniqueCitationsMap.entries()).map(([provider, citations]) => ({
    provider,
    citations,
  }));

  // Calculate citation overlap percentage
  const totalUniqueCitations = allCitations.size;
  const citationOverlap =
    totalUniqueCitations > 0 ? (sharedCitations.length / totalUniqueCitations) * 100 : 0;

  // Extract provider differences (simple heuristic - unique sentences/paragraphs)
  const providerDifferences: Array<{
    provider: LLMProvider;
    uniquePoints: string[];
  }> = [];

  responses.forEach((response) => {
    const sentences = response.responseText
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 20); // Only meaningful sentences

    // Find sentences that are unique to this provider
    const uniqueSentences: string[] = [];
    sentences.forEach((sentence) => {
      const isUnique = responses.every((otherResponse) => {
        if (otherResponse.provider === response.provider) return true;
        return !otherResponse.responseText.toLowerCase().includes(sentence.toLowerCase().substring(0, 30));
      });
      if (isUnique && uniqueSentences.length < 3) {
        uniqueSentences.push(sentence.substring(0, 150) + (sentence.length > 150 ? '...' : ''));
      }
    });

    if (uniqueSentences.length > 0) {
      providerDifferences.push({
        provider: response.provider,
        uniquePoints: uniqueSentences,
      });
    }
  });

  return {
    queryId: query.id,
    queryText: query.queryText,
    responses,
    metrics: {
      similarity: Math.round(avgSimilarity),
      citationOverlap: Math.round(citationOverlap),
      uniqueCitations,
      sharedCitations,
      wordCount,
      avgResponseLength: Math.round(avgResponseLength),
      providerDifferences,
    },
  };
}

/**
 * Compare multiple queries
 */
export function compareMultipleQueries(queries: Array<{
  id: string;
  queryText: string;
  responses: Array<{
    id: string;
    provider: LLMProvider;
    model: string;
    responseText: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
    }>;
  }>;
}>): ResponseComparison[] {
  return queries.map((query) => compareQueryResponses(query));
}

