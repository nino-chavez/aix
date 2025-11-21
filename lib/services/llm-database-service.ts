/**
 * Database service for LLM testing pipeline
 * Handles CRUD operations for queries, responses, and citations in Supabase
 */

import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { ParsedCitation } from '@/lib/parsers/citation-parser';
import type { BatchResult } from './llm-batch-processor';

// Supabase types (will be properly typed when @supabase/supabase-js is installed)
interface SupabaseQueryBuilder {
  select: (columns: string) => SupabaseQueryBuilder;
  insert: (
    data: Record<string, unknown> | Record<string, unknown>[]
  ) => SupabaseQueryBuilder;
  update: (data: Record<string, unknown>) => SupabaseQueryBuilder;
  delete: () => SupabaseQueryBuilder;
  eq: (column: string, value: unknown) => SupabaseQueryBuilder;
  in: (column: string, values: unknown[]) => SupabaseQueryBuilder;
  order: (
    column: string,
    options?: { ascending?: boolean }
  ) => SupabaseQueryBuilder;
  limit: (count: number) => SupabaseQueryBuilder;
  single: () => Promise<{ data: unknown; error: { message: string } | null }>;
  then: (
    onfulfilled?: (value: {
      data: unknown;
      error: { message: string } | null;
    }) => unknown
  ) => Promise<unknown>;
}

interface SupabaseClient {
  from: (table: string) => SupabaseQueryBuilder;
}

export interface QueryRecord {
  id: string;
  queryText: string;
  orgId: string;
  batchExecutionId?: string;
  personaId?: string;
  journeyStage?: string;
  problemFocused?: boolean;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
  // Phase 4: Query Generation Mode Support
  queryGenerationMode?: 'simple' | 'default' | 'rich' | 'premium';
  qualityAssessment?: Record<string, unknown>;
  perspectiveResults?: Record<string, unknown>;
  // Client Engagement Support
  clientEngagementId?: string;
  brandId?: string;
}

export interface ResponseRecord {
  id: string;
  queryId: string;
  provider: LLMProvider;
  model: string;
  responseText: string;
  tokensInput: number;
  tokensOutput: number;
  cost: number;
  latencyMs: number;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface CitationRecord {
  id: string;
  responseId: string;
  url: string;
  domain: string;
  title?: string;
  snippet?: string;
  position: number;
  citationType?: string;
  sourceText?: string;
  metadata?: Record<string, unknown>;
  createdAt?: Date;
}

export interface BatchExecutionRecord {
  id: string;
  name?: string;
  description?: string;
  orgId: string;
  totalQueries: number;
  completedQueries: number;
  failedQueries: number;
  totalCost: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt?: Date;
  completedAt?: Date;
  persona?: 'consumer' | 'enterprise-buyer' | 'researcher' | 'journalist' | 'default';
  metadata?: Record<string, unknown>;
}

export interface CitationStatistic {
  domain: string;
  provider: LLMProvider;
  citation_count: number;
  avg_position: number;
}

export interface ProviderPerformance {
  provider: LLMProvider;
  model: string;
  total_responses: number;
  avg_tokens: number;
  total_cost: number;
  avg_latency_ms: number;
}

export interface QueryComparison {
  query_id: string;
  query_text: string;
  [key: string]: unknown; // Allow for dynamic provider-specific fields
}

export class LLMDatabaseService {
  private supabase: SupabaseClient;

  constructor(supabaseUrl: string, supabaseKey: string) {
    // Dynamic import to handle missing package gracefully
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports
      const { createClient } = require('@supabase/supabase-js');
      this.supabase = createClient(supabaseUrl, supabaseKey);
    } catch {
      throw new Error(
        'Supabase client not installed. Run: npm install @supabase/supabase-js'
      );
    }
  }

  /**
   * Create a new query record
   */
  async createQuery(
    query: Omit<QueryRecord, 'id' | 'createdAt'>
  ): Promise<string> {
    const { data, error } = await this.supabase
      .from('llm_queries')
      .insert({
        query_text: query.queryText,
        org_id: (query as any).orgId, // Accept orgId
        batch_execution_id: (query as any).batchExecutionId,
        persona_id: query.personaId,
        journey_stage: query.journeyStage,
        problem_focused: query.problemFocused ?? true,
        metadata: query.metadata || {},
        // Phase 4: Query Generation Mode Support
        query_generation_mode: query.queryGenerationMode || 'default',
        quality_assessment: query.qualityAssessment || null,
        perspective_results: query.perspectiveResults || null,
        // Client Engagement Support
        client_engagement_id: query.clientEngagementId || null,
        brand_id: query.brandId || null,
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to create query: ${error.message}`);
    }

    return (data as { id: string }).id;
  }

  /**
   * Create a response record (with error tracking support)
   */
  async createResponse(
    response: Omit<ResponseRecord, 'id' | 'createdAt'> & {
      errorMessage?: string;
      errorCode?: string;
      errorDetails?: Record<string, unknown>;
      status?: 'success' | 'failed' | 'partial';
    }
  ): Promise<string> {
    const { data, error } = await this.supabase
      .from('llm_responses')
      .insert({
        query_id: response.queryId,
        provider: response.provider,
        model: response.model,
        response_text: response.responseText || '', // Allow empty for failed responses
        tokens_input: response.tokensInput || 0,
        tokens_output: response.tokensOutput || 0,
        cost: response.cost || 0,
        latency_ms: response.latencyMs || 0,
        metadata: response.metadata || {},
        error_message: (response as any).errorMessage,
        error_code: (response as any).errorCode,
        error_details: (response as any).errorDetails || null,
        status: (response as any).status || 'success',
        last_error_at: (response as any).errorMessage ? new Date().toISOString() : null,
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to create response: ${error.message}`);
    }

    return (data as { id: string }).id;
  }

  /**
   * Create multiple citation records
   */
  async createCitations(
    citations: Omit<CitationRecord, 'id' | 'createdAt'>[]
  ): Promise<void> {
    if (citations.length === 0) return;

    const { error } = await this.supabase.from('citations').insert(
      citations.map((cite) => ({
        response_id: cite.responseId,
        url: cite.url,
        domain: cite.domain,
        title: cite.title,
        snippet: cite.snippet,
        position: cite.position,
        citation_type: cite.citationType,
        source_text: cite.sourceText,
        metadata: cite.metadata || {},
      }))
    );

    if (error) {
      throw new Error(`Failed to create citations: ${error.message}`);
    }
  }

  /**
   * Save a complete batch result to database
   */
  async saveBatchResult(
    result: BatchResult,
    orgId: string,
    batchExecutionId?: string,
    // Phase 4: Mode metadata
    mode?: {
      queryGenerationMode?: 'simple' | 'default' | 'rich' | 'premium';
      qualityAssessment?: Record<string, unknown>;
      perspectiveResults?: Record<string, unknown>;
    },
    // Client Engagement Support
    clientEngagementId?: string,
    brandId?: string
  ): Promise<{
    queryId: string;
    responseIds: Map<LLMProvider, string>;
  }> {
    // 1. Create query record
    const queryId = await this.createQuery({
      queryText: result.query,
      orgId,
      batchExecutionId,
      // Phase 4: Include mode metadata
      queryGenerationMode: mode?.queryGenerationMode,
      qualityAssessment: mode?.qualityAssessment,
      perspectiveResults: mode?.perspectiveResults,
      // Client Engagement Support
      clientEngagementId,
      brandId,
    });

    // 2. Create response records and collect IDs
    const responseIds = new Map<LLMProvider, string>();

    for (const [provider, response] of result.responses) {
      const responseId = await this.createResponse({
        queryId,
        provider,
        model: response.model,
        responseText: response.text,
        tokensInput: response.tokensUsed.input,
        tokensOutput: response.tokensUsed.output,
        cost: response.cost,
        latencyMs: response.latencyMs,
        metadata: response.metadata,
      });

      responseIds.set(provider, responseId);

      // 3. Create citation records
      const citations = result.citations.get(provider) || [];
      if (citations.length > 0) {
        await this.createCitations(
          citations.map((cite: ParsedCitation) => ({
            responseId,
            url: cite.url,
            domain: cite.domain,
            title: cite.title,
            snippet: cite.snippet,
            position: cite.position,
            citationType: cite.citationType,
            sourceText: cite.sourceText,
          }))
        );
      }
    }

    // 4. Create junction table entry if batchExecutionId is provided
    if (batchExecutionId) {
      try {
        await this.supabase
          .from('batch_execution_queries')
          .insert({
            batch_id: batchExecutionId,
            query_id: queryId,
          })
          .select('*')
          .single();
      } catch (error) {
        // Log but don't fail - junction table entry is optional for backwards compatibility
        console.warn('Failed to create batch_execution_queries entry:', error);
      }
    }

    return { queryId, responseIds };
  }

  /**
   * Create a batch execution record
   */
  async createBatchExecution(
    batch: Omit<BatchExecutionRecord, 'id'>
  ): Promise<string> {
    const { data, error } = await this.supabase
      .from('batch_executions')
      .insert({
        name: batch.name,
        description: batch.description,
        org_id: batch.orgId,
        total_queries: batch.totalQueries,
        completed_queries: batch.completedQueries,
        failed_queries: batch.failedQueries,
        total_cost: batch.totalCost,
        status: batch.status,
        started_at: batch.startedAt,
        completed_at: batch.completedAt,
        metadata: batch.metadata || {},
      })
      .select('id')
      .single();

    if (error) {
      throw new Error(`Failed to create batch execution: ${error.message}`);
    }

    return (data as { id: string }).id;
  }

  /**
   * Update batch execution status
   */
  async updateBatchExecution(
    batchId: string,
    updates: Partial<Omit<BatchExecutionRecord, 'id'>>
  ): Promise<void> {
    const updateData: Record<string, unknown> = {};

    if (updates.completedQueries !== undefined)
      updateData.completed_queries = updates.completedQueries;
    if (updates.failedQueries !== undefined)
      updateData.failed_queries = updates.failedQueries;
    if (updates.totalCost !== undefined)
      updateData.total_cost = updates.totalCost;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.completedAt !== undefined)
      updateData.completed_at = updates.completedAt;

    const { error } = await this.supabase
      .from('batch_executions')
      .update(updateData)
      .eq('id', batchId);

    if (error) {
      throw new Error(`Failed to update batch execution: ${error.message}`);
    }
  }

  /**
   * Link queries to a batch execution
   */
  async linkQueriesToBatch(batchId: string, queryIds: string[]): Promise<void> {
    if (queryIds.length === 0) return;

    const { error } = await this.supabase
      .from('batch_execution_queries')
      .insert(
        queryIds.map((queryId) => ({
          batch_id: batchId,
          query_id: queryId,
        }))
      );

    if (error) {
      throw new Error(`Failed to link queries to batch: ${error.message}`);
    }
  }

  /**
   * Get citation statistics by domain
   */
  async getCitationStatistics(
    limit: number = 50
  ): Promise<CitationStatistic[]> {
    const { data, error } = await this.supabase
      .from('citation_statistics')
      .select('*')
      .order('citation_count', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get citation statistics: ${error.message}`);
    }

    return (data as CitationStatistic[]) || [];
  }

  /**
   * Get provider performance metrics
   */
  async getProviderPerformance(): Promise<ProviderPerformance[]> {
    const { data, error } = await this.supabase
      .from('provider_performance')
      .select('*')
      .order('provider', { ascending: true });

    if (error) {
      throw new Error(`Failed to get provider performance: ${error.message}`);
    }

    return (data as ProviderPerformance[]) || [];
  }

  /**
   * Get query comparison across providers
   */
  async getQueryComparison(queryId: string): Promise<QueryComparison | null> {
    const { data, error } = await this.supabase
      .from('query_comparison')
      .select('*')
      .eq('query_id', queryId)
      .single();

    if (error) {
      throw new Error(`Failed to get query comparison: ${error.message}`);
    }

    return (data as QueryComparison) || null;
  }
}
