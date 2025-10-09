/**
 * Natural Language Query Parser Service
 *
 * Provides AI-powered parsing of natural language queries into structured filters.
 * Uses Claude API for intelligent query interpretation.
 *
 * Part of Phase 22 Sprint 4: Natural Language Query Builder
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/database.types';
import Anthropic from '@anthropic-ai/sdk';

// ============================================================================
// TYPES
// ============================================================================

export interface ParsedFilter {
  field: string;
  operator: 'equals' | 'contains' | 'gte' | 'lte' | 'gt' | 'lt' | 'in' | 'between';
  value: string | number | string[] | [number, number];
}

export interface ParsedQuery {
  filters: ParsedFilter[];
  sort?: Array<{ field: string; direction: 'asc' | 'desc' }>;
  group_by?: string;
  time_range?: string;
  limit?: number;
}

export interface ParseResult {
  query: string;
  parsed: ParsedQuery;
  confidence: number;
  suggestions?: string[];
  explanation?: string;
}

export interface QueryTemplate {
  id: string;
  template_name: string;
  template_category: string;
  description: string | null;
  example_queries: string[];
  filter_config: ParsedQuery;
  usage_count: number;
  last_used_at: string | null;
  is_system_template: boolean;
}

export interface QueryHistory {
  id: string;
  natural_language_query: string;
  parsed_filters: ParsedQuery;
  confidence_score: number | null;
  user_accepted: boolean | null;
  created_at: string;
}

export interface QuerySuggestion {
  id: string;
  suggestion_text: string;
  suggestion_category: string;
  target_filters: ParsedQuery;
  relevance_score: number | null;
}

export type TemplateCategory = 'brand' | 'sentiment' | 'performance' | 'comparison' | 'trend' | 'custom';

// ============================================================================
// SERVICE
// ============================================================================

export class NLQueryParserService {
  private client: SupabaseClient<Database> | null = null;
  private initPromise: Promise<void> | null = null;
  private anthropic: Anthropic | null = null;

  /**
   * Initialize the service with Supabase client and Anthropic client
   */
  private async initialize(): Promise<void> {
    if (this.client) return;

    if (!this.initPromise) {
      this.initPromise = (async () => {
        const { createServerClient } = await import('@/lib/supabase/server');
        this.client = await createServerClient();

        // Initialize Anthropic client
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
          console.warn('ANTHROPIC_API_KEY not set - NL parsing will not work');
        } else {
          this.anthropic = new Anthropic({ apiKey });
        }
      })();
    }

    await this.initPromise;
  }

  /**
   * Ensure client is initialized
   */
  private async getClient(): Promise<SupabaseClient<Database>> {
    await this.initialize();
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }
    return this.client;
  }

  /**
   * Ensure Anthropic client is initialized
   */
  private getAnthropic(): Anthropic {
    if (!this.anthropic) {
      throw new Error('Anthropic client not initialized - check ANTHROPIC_API_KEY');
    }
    return this.anthropic;
  }

  // ==========================================================================
  // PARSING
  // ==========================================================================

  /**
   * Parse natural language query into structured filters
   */
  async parseQuery(params: {
    query: string;
    organizationId: string;
    userId: string;
    context?: {
      availableBrands?: string[];
      availableNarratives?: string[];
    };
  }): Promise<ParseResult> {
    const startTime = Date.now();
    const anthropic = this.getAnthropic();

    // Build system prompt with context
    const systemPrompt = this.buildSystemPrompt(params.context);

    // Call Claude API
    const response = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: params.query,
        },
      ],
    });

    const duration = Date.now() - startTime;

    // Extract parsed result from Claude's response
    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const parsed = this.extractParsedQuery(content.text);
    const confidence = this.calculateConfidence(parsed, params.query);

    // Record parse history
    await this.recordParse({
      organizationId: params.organizationId,
      userId: params.userId,
      query: params.query,
      parsed: parsed.query,
      confidence,
      model: 'claude-3-5-sonnet-20241022',
      tokensUsed: response.usage.input_tokens + response.usage.output_tokens,
      durationMs: duration,
    });

    return {
      query: params.query,
      parsed: parsed.query,
      confidence,
      suggestions: parsed.suggestions,
      explanation: parsed.explanation,
    };
  }

  /**
   * Build system prompt for Claude with context
   */
  private buildSystemPrompt(context?: {
    availableBrands?: string[];
    availableNarratives?: string[];
  }): string {
    let prompt = `You are an expert query parser for an AI/LLM analytics platform. Your job is to convert natural language queries into structured filter objects.

Available fields and operators:
- brand_name: equals, contains, in
- sentiment: equals (values: positive, negative, neutral, mixed)
- visibility_score: gte, lte, gt, lt, between (0-100)
- mention_count: gte, lte, gt, lt, between
- narrative: equals, contains, in
- created_at: gte, lte, between (use relative dates like "7d", "30d", "1h")
- provider: equals, in (values: openai, anthropic, google, perplexity)
- query_text: contains

Response format (JSON only):
{
  "query": {
    "filters": [
      {"field": "brand_name", "operator": "equals", "value": "Nike"}
    ],
    "sort": [{"field": "created_at", "direction": "desc"}],
    "time_range": "30d",
    "limit": 100
  },
  "confidence": 0.95,
  "explanation": "Brief explanation of what was parsed",
  "suggestions": ["alternative query 1", "alternative query 2"]
}

Rules:
1. Always return valid JSON
2. Use relative time ranges when possible (7d, 30d, 1h, etc.)
3. Default sort is by created_at desc
4. Set confidence based on query clarity (0.0-1.0)
5. Provide helpful suggestions for ambiguous queries`;

    if (context?.availableBrands && context.availableBrands.length > 0) {
      prompt += `\n\nAvailable brands in this organization:\n${context.availableBrands.slice(0, 20).join(', ')}`;
    }

    if (context?.availableNarratives && context.availableNarratives.length > 0) {
      prompt += `\n\nAvailable narratives:\n${context.availableNarratives.slice(0, 10).join(', ')}`;
    }

    return prompt;
  }

  /**
   * Extract parsed query from Claude's text response
   */
  private extractParsedQuery(text: string): {
    query: ParsedQuery;
    suggestions?: string[];
    explanation?: string;
  } {
    try {
      // Extract JSON from response (handle markdown code blocks)
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const jsonText = jsonMatch[1] || jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        query: parsed.query || parsed,
        suggestions: parsed.suggestions,
        explanation: parsed.explanation,
      };
    } catch (error) {
      console.error('Failed to parse Claude response:', error);
      throw new Error('Failed to parse AI response');
    }
  }

  /**
   * Calculate confidence score based on query complexity and clarity
   */
  private calculateConfidence(
    parsed: { query: ParsedQuery },
    originalQuery: string
  ): number {
    let confidence = 0.8; // Base confidence

    // Adjust based on filter count (more filters = more specific = higher confidence)
    const filterCount = parsed.query.filters?.length || 0;
    if (filterCount > 0) confidence += 0.05;
    if (filterCount > 2) confidence += 0.05;

    // Adjust based on query length (very short queries are often ambiguous)
    if (originalQuery.length < 10) confidence -= 0.2;
    if (originalQuery.length > 30) confidence += 0.1;

    // Cap between 0 and 1
    return Math.max(0, Math.min(1, confidence));
  }

  /**
   * Record parse in history
   */
  private async recordParse(params: {
    organizationId: string;
    userId: string;
    query: string;
    parsed: ParsedQuery;
    confidence: number;
    model: string;
    tokensUsed: number;
    durationMs: number;
  }): Promise<string> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('record_nl_query_parse', {
      p_organization_id: params.organizationId,
      p_user_id: params.userId,
      p_query: params.query,
      p_parsed_filters: params.parsed as unknown,
      p_confidence: params.confidence,
      p_model: params.model,
      p_tokens: params.tokensUsed,
      p_duration_ms: params.durationMs,
    });

    if (error) {
      throw new Error(`Failed to record parse: ${error.message}`);
    }

    return data as string;
  }

  // ==========================================================================
  // TEMPLATES
  // ==========================================================================

  /**
   * Get query templates
   */
  async getTemplates(params: {
    organizationId: string;
    category?: TemplateCategory;
    limit?: number;
  }): Promise<QueryTemplate[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_popular_nl_templates', {
      p_organization_id: params.organizationId,
      p_category: params.category || null,
      p_limit: params.limit || 10,
    });

    if (error) {
      throw new Error(`Failed to get templates: ${error.message}`);
    }

    return (data || []) as QueryTemplate[];
  }

  /**
   * Create custom template
   */
  async createTemplate(params: {
    organizationId: string;
    createdBy: string;
    templateName: string;
    category: TemplateCategory;
    description?: string;
    exampleQueries: string[];
    filterConfig: ParsedQuery;
  }): Promise<QueryTemplate> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('nl_query_templates')
      .insert({
        organization_id: params.organizationId,
        created_by: params.createdBy,
        template_name: params.templateName,
        template_category: params.category,
        description: params.description || null,
        example_queries: params.exampleQueries,
        filter_config: params.filterConfig as unknown,
        is_system_template: false,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create template: ${error.message}`);
    }

    return data as QueryTemplate;
  }

  /**
   * Use template (increment usage count)
   */
  async useTemplate(templateId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.rpc('increment_template_usage', {
      p_template_id: templateId,
    });

    if (error) {
      throw new Error(`Failed to increment template usage: ${error.message}`);
    }
  }

  /**
   * Delete custom template
   */
  async deleteTemplate(templateId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client
      .from('nl_query_templates')
      .delete()
      .eq('id', templateId);

    if (error) {
      throw new Error(`Failed to delete template: ${error.message}`);
    }
  }

  // ==========================================================================
  // HISTORY
  // ==========================================================================

  /**
   * Get query history for a user
   */
  async getHistory(params: {
    organizationId: string;
    userId: string;
    limit?: number;
  }): Promise<QueryHistory[]> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('nl_query_history')
      .select('*')
      .eq('organization_id', params.organizationId)
      .eq('user_id', params.userId)
      .order('created_at', { ascending: false })
      .limit(params.limit || 20);

    if (error) {
      throw new Error(`Failed to get history: ${error.message}`);
    }

    return (data || []) as QueryHistory[];
  }

  /**
   * Search query history
   */
  async searchHistory(params: {
    organizationId: string;
    userId: string;
    searchTerm: string;
    limit?: number;
  }): Promise<QueryHistory[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('search_query_history', {
      p_organization_id: params.organizationId,
      p_user_id: params.userId,
      p_search_term: params.searchTerm,
      p_limit: params.limit || 20,
    });

    if (error) {
      throw new Error(`Failed to search history: ${error.message}`);
    }

    return (data || []) as QueryHistory[];
  }

  /**
   * Update query feedback
   */
  async updateFeedback(params: {
    historyId: string;
    accepted: boolean;
    modified?: boolean;
    finalFilters?: ParsedQuery;
  }): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.rpc('update_query_feedback', {
      p_history_id: params.historyId,
      p_user_accepted: params.accepted,
      p_user_modified: params.modified || false,
      p_final_filters: params.finalFilters ? (params.finalFilters as unknown) : null,
    });

    if (error) {
      throw new Error(`Failed to update feedback: ${error.message}`);
    }
  }

  // ==========================================================================
  // SUGGESTIONS
  // ==========================================================================

  /**
   * Get relevant query suggestions
   */
  async getSuggestions(params: {
    organizationId: string;
    category?: string;
    limit?: number;
  }): Promise<QuerySuggestion[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_relevant_suggestions', {
      p_organization_id: params.organizationId,
      p_category: params.category || null,
      p_limit: params.limit || 10,
    });

    if (error) {
      throw new Error(`Failed to get suggestions: ${error.message}`);
    }

    return (data || []) as QuerySuggestion[];
  }
}

// Singleton instance
let serviceInstance: NLQueryParserService | null = null;

/**
 * Get NLQueryParserService singleton instance
 */
export function getNLQueryParserService(): NLQueryParserService {
  if (!serviceInstance) {
    serviceInstance = new NLQueryParserService();
  }
  return serviceInstance;
}
