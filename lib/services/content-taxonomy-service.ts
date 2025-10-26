/**
 * Content Taxonomy Classification Service
 * Phase 7: Content Intelligence - Week 2
 *
 * Automatically classify content into funnel stage, intent, and content type using Claude
 */

import Anthropic from '@anthropic-ai/sdk';
import type {
  TaxonomyClassification,
  FunnelStage,
  PrimaryIntent,
  ContentType,
} from '@/types/content-library';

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
// Classification Function
// =====================================================

/**
 * Classify content into funnel stage, primary intent, and content type
 */
export async function classifyContent(
  title: string,
  bodyText: string
): Promise<TaxonomyClassification> {
  const anthropic = getAnthropicClient();

  console.log('[Content Taxonomy] Classifying content:', { title: title.slice(0, 50) });

  // Truncate body text to stay within token limits
  const truncatedBody = bodyText.slice(0, 3000);

  const prompt = `Analyze this content and classify it into three dimensions:

**Title:** ${title}

**Content Preview:** ${truncatedBody}...

---

**Classification Task:**

1. **Funnel Stage** - Where is the reader in their buyer journey?
   - \`awareness\`: User is learning about a problem/topic (educational content)
   - \`consideration\`: User is evaluating different solutions (comparison content)
   - \`decision\`: User is ready to make a purchase decision (product/pricing content)

2. **Primary Intent** - What is the user's search intent?
   - \`informational\`: Seeking knowledge ("how to", "what is", "guide")
   - \`navigational\`: Looking for a specific brand/site ("brand name", "login")
   - \`transactional\`: Ready to take action ("buy", "pricing", "demo")
   - \`commercial\`: Researching before purchase ("best", "vs", "review")

3. **Content Type** - What format is this content?
   - \`blog_post\`: Article, tutorial, how-to guide
   - \`product_page\`: Product/service description
   - \`landing_page\`: Marketing landing page (campaign)
   - \`faq\`: Frequently asked questions
   - \`guide\`: Comprehensive guide or ebook
   - \`whitepaper\`: Research report or technical document

---

**Instructions:**
- Analyze the title and content carefully
- Choose the MOST appropriate classification for each dimension
- Provide a confidence score (0-100) for your overall classification
- Explain your reasoning briefly

**Respond ONLY with valid JSON in this exact format:**
{
  "funnelStage": "awareness" | "consideration" | "decision",
  "primaryIntent": "informational" | "navigational" | "transactional" | "commercial",
  "contentType": "blog_post" | "product_page" | "landing_page" | "faq" | "guide" | "whitepaper",
  "confidence": 0-100,
  "reasoning": "Brief explanation (1-2 sentences)"
}`;

  try {
    const response = await anthropic.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 500,
      temperature: 0, // Deterministic for consistency
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];

    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse JSON response
    const classification = JSON.parse(content.text) as TaxonomyClassification;

    // Validate classification
    validateClassification(classification);

    console.log('[Content Taxonomy] Classification complete:', {
      funnelStage: classification.funnelStage,
      primaryIntent: classification.primaryIntent,
      contentType: classification.contentType,
      confidence: classification.confidence,
    });

    return classification;
  } catch (error) {
    console.error('[Content Taxonomy] Classification error:', error);

    if (error instanceof SyntaxError) {
      throw new Error(`Failed to parse classification response: ${error.message}`);
    }

    throw error;
  }
}

/**
 * Validate classification response
 */
function validateClassification(classification: any): asserts classification is TaxonomyClassification {
  const validFunnelStages: FunnelStage[] = ['awareness', 'consideration', 'decision'];
  const validIntents: PrimaryIntent[] = [
    'informational',
    'navigational',
    'transactional',
    'commercial',
  ];
  const validContentTypes: ContentType[] = [
    'blog_post',
    'product_page',
    'landing_page',
    'faq',
    'guide',
    'whitepaper',
  ];

  if (!validFunnelStages.includes(classification.funnelStage)) {
    throw new Error(`Invalid funnelStage: ${classification.funnelStage}`);
  }

  if (!validIntents.includes(classification.primaryIntent)) {
    throw new Error(`Invalid primaryIntent: ${classification.primaryIntent}`);
  }

  if (!validContentTypes.includes(classification.contentType)) {
    throw new Error(`Invalid contentType: ${classification.contentType}`);
  }

  if (
    typeof classification.confidence !== 'number' ||
    classification.confidence < 0 ||
    classification.confidence > 100
  ) {
    throw new Error(`Invalid confidence: ${classification.confidence}`);
  }

  if (typeof classification.reasoning !== 'string' || !classification.reasoning.trim()) {
    throw new Error('Missing or invalid reasoning');
  }
}

/**
 * Batch classify multiple content items
 * (with rate limiting to avoid API throttling)
 */
export async function batchClassifyContent(
  items: Array<{ title: string; bodyText: string }>
): Promise<TaxonomyClassification[]> {
  console.log('[Content Taxonomy] Batch classifying', items.length, 'items');

  const results: TaxonomyClassification[] = [];

  // Rate limit: 1 request per second to avoid hitting Anthropic limits
  for (const item of items) {
    const classification = await classifyContent(item.title, item.bodyText);
    results.push(classification);

    // Wait 1 second between requests
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log('[Content Taxonomy] Batch classification complete');

  return results;
}
