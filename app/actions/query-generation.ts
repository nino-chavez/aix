/**
 * Server Actions for Query Generation
 * AI-powered generation of realistic consumer queries
 * Phase 2: Enhanced with 4 generation modes (simple, default, rich, premium)
 */

'use server';

import { createLLMClient } from '@/lib/api/llm-client-factory';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { crawlWebsite, formatCrawledContent, type CrawlConfig } from '@/lib/utils/url-crawler';
import type { QueryGenerationMode } from '@/types/query-generation-modes';
import { estimateGenerationCost } from '@/types/query-generation-modes';
import { QueryQualityService } from '@/lib/services/query-quality';
import { QUERY_TEMPLATES, type QueryTemplate } from '@/lib/data/query-templates';

export interface QueryGenerationRequest {
  industry: string;
  focus?: string;
  personas?: string[];
  journeyStages?: Array<'awareness' | 'consideration' | 'decision'>;
  count?: number;
  problemFocused?: boolean;
  url?: string;
  crawlConfig?: Partial<CrawlConfig>; // Configurable crawl settings
  mode?: QueryGenerationMode; // NEW: Generation mode (simple, default, rich, premium)
  qualityThreshold?: number; // NEW: For rich/premium modes (default: 65)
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
    mode: QueryGenerationMode; // NEW: Which mode was used
    qualityReport?: { // NEW: Only for rich/premium modes
      averageScore: number;
      passRate: number;
      intentDiversity: number;
      rejectedCount: number;
      totalCost: number;
    };
    perspectiveInsights?: { // NEW: Only for premium mode
      standard: { visibilityRate: number };
      commercial: { visibilityRate: number };
      technical: { visibilityRate: number };
      educational: { visibilityRate: number };
      competitive: { visibilityRate: number };
    };
    estimatedCost: number; // NEW: Estimated cost of generation
  };
  error?: string;
}

/**
 * Generate queries using AI based on industry and parameters
 * Supports 4 generation modes: simple, default, rich, premium
 */
export async function generateQueries(
  request: QueryGenerationRequest
): Promise<QueryGenerationResponse> {
  const startTime = Date.now();

  try {
    // Verify authentication and get organization context
    const orgContext = await getUserOrgContext();

    // Determine mode (default to 'default' for backward compatibility)
    const mode: QueryGenerationMode = request.mode || 'default';

    const count = request.count || 20;
    const qualityThreshold = request.qualityThreshold || 65;

    console.log(`[Query Generation] Mode: ${mode}, Count: ${count}`);

    // Route to appropriate generation strategy based on mode
    switch (mode) {
      case 'simple':
        return await generateQueriesSimple(request, startTime, count);

      case 'default':
        return await generateQueriesDefault(request, startTime, count);

      case 'rich':
        return await generateQueriesRich(request, startTime, count, qualityThreshold, {
          organizationId: orgContext.orgId,
          userId: orgContext.userId,
        });

      case 'premium':
        return await generateQueriesPremium(request, startTime, count, qualityThreshold, {
          organizationId: orgContext.orgId,
          userId: orgContext.userId,
        });

      default:
        throw new Error(`Unknown generation mode: ${mode}`);
    }
  } catch (error) {
    console.error('Query generation error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate queries',
    };
  }
}

/**
 * Mode 1: Simple (Template-Based)
 * Fast, free, predictable
 */
async function generateQueriesSimple(
  request: QueryGenerationRequest,
  startTime: number,
  count: number
): Promise<QueryGenerationResponse> {
  console.log('[Simple Mode] Using template-based generation');

  // Get templates for the requested industry
  const templates = getTemplatesForIndustry(request.industry, count);

  // Apply variable substitution
  const queries = templates.map((template) => ({
    text: applyTemplateVariables(template, request),
    persona: mapPersonaLevel(template.personaLevels[0]),
    journeyStage: template.journeyStage,
    category: template.category,
    intent: generateIntentFromTemplate(template),
  }));

  return {
    success: true,
    data: {
      queries,
      totalGenerated: queries.length,
      industry: request.industry,
      generationTime: Date.now() - startTime,
      mode: 'simple',
      estimatedCost: 0, // Free
    },
  };
}

/**
 * Mode 2: Default (AI-Powered)
 * Current production mode - Claude generation
 */
async function generateQueriesDefault(
  request: QueryGenerationRequest,
  startTime: number,
  count: number
): Promise<QueryGenerationResponse> {
  const personas = request.personas || ['consumer', 'professional', 'beginner'];
  const journeyStages = request.journeyStages || ['awareness', 'consideration', 'decision'];
  const problemFocused = request.problemFocused !== false; // Default true

  // Crawl URL content if provided
  let urlContent: string | undefined;

  if (request.url) {
    try {
      console.log(`[Default Mode] Crawling URL: ${request.url}`);
      const crawlResult = await crawlWebsite(request.url, request.crawlConfig);

      if (crawlResult.pages.length > 0) {
        urlContent = formatCrawledContent(crawlResult);
        console.log(`[Default Mode] Crawl complete: ${crawlResult.totalPages} pages`);
      }
    } catch (error) {
      console.error('[Default Mode] Crawl failed:', error);
      // Continue without URL content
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

  // Create Claude client
  const client = await createLLMClient('claude');

  // Calculate token budget
  const estimatedTokens = Math.ceil((count * 300) / 4 * 1.3);
  const maxTokens = Math.max(8192, Math.min(estimatedTokens, 20480));

  console.log(`[Default Mode] Requesting ${count} queries, max_tokens: ${maxTokens}`);

  const response = await client.query(prompt, { maxTokens });

  // Parse queries
  const queries = parseQueriesFromResponse(response.text);

  if (queries.length < count) {
    console.warn(`[Default Mode] Generated ${queries.length}/${count} queries`);
  }

  // Estimate cost
  const estimatedCost = estimateGenerationCost({
    mode: 'default',
    queryCount: count,
    hasUrlContent: !!urlContent,
  }).estimatedCost;

  return {
    success: true,
    data: {
      queries,
      totalGenerated: queries.length,
      industry: request.industry,
      generationTime: Date.now() - startTime,
      mode: 'default',
      estimatedCost,
    },
  };
}

/**
 * Mode 3: Rich (Quality Validated)
 * Default + automatic quality validation
 */
async function generateQueriesRich(
  request: QueryGenerationRequest,
  startTime: number,
  count: number,
  qualityThreshold: number,
  orgContext: { organizationId: string; userId: string }
): Promise<QueryGenerationResponse> {
  console.log(`[Rich Mode] Quality threshold: ${qualityThreshold}/100`);

  // Step 1: Generate queries using default mode
  const initialResult = await generateQueriesDefault(request, startTime, count);

  if (!initialResult.success || !initialResult.data) {
    return initialResult;
  }

  // Step 2: Quality validate all generated queries
  const qualityService = new QueryQualityService();

  // We need organization domain for answerability check
  // For now, we'll skip answerability if URL not provided (as we don't have domain)
  const organizationDomain = request.url ? new URL(request.url).hostname.replace('www.', '') : '';

  console.log(`[Rich Mode] Validating ${initialResult.data.queries.length} queries`);

  const batchReport = await qualityService.assessBatch(
    initialResult.data.queries.map((q) => q.text),
    organizationDomain,
    orgContext.organizationId,
    qualityThreshold
  );

  // Step 3: Filter to only high-quality queries
  const passedQueries = batchReport.queries
    .filter((q) => q.score.passed)
    .map((q) => initialResult.data!.queries.find((gq) => gq.text === q.query)!)
    .filter(Boolean);

  console.log(`[Rich Mode] ${passedQueries.length}/${initialResult.data.queries.length} queries passed validation`);

  // If we don't have enough queries, we could regenerate here
  // For now, return what we have

  return {
    success: true,
    data: {
      queries: passedQueries,
      totalGenerated: passedQueries.length,
      industry: request.industry,
      generationTime: Date.now() - startTime,
      mode: 'rich',
      qualityReport: {
        averageScore: batchReport.aggregate.averageScore,
        passRate: batchReport.aggregate.passRate,
        intentDiversity: batchReport.aggregate.intentDiversity,
        rejectedCount: batchReport.aggregate.rejectedCount,
        totalCost: batchReport.aggregate.totalCost,
      },
      estimatedCost: (initialResult.data.estimatedCost || 0) + batchReport.aggregate.totalCost,
    },
  };
}

/**
 * Mode 4: Premium (Multi-Perspective)
 * Rich + multi-perspective testing
 * Phase 3 feature - COMPLETE
 */
async function generateQueriesPremium(
  request: QueryGenerationRequest,
  startTime: number,
  count: number,
  qualityThreshold: number,
  orgContext: { organizationId: string; userId: string }
): Promise<QueryGenerationResponse> {
  console.log('[Premium Mode] Starting multi-perspective testing');

  // Step 1: Generate and validate queries using Rich mode
  const richResult = await generateQueriesRich(request, startTime, count, qualityThreshold, orgContext);

  if (!richResult.success || !richResult.data) {
    return richResult;
  }

  // Step 2: Multi-perspective testing on high-quality queries
  const { MultiPerspectiveTestingService } = await import('@/lib/services/testing-perspectives');
  const perspectiveService = new MultiPerspectiveTestingService();

  // We need organization domain for perspective testing
  const organizationDomain = request.url ? new URL(request.url).hostname.replace('www.', '') : '';

  if (!organizationDomain) {
    console.warn('[Premium Mode] No domain provided - skipping multi-perspective testing');
    return {
      ...richResult,
      data: {
        ...richResult.data,
        mode: 'premium',
      },
    };
  }

  console.log(`[Premium Mode] Testing ${richResult.data.queries.length} queries across 5 perspectives`);

  try {
    // Test queries across all 5 perspectives
    const batchResult = await perspectiveService.executeBatchMultiPerspective({
      queries: richResult.data.queries.map((q) => q.text),
      organizationId: orgContext.organizationId,
      organizationDomain,
    });

    // Build perspective insights for response
    const perspectiveInsights = {
      standard: { visibilityRate: batchResult.aggregate.perspectiveVisibility.standard },
      commercial: { visibilityRate: batchResult.aggregate.perspectiveVisibility.commercial },
      technical: { visibilityRate: batchResult.aggregate.perspectiveVisibility.technical },
      educational: { visibilityRate: batchResult.aggregate.perspectiveVisibility.educational },
      competitive: { visibilityRate: batchResult.aggregate.perspectiveVisibility.competitive },
    };

    const perspectiveCost = batchResult.aggregate.totalCost;

    console.log(
      `[Premium Mode] Multi-perspective complete - Avg visibility: ${batchResult.aggregate.averageVisibilityRate.toFixed(1)}%`
    );

    return {
      ...richResult,
      data: {
        ...richResult.data,
        mode: 'premium',
        perspectiveInsights,
        estimatedCost: (richResult.data.estimatedCost || 0) + perspectiveCost,
      },
    };
  } catch (error) {
    console.error('[Premium Mode] Multi-perspective testing failed:', error);
    // Fall back to rich mode result if multi-perspective fails
    return {
      ...richResult,
      data: {
        ...richResult.data,
        mode: 'premium',
      },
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
 * Helper functions for Simple mode (template-based generation)
 */

function getTemplatesForIndustry(_industry: string, count: number): QueryTemplate[] {
  // For now, return a random selection from all templates
  // In a real implementation, we'd filter by industry
  const allTemplates = QUERY_TEMPLATES.slice(0, Math.min(count, QUERY_TEMPLATES.length));

  // If we need more, duplicate the templates
  if (allTemplates.length < count) {
    const needed = count - allTemplates.length;
    for (let i = 0; i < needed; i++) {
      allTemplates.push(QUERY_TEMPLATES[i % QUERY_TEMPLATES.length]);
    }
  }

  return allTemplates;
}

function applyTemplateVariables(template: QueryTemplate, request: QueryGenerationRequest): string {
  let text = template.template;

  // Simple variable substitution
  text = text.replace(/{industry}/g, request.industry);
  text = text.replace(/{focus}/g, request.focus || request.industry);
  text = text.replace(/{problem}/g, 'customer retention');
  text = text.replace(/{challenge}/g, 'digital transformation');
  text = text.replace(/{domain}/g, request.industry);
  text = text.replace(/{context}/g, request.industry);
  text = text.replace(/{year}/g, new Date().getFullYear().toString());
  text = text.replace(/{department}/g, 'sales');
  text = text.replace(/{process}/g, 'onboarding');
  text = text.replace(/{metric}/g, 'conversion rate');
  text = text.replace(/{timeframe}/g, '5 years');
  text = text.replace(/{business_metric}/g, 'revenue');

  return text;
}

function mapPersonaLevel(level: number): 'consumer' | 'professional' | 'beginner' | 'expert' {
  if (level <= 2) return 'beginner';
  if (level <= 4) return 'consumer';
  if (level <= 5) return 'professional';
  return 'expert';
}

function generateIntentFromTemplate(template: QueryTemplate): string {
  const categoryIntents: Record<string, string> = {
    problem_discovery: 'Identify and understand problems',
    problem_impact: 'Understand impact of problems',
    risk_assessment: 'Assess risks',
    benchmarking: 'Compare against benchmarks',
    trends: 'Discover trends',
    symptoms: 'Recognize symptoms',
  };

  return categoryIntents[template.category] || 'General information seeking';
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

    const templates = QUERY_TEMPLATES_LEGACY[industry.toLowerCase()] || [];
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
 * Pre-built query templates by industry (legacy format)
 */
const QUERY_TEMPLATES_LEGACY: Record<string, GeneratedQuery[]> = {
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
