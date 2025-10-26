/**
 * Natural Prompt Transformation Service
 * Phase 7: Content Intelligence - Week 3
 *
 * Transform keyword-based search queries into natural, conversational prompts
 */

import Anthropic from '@anthropic-ai/sdk';
import type { PromptTransformation, FunnelStage, ContentType } from '@/types/content-library';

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
// Transformation Function
// =====================================================

/**
 * Transform search query into natural, conversational prompt
 */
export async function transformToNaturalPrompt(
  searchQuery: string,
  context?: {
    funnelStage?: FunnelStage;
    contentType?: ContentType;
  }
): Promise<PromptTransformation> {
  const anthropic = getAnthropicClient();

  console.log('[Natural Prompt] Transforming query:', { query: searchQuery, context });

  const contextInfo =
    context?.funnelStage || context?.contentType
      ? `
**Context:**
${context.funnelStage ? `- Funnel Stage: ${context.funnelStage}` : ''}
${context.contentType ? `- Content Type: ${context.contentType}` : ''}`
      : '';

  const prompt = `Transform this search-style query into a natural, conversational question that a person would ask an AI assistant:

**Search Query:** "${searchQuery}"
${contextInfo}

**Transformation Rules:**
1. Make it sound like a natural question a person would ask
2. Add context if needed (e.g., "for my business", "for teams", "in 2025")
3. Prefer questions over statements
4. Keep it concise (under 20 words)
5. Don't add unnecessary elaboration
6. Make it conversational, not keyword-stuffed

**Examples:**
- "best project management software" → "What is the best project management software for teams?"
- "how to implement agile" → "How do I implement agile methodology in my organization?"
- "slack vs teams" → "What are the differences between Slack and Microsoft Teams?"
- "crm pricing" → "How much does a CRM system typically cost?"

**Respond ONLY with valid JSON in this exact format:**
{
  "natural": "the transformed question (natural and conversational)",
  "transformation": "question" | "statement" | "scenario",
  "confidence": 0-100
}`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 200,
      temperature: 0.3, // Slightly creative for naturalness
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse JSON response
    const result = JSON.parse(content.text);

    // Validate result
    if (!result.natural || typeof result.natural !== 'string') {
      throw new Error('Invalid natural prompt in response');
    }

    if (!['question', 'statement', 'scenario'].includes(result.transformation)) {
      throw new Error(`Invalid transformation type: ${result.transformation}`);
    }

    if (typeof result.confidence !== 'number' || result.confidence < 0 || result.confidence > 100) {
      throw new Error(`Invalid confidence: ${result.confidence}`);
    }

    const transformation: PromptTransformation = {
      original: searchQuery,
      natural: result.natural,
      transformation: result.transformation,
      confidence: result.confidence,
    };

    console.log('[Natural Prompt] Transformation complete:', {
      original: transformation.original,
      natural: transformation.natural,
      type: transformation.transformation,
    });

    return transformation;
  } catch (error) {
    console.error('[Natural Prompt] Transformation error:', error);

    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse transformation response: ${error.message}`);
    }

    throw error;
  }
}

/**
 * Batch transform multiple queries
 * (with rate limiting)
 */
export async function batchTransformPrompts(
  queries: string[],
  context?: {
    funnelStage?: FunnelStage;
    contentType?: ContentType;
  }
): Promise<PromptTransformation[]> {
  console.log('[Natural Prompt] Batch transforming', queries.length, 'queries');

  const results: PromptTransformation[] = [];

  // Rate limit: 1 request per second
  for (const query of queries) {
    const transformation = await transformToNaturalPrompt(query, context);
    results.push(transformation);

    // Wait 1 second between requests
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log('[Natural Prompt] Batch transformation complete');

  return results;
}

/**
 * Validate if a query is already natural (vs keyword-based)
 */
export function isNaturalQuery(query: string): boolean {
  // Natural queries typically:
  // - Start with question words (what, how, why, when, where, which, who)
  // - Contain complete sentences with verbs
  // - Have proper capitalization and punctuation

  const lowerQuery = query.toLowerCase().trim();

  // Check for question words at start
  const questionWords = ['what', 'how', 'why', 'when', 'where', 'which', 'who', 'can', 'should', 'do', 'does', 'is', 'are'];
  const startsWithQuestion = questionWords.some((word) => lowerQuery.startsWith(word + ' '));

  // Check for question mark
  const hasQuestionMark = query.trim().endsWith('?');

  // Check for common keyword patterns (indicates NOT natural)
  const keywordPatterns = [
    /^[a-z\s]+$/, // all lowercase, no punctuation
    /\s+vs\s+/, // "X vs Y"
    /\s+pricing/, // "X pricing"
    /^best\s+/, // "best X"
    /^top\s+\d+/, // "top 10 X"
  ];

  const isKeywordBased = keywordPatterns.some((pattern) => pattern.test(lowerQuery));

  // Natural if: starts with question OR has question mark AND is NOT keyword-based
  return (startsWithQuestion || hasQuestionMark) && !isKeywordBased;
}
