/**
 * Server actions for query execution history
 * P1-014: Query Execution History
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';
import type { LLMProvider } from '@/lib/api/llm-client-base';

export interface QueryExecutionHistory {
  id: string;
  queryId: string;
  queryText: string;
  executedAt: string;
  providers: LLMProvider[];
  responseCount: number;
  totalCost: number;
  totalCitations: number;
  avgLatency: number;
  status: 'completed' | 'failed' | 'partial';
  batchExecutionId: string | null;
  batchName: string | null;
}

/**
 * Get execution history for a specific query (same query text executed multiple times)
 */
export async function getQueryExecutionHistory(queryText: string, options?: {
  limit?: number;
  startDate?: string;
  endDate?: string;
}): Promise<{
  success: boolean;
  data?: QueryExecutionHistory[];
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const limit = options?.limit || 50;

    // Find all queries with the same query text
    let query = supabase
      .from('llm_queries')
      .select('id, query_text, created_at, batch_execution_id')
      .eq('query_text', queryText)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (options?.startDate) {
      query = query.gte('created_at', options.startDate);
    }

    if (options?.endDate) {
      query = query.lte('created_at', options.endDate);
    }

    const { data: queries, error: queriesError } = await query;

    if (queriesError) {
      return {
        success: false,
        error: queriesError.message,
      };
    }

    if (!queries || queries.length === 0) {
      return {
        success: true,
        data: [],
      };
    }

    // Get batch execution names for context
    const batchIds = queries
      .map((q: any) => q.batch_execution_id)
      .filter(Boolean);
    
    const batchNames = new Map<string, string>();
    if (batchIds.length > 0) {
      const { data: batches } = await supabase
        .from('batch_executions')
        .select('id, name')
        .in('id', batchIds);

      (batches || []).forEach((batch: any) => {
        batchNames.set(batch.id, batch.name);
      });
    }

    // Get responses for all queries
    const queryIds = queries.map((q: any) => q.id);
    const { data: responses } = await supabase
      .from('llm_responses')
      .select('query_id, provider, cost, latency_ms, status')
      .in('query_id', queryIds);

    // Get citation counts
    const responseIds = (responses || []).map((r: any) => r.id);
    const citationCounts = new Map<string, number>();
    
    if (responseIds.length > 0) {
      const { data: citations } = await supabase
        .from('citations')
        .select('response_id')
        .in('response_id', responseIds);

      (citations || []).forEach((citation: any) => {
        const count = citationCounts.get(citation.response_id) || 0;
        citationCounts.set(citation.response_id, count + 1);
      });
    }

    // Group responses by query and calculate stats
    const history: QueryExecutionHistory[] = queries.map((q: any) => {
      const queryResponses = (responses || []).filter((r: any) => r.query_id === q.id);
      const providers = Array.from(new Set(queryResponses.map((r: any) => r.provider))) as LLMProvider[];
      
      const totalCost = queryResponses.reduce((sum: number, r: any) => sum + parseFloat(r.cost || 0), 0);
      const totalLatency = queryResponses.reduce((sum: number, r: any) => sum + (r.latency_ms || 0), 0);
      const avgLatency = queryResponses.length > 0 ? Math.round(totalLatency / queryResponses.length) : 0;

      // Count citations for this query
      const queryResponseIds = queryResponses.map((r: any) => r.id);
      const totalCitations = queryResponseIds.reduce((sum: number, id: string) => {
        return sum + (citationCounts.get(id) || 0);
      }, 0);

      // Determine status
      const hasFailed = queryResponses.some((r: any) => r.status === 'failed');
      const hasSuccess = queryResponses.some((r: any) => r.status === 'success');
      let status: 'completed' | 'failed' | 'partial' = 'completed';
      if (hasFailed && !hasSuccess) {
        status = 'failed';
      } else if (hasFailed && hasSuccess) {
        status = 'partial';
      }

      return {
        id: q.id,
        queryId: q.id,
        queryText: q.query_text,
        executedAt: q.created_at,
        providers,
        responseCount: queryResponses.length,
        totalCost,
        totalCitations,
        avgLatency,
        status,
        batchExecutionId: q.batch_execution_id,
        batchName: q.batch_execution_id ? batchNames.get(q.batch_execution_id) || null : null,
      };
    });

    return {
      success: true,
      data: history,
    };
  } catch (error) {
    console.error('Get query execution history error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get execution history for a query by ID (all times this exact query was executed)
 */
export async function getQueryExecutionHistoryById(queryId: string): Promise<{
  success: boolean;
  data?: QueryExecutionHistory[];
  error?: string;
}> {
  try {
    await requireAuth();
    const supabase = await createClient();

    // Get the query text first
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select('query_text')
      .eq('id', queryId)
      .single();

    if (queryError || !query) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Get history for this query text
    return await getQueryExecutionHistory(query.query_text);
  } catch (error) {
    console.error('Get query execution history by ID error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

