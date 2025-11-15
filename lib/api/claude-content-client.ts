/**
 * Claude Content Generation Client
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Handles content generation using Claude models with structured prompts.
 */

import Anthropic from '@anthropic-ai/sdk';
import type {
  ContentPrompt,
  LLMContentRequest,
  LLMContentResponse,
  LLMContentError,
  RetryConfig,
} from '@/types/content-generation';
import { calculateRetryDelay, estimatePromptTokens, DEFAULT_RETRY_CONFIG } from '@/types/content-generation';

/**
 * Get Claude API client (with organization-specific or fallback key)
 */
async function getClaudeClient(_organizationId?: string): Promise<Anthropic> {
  // TODO: Implement organization-specific API key retrieval
  // For now, use environment variable
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }

  return new Anthropic({ apiKey });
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
 * Generate content using Claude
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
      const client = await getClaudeClient();

      const systemPrompt = constructSystemPrompt();
      const userPrompt = constructUserPrompt(prompt);

      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: userPrompt,
          },
        ],
      });

      // Extract content
      const content = response.content
        .filter((block) => block.type === 'text')
        .map((block) => (block as { type: 'text'; text: string }).text)
        .join('\n\n');

      // Calculate tokens used
      const tokensUsed = response.usage.input_tokens + response.usage.output_tokens;

      const generationTimeMs = Date.now() - startTime;

      return {
        content,
        tokensUsed,
        model,
        finishReason: response.stop_reason === 'end_turn' ? 'stop' : response.stop_reason === 'max_tokens' ? 'length' : 'error',
        generationTimeMs,
      };
    } catch (error: unknown) {
      const anthropicError = error as { status?: number; error?: { type?: string; message?: string }; message?: string };

      // Classify error
      let errorCode: LLMContentError['code'] = 'model_error';
      let retryable = false;
      let retryAfterMs: number | undefined;

      if (anthropicError.status === 429) {
        errorCode = 'rate_limit';
        retryable = true;
        retryAfterMs = calculateRetryDelay(attempt, retryConfig);
      } else if (anthropicError.status === 408 || anthropicError.message?.includes('timeout')) {
        errorCode = 'timeout';
        retryable = true;
        retryAfterMs = calculateRetryDelay(attempt, retryConfig);
      } else if (anthropicError.status === 400) {
        errorCode = 'invalid_request';
        retryable = false;
      } else if (!anthropicError.status) {
        errorCode = 'network_error';
        retryable = true;
        retryAfterMs = calculateRetryDelay(attempt, retryConfig);
      }

      lastError = {
        code: errorCode,
        message: anthropicError.error?.message || anthropicError.message || 'Unknown error',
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
 * Check if Claude API is available
 */
export async function checkClaudeAvailability(): Promise<boolean> {
  try {
    const client = await getClaudeClient();
    // Simple health check - attempt to create a minimal request
    await client.messages.create({
      model: 'claude-sonnet-4-5',
      max_tokens: 10,
      messages: [{ role: 'user', content: 'test' }],
    });
    return true;
  } catch {
    return false;
  }
}
