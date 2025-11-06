/**
 * Server Actions for Query Scheduling
 * Handles creating, updating, and managing scheduled query executions
 */

'use server';

import { getServerSupabase } from '@/lib/supabase/server-client';
import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { executeBatch } from './queries';

export interface Schedule {
  id: string;
  orgId: string;
  name: string;
  description: string | null;
  querySetId: string | null;
  queryIds: string[];
  providers: LLMProvider[];
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  cronExpression: string | null;
  dayOfWeek: number | null;
  dayOfMonth: number | null;
  timeOfDay: string;
  timezone: string;
  isActive: boolean;
  nextRun: string | null;
  lastRun: string | null;
  notifyOnComplete: boolean;
  notifyRecipients: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
}

export interface ScheduleExecution {
  id: string;
  scheduleId: string;
  batchExecutionId: string | null;
  startedAt: string;
  completedAt: string | null;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
  queriesExecuted: number;
  queriesSucceeded: number;
  queriesFailed: number;
  totalCost: number;
  totalCitations: number;
  error: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface CreateScheduleRequest {
  name: string;
  description?: string;
  querySetId?: string;
  queryIds?: string[];
  providers: LLMProvider[];
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  cronExpression?: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
  timeOfDay: string;
  timezone?: string;
  notifyOnComplete?: boolean;
  notifyRecipients?: string[];
}

export interface UpdateScheduleRequest {
  id: string;
  name?: string;
  description?: string;
  providers?: LLMProvider[];
  frequency?: 'daily' | 'weekly' | 'monthly' | 'custom';
  cronExpression?: string;
  dayOfWeek?: number;
  dayOfMonth?: number;
  timeOfDay?: string;
  timezone?: string;
  isActive?: boolean;
  notifyOnComplete?: boolean;
  notifyRecipients?: string[];
}

/**
 * Calculate next run time based on schedule configuration
 */
function calculateNextRun(
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom',
  timeOfDay: string,
  timezone: string,
  dayOfWeek?: number | null,
  dayOfMonth?: number | null,
  cronExpression?: string | null
): Date {
  const now = new Date();
  const [hours, minutes] = timeOfDay.split(':').map(Number);
  
  // For MVP, we'll use simple calculations
  // In production, you'd want to use a proper cron parser and timezone library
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
    case 'custom':
      // For custom, we'd parse cron expression
      // For MVP, just add 1 day
      if (nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + 1);
      }
      break;
  }

  return nextRun;
}

/**
 * Get all schedules for the current organization
 */
export async function getSchedules(): Promise<{
  success: boolean;
  data?: Schedule[];
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    const { data, error } = await supabase
      .from('query_schedules')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const schedules: Schedule[] = (data || []).map((row) => ({
      id: row.id,
      orgId: row.org_id,
      name: row.name,
      description: row.description,
      querySetId: row.query_set_id,
      queryIds: row.query_ids || [],
      providers: row.providers as LLMProvider[],
      frequency: row.frequency,
      cronExpression: row.cron_expression,
      dayOfWeek: row.day_of_week,
      dayOfMonth: row.day_of_month,
      timeOfDay: row.time_of_day,
      timezone: row.timezone,
      isActive: row.is_active,
      nextRun: row.next_run,
      lastRun: row.last_run,
      notifyOnComplete: row.notify_on_complete,
      notifyRecipients: row.notify_recipients || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by,
    }));

    return {
      success: true,
      data: schedules,
    };
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get a single schedule by ID
 */
export async function getSchedule(scheduleId: string): Promise<{
  success: boolean;
  data?: Schedule;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    const { data, error } = await supabase
      .from('query_schedules')
      .select('*')
      .eq('id', scheduleId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (!data) {
      return {
        success: false,
        error: 'Schedule not found',
      };
    }

    const schedule: Schedule = {
      id: data.id,
      orgId: data.org_id,
      name: data.name,
      description: data.description,
      querySetId: data.query_set_id,
      queryIds: data.query_ids || [],
      providers: data.providers as LLMProvider[],
      frequency: data.frequency,
      cronExpression: data.cron_expression,
      dayOfWeek: data.day_of_week,
      dayOfMonth: data.day_of_month,
      timeOfDay: data.time_of_day,
      timezone: data.timezone,
      isActive: data.is_active,
      nextRun: data.next_run,
      lastRun: data.last_run,
      notifyOnComplete: data.notify_on_complete,
      notifyRecipients: data.notify_recipients || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      createdBy: data.created_by,
    };

    return {
      success: true,
      data: schedule,
    };
  } catch (error) {
    console.error('Error fetching schedule:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Create a new schedule
 */
export async function createSchedule(
  request: CreateScheduleRequest
): Promise<{
  success: boolean;
  data?: Schedule;
  error?: string;
}> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    // Calculate next run time
    const nextRun = calculateNextRun(
      request.frequency,
      request.timeOfDay,
      request.timezone || 'UTC',
      request.dayOfWeek,
      request.dayOfMonth,
      request.cronExpression
    );

    const { data, error } = await supabase
      .from('query_schedules')
      .insert({
        org_id: orgId,
        name: request.name,
        description: request.description || null,
        query_set_id: request.querySetId || null,
        query_ids: request.queryIds || [],
        providers: request.providers,
        frequency: request.frequency,
        cron_expression: request.cronExpression || null,
        day_of_week: request.dayOfWeek || null,
        day_of_month: request.dayOfMonth || null,
        time_of_day: request.timeOfDay,
        timezone: request.timezone || 'UTC',
        is_active: true,
        next_run: nextRun.toISOString(),
        notify_on_complete: request.notifyOnComplete || false,
        notify_recipients: request.notifyRecipients || [],
        created_by: user.id,
      })
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const schedule: Schedule = {
      id: data.id,
      orgId: data.org_id,
      name: data.name,
      description: data.description,
      querySetId: data.query_set_id,
      queryIds: data.query_ids || [],
      providers: data.providers as LLMProvider[],
      frequency: data.frequency,
      cronExpression: data.cron_expression,
      dayOfWeek: data.day_of_week,
      dayOfMonth: data.day_of_month,
      timeOfDay: data.time_of_day,
      timezone: data.timezone,
      isActive: data.is_active,
      nextRun: data.next_run,
      lastRun: data.last_run,
      notifyOnComplete: data.notify_on_complete,
      notifyRecipients: data.notify_recipients || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      createdBy: data.created_by,
    };

    return {
      success: true,
      data: schedule,
    };
  } catch (error) {
    console.error('Error creating schedule:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Update an existing schedule
 */
export async function updateSchedule(
  request: UpdateScheduleRequest
): Promise<{
  success: boolean;
  data?: Schedule;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    // Verify schedule belongs to org
    const { data: existing } = await supabase
      .from('query_schedules')
      .select('frequency, time_of_day, timezone, day_of_week, day_of_month, cron_expression')
      .eq('id', request.id)
      .eq('org_id', orgId)
      .single();

    if (!existing) {
      return {
        success: false,
        error: 'Schedule not found',
      };
    }

    // Calculate next run if schedule is being activated or schedule details changed
    const frequency = request.frequency || existing.frequency;
    const timeOfDay = request.timeOfDay || existing.time_of_day;
    const timezone = request.timezone || existing.timezone;
    const dayOfWeek = request.dayOfWeek !== undefined ? request.dayOfWeek : existing.day_of_week;
    const dayOfMonth = request.dayOfMonth !== undefined ? request.dayOfMonth : existing.day_of_month;
    const cronExpression = request.cronExpression !== undefined ? request.cronExpression : existing.cron_expression;

    const updateData: Record<string, unknown> = {};
    if (request.name !== undefined) updateData.name = request.name;
    if (request.description !== undefined) updateData.description = request.description;
    if (request.providers !== undefined) updateData.providers = request.providers;
    if (request.frequency !== undefined) updateData.frequency = request.frequency;
    if (request.cronExpression !== undefined) updateData.cron_expression = request.cronExpression;
    if (request.dayOfWeek !== undefined) updateData.day_of_week = request.dayOfWeek;
    if (request.dayOfMonth !== undefined) updateData.day_of_month = request.dayOfMonth;
    if (request.timeOfDay !== undefined) updateData.time_of_day = request.timeOfDay;
    if (request.timezone !== undefined) updateData.timezone = request.timezone;
    if (request.isActive !== undefined) updateData.is_active = request.isActive;
    if (request.notifyOnComplete !== undefined) updateData.notify_on_complete = request.notifyOnComplete;
    if (request.notifyRecipients !== undefined) updateData.notify_recipients = request.notifyRecipients;

    // Recalculate next run if schedule is active and details changed
    if (request.isActive !== false && (request.frequency || request.timeOfDay || request.dayOfWeek !== undefined || request.dayOfMonth !== undefined)) {
      updateData.next_run = calculateNextRun(
        frequency,
        timeOfDay,
        timezone,
        dayOfWeek,
        dayOfMonth,
        cronExpression
      ).toISOString();
    }

    const { data, error } = await supabase
      .from('query_schedules')
      .update(updateData)
      .eq('id', request.id)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const schedule: Schedule = {
      id: data.id,
      orgId: data.org_id,
      name: data.name,
      description: data.description,
      querySetId: data.query_set_id,
      queryIds: data.query_ids || [],
      providers: data.providers as LLMProvider[],
      frequency: data.frequency,
      cronExpression: data.cron_expression,
      dayOfWeek: data.day_of_week,
      dayOfMonth: data.day_of_month,
      timeOfDay: data.time_of_day,
      timezone: data.timezone,
      isActive: data.is_active,
      nextRun: data.next_run,
      lastRun: data.last_run,
      notifyOnComplete: data.notify_on_complete,
      notifyRecipients: data.notify_recipients || [],
      createdAt: data.created_at,
      updatedAt: data.updated_at,
      createdBy: data.created_by,
    };

    return {
      success: true,
      data: schedule,
    };
  } catch (error) {
    console.error('Error updating schedule:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete a schedule
 */
export async function deleteSchedule(scheduleId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    const { error } = await supabase
      .from('query_schedules')
      .delete()
      .eq('id', scheduleId)
      .eq('org_id', orgId);

    if (error) {
      throw new Error(error.message);
    }

    return {
      success: true,
    };
  } catch (error) {
    console.error('Error deleting schedule:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get execution history for a schedule
 */
export async function getScheduleExecutions(scheduleId: string): Promise<{
  success: boolean;
  data?: ScheduleExecution[];
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    // Verify schedule belongs to org
    const { data: schedule } = await supabase
      .from('query_schedules')
      .select('id')
      .eq('id', scheduleId)
      .eq('org_id', orgId)
      .single();

    if (!schedule) {
      return {
        success: false,
        error: 'Schedule not found',
      };
    }

    const { data, error } = await supabase
      .from('schedule_executions')
      .select('*')
      .eq('schedule_id', scheduleId)
      .order('started_at', { ascending: false })
      .limit(50);

    if (error) {
      throw new Error(error.message);
    }

    const executions: ScheduleExecution[] = (data || []).map((row) => ({
      id: row.id,
      scheduleId: row.schedule_id,
      batchExecutionId: row.batch_execution_id,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      status: row.status,
      queriesExecuted: row.queries_executed,
      queriesSucceeded: row.queries_succeeded,
      queriesFailed: row.queries_failed,
      totalCost: parseFloat(row.total_cost || 0),
      totalCitations: row.total_citations,
      error: row.error,
      metadata: row.metadata || {},
      createdAt: row.created_at,
    }));

    return {
      success: true,
      data: executions,
    };
  } catch (error) {
    console.error('Error fetching schedule executions:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Execute a schedule (called by cron job or manual trigger)
 */
export async function executeSchedule(scheduleId: string): Promise<{
  success: boolean;
  data?: { executionId: string; batchId?: string };
  error?: string;
}> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const supabase = getServerSupabase();

    // Get schedule
    const scheduleResult = await getSchedule(scheduleId);
    if (!scheduleResult.success || !scheduleResult.data) {
      return {
        success: false,
        error: scheduleResult.error || 'Schedule not found',
      };
    }

    const schedule = scheduleResult.data;

    if (!schedule.isActive) {
      return {
        success: false,
        error: 'Schedule is not active',
      };
    }

    // Create execution record
    const { data: execution, error: execError } = await supabase
      .from('schedule_executions')
      .insert({
        schedule_id: scheduleId,
        status: 'running',
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (execError) {
      throw new Error(execError.message);
    }

    try {
      // Get queries to execute
      let queries: string[] = [];

      if (schedule.querySetId) {
        // Get queries from query set
        const { data: querySet } = await supabase
          .from('query_sets')
          .select('queries')
          .eq('id', schedule.querySetId)
          .single();

        if (querySet?.queries) {
          queries = querySet.queries as string[];
        }
      } else if (schedule.queryIds && schedule.queryIds.length > 0) {
        queries = schedule.queryIds;
      } else {
        throw new Error('No queries specified for schedule');
      }

      // Execute batch
      const batchResult = await executeBatch({
        queries: queries.map((q) => ({ text: q })),
        providers: schedule.providers,
        name: `Scheduled: ${schedule.name}`,
      });

      if (!batchResult.success || !batchResult.data) {
        throw new Error(batchResult.error || 'Batch execution failed');
      }

      // Update execution record
      await supabase
        .from('schedule_executions')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          batch_execution_id: batchResult.data.batchId,
          queries_executed: queries.length,
          queries_succeeded: queries.length, // Simplified - would need to check actual results
          queries_failed: 0,
        })
        .eq('id', execution.id);

      // Update schedule last_run and next_run
      const nextRun = calculateNextRun(
        schedule.frequency,
        schedule.timeOfDay,
        schedule.timezone,
        schedule.dayOfWeek,
        schedule.dayOfMonth,
        schedule.cronExpression
      );

      await supabase
        .from('query_schedules')
        .update({
          last_run: new Date().toISOString(),
          next_run: nextRun.toISOString(),
        })
        .eq('id', scheduleId);

      return {
        success: true,
        data: {
          executionId: execution.id,
          batchId: batchResult.data.batchId,
        },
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
  } catch (error) {
    console.error('Error executing schedule:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

