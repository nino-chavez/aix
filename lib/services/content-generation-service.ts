/**
 * Content Generation Service
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Generates AI-powered content from briefs using Claude and GPT-4.
 */

import { createClient } from '@/lib/supabase/server';
import * as claudeClient from '@/lib/api/claude-content-client';
import * as gpt4Client from '@/lib/api/gpt4-content-client';
import type { ContentBrief } from '@/types/content-brief';
import type {
  ContentGeneration,
  GenerateContentInput,
  BulkGenerateContentInput,
  ContentPrompt,
  LLMModel,
  LLMContentRequest,
  LLMContentResponse,
  LLMContentError,
  AEOReadinessEstimate,
} from '@/types/content-generation';
import { calculateCost, estimatePromptTokens, estimateOutputTokens } from '@/types/content-generation';

/**
 * Generate content from a brief
 */
export async function generateContent(input: GenerateContentInput): Promise<ContentGeneration> {
  const { briefId, organizationId, model = 'claude-sonnet-4-5', customInstructions } = input;

  const startTime = Date.now();

  // 1. Fetch content brief
  const supabase = await createClient();

  const { data: brief, error: briefError } = await supabase
    .from('content_briefs')
    .select('*')
    .eq('id', briefId)
    .eq('organization_id', organizationId)
    .single();

  if (briefError || !brief) {
    throw new Error(`Failed to fetch content brief: ${briefError?.message || 'Not found'}`);
  }

  // 2. Fetch organization domain for client context
  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .select('name, domain')
    .eq('id', organizationId)
    .single();

  if (orgError) {
    throw new Error(`Failed to fetch organization: ${orgError.message}`);
  }

  // 3. Construct content prompt
  const prompt = constructContentPrompt(brief, org.domain, org.name, customInstructions);

  // 4. Generate content using LLM (with fallback)
  let response: LLMContentResponse;
  let usedModel: LLMModel = model;

  try {
    if (model.startsWith('claude')) {
      response = await claudeClient.generateContentDraft({ model, prompt });
    } else {
      response = await gpt4Client.generateContentDraft({ model, prompt });
    }
  } catch (error) {
    const llmError = error as LLMContentError;

    // If Claude failed and retryable, fallback to GPT-4
    if (model.startsWith('claude') && llmError.retryable) {
      console.warn(`Claude generation failed (${llmError.code}), falling back to GPT-4`);
      usedModel = 'gpt-4-turbo';
      response = await gpt4Client.generateContentDraft({ model: usedModel, prompt });
    } else {
      throw error;
    }
  }

  // 5. Calculate cost
  const inputTokens = estimatePromptTokens(prompt);
  const outputTokens = response.tokensUsed - inputTokens;
  const costUsd = calculateCost(usedModel, inputTokens, outputTokens);

  // 6. Count words in generated content
  const wordCount = countWords(response.content);

  // 7. Estimate AEO readiness
  const aeoReadinessEstimate = estimateAEOReadiness(response.content, brief);

  // 8. Save generation to database
  const { data: savedGeneration, error: saveError } = await supabase
    .from('content_generations')
    .insert({
      content_brief_id: briefId,
      organization_id: organizationId,
      model: usedModel,
      prompt,
      content_draft: response.content,
      word_count: wordCount,
      aeo_readiness_estimate: aeoReadinessEstimate,
      tokens_used: response.tokensUsed,
      cost_usd: costUsd,
      generation_time_ms: response.generationTimeMs,
      status: 'draft',
      retry_count: usedModel !== model ? 1 : 0, // Track if we fell back
    })
    .select()
    .single();

  if (saveError) {
    throw new Error(`Failed to save content generation: ${saveError.message}`);
  }

  // 9. Update content brief status
  await supabase
    .from('content_briefs')
    .update({ status: 'content_generated', updated_at: new Date().toISOString() })
    .eq('id', briefId);

  const generationTimeMs = Date.now() - startTime;

  return mapDatabaseRowToGeneration(savedGeneration);
}

/**
 * Construct content prompt from brief
 */
function constructContentPrompt(
  brief: Record<string, unknown>,
  organizationDomain: string,
  organizationName?: string,
  customInstructions?: string
): ContentPrompt {
  const competitiveInsight = brief.competitive_insight as { leaderDomain?: string; leaderStrategy?: unknown } | undefined;
  const aeoRecommendations = brief.aeo_recommendations as {
    structuredData?: string[];
    entities?: string[];
    citations?: string[];
    answerQuality?: {
      directAnswer?: string;
      depth?: string;
      examples?: boolean;
      visualsRecommended?: boolean;
    };
  } | undefined;

  let userInstructions = customInstructions || '';
  if (customInstructions) {
    userInstructions = `\n\nAdditional Instructions: ${customInstructions}`;
  }

  return {
    targetQuery: (brief.target_query as string) + userInstructions,
    wordCount: {
      min: brief.word_count_min as number,
      max: brief.word_count_max as number,
    },
    format: brief.content_format as string,
    keyTopics: brief.key_topics as string[],
    aeoOptimization: {
      structuredData: aeoRecommendations?.structuredData || ['Article'],
      entities: aeoRecommendations?.entities || [],
      citations: aeoRecommendations?.citations || [],
      answerQuality: {
        directAnswer: aeoRecommendations?.answerQuality?.directAnswer || 'Provide a clear, concise answer',
        depth: aeoRecommendations?.answerQuality?.depth || 'moderate',
        examples: aeoRecommendations?.answerQuality?.examples ?? true,
        visualsRecommended: aeoRecommendations?.answerQuality?.visualsRecommended ?? false,
      },
    },
    clientContext: {
      domain: organizationDomain,
      productService: organizationName,
    },
    competitiveIntel: competitiveInsight?.leaderDomain
      ? {
          competitors: [competitiveInsight.leaderDomain],
          leaderDomain: competitiveInsight.leaderDomain,
        }
      : undefined,
  };
}

/**
 * Estimate AEO readiness from generated content
 */
function estimateAEOReadiness(
  content: string,
  brief: Record<string, unknown>
): AEOReadinessEstimate {
  // Simple heuristic-based estimation
  const lowerContent = content.toLowerCase();
  const keyTopics = (brief.key_topics as string[]) || [];

  // Visibility: Check for keyword coverage
  const topicCoverage = keyTopics.filter((topic) =>
    lowerContent.includes(topic.toLowerCase())
  ).length / Math.max(keyTopics.length, 1);
  const visibility = Math.round(topicCoverage * 100);

  // Content Readiness: Check for structure (headings, lists)
  const hasHeadings = /^#{2,3}\s/m.test(content);
  const hasLists = /^[-*]\s/m.test(content);
  const hasParagraphs = content.split('\n\n').length > 3;
  const contentReadiness = Math.round(
    ((hasHeadings ? 40 : 0) + (hasLists ? 30 : 0) + (hasParagraphs ? 30 : 0))
  );

  // Data Quality: Check for citations/links
  const linkCount = (content.match(/\[.*?\]\(.*?\)/g) || []).length;
  const dataQuality = Math.min(100, linkCount * 20 + 40); // Base 40, +20 per link up to 100

  // AI Optimization: Check for direct answer in first paragraph
  const firstParagraph = content.split('\n\n')[0];
  const targetQuery = (brief.target_query as string) || '';
  const hasDirectAnswer = targetQuery.toLowerCase().split(' ').some((word) =>
    firstParagraph.toLowerCase().includes(word)
  );
  const aiOptimization = hasDirectAnswer ? 80 : 50;

  // Overall (weighted average matching AEO score)
  const overall = Math.round(
    visibility * 0.3 +
    contentReadiness * 0.25 +
    dataQuality * 0.25 +
    aiOptimization * 0.2
  );

  return {
    visibility,
    contentReadiness,
    dataQuality,
    aiOptimization,
    overall,
    confidence: 'medium', // Heuristic-based, medium confidence
  };
}

/**
 * Count words in content
 */
function countWords(content: string): number {
  return content
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0).length;
}

/**
 * Bulk generate content for multiple briefs
 */
export async function bulkGenerateContent(
  input: BulkGenerateContentInput
): Promise<ContentGeneration[]> {
  const { briefIds, organizationId, model = 'claude-sonnet-4-5', maxConcurrent = 1 } = input;

  const results: ContentGeneration[] = [];

  // Process sequentially to respect rate limits
  for (const briefId of briefIds) {
    try {
      const generation = await generateContent({ briefId, organizationId, model });
      results.push(generation);
    } catch (error) {
      console.error(`Failed to generate content for brief ${briefId}:`, error);
      // Continue with next brief
    }
  }

  return results;
}

/**
 * Get content generation by ID
 */
export async function getContentGeneration(
  generationId: string,
  organizationId: string
): Promise<ContentGeneration> {
  const supabase = await createClient();

  const { data: generation, error } = await supabase
    .from('content_generations')
    .select('*')
    .eq('id', generationId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    throw new Error(`Failed to fetch content generation: ${error.message}`);
  }

  return mapDatabaseRowToGeneration(generation);
}

/**
 * Get all content generations for a brief
 */
export async function getContentGenerationsForBrief(
  briefId: string,
  organizationId: string
): Promise<ContentGeneration[]> {
  const supabase = await createClient();

  const { data: generations, error } = await supabase
    .from('content_generations')
    .select('*')
    .eq('content_brief_id', briefId)
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch content generations: ${error.message}`);
  }

  return (generations || []).map(mapDatabaseRowToGeneration);
}

/**
 * Update content generation (for editing)
 */
export async function updateContentGeneration(
  generationId: string,
  organizationId: string,
  updates: { contentDraft?: string; qualityScore?: number; status?: string }
): Promise<ContentGeneration> {
  const supabase = await createClient();

  const updateData: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (updates.contentDraft !== undefined) {
    updateData.content_draft = updates.contentDraft;
    updateData.word_count = countWords(updates.contentDraft);
  }

  if (updates.qualityScore !== undefined) {
    updateData.quality_score = updates.qualityScore;
  }

  if (updates.status !== undefined) {
    updateData.status = updates.status;
  }

  const { data: updated, error } = await supabase
    .from('content_generations')
    .update(updateData)
    .eq('id', generationId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update content generation: ${error.message}`);
  }

  return mapDatabaseRowToGeneration(updated);
}

/**
 * Map database row to ContentGeneration type
 */
function mapDatabaseRowToGeneration(row: Record<string, unknown>): ContentGeneration {
  return {
    id: row.id as string,
    contentBriefId: row.content_brief_id as string,
    organizationId: row.organization_id as string,
    model: row.model as LLMModel,
    prompt: row.prompt as ContentPrompt,
    contentDraft: row.content_draft as string,
    wordCount: row.word_count as number,
    qualityScore: row.quality_score as number | undefined,
    aeoReadinessEstimate: row.aeo_readiness_estimate as AEOReadinessEstimate | undefined,
    tokensUsed: row.tokens_used as number,
    costUsd: parseFloat(row.cost_usd as string),
    generationTimeMs: row.generation_time_ms as number,
    status: row.status as 'draft' | 'reviewed' | 'approved' | 'published',
    errorMessage: row.error_message as string | undefined,
    retryCount: row.retry_count as number,
    createdAt: new Date(row.created_at as string),
    updatedAt: new Date(row.updated_at as string),
    createdBy: row.created_by as string | undefined,
  };
}
