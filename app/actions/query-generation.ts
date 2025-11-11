/**
 * Server Actions for Query Generation
 * AI-powered generation of realistic consumer queries
 */

'use server';

import { createLLMClient } from '@/lib/api/llm-client-factory';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { crawlWebsite, formatCrawledContent, type CrawlConfig } from '@/lib/utils/url-crawler';

export interface QueryGenerationRequest {
  industry: string;
  focus?: string;
  personas?: string[];
  journeyStages?: Array<'awareness' | 'consideration' | 'decision'>;
  count?: number;
  problemFocused?: boolean;
  url?: string;
  crawlConfig?: Partial<CrawlConfig>; // NEW: Configurable crawl settings
}

export interface GeneratedQuery {
  text: string;
  persona?: string;
  journeyStage?: 'awareness' | 'consideration' | 'decision';
  category?: string;
  intent?: string;
}

export interface QueryGenerationResponse {
  success: boolean;
  data?: {
    queries: GeneratedQuery[];
    totalGenerated: number;
    industry: string;
    generationTime: number;
  };
  error?: string;
}

/**
 * Generate queries using AI based on industry and parameters
 */
export async function generateQueries(
  request: QueryGenerationRequest
): Promise<QueryGenerationResponse> {
  const startTime = Date.now();

  try {
    // Verify authentication
    await getUserOrgContext();

    const count = request.count || 20;
    const personas = request.personas || ['consumer', 'professional', 'beginner'];
    const journeyStages = request.journeyStages || ['awareness', 'consideration', 'decision'];
    const problemFocused = request.problemFocused !== false; // Default true

    // Crawl URL content if provided
    let urlContent: string | undefined;
    let crawlResult;

    if (request.url) {
      try {
        console.log(`[Query Generation] Starting crawl for: ${request.url}`);

        // Use crawler with provided config or defaults
        crawlResult = await crawlWebsite(request.url, request.crawlConfig);

        if (crawlResult.pages.length > 0) {
          urlContent = formatCrawledContent(crawlResult);

          console.log(`[Query Generation] Crawl complete:`);
          console.log(`  - Pages: ${crawlResult.totalPages}`);
          console.log(`  - Characters: ${crawlResult.totalCharacters}`);
          console.log(`  - Est. Tokens: ${crawlResult.estimatedTokens}`);
          console.log(`  - Est. Cost: $${crawlResult.estimatedCost.toFixed(4)}`);
        } else {
          console.warn('[Query Generation] Crawl returned no pages');
        }
      } catch (error) {
        console.error('[Query Generation] Error crawling URL:', error);
        console.error('[Query Generation] URL:', request.url);
        // Continue without URL content if crawl fails
        urlContent = undefined;
      }
    }

    // Build prompt for Claude
    const prompt = buildQueryGenerationPrompt(
      request.industry,
      request.focus,
      personas,
      journeyStages,
      count,
      problemFocused,
      urlContent
    );

    // Create Claude client using factory (uses org-specific key or env var)
    const client = await createLLMClient('claude');

    // Use higher max_tokens for query generation to prevent truncation
    // Estimate: ~300 chars per query (including JSON structure) × count / 4 chars per token
    // Add 30% buffer for formatting and safety margin
    const estimatedTokens = Math.ceil((count * 300) / 4 * 1.3);
    // Cap between 8K and 20K to handle up to ~100 queries comfortably
    const maxTokens = Math.max(8192, Math.min(estimatedTokens, 20480));

    console.log(`[Query Generation] Requesting ${count} queries, max_tokens: ${maxTokens}`);

    const response = await client.query(prompt, { maxTokens });

    // Parse JSON response
    const queries = parseQueriesFromResponse(response.text);

    // Warn if we got fewer queries than requested
    if (queries.length < count) {
      console.warn(`[Query Generation] Generated ${queries.length} queries but ${count} were requested. Response may have been truncated.`);
      console.warn(`[Query Generation] Response length: ${response.text.length} chars, tokens used: ${response.tokensUsed.output}`);
    }

    return {
      success: true,
      data: {
        queries,
        totalGenerated: queries.length,
        industry: request.industry,
        generationTime: Date.now() - startTime,
      },
    };
  } catch (error) {
    console.error('Query generation error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate queries',
    };
  }
}

/**
 * Build prompt for Claude to generate queries
 */
function buildQueryGenerationPrompt(
  industry: string,
  focus: string | undefined,
  personas: string[],
  journeyStages: string[],
  count: number,
  problemFocused: boolean,
  urlContent?: string
): string {
  // If URL content provided, make it the PRIMARY source
  if (urlContent) {
    return `You are an expert in consumer search behavior and query generation for AEO (Answer Engine Optimization) analysis.

**IMPORTANT: A URL has been provided. Your PRIMARY task is to analyze the content below and generate queries specifically about the services, products, solutions, and topics described on this page.**

=== CONTENT FROM PROVIDED URL ===
${urlContent}
=== END OF URL CONTENT ===

**Task**: Analyze the above content deeply and generate EXACTLY ${count} realistic consumer queries that people would ask AI assistants when searching for the services, solutions, or information offered by this company/organization.

**CRITICAL**: You MUST generate exactly ${count} queries. Do not stop early. Count your queries as you generate them to ensure you reach exactly ${count}.

Requirements:
1. **ANALYZE THE CONTENT**: Identify the company's services, solutions, industries served, value propositions, and key topics
2. **EXTRACT KEY THEMES**: What problems do they solve? What industries do they serve? What services do they offer?
3. **GENERATE RELEVANT QUERIES**: Create queries that people would ask when searching for these specific services/solutions
4. Mix question types: "how to", "what is", "best", "compare", "should I", "when to", "which companies", "who provides"
5. Include specific industry terms and technical concepts found in the content
6. Distribute across personas: ${personas.join(', ')}
7. Distribute across buyer journey stages: ${journeyStages.join(', ')}
8. Vary query length (5-20 words)
9. Use terminology and concepts from the URL content

Buyer Journey Stages:
- Awareness: Learning about problems, general education, "what is", "why", "how does"
- Consideration: Comparing options, evaluating solutions, "compare", "best", "which"
- Decision: Ready to take action, specific choices, "should I", "how to choose", "what's the cost"

**Example approach**: If the content is about "digital transformation consulting for healthcare", generate queries like:
- "What is digital transformation in healthcare?"
- "Best consulting firms for healthcare digital transformation"
- "How to implement digital transformation in hospital systems"

Return ONLY a JSON array with this exact structure (no markdown, no explanation):
[
  {
    "text": "the query text here",
    "persona": "consumer|professional|beginner|expert",
    "journeyStage": "awareness|consideration|decision",
    "category": "how-to|comparison|problem-solving|educational|decision-making",
    "intent": "brief description of user intent"
  }
]

Generate exactly ${count} queries based on the URL content above.`;
  }

  // Fallback to manual mode if no URL provided
  const focusText = focus ? `Focus area: ${focus}` : '';
  const problemText = problemFocused
    ? 'Focus on problem-oriented queries (how to fix, solve, improve, choose, compare).'
    : '';

  return `You are an expert in consumer search behavior and query generation for AEO (Answer Engine Optimization) analysis.

Generate EXACTLY ${count} realistic consumer queries that people would ask AI assistants about ${industry}. ${focusText}

**CRITICAL**: You MUST generate exactly ${count} queries. Do not stop early. Count your queries as you generate them to ensure you reach exactly ${count}.

Requirements:
1. Queries should be natural, conversational questions real people would ask
2. Mix of question types: "how to", "what is", "best", "compare", "should I", "when to", etc.
3. ${problemText}
4. Distribute across personas: ${personas.join(', ')}
5. Distribute across buyer journey stages: ${journeyStages.join(', ')}
6. Vary query length (5-20 words)
7. Include specific details where relevant (prices, locations, time frames)

Buyer Journey Stages:
- Awareness: Learning about problems, general education
- Consideration: Comparing options, evaluating solutions
- Decision: Ready to take action, specific choices

Return ONLY a JSON array with this exact structure (no markdown, no explanation):
[
  {
    "text": "the query text here",
    "persona": "consumer|professional|beginner",
    "journeyStage": "awareness|consideration|decision",
    "category": "how-to|comparison|problem-solving|educational|decision-making",
    "intent": "brief description of user intent"
  }
]

Generate exactly ${count} queries in valid JSON format.`;
}

/**
 * Parse queries from Claude's response
 * Handles both complete and truncated responses
 */
function parseQueriesFromResponse(responseText: string): GeneratedQuery[] {
  try {
    // Remove markdown code blocks if present
    let jsonText = responseText.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```\s*/g, '');
    }

    // Normalize smart quotes and apostrophes that can break JSON parsing
    jsonText = jsonText.replace(/[""]/g, '"').replace(/[']/g, "'");

    // Extract the JSON array portion explicitly (guards against pre/post text)
    const startIndex = jsonText.indexOf('[');

    if (startIndex === -1) {
      throw new Error('No JSON array opening bracket found in response');
    }

    let endIndex = jsonText.lastIndexOf(']');

    // Handle truncated responses - try to repair them
    if (endIndex === -1 || endIndex <= startIndex) {
      console.warn('[Query Parser] Response appears truncated - attempting to repair');

      // Find the last complete object by looking for the last '}' before potential truncation
      const lastClosingBrace = jsonText.lastIndexOf('}');

      if (lastClosingBrace > startIndex) {
        // Truncate at the last complete object and close the array
        jsonText = jsonText.slice(startIndex, lastClosingBrace + 1) + '\n]';
        endIndex = jsonText.length - 1;
        console.warn('[Query Parser] Repaired truncated response, may have fewer queries than requested');
      } else {
        throw new Error('No valid JSON structure found - response may be severely truncated');
      }
    } else {
      jsonText = jsonText.slice(startIndex, endIndex + 1);
    }

    // Remove trailing commas before closing braces/brackets
    jsonText = jsonText.replace(/,\s*([}\]])/g, '$1');

    // Parse JSON
    const parsed = JSON.parse(jsonText);

    // Validate structure
    if (!Array.isArray(parsed)) {
      throw new Error('Response is not an array');
    }

    if (parsed.length === 0) {
      throw new Error('Response array is empty');
    }

    // Log if we got fewer queries than expected (may indicate truncation)
    console.log(`[Query Parser] Successfully parsed ${parsed.length} queries`);

    // Map to our interface
    return parsed.map((q) => ({
      text: q.text || '',
      persona: q.persona,
      journeyStage: q.journeyStage,
      category: q.category,
      intent: q.intent,
    }));
  } catch (parseError) {
    console.error('Failed to parse queries:', parseError);
    console.error('Response length:', responseText.length);
    console.error('Response preview (first 500 chars):', responseText.slice(0, 500));
    console.error('Response preview (last 500 chars):', responseText.slice(-500));
    throw new Error('Failed to parse generated queries. Invalid JSON format.');
  }
}

/**
 * Get pre-built query templates by industry
 */
export async function getQueryTemplates(
  industry: string
): Promise<{
  success: boolean;
  data?: { templates: GeneratedQuery[] };
  error?: string;
}> {
  try {
    // Verify authentication
    await getUserOrgContext();

    const templates = QUERY_TEMPLATES[industry.toLowerCase()] || [];
    return {
      success: true,
      data: { templates },
    };
  } catch {
    return {
      success: false,
      error: 'Failed to load query templates',
    };
  }
}

/**
 * Pre-built query templates by industry
 */
const QUERY_TEMPLATES: Record<string, GeneratedQuery[]> = {
  'home-improvement': [
    {
      text: 'How do I fix a leaking faucet in my kitchen?',
      persona: 'consumer',
      journeyStage: 'awareness',
      category: 'how-to',
      intent: 'Learn basic plumbing repair',
    },
    {
      text: 'What are the best tools for hanging drywall?',
      persona: 'beginner',
      journeyStage: 'consideration',
      category: 'comparison',
      intent: 'Purchase tools for home project',
    },
    {
      text: 'Should I hire a professional or DIY bathroom renovation?',
      persona: 'consumer',
      journeyStage: 'decision',
      category: 'decision-making',
      intent: 'Decide between DIY vs professional',
    },
    {
      text: 'How to remove wine stains from carpet naturally?',
      persona: 'consumer',
      journeyStage: 'awareness',
      category: 'problem-solving',
      intent: 'Solve immediate cleaning problem',
    },
    {
      text: 'Compare laminate vs hardwood flooring costs and durability',
      persona: 'consumer',
      journeyStage: 'consideration',
      category: 'comparison',
      intent: 'Evaluate flooring options',
    },
  ],
  saas: [
    {
      text: 'What is the best project management software for small teams?',
      persona: 'professional',
      journeyStage: 'consideration',
      category: 'comparison',
      intent: 'Find team collaboration tool',
    },
    {
      text: 'How do I choose between Slack and Microsoft Teams?',
      persona: 'professional',
      journeyStage: 'decision',
      category: 'comparison',
      intent: 'Make final platform choice',
    },
    {
      text: 'What are the key features of modern CRM systems?',
      persona: 'professional',
      journeyStage: 'awareness',
      category: 'educational',
      intent: 'Learn about CRM capabilities',
    },
  ],
  ecommerce: [
    {
      text: 'What are the best running shoes for beginners?',
      persona: 'beginner',
      journeyStage: 'consideration',
      category: 'comparison',
      intent: 'Find appropriate footwear',
    },
    {
      text: 'How to choose the right mattress firmness for back pain?',
      persona: 'consumer',
      journeyStage: 'awareness',
      category: 'educational',
      intent: 'Understand mattress selection',
    },
    {
      text: 'Compare Dyson vs Shark vacuum cleaners for pet hair',
      persona: 'consumer',
      journeyStage: 'consideration',
      category: 'comparison',
      intent: 'Choose between brands',
    },
  ],
};
