/**
 * Prompt Query Generation Service
 *
 * Generates synthetic test queries using Claude API for prompt testing.
 * Supports persona-based, topic-based, and seed-based generation.
 */

import Anthropic from '@anthropic-ai/sdk';
import { createClient } from '@/lib/supabase/server';
import { randomUUID } from 'crypto';
import { ModelConfigurationService } from './model-configuration-service';

// =====================================================
// Types
// =====================================================

export interface GeneratedQuery {
  id: string;
  org_id: string;
  generation_batch_id?: string;
  generation_method: string;
  query_text: string;
  persona?: string;
  journey_stage?: string;
  topic?: string;
  category?: string;
  metadata: Record<string, unknown>;
  source_template_id?: string;
  used_in_test_id?: string;
  is_used: boolean;
  estimated_quality_score?: number;
  generated_by?: string;
  generated_at: string;
  created_at: string;
}

export interface GenerationConfig {
  method: 'seed_based' | 'persona_based' | 'topic_based' | 'random';
  count: number;
  seeds?: string[];
  persona?: string;
  topic?: string;
  category?: string;
  journey_stage?: 'awareness' | 'consideration' | 'decision' | 'retention';
}

export interface GenerationBatch {
  id: string;
  org_id: string;
  name?: string;
  description?: string;
  generation_method: string;
  config: Record<string, unknown>;
  total_generated: number;
  total_used: number;
  status: 'pending' | 'generating' | 'completed' | 'failed';
  error_message?: string;
  generated_by?: string;
  started_at?: string;
  completed_at?: string;
  created_at: string;
}

export interface BatchStats {
  total_queries: number;
  used_queries: number;
  unused_queries: number;
  personas_count: number;
  topics_count: number;
  avg_quality_score: number;
}

// =====================================================
// Prompt Query Generation Service
// =====================================================

export class PromptQueryGenerationService {
  private supabase: Awaited<ReturnType<typeof createClient>>;
  private anthropic: Anthropic;

  constructor() {
    this.supabase = null as any;
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY || '',
    });
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Generate queries using Claude API
   */
  async generateQueries(
    config: GenerationConfig,
    orgId: string,
    userId?: string
  ): Promise<GeneratedQuery[]> {
    const batchId = randomUUID();
    const supabase = await this.getSupabase();

    await supabase.from('query_generation_batches').insert({
      id: batchId,
      org_id: orgId,
      generation_method: config.method,
      config: config,
      status: 'generating',
      generated_by: userId,
      started_at: new Date().toISOString(),
    });

    try {
      let generatedQueries: string[] = [];

      switch (config.method) {
        case 'seed_based':
          generatedQueries = await this.generateFromSeeds(config.seeds || [], config.count, orgId);
          break;
        case 'persona_based':
          generatedQueries = await this.generateForPersona(
            config.persona || '',
            config.journey_stage,
            config.count,
            orgId
          );
          break;
        case 'topic_based':
          generatedQueries = await this.generateForTopic(config.topic || '', config.count, orgId);
          break;
        case 'random':
          generatedQueries = await this.generateRandom(config.count, orgId);
          break;
      }

      const queries = generatedQueries.map((queryText) => ({
        org_id: orgId,
        generation_batch_id: batchId,
        generation_method: config.method,
        query_text: queryText,
        persona: config.persona,
        journey_stage: config.journey_stage,
        topic: config.topic,
        category: config.category,
        metadata: {},
        generated_by: userId,
        generated_at: new Date().toISOString(),
      }));

      const { data, error } = await supabase
        .from('generated_queries')
        .insert(queries)
        .select();

      if (error) throw error;

      await supabase
        .from('query_generation_batches')
        .update({
          status: 'completed',
          total_generated: generatedQueries.length,
          completed_at: new Date().toISOString(),
        })
        .eq('id', batchId);

      return (data || []) as GeneratedQuery[];
    } catch (error) {
      await supabase
        .from('query_generation_batches')
        .update({
          status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error',
        })
        .eq('id', batchId);

      throw error;
    }
  }

  private async generateFromSeeds(seeds: string[], count: number, orgId?: string): Promise<string[]> {
    const prompt = `Generate ${count} search queries similar to these examples:

${seeds.map((seed, i) => `${i + 1}. ${seed}`).join('\n')}

Generate realistic, diverse variations. Return as JSON array of strings.`;

    return await this.callClaudeForQueries(prompt, count, orgId);
  }

  private async generateForPersona(
    persona: string,
    journeyStage?: string,
    count = 20,
    orgId?: string
  ): Promise<string[]> {
    const stageContext = journeyStage
      ? `Focus on ${journeyStage} stage queries.`
      : '';

    const prompt = `Generate ${count} search queries for this persona:

Persona: ${persona}
${stageContext}

Return as JSON array of strings.`;

    return await this.callClaudeForQueries(prompt, count, orgId);
  }

  private async generateForTopic(topic: string, count = 20, orgId?: string): Promise<string[]> {
    const prompt = `Generate ${count} diverse queries about: ${topic}

Include informational, comparison, best-of, and research queries.
Return as JSON array of strings.`;

    return await this.callClaudeForQueries(prompt, count, orgId);
  }

  private async generateRandom(count = 20, orgId?: string): Promise<string[]> {
    const prompt = `Generate ${count} diverse search queries covering various topics.
Return as JSON array of strings.`;

    return await this.callClaudeForQueries(prompt, count, orgId);
  }

  private async callClaudeForQueries(prompt: string, count: number, orgId?: string): Promise<string[]> {
    // Get configured model for query generation
    const model = orgId
      ? await ModelConfigurationService.getModelForFeature(orgId, 'query_generation')
      : 'claude-sonnet-4-5-20250929';

    const response = await this.anthropic.messages.create({
      model,
      max_tokens: count * 50,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type');
    }

    const jsonMatch = content.text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error('Could not parse queries');
    }

    const queries = JSON.parse(jsonMatch[0]);
    return queries.slice(0, count);
  }

  async getUnusedQueries(
    orgId: string,
    options?: { persona?: string; topic?: string; limit?: number }
  ): Promise<GeneratedQuery[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_unused_queries', {
      p_org_id: orgId,
      p_persona: options?.persona || null,
      p_topic: options?.topic || null,
      p_limit: options?.limit || 100,
    });

    if (error) throw error;
    return (data || []) as GeneratedQuery[];
  }

  async markQueryUsed(queryId: string, testId: string): Promise<void> {
    const supabase = await this.getSupabase();
    const { error } = await supabase.rpc('mark_query_used', {
      p_query_id: queryId,
      p_test_id: testId,
    });

    if (error) throw error;
  }

  async getBatch(batchId: string, orgId: string): Promise<GenerationBatch | null> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('query_generation_batches')
      .select('*')
      .eq('id', batchId)
      .eq('org_id', orgId)
      .single();

    if (error) return null;
    return data as GenerationBatch;
  }

  async listBatches(
    orgId: string,
    options?: { status?: string; limit?: number; offset?: number }
  ): Promise<GenerationBatch[]> {
    const supabase = await this.getSupabase();
    let query = supabase
      .from('query_generation_batches')
      .select('*')
      .eq('org_id', orgId);

    if (options?.status) {
      query = query.eq('status', options.status);
    }

    query = query.order('created_at', { ascending: false });

    if (options?.limit) {
      query = query.range(
        options.offset || 0,
        (options.offset || 0) + options.limit - 1
      );
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as GenerationBatch[];
  }

  async getBatchStats(batchId: string): Promise<BatchStats> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_generation_batch_stats', {
      p_batch_id: batchId,
    });

    if (error) throw error;

    if (!data || data.length === 0) {
      return {
        total_queries: 0,
        used_queries: 0,
        unused_queries: 0,
        personas_count: 0,
        topics_count: 0,
        avg_quality_score: 0,
      };
    }

    return data[0] as BatchStats;
  }

  async getBatchQueries(
    batchId: string,
    orgId: string,
    limit = 100
  ): Promise<GeneratedQuery[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('generated_queries')
      .select('*')
      .eq('generation_batch_id', batchId)
      .eq('org_id', orgId)
      .order('generated_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []) as GeneratedQuery[];
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let promptQueryGenerationService: PromptQueryGenerationService | null = null;

export function getPromptQueryGenerationService(): PromptQueryGenerationService {
  if (!promptQueryGenerationService) {
    promptQueryGenerationService = new PromptQueryGenerationService();
  }
  return promptQueryGenerationService;
}
