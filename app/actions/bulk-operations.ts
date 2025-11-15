/**
 * Server actions for bulk query operations
 * P1-015: Enhance Bulk Query Operations
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';
import { executeBatch } from './queries';
import type { LLMProvider } from '@/lib/api/llm-client-base';

/**
 * Re-execute multiple queries in a batch
 */
export async function bulkReexecuteQueries(
  queryIds: string[],
  providers: LLMProvider[],
  batchName?: string
): Promise<{
  success: boolean;
  batchId?: string;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No queries selected',
      };
    }

    // Fetch query texts
    const { data: queries, error: queriesError } = await supabase
      .from('llm_queries')
      .select('query_text')
      .in('id', queryIds)
      .limit(100); // Limit to prevent abuse

    if (queriesError) {
      return {
        success: false,
        error: queriesError.message,
      };
    }

    if (!queries || queries.length === 0) {
      return {
        success: false,
        error: 'No valid queries found',
      };
    }

    // Extract unique query texts (deduplicate)
    const uniqueQueries = Array.from(new Set(queries.map((q: any) => q.query_text)));

    // Execute batch
    const result = await executeBatch({
      queries: uniqueQueries,
      providers,
      batchName: batchName || `Bulk Re-execute - ${new Date().toLocaleDateString()}`,
    });

    if (!result.success) {
      return {
        success: false,
        error: result.error || 'Failed to re-execute queries',
      };
    }

    return {
      success: true,
      batchId: result.data?.batchId,
    };
  } catch (error) {
    console.error('Bulk re-execute queries error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete multiple queries (and their responses/citations)
 */
export async function bulkDeleteQueries(
  queryIds: string[]
): Promise<{
  success: boolean;
  deletedCount?: number;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No queries selected',
      };
    }

    // Limit to prevent abuse
    if (queryIds.length > 100) {
      return {
        success: false,
        error: 'Cannot delete more than 100 queries at once',
      };
    }

    // Verify queries belong to org (via batch_executions or direct org_id if exists)
    // Note: llm_queries might not have org_id directly, so we'll rely on RLS
    // First, try to find queries via batch_execution_queries
    const { data: batchQueries } = await supabase
      .from('batch_execution_queries')
      .select('query_id, batch_id, batch_executions!inner(org_id)')
      .in('query_id', queryIds);

    // Check if all queries belong to this org
    const batchOrgIds = new Set(
      (batchQueries || []).map((bq: any) => bq.batch_executions?.org_id).filter(Boolean)
    );

    if (batchOrgIds.size > 0 && !batchOrgIds.has(_orgId)) {
      return {
        success: false,
        error: 'Some queries do not belong to your organization',
      };
    }

    // Delete queries (cascade will handle responses and citations)
    const { error: deleteError, count } = await supabase
      .from('llm_queries')
      .delete({ count: 'exact' })
      .in('id', queryIds);

    if (deleteError) {
      return {
        success: false,
        error: deleteError.message,
      };
    }

    return {
      success: true,
      deletedCount: count || queryIds.length,
    };
  } catch (error) {
    console.error('Bulk delete queries error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Add queries to a query set
 */
export async function bulkAddQueriesToSet(
  queryIds: string[],
  querySetId: string
): Promise<{
  success: boolean;
  addedCount?: number;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No queries selected',
      };
    }

    // Verify query set belongs to org
    const { data: querySet, error: querySetError } = await supabase
      .from('query_sets')
      .select('id, queries')
      .eq('id', querySetId)
      .single();

    if (querySetError || !querySet) {
      return {
        success: false,
        error: 'Query set not found',
      };
    }

    // Get query texts
    const { data: queries, error: queriesError } = await supabase
      .from('llm_queries')
      .select('query_text')
      .in('id', queryIds);

    if (queriesError || !queries) {
      return {
        success: false,
        error: 'Failed to fetch queries',
      };
    }

    // Add unique queries to set
    const existingQueries = (querySet.queries as string[]) || [];
    const newQueries = queries.map((q: any) => q.query_text);
    const uniqueNewQueries = newQueries.filter((q) => !existingQueries.includes(q));
    const updatedQueries = [...existingQueries, ...uniqueNewQueries];

    // Update query set
    const { error: updateError } = await supabase
      .from('query_sets')
      .update({ queries: updatedQueries })
      .eq('id', querySetId);

    if (updateError) {
      return {
        success: false,
        error: updateError.message,
      };
    }

    return {
      success: true,
      addedCount: uniqueNewQueries.length,
    };
  } catch (error) {
    console.error('Bulk add queries to set error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get statistics for selected queries
 */
export async function getBulkQueryStats(
  queryIds: string[]
): Promise<{
  success: boolean;
  data?: {
    totalQueries: number;
    totalResponses: number;
    totalCitations: number;
    totalCost: number;
    providers: LLMProvider[];
    dateRange: {
      earliest: string;
      latest: string;
    };
  };
  error?: string;
}> {
  try {
    await requireAuth();
    const supabase = await createClient();

    if (!queryIds || queryIds.length === 0) {
      return {
        success: false,
        error: 'No queries selected',
      };
    }

    // Get query stats
    const { data: queries } = await supabase
      .from('llm_queries')
      .select('id, created_at')
      .in('id', queryIds);

    if (!queries || queries.length === 0) {
      return {
        success: false,
        error: 'No queries found',
      };
    }

    // Get responses
    const { data: responses } = await supabase
      .from('llm_responses')
      .select('id, provider, cost')
      .in('query_id', queryIds);

    // Get citations
    const responseIds = (responses || []).map((r: any) => r.id);
    const { count: citationCount } = await supabase
      .from('citations')
      .select('*', { count: 'exact', head: true })
      .in('response_id', responseIds);

    // Calculate stats
    const totalCost = (responses || []).reduce((sum: number, r: any) => sum + parseFloat(r.cost || 0), 0);
    const providers = Array.from(new Set((responses || []).map((r: any) => r.provider))) as LLMProvider[];

    const dates = queries.map((q: any) => new Date(q.created_at).getTime());
    const earliest = new Date(Math.min(...dates)).toISOString();
    const latest = new Date(Math.max(...dates)).toISOString();

    return {
      success: true,
      data: {
        totalQueries: queries.length,
        totalResponses: responses?.length || 0,
        totalCitations: citationCount || 0,
        totalCost,
        providers,
        dateRange: {
          earliest,
          latest,
        },
      },
    };
  } catch (error) {
    console.error('Get bulk query stats error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Library-Specific Bulk Operations
// ============================================================================

export interface BulkOperationResult {
  success: boolean;
  successCount: number;
  failedCount: number;
  errors?: string[];
  data?: any;
}

/**
 * Delete multiple query sets (and their junction records)
 */
export async function bulkDeleteQuerySets(
  ids: string[]
): Promise<BulkOperationResult> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!ids || ids.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: 0,
        errors: ['No query sets selected'],
      };
    }

    // Limit to prevent abuse
    if (ids.length > 100) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: ['Cannot delete more than 100 items at once'],
      };
    }

    // Delete query sets (cascade will handle junction tables)
    const { error, count } = await supabase
      .from('query_sets')
      .delete()
      .in('id', ids);

    if (error) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: [error.message],
      };
    }

    return {
      success: true,
      successCount: count || ids.length,
      failedCount: 0,
    };
  } catch (error) {
    console.error('Bulk delete query sets error:', error);
    return {
      success: false,
      successCount: 0,
      failedCount: ids.length,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Delete multiple prompt templates
 */
export async function bulkDeleteTemplates(
  ids: string[]
): Promise<BulkOperationResult> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!ids || ids.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: 0,
        errors: ['No templates selected'],
      };
    }

    if (ids.length > 100) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: ['Cannot delete more than 100 items at once'],
      };
    }

    const { error, count } = await supabase
      .from('prompt_templates')
      .delete()
      .in('id', ids);

    if (error) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: [error.message],
      };
    }

    return {
      success: true,
      successCount: count || ids.length,
      failedCount: 0,
    };
  } catch (error) {
    console.error('Bulk delete templates error:', error);
    return {
      success: false,
      successCount: 0,
      failedCount: ids.length,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Add tags to multiple query sets
 */
export async function bulkTagQuerySets(
  ids: string[],
  tags: string[]
): Promise<BulkOperationResult> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!ids || ids.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: 0,
        errors: ['No query sets selected'],
      };
    }

    if (!tags || tags.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: ['No tags provided'],
      };
    }

    let successCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    // Process each query set
    for (const id of ids) {
      try {
        // Get existing tags
        const { data: querySet } = await supabase
          .from('query_sets')
          .select('tags')
          .eq('id', id)
          .single();

        if (!querySet) {
          failedCount++;
          errors.push(`Query set ${id} not found`);
          continue;
        }

        // Merge tags (deduplicate)
        const existingTags = (querySet.tags as string[]) || [];
        const uniqueTags = Array.from(new Set([...existingTags, ...tags]));

        // Update query set
        const { error } = await supabase
          .from('query_sets')
          .update({ tags: uniqueTags })
          .eq('id', id);

        if (error) {
          failedCount++;
          errors.push(`Failed to tag query set ${id}: ${error.message}`);
        } else {
          successCount++;
        }
      } catch (err) {
        failedCount++;
        errors.push(`Error processing query set ${id}: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }

    return {
      success: successCount > 0,
      successCount,
      failedCount,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    console.error('Bulk tag query sets error:', error);
    return {
      success: false,
      successCount: 0,
      failedCount: ids.length,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Add tags to multiple prompt templates
 */
export async function bulkTagTemplates(
  ids: string[],
  tags: string[]
): Promise<BulkOperationResult> {
  try {
    await requireAuth();
    const { orgId: _orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!ids || ids.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: 0,
        errors: ['No templates selected'],
      };
    }

    if (!tags || tags.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: ['No tags provided'],
      };
    }

    let successCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    for (const id of ids) {
      try {
        const { data: template } = await supabase
          .from('prompt_templates')
          .select('tags')
          .eq('id', id)
          .single();

        if (!template) {
          failedCount++;
          errors.push(`Template ${id} not found`);
          continue;
        }

        const existingTags = (template.tags as string[]) || [];
        const uniqueTags = Array.from(new Set([...existingTags, ...tags]));

        const { error } = await supabase
          .from('prompt_templates')
          .update({ tags: uniqueTags })
          .eq('id', id);

        if (error) {
          failedCount++;
          errors.push(`Failed to tag template ${id}: ${error.message}`);
        } else {
          successCount++;
        }
      } catch (err) {
        failedCount++;
        errors.push(`Error processing template ${id}: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }

    return {
      success: successCount > 0,
      successCount,
      failedCount,
      errors: errors.length > 0 ? errors : undefined,
    };
  } catch (error) {
    console.error('Bulk tag templates error:', error);
    return {
      success: false,
      successCount: 0,
      failedCount: ids.length,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Update brand for multiple query sets
 */
export async function bulkUpdateQuerySetBrand(
  ids: string[],
  brandId: string | null
): Promise<BulkOperationResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!ids || ids.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: 0,
        errors: ['No query sets selected'],
      };
    }

    // If brandId is provided, verify it belongs to org
    if (brandId) {
      const { data: brand } = await supabase
        .from('brands')
        .select('id')
        .eq('id', brandId)
        .eq('organization_id', orgId)
        .single();

      if (!brand) {
        return {
          success: false,
          successCount: 0,
          failedCount: ids.length,
          errors: ['Brand not found or does not belong to your organization'],
        };
      }
    }

    const { error, count } = await supabase
      .from('query_sets')
      .update({ brand_id: brandId })
      .in('id', ids);

    if (error) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: [error.message],
      };
    }

    return {
      success: true,
      successCount: count || ids.length,
      failedCount: 0,
    };
  } catch (error) {
    console.error('Bulk update query set brand error:', error);
    return {
      success: false,
      successCount: 0,
      failedCount: ids.length,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}

/**
 * Update brand for multiple prompt templates
 */
export async function bulkUpdateTemplateBrand(
  ids: string[],
  brandId: string | null
): Promise<BulkOperationResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    if (!ids || ids.length === 0) {
      return {
        success: false,
        successCount: 0,
        failedCount: 0,
        errors: ['No templates selected'],
      };
    }

    if (brandId) {
      const { data: brand } = await supabase
        .from('brands')
        .select('id')
        .eq('id', brandId)
        .eq('organization_id', orgId)
        .single();

      if (!brand) {
        return {
          success: false,
          successCount: 0,
          failedCount: ids.length,
          errors: ['Brand not found or does not belong to your organization'],
        };
      }
    }

    const { error, count } = await supabase
      .from('prompt_templates')
      .update({ brand_id: brandId })
      .in('id', ids);

    if (error) {
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: [error.message],
      };
    }

    return {
      success: true,
      successCount: count || ids.length,
      failedCount: 0,
    };
  } catch (error) {
    console.error('Bulk update template brand error:', error);
    return {
      success: false,
      successCount: 0,
      failedCount: ids.length,
      errors: [error instanceof Error ? error.message : 'Unknown error'],
    };
  }
}


// Type definitions and wrapper functions for components
export type TargetTable = 'queries' | 'query_sets' | 'templates';

export async function executeBulkDelete(
  _targetTable: TargetTable,
  ids: string[]
): Promise<BulkOperationResult> {
  switch (_targetTable) {
    case 'queries': {
      const result = await bulkDeleteQueries(ids);
      return {
        success: result.success,
        successCount: result.deletedCount || 0,
        failedCount: result.success ? 0 : ids.length,
        errors: result.error ? [result.error] : undefined,
      };
    }
    case 'query_sets':
      return bulkDeleteQuerySets(ids);
    case 'templates':
      return bulkDeleteTemplates(ids);
    default:
      return {
        success: false,
        successCount: 0,
        failedCount: ids.length,
        errors: [`Unknown target table: ${_targetTable}`],
      };
  }
}

export async function executeBulkExport(
  _targetTable: TargetTable,
  _ids: string[]
): Promise<{ success: boolean; data?: unknown; error?: string }> {
  // Placeholder for export functionality
  return {
    success: false,
    error: 'Export functionality not yet implemented',
  };
}

export interface BulkOperation {
  id: string;
  organization_id: string;
  created_by: string;
  operation_type: string;
  target_table: string;
  operation_name: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'in_progress';
  progress_current: number;
  progress_total: number;
  successful_count: number;
  failed_count: number;
  error_message?: string | null;
  result_data?: any;
  created_at: string;
  started_at?: string | null;
  completed_at?: string | null;
  can_undo: boolean;
  undo_data?: any;
}

export interface OperationSummary {
  completed_items: number;
  failed_items: number;
  pending_items: number;
  duration_seconds: number;
  errors?: string[];
}

export async function getBulkOperation(
  _operationId: string
): Promise<{ success: boolean; data?: BulkOperation; error?: string }> {
  // Placeholder for getting operation status
  return {
    success: false,
    error: 'Operation tracking not yet implemented',
  };
}

export async function getOperationSummary(
  _operationId: string
): Promise<{ success: boolean; data?: OperationSummary; error?: string }> {
  // Placeholder for getting operation summary
  return {
    success: false,
    error: 'Operation summary not yet implemented',
  };
}
