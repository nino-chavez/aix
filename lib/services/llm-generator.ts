/**
 * LLM-based query generator (5% coverage, ~$0.001/query)
 * Fallback when templates and graph cannot generate
 */

import { GeminiClient } from '@/lib/api/gemini-client';
import { getPersona, getAllPersonaIds } from '@/lib/data/personas';
import type { GeneratedQuery, JourneyStage, StakeholderPersona } from '@/types';
import type { CostTracker } from '@/lib/utils/cost-tracker';
import { v4 as uuidv4 } from 'uuid';

export interface LLMGeneratorContext {
  personaId: string;
  industry?: string;
  businessContext: string;
  additionalContext?: string;
}

export class LLMGenerator {
  private gemini: GeminiClient;
  private costTracker: CostTracker;

  constructor(apiKey: string, costTracker: CostTracker) {
    this.gemini = new GeminiClient(apiKey);
    this.costTracker = costTracker;
  }

  /**
   * Generate queries using Gemini Flash
   */
  async generate(context: LLMGeneratorContext, count: number = 10): Promise<GeneratedQuery[]> {
    const persona = getPersona(context.personaId);
    if (!persona) {
      const availableIds = getAllPersonaIds().slice(0, 5).join(', ');
      throw new Error(
        `Persona not found: "${context.personaId}". Available personas include: ${availableIds}... (${getAllPersonaIds().length} total). Check lib/data/personas.ts for full list.`
      );
    }

    const prompt = this.buildPrompt(persona.title, context, count);

    const response = await this.gemini.generate(prompt, {
      temperature: 0.8,
      maxOutputTokens: 2048,
    });

    // Track cost
    this.costTracker.track({
      provider: 'gemini',
      operation: 'query_generation',
      tokensUsed: response.tokensUsed.input + response.tokensUsed.output,
      cost: response.cost,
      metadata: {
        personaId: context.personaId,
        count,
      },
    });

    // Parse response into queries
    const queries = this.parseQueries(response.text, context.personaId);

    return queries.slice(0, count);
  }

  /**
   * Build prompt for query generation
   */
  private buildPrompt(personaTitle: string, context: LLMGeneratorContext, count: number): string {
    return `You are helping generate realistic, unbranded search queries that a ${personaTitle} might ask when searching for solutions.

Business Context: ${context.businessContext}
${context.industry ? `Industry: ${context.industry}` : ''}
${context.additionalContext ? `Additional Context: ${context.additionalContext}` : ''}

Generate ${count} problem-focused search queries that a ${personaTitle} would ask when:
1. They are NOT yet aware of specific brands or solutions
2. They are trying to understand or solve a business problem
3. They are searching using natural language (like they would in ChatGPT, Google, or Perplexity)

Requirements:
- NO brand names, product names, or company names
- Focus on problems, challenges, symptoms, or goals
- Use natural, conversational language
- Vary the question format (what, why, how, etc.)
- Include specific business contexts and metrics where relevant
- Mix awareness, consideration, and decision stage questions

Return ONLY the queries, one per line, numbered 1-${count}.`;
  }

  /**
   * Parse LLM response into GeneratedQuery objects
   */
  private parseQueries(response: string, personaId: string): GeneratedQuery[] {
    // Split by lines and remove numbering
    const lines = response
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .map((line) => line.replace(/^\d+[\.\)]\s*/, '')) // Remove "1. " or "1) "
      .filter((line) => line.length > 10); // Filter out too-short lines

    return lines.map((text) => ({
      id: uuidv4(),
      text,
      persona: personaId as StakeholderPersona,
      journeyStage: this.inferJourneyStage(text),
      problemFocused: true,
      brandMentions: this.detectBrandMentions(text),
      createdAt: new Date(),
    }));
  }

  /**
   * Infer journey stage from query text
   */
  private inferJourneyStage(query: string): JourneyStage {
    const lowerQuery = query.toLowerCase();

    // Decision stage keywords
    if (
      lowerQuery.includes('compare') ||
      lowerQuery.includes('best') ||
      lowerQuery.includes('vs') ||
      lowerQuery.includes('which') ||
      lowerQuery.includes('how to implement') ||
      lowerQuery.includes('step by step') ||
      lowerQuery.includes('tutorial')
    ) {
      return 'decision';
    }

    // Consideration stage keywords
    if (
      lowerQuery.includes('how to') ||
      lowerQuery.includes('ways to') ||
      lowerQuery.includes('strategies') ||
      lowerQuery.includes('approaches') ||
      lowerQuery.includes('methods') ||
      lowerQuery.includes('best practices') ||
      lowerQuery.includes('framework')
    ) {
      return 'consideration';
    }

    // Awareness stage (default)
    return 'awareness';
  }

  /**
   * Detect brand mentions (should be empty for properly generated queries)
   */
  private detectBrandMentions(query: string): string[] {
    // Common brand patterns to detect (ideally should find none)
    const brandPatterns = [
      /\b(salesforce|hubspot|slack|zoom|microsoft|google|aws|azure)\b/gi,
    ];

    const mentions: string[] = [];
    for (const pattern of brandPatterns) {
      const matches = query.match(pattern);
      if (matches) {
        mentions.push(...matches.map((m) => m.toLowerCase()));
      }
    }

    return [...new Set(mentions)]; // Deduplicate
  }

  /**
   * Always returns true (LLM can generate for any context)
   */
  canGenerate(): boolean {
    return true;
  }

  /**
   * Get coverage estimate (always 1.0 since LLM can handle anything)
   */
  static getCoverage(): number {
    return 1.0;
  }
}
