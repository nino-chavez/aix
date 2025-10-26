/**
 * Keyphrase Extraction Service
 * Phase 7: Content Intelligence - Week 3
 *
 * Extract high-value keyphrases from content using NLP (Claude-powered)
 */

import Anthropic from '@anthropic-ai/sdk';
import type { Keyphrase } from '@/types/content-library';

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
// Extraction Function
// =====================================================

/**
 * Extract keyphrases from content
 */
export async function extractKeyphrases(
  title: string,
  bodyText: string,
  maxPhrases: number = 10
): Promise<Keyphrase[]> {
  const anthropic = getAnthropicClient();

  console.log('[Keyphrase Extraction] Extracting from:', { title: title.slice(0, 50), maxPhrases });

  // Truncate to stay within token limits
  const truncatedBody = bodyText.slice(0, 3000);

  const prompt = `Extract the top ${maxPhrases} most important keyphrases from this content.

**Title:** ${title}

**Content:** ${truncatedBody}...

---

**Instructions:**

1. **Keyphrase Criteria:**
   - 2-5 words per phrase
   - High relevance to the content topic
   - Product/service names
   - Technical terms
   - Problem statements
   - Solution descriptions
   - Competitor mentions

2. **Scoring (0-100):**
   - 90-100: Core topic, appears in title, central to content
   - 70-89: Important concept, frequently mentioned
   - 50-69: Supporting topic, relevant but secondary
   - Below 50: Minor mention

3. **Context:**
   - Briefly explain why each phrase is important
   - Focus on actionable keywords for query generation

**Respond ONLY with valid JSON array:**
[
  {
    "phrase": "keyphrase text (2-5 words)",
    "score": 0-100,
    "context": "brief explanation of importance"
  }
]

**Sort by score (highest first). Return exactly ${maxPhrases} keyphrases.**`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 1000,
      temperature: 0, // Deterministic
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse JSON response
    const extractedPhrases = JSON.parse(content.text);

    if (!Array.isArray(extractedPhrases)) {
      throw new Error('Response is not an array');
    }

    // Validate and enrich with frequency
    const keyphrases: Keyphrase[] = extractedPhrases.slice(0, maxPhrases).map((kp: any) => {
      if (!kp.phrase || !kp.score || !kp.context) {
        throw new Error('Invalid keyphrase structure');
      }

      // Count frequency in body text
      const regex = new RegExp(kp.phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      const matches = bodyText.match(regex);
      const frequency = matches ? matches.length : 0;

      return {
        phrase: kp.phrase,
        score: kp.score,
        frequency,
        context: [kp.context], // Array for consistency with type
      };
    });

    console.log('[Keyphrase Extraction] Extracted', keyphrases.length, 'keyphrases');

    return keyphrases;
  } catch (error) {
    console.error('[Keyphrase Extraction] Extraction error:', error);

    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse extraction response: ${error.message}`);
    }

    throw error;
  }
}

/**
 * Extract keyphrases from multiple content items
 * (with rate limiting)
 */
export async function batchExtractKeyphrases(
  items: Array<{ title: string; bodyText: string }>,
  maxPhrasesPerItem: number = 10
): Promise<Keyphrase[][]> {
  console.log('[Keyphrase Extraction] Batch extracting from', items.length, 'items');

  const results: Keyphrase[][] = [];

  // Rate limit: 1 request per second
  for (const item of items) {
    const keyphrases = await extractKeyphrases(item.title, item.bodyText, maxPhrasesPerItem);
    results.push(keyphrases);

    // Wait 1 second between requests
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log('[Keyphrase Extraction] Batch extraction complete');

  return results;
}

/**
 * Find common keyphrases across multiple content items
 * (useful for identifying themes)
 */
export function findCommonKeyphrases(
  allKeyphrases: Keyphrase[][],
  minOccurrences: number = 2
): Keyphrase[] {
  // Count phrase occurrences across all items
  const phraseMap = new Map<string, { count: number; totalScore: number; contexts: string[] }>();

  for (const keyphrases of allKeyphrases) {
    for (const kp of keyphrases) {
      const normalizedPhrase = kp.phrase.toLowerCase();

      if (phraseMap.has(normalizedPhrase)) {
        const existing = phraseMap.get(normalizedPhrase)!;
        existing.count += 1;
        existing.totalScore += kp.score;
        existing.contexts.push(...kp.context);
      } else {
        phraseMap.set(normalizedPhrase, {
          count: 1,
          totalScore: kp.score,
          contexts: [...kp.context],
        });
      }
    }
  }

  // Filter to phrases appearing in multiple items
  const commonPhrases: Keyphrase[] = [];

  for (const [phrase, data] of phraseMap.entries()) {
    if (data.count >= minOccurrences) {
      commonPhrases.push({
        phrase,
        score: Math.round(data.totalScore / data.count), // Average score
        frequency: data.count, // Number of content items containing this phrase
        context: data.contexts,
      });
    }
  }

  // Sort by frequency (most common first)
  commonPhrases.sort((a, b) => b.frequency - a.frequency);

  return commonPhrases;
}
