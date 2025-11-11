/**
 * AIQ Batch Worker
 *
 * PostgreSQL-based job queue worker using pg-boss
 * Processes batch query executions in the background
 */

import PgBoss from 'pg-boss';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import pLimit from 'p-limit';
import {
  createMultiProviderClients,
  LLMBatchProcessor,
  LLMDatabaseService,
  type LLMProvider,
  type BaseLLMClient
} from '@aiq/llm-clients';
import type { BatchJobData, BatchProgress } from './types.js';

// Load environment variables
dotenv.config();

// Configuration
const DATABASE_URL = process.env.DATABASE_URL;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const WORKER_CONCURRENCY = parseInt(process.env.WORKER_CONCURRENCY || '3');
const WORKER_ID = `worker-${process.pid}-${Date.now()}`;

// Validate environment
if (!DATABASE_URL) {
  throw new Error('DATABASE_URL is required');
}

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
}

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Logger
const logger = {
  info: (message: string, context?: Record<string, any>) => {
    console.log(JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      worker_id: WORKER_ID,
      message,
      ...context
    }));
  },
  error: (message: string, error?: Error | string, context?: Record<string, any>) => {
    console.error(JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      worker_id: WORKER_ID,
      message,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : error,
      ...context
    }));
  }
};

/**
 * Main worker class
 */
class BatchWorker {
  private boss: PgBoss;
  private isShuttingDown = false;

  constructor() {
    this.boss = new PgBoss({
      connectionString: DATABASE_URL,
      schema: 'pgboss',
      max: 10,
    });
  }

  async start() {
    logger.info('Starting batch worker...');

    // Initialize pg-boss
    await this.boss.start();
    logger.info('pg-boss started successfully');

    // Register a single job handler
    // pg-boss will poll for jobs and process them according to its configuration
    await this.boss.work(
      'batch-execution',
      async (jobs: PgBoss.Job<BatchJobData>[]) => {
        // pg-boss v10 passes jobs as an array (batch of 1 by default)
        for (const job of jobs) {
          await this.processBatch(job);
        }
      }
    );

    logger.info('Worker started and listening for jobs', {
      concurrency: WORKER_CONCURRENCY
    });

    // Setup graceful shutdown
    process.on('SIGTERM', () => this.shutdown());
    process.on('SIGINT', () => this.shutdown());

    // Setup error handling
    this.boss.on('error', (error) => {
      logger.error('pg-boss error', error);
    });

    // pg-boss internal polling timers will keep the process alive
  }

  private async processBatch(job: PgBoss.Job<BatchJobData>) {
    const { batchId, orgId, queries, providers, budgetLimit, persona, webSearchConfig } = job.data;
    const startTime = Date.now();

    logger.info('Processing batch job', {
      job_id: job.id,
      batch_id: batchId,
      org_id: orgId,
      query_count: queries.length,
      providers: providers.join(',')
    });

    try {
      // Update batch status to processing
      await supabase
        .from('batch_executions')
        .update({
          status: 'processing',
          started_at: new Date().toISOString()
        })
        .eq('id', batchId);

      // Process queries
      let completedQueries = 0;
      let failedQueries = 0;
      let totalCost = 0;

      // Initialize LLM clients once for the batch
      logger.info('Initializing LLM clients', {
        batch_id: batchId,
        providers: providers.join(',')
      });

      const clients = await createMultiProviderClients(providers as LLMProvider[]);
      
      if (clients.size === 0) {
        throw new Error('No LLM clients could be initialized. Check API keys.');
      }

      logger.info('LLM clients initialized', {
        batch_id: batchId,
        client_count: clients.size
      });

      // Initialize database service
      const dbService = new LLMDatabaseService(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

      // Create batch processor
      const batchProcessor = new LLMBatchProcessor(clients, {
        providers: providers as LLMProvider[],
        extractCitations: true,
        persona: persona || 'default',
        webSearchConfig: webSearchConfig
      });

      // Parallel processing with concurrency control
      const limit = pLimit(WORKER_CONCURRENCY);
      let processedCount = 0;
      let lastProgressUpdate = Date.now();

      logger.info('Starting parallel query processing', {
        batch_id: batchId,
        total_queries: queries.length,
        concurrency: WORKER_CONCURRENCY
      });

      // Process all queries in parallel with concurrency limit
      const processPromises = queries.map((query, i) =>
        limit(async () => {
          // Check for cancellation before processing each query
          const { data: batchStatus } = await supabase
            .from('batch_executions')
            .select('status')
            .eq('id', batchId)
            .single();

          if (batchStatus?.status === 'cancelled') {
            logger.info('Batch cancelled by user', { batch_id: batchId });
            throw new Error('Batch cancelled by user');
          }

          // Check budget limit
          if (budgetLimit && totalCost >= budgetLimit) {
            logger.info('Budget limit exceeded', {
              batch_id: batchId,
              total_cost: totalCost,
              budget_limit: budgetLimit
            });
            throw new Error(`Budget limit exceeded: $${totalCost.toFixed(4)} >= $${budgetLimit}`);
          }

          try {
            logger.info('Processing query', {
              batch_id: batchId,
              query_index: i + 1,
              total_queries: queries.length,
              query: query.substring(0, 100)
            });

            // Process query across all providers using batch processor
            const batchQueries = [{
              id: `${batchId}-query-${i}`,
              text: query,
              metadata: { batchId, queryIndex: i }
            }];

            const results = await batchProcessor.processBatch(batchQueries);
            const result = results[0];

            // Save result to database using the batch result method
            const { queryId, responseIds } = await dbService.saveBatchResult(result, orgId, batchId);

            totalCost += result.totalCost;

            logger.info('Saved query execution', {
              batch_id: batchId,
              query_id: queryId,
              total_cost: result.totalCost,
              response_count: responseIds.size,
              providers: result.responses.size
            });

            completedQueries++;
          } catch (error) {
            logger.error('Query processing failed', error as Error, {
              batch_id: batchId,
              query_index: i + 1
            });
            failedQueries++;
          }

          // Update progress every 5 queries or every 10 seconds
          processedCount++;
          const timeSinceLastUpdate = Date.now() - lastProgressUpdate;

          if (processedCount % 5 === 0 || timeSinceLastUpdate > 10000 || processedCount === queries.length) {
            await supabase
              .from('batch_executions')
              .update({
                completed_queries: completedQueries,
                failed_queries: failedQueries,
                total_cost: totalCost
              })
              .eq('id', batchId);

            lastProgressUpdate = Date.now();

            logger.info('Progress update', {
              batch_id: batchId,
              completed: completedQueries,
              failed: failedQueries,
              total: queries.length,
              cost: totalCost,
              percent: Math.round((processedCount / queries.length) * 100)
            });
          }
        })
      );

      // Wait for all queries to complete
      await Promise.all(processPromises);

      // Mark batch as completed
      await supabase
        .from('batch_executions')
        .update({
          status: 'completed',
          completed_queries: completedQueries,
          failed_queries: failedQueries,
          total_cost: totalCost,
          completed_at: new Date().toISOString()
        })
        .eq('id', batchId);

      const duration = Date.now() - startTime;
      logger.info('Batch completed successfully', {
        batch_id: batchId,
        completed_queries: completedQueries,
        failed_queries: failedQueries,
        total_cost: totalCost,
        duration_ms: duration
      });

    } catch (error) {
      logger.error('Batch processing failed', error as Error, {
        batch_id: batchId,
        job_id: job.id
      });

      // Mark batch as failed
      await supabase
        .from('batch_executions')
        .update({
          status: 'failed',
          error_message: error instanceof Error ? error.message : 'Unknown error',
          completed_at: new Date().toISOString()
        })
        .eq('id', batchId);

      throw error;
    }
  }

  private async shutdown() {
    if (this.isShuttingDown) return;

    this.isShuttingDown = true;
    logger.info('Shutting down gracefully...');

    try {
      await this.boss.stop();
      logger.info('Worker shut down successfully');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown', error as Error);
      process.exit(1);
    }
  }
}

// Start the worker
const worker = new BatchWorker();

worker.start().catch((error) => {
  console.error('Failed to start worker');
  console.error('Error details:', error);
  if (error instanceof Error) {
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
  }
  logger.error('Failed to start worker', error);
  process.exit(1);
});
