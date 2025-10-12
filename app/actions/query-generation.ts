/**
 * Server Actions for Query Generation
 * AI-powered generation of realistic consumer queries
 */

'use server';

import { createLLMClient } from '@/lib/api/llm-client-factory';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export interface QueryGenerationRequest {
  industry: string;
  focus?: string;
  personas?: string[];
  journeyStages?: Array<'awareness' | 'consideration' | 'decision'>;
  count?: number;
  problemFocused?: boolean;
  url?: string; // NEW: URL to analyze for context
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

    // Fetch URL content if provided
    let urlContent: string | undefined;
    if (request.url) {
      try {
        console.log(`[Query Generation] Fetching URL: ${request.url}`);
        const response = await fetch(request.url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; AIQ/1.0; +https://aiq.signalx.studio)',
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const html = await response.text();

        // Enhanced content extraction
        let text = html
          // Remove scripts and styles
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
          // Remove common noise elements
          .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, '')
          .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, '')
          .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, '')
          // Remove all HTML tags
          .replace(/<[^>]+>/g, ' ')
          // Clean up whitespace
          .replace(/\s+/g, ' ')
          .trim();

        // Extract meaningful sections (prioritize main content)
        const mainContentMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
        const articleMatch = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);

        if (mainContentMatch || articleMatch) {
          const contentHtml = mainContentMatch?.[1] || articleMatch?.[1] || html;
          text = contentHtml
            .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        }

        // Extract title for context
        const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i);
        const title = titleMatch ? titleMatch[1].trim() : '';

        // Extract meta description for context
        const metaDescMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
        const metaDesc = metaDescMatch ? metaDescMatch[1].trim() : '';

        // Combine with emphasis on title and description
        const contextualContent = [
          title ? `PAGE TITLE: ${title}` : '',
          metaDesc ? `PAGE DESCRIPTION: ${metaDesc}` : '',
          `MAIN CONTENT: ${text}`,
        ]
          .filter(Boolean)
          .join('\n\n');

        urlContent = contextualContent.slice(0, 12000); // Increased limit for better context

        console.log(`[Query Generation] Successfully extracted ${urlContent.length} characters from URL`);
        console.log(`[Query Generation] Title: ${title || 'N/A'}`);
      } catch (error) {
        console.error('[Query Generation] Error fetching URL:', error);
        console.error('[Query Generation] URL:', request.url);
        // Continue without URL content if fetch fails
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
    const response = await client.query(prompt);

    // Parse JSON response
    const queries = parseQueriesFromResponse(response.text);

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

**Task**: Analyze the above content deeply and generate ${count} realistic consumer queries that people would ask AI assistants when searching for the services, solutions, or information offered by this company/organization.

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

Generate ${count} realistic consumer queries that people would ask AI assistants about ${industry}. ${focusText}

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
 */
function parseQueriesFromResponse(responseText: string): GeneratedQuery[] {
  try {
    // Remove markdown code blocks if present
    let jsonText = responseText.trim();
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```\n?/g, '');
    }

    // Parse JSON
    const parsed = JSON.parse(jsonText);

    // Validate structure
    if (!Array.isArray(parsed)) {
      throw new Error('Response is not an array');
    }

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
    console.error('Response text:', responseText);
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
