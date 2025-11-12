/**
 * Server actions for query error handling
 * P1-013: Error Handling for Failed Queries
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';
import type { LLMProvider } from '@/lib/api/llm-client-base';

export interface QueryError {
  id: string;
  queryId: string | null;
  responseId: string | null;
  batchExecutionId: string | null;
  errorType: 'api_error' | 'timeout' | 'rate_limit' | 'authentication' | 'validation' | 'network' | 'unknown';
  errorCode: string | null;
  errorMessage: string;
  errorDetails: Record<string, unknown>;
  provider: LLMProvider | null;
  queryText: string | null;
  retryCount: number;
  occurredAt: string;
  resolvedAt: string | null;
  resolution: 'retried' | 'skipped' | 'manual_fix' | 'pending';
  resolutionNotes: string | null;
}

/**
 * Get errors for a specific query
 */
export async function getQueryErrors(queryId: string): Promise<{
  success: boolean;
  data?: QueryError[];
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_execution_errors')
      .select('*')
      .eq('query_id', queryId)
      .eq('org_id', _orgId)
      .order('occurred_at', { ascending: false });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: true,
      data: (data || []).map((err) => ({
        id: err.id,
        queryId: err.query_id,
        responseId: err.response_id,
        batchExecutionId: err.batch_execution_id,
        errorType: err.error_type,
        errorCode: err.error_code,
        errorMessage: err.error_message,
        errorDetails: err.error_details || {},
        provider: err.provider,
        queryText: err.query_text,
        retryCount: err.retry_count || 0,
        occurredAt: err.occurred_at,
        resolvedAt: err.resolved_at,
        resolution: err.resolution || 'pending',
        resolutionNotes: err.resolution_notes,
      })),
    };
  } catch (error) {
    console.error('Get query errors error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get all errors for an organization (with pagination)
 */
export async function getAllErrors(options?: {
  page?: number;
  limit?: number;
  errorType?: QueryError['errorType'];
  resolution?: QueryError['resolution'];
  provider?: LLMProvider;
}): Promise<{
  success: boolean;
  data?: QueryError[];
  total?: number;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    let query = supabase
      .from('query_execution_errors')
      .select('*', { count: 'exact' })
      .eq('org_id', _orgId)
      .order('occurred_at', { ascending: false });

    if (options?.errorType) {
      query = query.eq('error_type', options.errorType);
    }

    if (options?.resolution) {
      query = query.eq('resolution', options.resolution);
    }

    if (options?.provider) {
      query = query.eq('provider', options.provider);
    }

    const { data, error, count } = await query.range(offset, offset + limit - 1);

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: true,
      data: (data || []).map((err) => ({
        id: err.id,
        queryId: err.query_id,
        responseId: err.response_id,
        batchExecutionId: err.batch_execution_id,
        errorType: err.error_type,
        errorCode: err.error_code,
        errorMessage: err.error_message,
        errorDetails: err.error_details || {},
        provider: err.provider,
        queryText: err.query_text,
        retryCount: err.retry_count || 0,
        occurredAt: err.occurred_at,
        resolvedAt: err.resolved_at,
        resolution: err.resolution || 'pending',
        resolutionNotes: err.resolution_notes,
      })),
      total: count || 0,
    };
  } catch (error) {
    console.error('Get all errors error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Retry a failed query
 */
export async function retryFailedQuery(queryId: string, providers?: LLMProvider[]): Promise<{
  success: boolean;
  batchId?: string;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    
    // Get the original query
    const supabase = await createClient();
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

    // Get failed providers if not specified
    let providersToRetry = providers;
    if (!providersToRetry) {
      const { data: failedResponses } = await supabase
        .from('llm_responses')
        .select('provider')
        .eq('query_id', queryId)
        .eq('status', 'failed');

      providersToRetry = (failedResponses || []).map((r) => r.provider as LLMProvider);
    }

    if (providersToRetry.length === 0) {
      return {
        success: false,
        error: 'No failed providers to retry',
      };
    }

    // Import executeBatch to retry
    const { executeBatch } = await import('./queries');
    const result = await executeBatch({
      queries: [query.query_text],
      providers: providersToRetry,
      batchName: `Retry - ${queryId.substring(0, 8)}`,
    });

    if (!result.success) {
      return {
        success: false,
        error: result.error || 'Failed to retry query',
      };
    }

    // Mark errors as retried
    await supabase
      .from('query_execution_errors')
      .update({
        resolution: 'retried',
        resolved_at: new Date().toISOString(),
      })
      .eq('query_id', queryId)
      .eq('resolution', 'pending');

    return {
      success: true,
      batchId: result.data?.batchId,
    };
  } catch (error) {
    console.error('Retry failed query error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Mark error as resolved
 */
export async function resolveError(errorId: string, resolution: 'skipped' | 'manual_fix', notes?: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify error belongs to org
    const { data: error, error: errorCheck } = await supabase
      .from('query_execution_errors')
      .select('org_id')
      .eq('id', errorId)
      .single();

    if (errorCheck || !error || error.org_id !== orgId) {
      return {
        success: false,
        error: 'Error not found or unauthorized',
      };
    }

    const { error: updateError } = await supabase
      .from('query_execution_errors')
      .update({
        resolution,
        resolved_at: new Date().toISOString(),
        resolution_notes: notes || null,
      })
      .eq('id', errorId);

    if (updateError) {
      return {
        success: false,
        error: updateError.message,
      };
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error('Resolve error error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

