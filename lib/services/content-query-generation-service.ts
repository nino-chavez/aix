/**
 * Content-Based Query Generation Service
 * Phase 7: Content Intelligence - Week 3
 *
 * Generate natural queries FROM existing content (reverse engineer content → queries)
 */

import Anthropic from '@anthropic-ai/sdk';
import type { ContentItem, GeneratedQuery, FunnelStage } from '@/types/content-library';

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
// Query Generation Function
// =====================================================

/**
 * Generate queries from content item
 */
export async function generateQueriesFromContent(
  contentItem: ContentItem,
  maxQueries: number = 5
): Promise<GeneratedQuery[]> {
  const anthropic = getAnthropicClient();

  console.log('[Content Query Generation] Generating queries for:', {
    title: contentItem.title.slice(0, 50),
    funnelStage: contentItem.funnelStage,
    maxQueries,
  });

  // Truncate content
  const contentPreview = contentItem.bodyText?.slice(0, 1500) ?? contentItem.excerpt ?? '';

  const prompt = `Generate ${maxQueries} natural questions that someone would ask an AI to discover this content.

**Content Details:**
- Title: ${contentItem.title}
- Content Type: ${contentItem.contentType}
- Funnel Stage: ${contentItem.funnelStage}
- URL: ${contentItem.url}

**Content Preview:**
${contentPreview}...

---

**Instructions:**

1. **Generate questions that:**
   - A person would naturally ask an AI assistant
   - Would lead them to this specific content
   - Match the funnel stage (${contentItem.funnelStage})
   - Sound conversational (not keyword-stuffed)

2. **Question Types:**
   - **Keyphrase-based**: Questions containing specific terms/products mentioned in content
   - **Topic-based**: Questions about the main subject/category
   - **Problem-based**: Questions about the problem this content solves

3. **Funnel Stage Guidance:**
   ${getFunnelStageGuidance(contentItem.funnelStage)}

**Respond ONLY with valid JSON array:**
[
  {
    "query": "the natural question",
    "queryType": "keyphrase-based" | "topic-based" | "problem-based",
    "confidence": 0-100
  }
]

**Return exactly ${maxQueries} queries, sorted by confidence (highest first).**`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 800,
      temperature: 0.3, // Slight creativity for variety
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse JSON response
    const queries = JSON.parse(content.text);

    if (!Array.isArray(queries)) {
      throw new Error('Response is not an array');
    }

    // Validate and add funnel stage
    const generatedQueries: GeneratedQuery[] = queries.slice(0, maxQueries).map((q: any) => {
      if (!q.query || !q.queryType || typeof q.confidence !== 'number') {
        throw new Error('Invalid query structure');
      }

      if (!['keyphrase-based', 'topic-based', 'problem-based'].includes(q.queryType)) {
        throw new Error(`Invalid queryType: ${q.queryType}`);
      }

      return {
        query: q.query,
        queryType: q.queryType,
        funnelStage: contentItem.funnelStage,
        confidence: q.confidence,
      };
    });

    console.log('[Content Query Generation] Generated', generatedQueries.length, 'queries');

    return generatedQueries;
  } catch (error) {
    console.error('[Content Query Generation] Generation error:', error);

    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse generation response: ${error.message}`);
    }

    throw error;
  }
}

/**
 * Get funnel stage-specific guidance for query generation
 */
function getFunnelStageGuidance(funnelStage: FunnelStage): string {
  switch (funnelStage) {
    case 'awareness':
      return `- Focus on educational/informational questions
   - "What is...", "How do I...", "Why should I...", "When do I need..."
   - User is learning about the problem/topic`;

    case 'consideration':
      return `- Focus on comparison/evaluation questions
   - "What are the best...", "How do X and Y compare...", "What features should I look for..."
   - User is evaluating different solutions`;

    case 'decision':
      return `- Focus on transactional/commercial questions
   - "How much does...", "Where can I buy...", "What's the pricing for..."
   - User is ready to make a purchase decision`;
  }
}

/**
 * Batch generate queries from multiple content items
 * (with rate limiting)
 */
export async function batchGenerateQueries(
  contentItems: ContentItem[],
  maxQueriesPerItem: number = 5
): Promise<Array<{ contentId: string; queries: GeneratedQuery[] }>> {
  console.log('[Content Query Generation] Batch generating for', contentItems.length, 'items');

  const results: Array<{ contentId: string; queries: GeneratedQuery[] }> = [];

  // Rate limit: 1 request per second
  for (const item of contentItems) {
    const queries = await generateQueriesFromContent(item, maxQueriesPerItem);
    results.push({
      contentId: item.id,
      queries,
    });

    // Wait 1 second between requests
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log('[Content Query Generation] Batch generation complete');

  return results;
}

/**
 * Generate queries and immediately test them
 * (useful for validation during development)
 */
export async function generateAndValidateQueries(
  contentItem: ContentItem,
  maxQueries: number = 5
): Promise<Array<GeneratedQuery & { isNatural: boolean }>> {
  const queries = await generateQueriesFromContent(contentItem, maxQueries);

  // Import natural prompt service for validation
  const { isNaturalQuery } = await import('./natural-prompt-service');

  return queries.map((q) => ({
    ...q,
    isNatural: isNaturalQuery(q.query),
  }));
}

/**
 * Aggregate all queries from content library by funnel stage
 */
export function aggregateQueriesByStage(
  contentItems: ContentItem[]
): {
  awareness: GeneratedQuery[];
  consideration: GeneratedQuery[];
  decision: GeneratedQuery[];
} {
  const awareness: GeneratedQuery[] = [];
  const consideration: GeneratedQuery[] = [];
  const decision: GeneratedQuery[] = [];

  for (const item of contentItems) {
    if (!item.generatedQueries) continue;

    for (const query of item.generatedQueries) {
      switch (query.funnelStage) {
        case 'awareness':
          awareness.push(query);
          break;
        case 'consideration':
          consideration.push(query);
          break;
        case 'decision':
          decision.push(query);
          break;
      }
    }
  }

  return { awareness, consideration, decision };
}
