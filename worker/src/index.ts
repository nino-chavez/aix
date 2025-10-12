/**
 * AIQ Batch Worker
 *
 * PostgreSQL-based job queue worker using pg-boss
 * Processes batch query executions in the background
 */

import PgBoss from 'pg-boss';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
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

    // Register job handler for each concurrent worker
    // Note: boss.work() returns a promise that resolves when the worker is registered,
    // but the worker itself runs indefinitely polling for jobs
    for (let i = 0; i < WORKER_CONCURRENCY; i++) {
      await this.boss.work('batch-execution', async (jobs: PgBoss.Job<BatchJobData>[]) => {
        // pg-boss v10 passes jobs as an array
        for (const job of jobs) {
          await this.processBatch(job);
        }
      });
    }

    logger.info('Worker started and listening for jobs', {
      concurrency: WORKER_CONCURRENCY
    });

    // Setup graceful shutdown
    process.on('SIGTERM', () => this.shutdown());
    process.on('SIGINT', () => this.shutdown());

    // Keep the process alive by returning a promise that never resolves
    // The pg-boss workers will run indefinitely polling for jobs
    return new Promise<void>(() => {
      // This promise never resolves, keeping the process alive
      // The workers will continue running until the process is terminated
    });
  }

  private async processBatch(job: PgBoss.Job<BatchJobData>) {
    const { batchId, orgId, queries, providers, budgetLimit } = job.data;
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

      for (let i = 0; i < queries.length; i++) {
        // Check for cancellation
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

        const query = queries[i];

        try {
          // Process single query across all providers
          // NOTE: In production, this would call the actual LLM clients
          // For now, we'll simulate the processing
          logger.info('Processing query', {
            batch_id: batchId,
            query_index: i + 1,
            total_queries: queries.length,
            query: query.substring(0, 100)
          });

          // TODO: Call actual LLM processing here
          // const results = await this.processQuery(query, providers, orgId);

          // Simulate processing (remove this in production)
          await new Promise(resolve => setTimeout(resolve, 1000));

          completedQueries++;
        } catch (error) {
          logger.error('Query processing failed', error as Error, {
            batch_id: batchId,
            query_index: i + 1
          });
          failedQueries++;
        }

        // Update progress every 5 queries or on last query
        if ((i + 1) % 5 === 0 || i === queries.length - 1) {
          await supabase
            .from('batch_executions')
            .update({
              completed_queries: completedQueries,
              failed_queries: failedQueries,
              total_cost: totalCost
            })
            .eq('id', batchId);

          logger.info('Progress update', {
            batch_id: batchId,
            completed: completedQueries,
            failed: failedQueries,
            total: queries.length,
            cost: totalCost
          });
        }
      }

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
