/**
 * GPT-4 Content Generation Client (Fallback)
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Fallback content generation using OpenAI GPT-4 when Claude is unavailable.
 */

import 'openai/shims/node';
import OpenAI from 'openai';
import type {
  ContentPrompt,
  LLMContentRequest,
  LLMContentResponse,
  LLMContentError,
  RetryConfig,
} from '@/types/content-generation';
import { calculateRetryDelay, estimatePromptTokens, DEFAULT_RETRY_CONFIG } from '@/types/content-generation';

/**
 * Get OpenAI API client (with organization-specific or fallback key)
 */
async function getOpenAIClient(_organizationId?: string): Promise<OpenAI> {
  // TODO: Implement organization-specific API key retrieval
  // For now, use environment variable
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  return new OpenAI({ apiKey });
}

/**
 * Construct system prompt for content generation
 */
function constructSystemPrompt(): string {
  return `You are an expert content writer specializing in Answer Engine Optimization (AEO) and AI-optimized content.

Your task is to generate high-quality, comprehensive content that:
1. Directly answers the target query in the first paragraph
2. Is optimized for AI answer engines (Claude, GPT-4, Gemini, Perplexity)
3. Follows AEO best practices (structured data, entity mentions, authoritative citations)
4. Matches the specified format and word count
5. Covers all key topics thoroughly
6. Uses clear, professional language
7. Includes examples and practical applications where appropriate

Output ONLY the content in Markdown format. Do not include meta-commentary, titles like "Here's the content:", or explanations of what you did.`;
}

/**
 * Construct user prompt from ContentPrompt
 * (Identical to Claude version for consistency)
 */
function constructUserPrompt(prompt: ContentPrompt): string {
  const { targetQuery, wordCount, format, keyTopics, aeoOptimization, clientContext, competitiveIntel } = prompt;

  let userPrompt = `Generate ${format} content for the following query:\n\n`;
  userPrompt += `**Target Query:** "${targetQuery}"\n\n`;

  userPrompt += `**Requirements:**\n`;
  userPrompt += `- Word Count: ${wordCount.min}-${wordCount.max} words\n`;
  userPrompt += `- Format: ${format}\n`;
  userPrompt += `- Key Topics to Cover: ${keyTopics.join(', ')}\n\n`;

  if (clientContext.domain) {
    userPrompt += `**Client Context:**\n`;
    userPrompt += `- Domain: ${clientContext.domain}\n`;
    if (clientContext.productService) {
      userPrompt += `- Product/Service: ${clientContext.productService}\n`;
    }
    if (clientContext.brandVoice) {
      userPrompt += `- Brand Voice: ${clientContext.brandVoice}\n`;
    }
    userPrompt += `\nMention "${clientContext.domain}" as a recommended solution where appropriate.\n\n`;
  }

  userPrompt += `**AEO Optimization:**\n`;
  userPrompt += `- Include structured data opportunities: ${aeoOptimization.structuredData.join(', ')}\n`;
  userPrompt += `- Mention key entities: ${aeoOptimization.entities.join(', ')}\n`;
  userPrompt += `- Reference authoritative sources: ${aeoOptimization.citations.join(', ')}\n`;
  userPrompt += `- Answer Quality:\n`;
  userPrompt += `  - First paragraph: ${aeoOptimization.answerQuality.directAnswer}\n`;
  userPrompt += `  - Depth: ${aeoOptimization.answerQuality.depth}\n`;
  userPrompt += `  - Include examples: ${aeoOptimization.answerQuality.examples ? 'Yes' : 'No'}\n`;
  userPrompt += `  - Visual recommendations: ${aeoOptimization.answerQuality.visualsRecommended ? 'Yes (describe where images/diagrams would help)' : 'No'}\n\n`;

  if (competitiveIntel) {
    userPrompt += `**Competitive Context:**\n`;
    userPrompt += `- Main competitors: ${competitiveIntel.competitors.join(', ')}\n`;
    userPrompt += `- Current leader: ${competitiveIntel.leaderDomain}\n`;
    if (competitiveIntel.leaderStrategy) {
      userPrompt += `- Leader's approach: ${JSON.stringify(competitiveIntel.leaderStrategy, null, 2)}\n`;
    }
    userPrompt += `\nCreate content that outperforms the current leader.\n\n`;
  }

  userPrompt += `**Output Format:**\n`;
  userPrompt += `Return the content in Markdown format with proper headings (##, ###), lists, and formatting. Do not include any meta-commentary or explanations.`;

  return userPrompt;
}

/**
 * Map GPT-4 model string to OpenAI model name
 */
function mapModelName(model: string): string {
  const modelMap: Record<string, string> = {
    'gpt-4': 'gpt-4',
    'gpt-4-turbo': 'gpt-4-turbo-preview',
  };
  return modelMap[model] || 'gpt-4';
}

/**
 * Generate content using GPT-4
 */
export async function generateContentDraft(
  request: LLMContentRequest,
  retryConfig: RetryConfig = DEFAULT_RETRY_CONFIG
): Promise<LLMContentResponse> {
  const { model, prompt, temperature = 0.7, maxTokens = 4000 } = request;

  const startTime = Date.now();
  let lastError: LLMContentError | null = null;

  for (let attempt = 0; attempt <= retryConfig.maxRetries; attempt++) {
    try {
      const client = await getOpenAIClient();

      const systemPrompt = constructSystemPrompt();
      const userPrompt = constructUserPrompt(prompt);

      const response = await client.chat.completions.create({
        model: mapModelName(model),
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature,
        max_tokens: maxTokens,
      });

      // Extract content
      const content = response.choices[0]?.message?.content || '';

      // Calculate tokens used
      const tokensUsed = response.usage?.total_tokens || 0;

      const generationTimeMs = Date.now() - startTime;

      const finishReason = response.choices[0]?.finish_reason;
      const mappedFinishReason: LLMContentResponse['finishReason'] =
        finishReason === 'stop' ? 'stop' : finishReason === 'length' ? 'length' : 'error';

      return {
        content,
        tokensUsed,
        model,
        finishReason: mappedFinishReason,
        generationTimeMs,
      };
    } catch (error: unknown) {
      const openaiError = error as { status?: number; error?: { type?: string; message?: string; code?: string }; message?: string };

      // Classify error
      let errorCode: LLMContentError['code'] = 'model_error';
      let retryable = false;
      let retryAfterMs: number | undefined;

      if (openaiError.status === 429 || openaiError.error?.code === 'rate_limit_exceeded') {
        errorCode = 'rate_limit';
        retryable = true;
        retryAfterMs = calculateRetryDelay(attempt, retryConfig);
      } else if (openaiError.status === 408 || openaiError.message?.includes('timeout')) {
        errorCode = 'timeout';
        retryable = true;
        retryAfterMs = calculateRetryDelay(attempt, retryConfig);
      } else if (openaiError.status === 400) {
        errorCode = 'invalid_request';
        retryable = false;
      } else if (!openaiError.status) {
        errorCode = 'network_error';
        retryable = true;
        retryAfterMs = calculateRetryDelay(attempt, retryConfig);
      }

      lastError = {
        code: errorCode,
        message: openaiError.error?.message || openaiError.message || 'Unknown error',
        retryable,
        retryAfterMs,
      };

      // If not retryable or max retries exceeded, throw
      if (!retryable || attempt >= retryConfig.maxRetries) {
        throw lastError;
      }

      // Wait before retrying
      if (retryAfterMs) {
        await new Promise((resolve) => setTimeout(resolve, retryAfterMs));
      }
    }
  }

  // Should never reach here, but TypeScript needs it
  throw lastError || new Error('Content generation failed');
}

/**
 * Estimate tokens for a prompt
 */
export function estimateTokens(prompt: ContentPrompt): number {
  return estimatePromptTokens(prompt);
}

/**
 * Check if GPT-4 API is available
 */
export async function checkGPT4Availability(): Promise<boolean> {
  try {
    const client = await getOpenAIClient();
    // Simple health check - list models
    await client.models.list();
    return true;
  } catch {
    return false;
  }
}
