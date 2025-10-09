/**
 * Server Actions for Query Execution
 * Handles LLM query execution, batch processing, and result storage
 */

'use server';

import { ClaudeClient } from '@/lib/api/claude-client';
import { GeminiLLMClient } from '@/lib/api/gemini-llm-client';
import { GPT4Client } from '@/lib/api/gpt4-client';
import { PerplexityClient } from '@/lib/api/perplexity-client';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { LLMBatchProcessor, type BatchQuery } from '@/lib/services/llm-batch-processor';
import { LLMDatabaseService } from '@/lib/services/llm-database-service';
import { calculateCost, PROVIDER_PRICING } from '@/lib/utils/cost-calculator';
import { getServerSupabase } from '@/lib/supabase/server-client';
import { requireAuth } from '@/lib/auth/server-auth';
import { checkBudgetBeforeQuery } from './budget-management';
import { checkAllBudgetsForAlerts } from '@/lib/services/budget-alert-trigger';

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
 */
export async function validateApiKeys(): Promise<ValidateApiKeysResponse> {
  try {
    const configured: LLMProvider[] = [];
    const missing: LLMProvider[] = [];

    // Check each provider's API key
    const checks: Record<LLMProvider, string | undefined> = {
      claude: process.env.ANTHROPIC_API_KEY,
      gemini: process.env.GOOGLE_AI_API_KEY,
      gpt4: process.env.OPENAI_API_KEY,
      perplexity: process.env.PERPLEXITY_API_KEY,
    };

    for (const [provider, apiKey] of Object.entries(checks)) {
      if (apiKey && apiKey.length > 0) {
        configured.push(provider as LLMProvider);
      } else {
        missing.push(provider as LLMProvider);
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

    // Initialize clients for requested providers
    const clients = new Map();

    for (const provider of request.providers) {
      let client;

      switch (provider) {
        case 'claude':
          if (!process.env.ANTHROPIC_API_KEY) {
            throw new Error('Claude API key not configured');
          }
          client = new ClaudeClient(process.env.ANTHROPIC_API_KEY);
          break;

        case 'gemini':
          if (!process.env.GOOGLE_AI_API_KEY) {
            throw new Error('Gemini API key not configured');
          }
          client = new GeminiLLMClient(process.env.GOOGLE_AI_API_KEY);
          break;

        case 'gpt4':
          if (!process.env.OPENAI_API_KEY) {
            throw new Error('GPT-4 API key not configured');
          }
          client = new GPT4Client(process.env.OPENAI_API_KEY);
          break;

        case 'perplexity':
          if (!process.env.PERPLEXITY_API_KEY) {
            throw new Error('Perplexity API key not configured');
          }
          client = new PerplexityClient(process.env.PERPLEXITY_API_KEY);
          break;

        default:
          throw new Error(`Unknown provider: ${provider}`);
      }

      clients.set(provider, client);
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
    const { queryId } = await dbService.saveBatchResult(result);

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

    // Initialize database service
    const dbService = new LLMDatabaseService(supabaseUrl, serviceRoleKey);

    // Create batch execution record
    const batchId = await dbService.createBatchExecution({
      name: request.batchName,
      description: request.batchDescription,
      totalQueries: request.queries.length,
      completedQueries: 0,
      failedQueries: 0,
      totalCost: 0,
      status: 'running',
      startedAt: new Date(),
    });

    // Initialize clients
    const clients = new Map();

    for (const provider of request.providers) {
      let client;

      switch (provider) {
        case 'claude':
          if (!process.env.ANTHROPIC_API_KEY) continue;
          client = new ClaudeClient(process.env.ANTHROPIC_API_KEY);
          break;

        case 'gemini':
          if (!process.env.GOOGLE_AI_API_KEY) continue;
          client = new GeminiLLMClient(process.env.GOOGLE_AI_API_KEY);
          break;

        case 'gpt4':
          if (!process.env.OPENAI_API_KEY) continue;
          client = new GPT4Client(process.env.OPENAI_API_KEY);
          break;

        case 'perplexity':
          if (!process.env.PERPLEXITY_API_KEY) continue;
          client = new PerplexityClient(process.env.PERPLEXITY_API_KEY);
          break;
      }

      if (client) {
        clients.set(provider, client);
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
