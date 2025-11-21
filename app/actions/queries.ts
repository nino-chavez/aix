/**
 * Server Actions for Query Execution
 * Handles LLM query execution, batch processing, and result storage
 */

'use server';

import type { LLMProvider } from '@/lib/api/llm-client-base';
import { createLLMClient } from '@/lib/api/llm-client-factory';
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
import { getBoss } from '@/lib/queue/pg-boss-client';
import { getBrandAlerts, checkBrandAlert } from '@/lib/services/brand-alert-service';
import type { QueryGenerationMode } from '@/types/query-generation-modes';
import type { TestingPerspective } from '@/types/testing-perspective';

interface ExecuteQueryRequest {
  queryText: string;
  providers: LLMProvider[];
  personaId?: string;
  journeyStage?: 'awareness' | 'consideration' | 'decision';
  metadata?: Record<string, unknown>;
  webSearchConfig?: {
    claudeEnabled?: boolean;
    geminiEnabled?: boolean;
    claudeMaxSearches?: number;
  };
  // Phase 4: Query Generation Mode Integration
  queryGenerationMode?: QueryGenerationMode;
  qualityThreshold?: number; // For Rich/Premium modes (default: 70)
  perspectives?: TestingPerspective[]; // For Premium mode
  organizationDomain?: string; // Required for Premium mode perspective testing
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
    // Phase 4: Mode-specific metadata
    queryGenerationMode?: QueryGenerationMode;
    qualityAssessment?: {
      overallScore: number;
      complexity: number;
      conversationality: number;
      intent: number;
      answerability: number;
      issues: string[];
      recommendations: string[];
    };
    perspectiveInsights?: {
      visibilityByPerspective: Record<string, number>;
      recommendations: string[];
    };
  };
  error?: string;
}

interface ExecuteBatchRequest {
  queries: string[];
  providers: LLMProvider[];
  batchName?: string;
  batchDescription?: string;
  persona?: 'consumer' | 'enterprise-buyer' | 'researcher' | 'journalist' | 'default';
  webSearchConfig?: {
    claudeEnabled?: boolean;
    geminiEnabled?: boolean;
    claudeMaxSearches?: number;
  };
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
 * Results are cached for 5 minutes to improve performance
 */
export async function validateApiKeys(): Promise<ValidateApiKeysResponse> {
  try {
    // Get org context
    const { getUserOrgContext } = await import('@/lib/auth/get-user-org');
    const orgContext = await getUserOrgContext();
    const orgId = orgContext.orgId;

    // Get providers directly (removed caching to avoid cookies() in cache scope)
    const { getAvailableProviders } = await import('@/lib/api/llm-client-factory');
    const providers = await getAvailableProviders(orgId);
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

    // Check rate limit for query execution
    const { checkRateLimit, formatRateLimitError } = await import('@/lib/database/rate-limit');
    try {
      const rateLimitResult = await checkRateLimit(user.id, 'query_execution');

      if (!rateLimitResult.allowed) {
        const errorMessage = formatRateLimitError(rateLimitResult, 'query_execution');
        return {
          success: false,
          error: errorMessage,
        };
      }
    } catch (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
      // Fail open - continue if rate limit check fails
    }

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

    // Phase 4: Query Quality Validation (Rich and Premium modes)
    const mode = request.queryGenerationMode || 'default';
    const qualityThreshold = request.qualityThreshold || 70;
    let qualityAssessment: {
      overallScore: number;
      complexity: number;
      conversationality: number;
      intent: number;
      answerability: number;
      issues: string[];
      recommendations: string[];
    } | undefined;
    let perspectiveInsights: {
      visibilityByPerspective: Record<string, number>;
      recommendations: string[];
    } | undefined;

    if (mode === 'rich' || mode === 'premium') {
      const { QueryQualityService } = await import('@/lib/services/query-quality/query-quality-service');
      const qualityService = new QueryQualityService();

      // Get org context for answerability prediction
      const { orgId } = await getUserOrgContext();

      // Assess query quality
      const assessment = await qualityService.assessQuery(
        request.queryText,
        orgId,
        request.organizationDomain || '' // Fallback to empty string if not provided
      );

      if (assessment.overallScore < qualityThreshold) {
        const issueDescriptions = assessment.issues.map(i => i.description).join(', ');
        return {
          success: false,
          error: `Query quality too low (${assessment.overallScore}/100, threshold: ${qualityThreshold}). Issues: ${issueDescriptions}`,
        };
      }

      // Store quality assessment for response
      qualityAssessment = {
        overallScore: assessment.overallScore,
        complexity: assessment.breakdown.complexity,
        conversationality: assessment.breakdown.conversationality,
        intent: assessment.breakdown.intent,
        answerability: assessment.breakdown.answerability,
        issues: assessment.issues.map(i => i.description),
        recommendations: [], // Quality service doesn't provide recommendations yet
      };

      console.log(`✅ Query quality validated: ${assessment.overallScore}/100 (${mode} mode)`);
    }

    // Phase 4: Multi-Perspective Testing (Premium mode only)
    if (mode === 'premium' && request.perspectives && request.organizationDomain) {
      const { MultiPerspectiveTestingService } = await import('@/lib/services/testing-perspectives/multi-perspective-testing-service');
      const perspectiveService = new MultiPerspectiveTestingService();

      // Get org context
      const { orgId } = await getUserOrgContext();

      // Run perspective testing
      const perspectiveResult = await perspectiveService.executeMultiPerspective({
        query: request.queryText,
        perspectives: request.perspectives,
        organizationId: orgId,
        organizationDomain: request.organizationDomain,
        provider: request.providers[0], // Use first provider for perspective testing
      });

      // Store perspective insights for response
      perspectiveInsights = {
        visibilityByPerspective: perspectiveResult.perspectiveResults.reduce((acc, r) => ({
          ...acc,
          [r.perspective]: r.willCite ? 100 : 0,
        }), {}),
        recommendations: perspectiveResult.segmentAnalysis.recommendations.map(r => r.action),
      };

      console.log(`✅ Perspective testing complete: ${perspectiveResult.perspectiveResults.filter(r => r.willCite).length}/${perspectiveResult.perspectiveResults.length} perspectives show visibility`);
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
      webSearchConfig: request.webSearchConfig,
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

    // Get org context for all downstream DB and analytics calls
    const { orgId } = await getUserOrgContext();
    
    // Get client engagement context if available (from request metadata or context)
    // Note: In a real implementation, this would come from the client-side context
    // For now, we'll get it from request metadata if provided
    const clientEngagementId = request.metadata?.clientEngagementId as string | undefined;
    const brandId = request.metadata?.brandId as string | undefined;

    // Save to database (Phase 4: Include mode metadata)
    const dbService = new LLMDatabaseService(supabaseUrl, serviceRoleKey);
    const { queryId, responseIds } = await dbService.saveBatchResult(
      result,
      orgId,
      undefined, // batchExecutionId
      {
        queryGenerationMode: mode,
        qualityAssessment,
        perspectiveResults: perspectiveInsights,
      },
      clientEngagementId,
      brandId
    );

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

    // Check brand alerts for this query (fire and forget - don't block response)
    Promise.all([
      (async () => {
        try {
          // Get active alerts for this organization
          const alerts = await getBrandAlerts(orgId, { activeOnly: true });

          // Check each alert against all provider responses
          await Promise.all(
            alerts.flatMap((alert) =>
              Array.from(result.responses.entries()).map(async ([provider, response]) => {
                try {
                  await checkBrandAlert(
                    alert.id,
                    queryId,
                    request.queryText,
                    response.text
                  );
                } catch (error) {
                  console.error(`Failed to check brand alert ${alert.id} for ${provider}:`, error);
                }
              })
            )
          );
        } catch (error) {
          console.error('Brand alert checking failed:', error);
        }
      })(),
    ]).catch((error) => {
      console.error('Brand alert processing failed:', error);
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
        // Phase 4: Include mode-specific metadata
        queryGenerationMode: mode,
        qualityAssessment,
        perspectiveInsights,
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

    // Check rate limit for query execution
    const { checkRateLimit, formatRateLimitError } = await import('@/lib/database/rate-limit');
    try {
      const rateLimitResult = await checkRateLimit(user.id, 'query_execution');

      if (!rateLimitResult.allowed) {
        const errorMessage = formatRateLimitError(rateLimitResult, 'query_execution');
        return {
          success: false,
          error: errorMessage,
        };
      }
    } catch (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
      // Fail open - continue if rate limit check fails
    }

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

    // Create batch execution record with 'pending' status
    const batchId = await dbService.createBatchExecution({
      name: request.batchName,
      description: request.batchDescription,
      orgId,
      totalQueries: request.queries.length,
      completedQueries: 0,
      failedQueries: 0,
      totalCost: 0,
      status: 'pending',
      startedAt: new Date(),
      persona: request.persona || 'default',
    });

    // Calculate budget limit (aggregate across all user budgets)
    const estimatedTotalCost = estimatedCostPerQuery * request.queries.length * request.providers.length;

    // Get pg-boss instance and enqueue job
    const boss = await getBoss();
    await boss.send('batch-execution', {
      batchId,
      orgId,
      queries: request.queries,
      providers: request.providers,
      budgetLimit: estimatedTotalCost * 2, // Allow 2x estimated cost as safety margin
      persona: request.persona || 'default', // Pass persona for citation influence
      webSearchConfig: request.webSearchConfig, // Pass web search configuration
    });

    console.log('Batch job enqueued', {
      batch_id: batchId,
      query_count: request.queries.length,
      providers: request.providers.join(','),
    });

    // Return immediately - worker will process in background
    return {
      success: true,
      data: {
        batchId,
        totalQueries: request.queries.length,
        completedQueries: 0,
        failedQueries: 0,
        totalCost: 0,
        totalCitations: 0,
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
      .in('status', ['pending', 'running'])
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
 * Get all batch executions (including completed) for the current organization
 */
export async function getAllBatches(params?: {
  limit?: number;
  status?: 'pending' | 'running' | 'completed' | 'failed';
}) {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    let query = supabase
      .from('batch_executions')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (params?.status) {
      query = query.eq('status', params.status);
    }

    if (params?.limit) {
      query = query.limit(params.limit);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch batches: ${error.message}`);
    }

    return {
      success: true,
      data: data || [],
    };
  } catch (error) {
    console.error('Get all batches error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch batches',
      data: [],
    };
  }
}

/**
 * Get all queries for a specific batch execution
 */
export async function getBatchQueries(batchId: string) {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    // First verify the batch belongs to this org
    const { data: batch, error: batchError } = await supabase
      .from('batch_executions')
      .select('id, org_id')
      .eq('id', batchId)
      .single();

    if (batchError || !batch) {
      return {
        success: false,
        error: 'Batch not found',
      };
    }

    if (batch.org_id !== orgId) {
      return {
        success: false,
        error: 'Unauthorized',
      };
    }

    // Get queries for this batch using the junction table
    const { data: batchQueries, error: queriesError } = await supabase
      .from('batch_execution_queries')
      .select(`
        query_id,
        created_at,
        llm_queries (
          id,
          query_text,
          created_at
        )
      `)
      .eq('batch_id', batchId)
      .order('created_at', { ascending: true });

    if (queriesError) {
      return {
        success: false,
        error: queriesError.message,
      };
    }

    // Get query IDs
    const queryIds = (batchQueries || [])
      .map((bq: any) => bq.llm_queries?.id)
      .filter(Boolean);

    if (queryIds.length === 0) {
      return {
        success: true,
        data: [],
      };
    }

    // Get responses for all queries
    const { data: responses, error: responsesError } = await supabase
      .from('llm_responses')
      .select('*')
      .in('query_id', queryIds)
      .order('created_at', { ascending: true });

    if (responsesError) {
      return {
        success: false,
        error: responsesError.message,
      };
    }

    // Get citations for all responses
    const responseIds = (responses || []).map((r: any) => r.id);
    let citations: any[] = [];
    if (responseIds.length > 0) {
      const { data: citationsData } = await supabase
        .from('citations')
        .select('*')
        .in('response_id', responseIds);
      citations = citationsData || [];
    }

    // Group responses and citations by query
    const queriesWithDetails = (batchQueries || []).map((bq: any) => {
      const query = bq.llm_queries;
      if (!query) return null;

      const queryResponses = (responses || []).filter(
        (r: any) => r.query_id === query.id
      );
      const queryCitations = citations.filter((c: any) =>
        queryResponses.some((r: any) => r.id === c.response_id)
      );

      const totalCost = queryResponses.reduce(
        (sum: number, r: any) => sum + parseFloat(r.cost || 0),
        0
      );

      return {
        id: query.id,
        queryText: query.query_text,
        createdAt: query.created_at,
        responses: queryResponses.map((r: any) => ({
          id: r.id,
          provider: r.provider,
          model: r.model,
          responseText: r.response_text,
          cost: parseFloat(r.cost || 0),
          tokensInput: r.tokens_input,
          tokensOutput: r.tokens_output,
          latencyMs: r.latency_ms,
          createdAt: r.created_at,
          citations: queryCitations.filter((c: any) => c.response_id === r.id),
        })),
        totalCost,
        hasError: queryResponses.length === 0,
      };
    }).filter(Boolean);

    return {
      success: true,
      data: queriesWithDetails,
    };
  } catch (error) {
    console.error('Error fetching batch queries:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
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
