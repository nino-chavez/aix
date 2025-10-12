/**
 * Server Actions for Query Execution
 * Handles LLM query execution, batch processing, and result storage
 */

'use server';

import type { LLMProvider } from '@/lib/api/llm-client-base';
import { createLLMClient, getAvailableProviders } from '@/lib/api/llm-client-factory';
import { LLMBatchProcessor, type BatchQuery } from '@/lib/services/llm-batch-processor';
import { LLMDatabaseService } from '@/lib/services/llm-database-service';
import { calculateCost, PROVIDER_PRICING } from '@/lib/utils/cost-calculator';
import { getServerSupabase } from '@/lib/supabase/server-client';
import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { checkBudgetBeforeQuery } from './budget-management';
import { checkAllBudgetsForAlerts } from '@/lib/services/budget-alert-trigger';
import { getBrandMentionService } from '@/lib/services/brand-mention-service';
import { getQueryVolumeService } from '@/lib/services/query-volume-service';

interface ExecuteQueryRequest {
  queryText: string;
  providers: LLMProvider[];
  personaId?: string;
  journeyStage?: 'awareness' | 'consideration' | 'decision';
  metadata?: Record<string, unknown>;
}

interface ExecuteQueryResponse {
  success: boolean;
  data?: {
    queryId: string;
    totalResponses: number;
    totalCitations: number;
    totalCost: number;
    executionTimeMs: number;
    results: {
      provider: LLMProvider;
      responseText: string;
      citationCount: number;
      cost: number;
      latencyMs: number;
    }[];
  };
  error?: string;
}

interface ExecuteBatchRequest {
  queries: string[];
  providers: LLMProvider[];
  batchName?: string;
  batchDescription?: string;
}

interface ExecuteBatchResponse {
  success: boolean;
  data?: {
    batchId: string;
    totalQueries: number;
    completedQueries: number;
    failedQueries: number;
    totalCost: number;
    totalCitations: number;
    executionTimeMs: number;
  };
  error?: string;
}

interface ValidateApiKeysResponse {
  success: boolean;
  data?: {
    configured: LLMProvider[];
    missing: LLMProvider[];
  };
  error?: string;
}

/**
 * Validate which LLM API keys are configured
 * Checks both organization-specific keys and environment variables
 */
export async function validateApiKeys(): Promise<ValidateApiKeysResponse> {
  try {
    const providers = await getAvailableProviders();
    const configured: LLMProvider[] = [];
    const missing: LLMProvider[] = [];

    for (const { provider, source } of providers) {
      if (source !== 'none') {
        configured.push(provider);
      } else {
        missing.push(provider);
      }
    }

    return {
      success: true,
      data: { configured, missing },
    };
  } catch (error) {
    console.error('Validate API keys error:', error);
    return {
      success: false,
      error: 'Failed to validate API keys',
    };
  }
}

/**
 * Execute a single query across multiple LLM providers
 */
export async function executeQuery(
  request: ExecuteQueryRequest
): Promise<ExecuteQueryResponse> {
  const startTime = Date.now();

  try {
    // Require authentication
    const user = await requireAuth();

    // Estimate cost before execution (rough estimate: 1000 input tokens + 500 output tokens per provider)
    const estimatedCostPerProvider = calculateCost({
      provider: 'claude', // Use Claude as baseline
      tokensInput: 1000,
      tokensOutput: 500,
    }).cost;

    // Check budget constraints for each provider
    for (const provider of request.providers) {
      const budgetCheck = await checkBudgetBeforeQuery({
        estimatedCost: estimatedCostPerProvider,
        userId: user.id,
        provider,
        workspaceId: request.metadata?.workspaceId as string | undefined,
        orgId: request.metadata?.orgId as string | undefined,
      });

      // If budget is exceeded and enforcement is hard, block the query
      if (!budgetCheck.allowed) {
        const exceededBudgets = budgetCheck.exceededBudgets || [];
        const budgetDetails = exceededBudgets
          .map((b) => `${b.scope} budget (limit: $${b.limit})`)
          .join(', ');

        return {
          success: false,
          error: `Budget limit exceeded for ${provider}. Exceeded budgets: ${budgetDetails}. Cannot execute query with hard enforcement.`,
        };
      }

      // If there's a warning (soft enforcement), log it but continue
      if (budgetCheck.warning) {
        console.warn(`⚠️ Budget warning for ${provider}:`, budgetCheck.warning);
      }
    }

    // Initialize clients for requested providers using factory
    // This automatically uses org-specific keys or falls back to environment variables
    const clients = new Map();

    for (const provider of request.providers) {
      try {
        const client = await createLLMClient(provider);
        clients.set(provider, client);
      } catch (error) {
        throw new Error(
          `Failed to initialize ${provider} client: ${error instanceof Error ? error.message : 'Unknown error'}`
        );
      }
    }

    // Initialize batch processor
    const processor = new LLMBatchProcessor(clients, {
      providers: request.providers,
      extractCitations: true,
    });

    // Create batch query
    const batchQuery: BatchQuery = {
      id: crypto.randomUUID(),
      text: request.queryText,
      personaId: request.personaId,
      journeyStage: request.journeyStage,
      metadata: request.metadata,
    };

    // Execute query
    const results = await processor.processBatch([batchQuery]);

    if (results.length === 0) {
      throw new Error('No results returned from batch processor');
    }

    const result = results[0];

    // Get Supabase configuration for database service
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Supabase configuration missing');
    }

    // Save to database
    const dbService = new LLMDatabaseService(supabaseUrl, serviceRoleKey);
    const { queryId, responseIds } = await dbService.saveBatchResult(result);

    // Get org context for brand mention extraction
    const { orgId } = await getUserOrgContext();

    // Track query volume (fire and forget - don't block response)
    const volumeService = getQueryVolumeService();
    volumeService.trackQuery(request.queryText, orgId).catch((error) => {
      console.error('Query volume tracking failed:', error);
    });

    // Extract brand mentions from responses (fire and forget - don't block response)
    const brandService = getBrandMentionService();
    Promise.all(
      Array.from(result.responses.entries()).map(async ([provider, response]) => {
        try {
          const responseId = responseIds.get(provider);
          if (responseId) {
            await brandService.extractMentions(responseId, response.text, orgId);
          }
        } catch (error) {
          console.error(`Failed to extract brand mentions for ${provider}:`, error);
        }
      })
    ).catch((error) => {
      console.error('Brand mention extraction failed:', error);
    });

    // Track costs for each provider response
    const supabase = getServerSupabase();

    for (const [provider, response] of result.responses.entries()) {
      // Get token counts from response (if available) or estimate
      const tokensInput = response.tokensUsed?.input || Math.ceil(request.queryText.length / 4);
      const tokensOutput = response.tokensUsed?.output || Math.ceil(response.text.length / 4);

      // Calculate cost breakdown
      const costDetails = calculateCost({
        provider,
        tokensInput,
        tokensOutput,
      });

      // Insert cost tracking record
      await supabase.from('cost_tracking').insert({
        query_id: queryId,
        query_text: request.queryText,
        query_type: 'single',
        provider,
        model: PROVIDER_PRICING[provider].model,
        cost_usd: costDetails.cost,
        tokens_input: tokensInput,
        tokens_output: tokensOutput,
        input_cost_per_token: costDetails.inputCostPerToken,
        output_cost_per_token: costDetails.outputCostPerToken,
        metadata: {
          persona_id: request.personaId,
          journey_stage: request.journeyStage,
          latency_ms: response.latencyMs,
          citation_count: result.citations.get(provider)?.length || 0,
        },
      });
    }

    // Trigger budget alert checks (fire and forget - don't block response)
    checkAllBudgetsForAlerts().catch((error) => {
      console.error('Failed to check budget alerts:', error);
    });

    // Calculate totals
    const totalCitations = Array.from(result.citations.values()).reduce(
      (sum, cites) => sum + cites.length,
      0
    );

    // Format response
    const formattedResults = Array.from(result.responses.entries()).map(
      ([provider, response]) => ({
        provider,
        responseText: response.text,
        citationCount: result.citations.get(provider)?.length || 0,
        cost: response.cost,
        latencyMs: response.latencyMs,
      })
    );

    return {
      success: true,
      data: {
        queryId,
        totalResponses: result.responses.size,
        totalCitations,
        totalCost: result.totalCost,
        executionTimeMs: Date.now() - startTime,
        results: formattedResults,
      },
    };
  } catch (error) {
    console.error('Execute query error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to execute query',
    };
  }
}

/**
 * Execute multiple queries as a batch
 */
export async function executeBatch(
  request: ExecuteBatchRequest
): Promise<ExecuteBatchResponse> {
  const startTime = Date.now();

  try {
    // Require authentication
    const user = await requireAuth();

    // Estimate cost for batch (rough estimate per query)
    const estimatedCostPerQuery = calculateCost({
      provider: 'claude', // Use Claude as baseline
      tokensInput: 1000,
      tokensOutput: 500,
    }).cost;

    // Check budget constraints for each provider
    for (const provider of request.providers) {
      const budgetCheck = await checkBudgetBeforeQuery({
        estimatedCost: estimatedCostPerQuery * request.queries.length,
        userId: user.id,
        provider,
      });

      // If budget is exceeded and enforcement is hard, block the batch
      if (!budgetCheck.allowed) {
        const exceededBudgets = budgetCheck.exceededBudgets || [];
        const budgetDetails = exceededBudgets
          .map((b) => `${b.scope} budget (limit: $${b.limit})`)
          .join(', ');

        return {
          success: false,
          error: `Budget limit exceeded for ${provider}. Exceeded budgets: ${budgetDetails}. Cannot execute batch with hard enforcement.`,
        };
      }

      // If there's a warning (soft enforcement), log it but continue
      if (budgetCheck.warning) {
        console.warn(`⚠️ Budget warning for ${provider}:`, budgetCheck.warning);
      }
    }

    // Get Supabase configuration
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Supabase configuration missing');
    }

    // Get org context
    const { orgId } = await getUserOrgContext();

    // Initialize database service
    const dbService = new LLMDatabaseService(supabaseUrl, serviceRoleKey);

    // Create batch execution record
    const batchId = await dbService.createBatchExecution({
      name: request.batchName,
      description: request.batchDescription,
      orgId,
      totalQueries: request.queries.length,
      completedQueries: 0,
      failedQueries: 0,
      totalCost: 0,
      status: 'running',
      startedAt: new Date(),
    });

    // Initialize clients using factory
    // This automatically uses org-specific keys or falls back to environment variables
    const clients = new Map();

    for (const provider of request.providers) {
      try {
        const client = await createLLMClient(provider);
        clients.set(provider, client);
      } catch (error) {
        console.warn(`Skipping ${provider}: ${error instanceof Error ? error.message : 'Unknown error'}`);
        // Continue with other providers even if one fails
        continue;
      }
    }

    if (clients.size === 0) {
      throw new Error('No API keys configured for selected providers');
    }

    // Initialize batch processor
    const processor = new LLMBatchProcessor(clients, {
      providers: Array.from(clients.keys()) as LLMProvider[],
      extractCitations: true,
      onProgress: async (progress) => {
        // Update batch execution progress
        await dbService.updateBatchExecution(batchId, {
          completedQueries: progress.completedQueries,
          failedQueries: progress.failedQueries,
        });
      },
    });

    // Create batch queries
    const batchQueries: BatchQuery[] = request.queries.map((text) => ({
      id: crypto.randomUUID(),
      text,
    }));

    // Execute batch
    const results = await processor.processBatch(batchQueries);

    // Save all results to database
    const supabase = getServerSupabase();
    const queryIds: string[] = [];
    let totalCost = 0;
    let totalCitations = 0;
    let completedQueries = 0;
    let failedQueries = 0;

    for (const result of results) {
      try {
        const { queryId } = await dbService.saveBatchResult(result);
        queryIds.push(queryId);
        totalCost += result.totalCost;
        totalCitations += Array.from(result.citations.values()).reduce(
          (sum, cites) => sum + cites.length,
          0
        );
        completedQueries++;

        // Track costs for each provider response in this batch query
        for (const [provider, response] of result.responses.entries()) {
          const tokensInput = response.tokensUsed?.input || Math.ceil(result.query.length / 4);
          const tokensOutput = response.tokensUsed?.output || Math.ceil(response.text.length / 4);

          const costDetails = calculateCost({
            provider,
            tokensInput,
            tokensOutput,
          });

          await supabase.from('cost_tracking').insert({
            query_id: queryId,
            query_text: result.query,
            query_type: 'batch',
            provider,
            model: PROVIDER_PRICING[provider].model,
            cost_usd: costDetails.cost,
            tokens_input: tokensInput,
            tokens_output: tokensOutput,
            input_cost_per_token: costDetails.inputCostPerToken,
            output_cost_per_token: costDetails.outputCostPerToken,
            metadata: {
              batch_id: batchId,
              latency_ms: response.latencyMs,
              citation_count: result.citations.get(provider)?.length || 0,
            },
          });
        }
      } catch (error) {
        console.error('Failed to save result:', error);
        failedQueries++;
      }
    }

    // Link queries to batch
    await dbService.linkQueriesToBatch(batchId, queryIds);

    // Update batch execution with final stats
    await dbService.updateBatchExecution(batchId, {
      completedQueries,
      failedQueries,
      totalCost,
      status: failedQueries > 0 ? 'completed' : 'completed',
      completedAt: new Date(),
    });

    // Trigger budget alert checks after batch completion (fire and forget)
    checkAllBudgetsForAlerts().catch((error) => {
      console.error('Failed to check budget alerts:', error);
    });

    return {
      success: true,
      data: {
        batchId,
        totalQueries: request.queries.length,
        completedQueries,
        failedQueries,
        totalCost,
        totalCitations,
        executionTimeMs: Date.now() - startTime,
      },
    };
  } catch (error) {
    console.error('Execute batch error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to execute batch',
    };
  }
}

/**
 * Get running batch executions for the current organization
 */
export async function getRunningBatches() {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    const { data, error } = await supabase
      .from('batch_executions')
      .select('*')
      .eq('org_id', orgId)
      .eq('status', 'running')
      .order('started_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch running batches: ${error.message}`);
    }

    return {
      success: true,
      data: data || [],
    };
  } catch (error) {
    console.error('Get running batches error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch running batches',
      data: [],
    };
  }
}

/**
 * Get batch execution status by ID
 */
export async function getBatchStatus(batchId: string) {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    const { data, error } = await supabase
      .from('batch_executions')
      .select('*')
      .eq('id', batchId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      throw new Error(`Failed to fetch batch status: ${error.message}`);
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error('Get batch status error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch batch status',
    };
  }
}

/**
 * Cancel/Complete a stuck batch execution
 * Used to clean up batches that timed out or failed without updating their status
 */
export async function cancelBatchExecution(batchId: string, reason?: string) {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    // Get current batch state
    const { data: batch, error: fetchError } = await supabase
      .from('batch_executions')
      .select('*')
      .eq('id', batchId)
      .eq('org_id', orgId)
      .single();

    if (fetchError || !batch) {
      throw new Error('Batch execution not found or access denied');
    }

    // Calculate actual cost from cost_tracking table
    const { data: costData } = await supabase
      .from('cost_tracking')
      .select('cost_usd')
      .eq('metadata->>batch_id', batchId);

    const actualCost = costData?.reduce((sum, row) => sum + (row.cost_usd || 0), 0) || 0;

    // Count completed queries from query_batch_mapping
    const { data: mappingData } = await supabase
      .from('query_batch_mapping')
      .select('query_id')
      .eq('batch_id', batchId);

    const actualCompleted = mappingData?.length || batch.completed_queries || 0;
    const actualFailed = Math.max(0, batch.total_queries - actualCompleted);

    // Update batch to failed status with actual stats
    const { error: updateError } = await supabase
      .from('batch_executions')
      .update({
        status: 'failed',
        completed_queries: actualCompleted,
        failed_queries: actualFailed,
        total_cost: actualCost,
        completed_at: new Date().toISOString(),
        description: reason
          ? `${batch.description || ''} [Cancelled: ${reason}]`
          : `${batch.description || ''} [Cancelled by user]`,
      })
      .eq('id', batchId)
      .eq('org_id', orgId);

    if (updateError) {
      throw new Error(`Failed to cancel batch: ${updateError.message}`);
    }

    return {
      success: true,
      data: {
        batchId,
        completedQueries: actualCompleted,
        failedQueries: actualFailed,
        totalCost: actualCost,
      },
    };
  } catch (error) {
    console.error('Cancel batch error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel batch',
    };
  }
}

/**
 * Cleanup stale batch executions
 * Marks batches as failed if they've been running for more than the specified timeout
 */
export async function cleanupStaleBatches(timeoutMinutes: number = 30) {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    const cutoffTime = new Date(Date.now() - timeoutMinutes * 60 * 1000).toISOString();

    // Find stale batches
    const { data: staleBatches, error: fetchError } = await supabase
      .from('batch_executions')
      .select('id, started_at, total_queries, completed_queries')
      .eq('org_id', orgId)
      .eq('status', 'running')
      .lt('started_at', cutoffTime);

    if (fetchError) {
      throw new Error(`Failed to fetch stale batches: ${fetchError.message}`);
    }

    if (!staleBatches || staleBatches.length === 0) {
      return {
        success: true,
        data: {
          cleanedCount: 0,
          batches: [],
        },
      };
    }

    // Cancel each stale batch
    const results = await Promise.all(
      staleBatches.map(async (batch) => {
        const age = Math.round(
          (Date.now() - new Date(batch.started_at).getTime()) / (1000 * 60)
        );
        return cancelBatchExecution(
          batch.id,
          `Timed out after ${age} minutes (timeout: ${timeoutMinutes}m)`
        );
      })
    );

    const cleanedBatches = results.filter((r) => r.success).map((r) => r.data?.batchId);

    return {
      success: true,
      data: {
        cleanedCount: cleanedBatches.length,
        batches: cleanedBatches,
      },
    };
  } catch (error) {
    console.error('Cleanup stale batches error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cleanup stale batches',
    };
  }
}
