/**
 * Cron Endpoint for Executing Schedules
 * This endpoint should be called by a cron job (Vercel Cron, Railway, etc.)
 * to check for and execute due schedules
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getBoss } from '@/lib/queue/pg-boss-client';
import { LLMDatabaseService } from '@/lib/services/llm-database-service';
import { calculateCost } from '@/lib/utils/cost-calculator';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Verify cron secret to prevent unauthorized access
const CRON_SECRET = process.env.CRON_SECRET;

/**
 * Calculate next run time based on schedule configuration
 */
function calculateNextRun(
  frequency: string,
  timeOfDay: string,
  _timezone: string,
  dayOfWeek?: number | null,
  dayOfMonth?: number | null
): Date {
  const now = new Date();
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  
  const nextRun = new Date(now);
  nextRun.setHours(hours, minutes, 0, 0);

  switch (frequency) {
    case 'daily':
      if (nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + 1);
      }
      break;
    case 'weekly':
      if (dayOfWeek !== null && dayOfWeek !== undefined) {
        const currentDay = nextRun.getDay();
        const daysUntilNext = (dayOfWeek - currentDay + 7) % 7;
        if (daysUntilNext === 0 && nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 7);
        } else {
          nextRun.setDate(nextRun.getDate() + daysUntilNext);
        }
      } else {
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 7);
        }
      }
      break;
    case 'monthly':
      if (dayOfMonth !== null && dayOfMonth !== undefined) {
        nextRun.setDate(dayOfMonth);
        if (nextRun <= now) {
          nextRun.setMonth(nextRun.getMonth() + 1);
        }
      } else {
        if (nextRun <= now) {
          nextRun.setMonth(nextRun.getMonth() + 1);
        }
      }
      break;
    default:
      // For custom/cron, just add 1 day as fallback
      if (nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + 1);
      }
  }

  return nextRun;
}

export async function GET(request: NextRequest) {
  try {
    // Verify cron secret (optional - can be disabled for testing)
    if (CRON_SECRET) {
      const authHeader = request.headers.get('authorization');
      if (authHeader !== `Bearer ${CRON_SECRET}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const databaseUrl = process.env.DATABASE_URL;

    if (!supabaseUrl || !serviceRoleKey || !databaseUrl) {
      return NextResponse.json(
        { error: 'Required environment variables missing' },
        { status: 500 }
      );
    }

    // Use service role client for cron execution
    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const now = new Date();

    // Find all active schedules that are due
    const { data: dueSchedules, error } = await supabase
      .from('query_schedules')
      .select('*')
      .eq('is_active', true)
      .lte('next_run', now.toISOString());

    if (error) {
      console.error('Error fetching due schedules:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!dueSchedules || dueSchedules.length === 0) {
      return NextResponse.json({
        message: 'No schedules due for execution',
        executed: 0,
      });
    }

    console.log(`Found ${dueSchedules.length} schedule(s) due for execution`);

    // Initialize database service and pg-boss
    const dbService = new LLMDatabaseService(supabaseUrl, serviceRoleKey);
    const boss = await getBoss();

    // Estimate cost per query (rough estimate)
    const estimatedCostPerQuery = calculateCost({
      provider: 'claude',
      tokensInput: 1000,
      tokensOutput: 500,
    }).cost;

    // Execute each due schedule
    const executionResults = await Promise.allSettled(
      dueSchedules.map(async (schedule) => {
        // Get queries to execute
        let queries: string[] = [];

        if (schedule.query_set_id) {
          // Get queries from query set
          const { data: querySet, error: querySetError } = await supabase
            .from('query_sets')
            .select('queries')
            .eq('id', schedule.query_set_id)
            .single();

          if (querySetError || !querySet) {
            throw new Error(`Failed to fetch query set: ${querySetError?.message || 'Not found'}`);
          }

          if (querySet.queries && Array.isArray(querySet.queries)) {
            queries = querySet.queries as string[];
          }
        } else if (schedule.query_ids && schedule.query_ids.length > 0) {
          // Get queries from query IDs (fetch query text from llm_queries table)
          const { data: queryRows, error: queriesError } = await supabase
            .from('llm_queries')
            .select('query_text')
            .in('id', schedule.query_ids);

          if (queriesError) {
            throw new Error(`Failed to fetch queries: ${queriesError.message}`);
          }

          queries = (queryRows || []).map((row) => row.query_text).filter(Boolean);
        } else {
          throw new Error('No queries specified for schedule');
        }

        if (queries.length === 0) {
          throw new Error('No valid queries found for schedule');
        }

        // Create execution record
        const { data: execution, error: execError } = await supabase
          .from('schedule_executions')
          .insert({
            schedule_id: schedule.id,
            status: 'running',
            started_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (execError) {
          throw new Error(`Failed to create execution record: ${execError.message}`);
        }

        try {
          // Create batch execution record
          const batchId = await dbService.createBatchExecution({
            name: `Scheduled: ${schedule.name}`,
            description: `Automated execution from schedule: ${schedule.name}`,
            orgId: schedule.org_id,
            totalQueries: queries.length,
            completedQueries: 0,
            failedQueries: 0,
            totalCost: 0,
            status: 'pending',
            startedAt: new Date(),
          });

          // Calculate estimated cost
          const estimatedTotalCost = estimatedCostPerQuery * queries.length * schedule.providers.length;

          // Enqueue batch job to worker
          await boss.send('batch-execution', {
            batchId,
            orgId: schedule.org_id,
            queries: queries.map((q) => ({ text: q })),
            providers: schedule.providers,
            budgetLimit: estimatedTotalCost * 2, // Allow 2x estimated cost as safety margin
          });

          // Update execution record with batch ID
          await supabase
            .from('schedule_executions')
            .update({
              batch_execution_id: batchId,
            })
            .eq('id', execution.id);

          // Calculate next run time
          const nextRun = calculateNextRun(
            schedule.frequency,
            schedule.time_of_day,
            schedule.timezone || 'UTC',
            schedule.day_of_week,
            schedule.day_of_month
          );

          // Update schedule with last_run and next_run
          await supabase
            .from('query_schedules')
            .update({
              last_run: new Date().toISOString(),
              next_run: nextRun.toISOString(),
            })
            .eq('id', schedule.id);

          console.log(`Schedule ${schedule.id} executed successfully`, {
            schedule_id: schedule.id,
            batch_id: batchId,
            query_count: queries.length,
            next_run: nextRun.toISOString(),
          });

          return {
            scheduleId: schedule.id,
            executionId: execution.id,
            batchId,
            queriesExecuted: queries.length,
          };
        } catch (error) {
          // Update execution record with error
          await supabase
            .from('schedule_executions')
            .update({
              status: 'failed',
              completed_at: new Date().toISOString(),
              error: error instanceof Error ? error.message : 'Unknown error',
            })
            .eq('id', execution.id);

          throw error;
        }
      })
    );

    const successful = executionResults.filter((r) => r.status === 'fulfilled').length;
    const failed = executionResults.filter((r) => r.status === 'rejected').length;

    const successfulDetails = executionResults
      .filter((r) => r.status === 'fulfilled')
      .map((r) => (r.status === 'fulfilled' ? r.value : null))
      .filter(Boolean);

    const failedDetails = executionResults
      .filter((r) => r.status === 'rejected')
      .map((r) => (r.status === 'rejected' ? r.reason : null))
      .filter(Boolean);

    return NextResponse.json({
      message: `Executed ${successful} schedule(s), ${failed} failed`,
      executed: successful,
      failed,
      total: dueSchedules.length,
      successful: successfulDetails,
      errors: failedDetails.map((e) => (e instanceof Error ? e.message : String(e))),
    });
  } catch (error) {
    console.error('Cron schedule execution error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

// Also support POST for compatibility
export async function POST(request: NextRequest) {
  return GET(request);
}

