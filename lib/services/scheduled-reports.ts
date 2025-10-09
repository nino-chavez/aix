/**
 * Scheduled Reports Service
 *
 * Auto-generate and email reports on a schedule.
 */

import { createClient } from '@/lib/supabase/server';

// ============================================================================
// Types
// ============================================================================

export type ReportFrequency = 'daily' | 'weekly' | 'monthly';
export type ReportFormat = 'pdf' | 'csv' | 'json';
export type ReportStatus = 'active' | 'paused' | 'failed';

export interface ScheduledReport {
  id: string;
  org_id: string;
  name: string;
  description?: string;
  report_type: string;
  frequency: ReportFrequency;
  schedule_config: {
    day_of_week?: number; // 0-6 for weekly
    day_of_month?: number; // 1-31 for monthly
    hour?: number; // 0-23
    timezone?: string;
  };
  format: ReportFormat;
  recipients: string[];
  filters?: Record<string, any>;
  template?: string;
  status: ReportStatus;
  last_run_at?: string;
  next_run_at?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface ReportExecution {
  id: string;
  report_id: string;
  executed_at: string;
  status: 'success' | 'failed';
  output_url?: string;
  error_message?: string;
  execution_time_ms: number;
}

// ============================================================================
// Scheduled Reports Class
// ============================================================================

export class ScheduledReportsService {
  /**
   * Create a scheduled report
   */
  async createScheduledReport(params: {
    org_id: string;
    name: string;
    description?: string;
    report_type: string;
    frequency: ReportFrequency;
    schedule_config: ScheduledReport['schedule_config'];
    format: ReportFormat;
    recipients: string[];
    filters?: Record<string, any>;
    template?: string;
    created_by: string;
  }): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
    try {
      const supabase = await createClient();

      // Calculate next run time
      const next_run_at = this.calculateNextRun(
        params.frequency,
        params.schedule_config
      );

      const { data, error } = await supabase
        .from('scheduled_reports')
        .insert({
          org_id: params.org_id,
          name: params.name,
          description: params.description,
          report_type: params.report_type,
          frequency: params.frequency,
          schedule_config: params.schedule_config,
          format: params.format,
          recipients: params.recipients,
          filters: params.filters,
          template: params.template,
          status: 'active',
          next_run_at: next_run_at.toISOString(),
          created_by: params.created_by,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating scheduled report:', error);
        return { success: false, error: error.message };
      }

      return { success: true, report: data };
    } catch (err) {
      console.error('Error creating scheduled report:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Update scheduled report
   */
  async updateScheduledReport(
    reportId: string,
    updates: Partial<Omit<ScheduledReport, 'id' | 'org_id' | 'created_at' | 'updated_at'>>
  ): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
    try {
      const supabase = await createClient();

      // Recalculate next run if frequency or schedule changed
      if (updates.frequency || updates.schedule_config) {
        const { data: current } = await supabase
          .from('scheduled_reports')
          .select('frequency, schedule_config')
          .eq('id', reportId)
          .single();

        if (current) {
          const frequency = updates.frequency || current.frequency;
          const schedule_config = updates.schedule_config || current.schedule_config;
          const next_run_at = this.calculateNextRun(frequency, schedule_config);
          (updates as any).next_run_at = next_run_at.toISOString();
        }
      }

      const { data, error } = await supabase
        .from('scheduled_reports')
        .update(updates)
        .eq('id', reportId)
        .select()
        .single();

      if (error) {
        console.error('Error updating scheduled report:', error);
        return { success: false, error: error.message };
      }

      return { success: true, report: data };
    } catch (err) {
      console.error('Error updating scheduled report:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Get scheduled reports for organization
   */
  async getScheduledReports(
    orgId: string,
    status?: ReportStatus
  ): Promise<{ success: boolean; reports?: ScheduledReport[]; error?: string }> {
    try {
      const supabase = await createClient();

      let query = supabase
        .from('scheduled_reports')
        .select('*')
        .eq('org_id', orgId)
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error getting scheduled reports:', error);
        return { success: false, error: error.message };
      }

      return { success: true, reports: data || [] };
    } catch (err) {
      console.error('Error getting scheduled reports:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Delete scheduled report
   */
  async deleteScheduledReport(
    reportId: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const supabase = await createClient();

      const { error } = await supabase
        .from('scheduled_reports')
        .delete()
        .eq('id', reportId);

      if (error) {
        console.error('Error deleting scheduled report:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      console.error('Error deleting scheduled report:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Pause/Resume scheduled report
   */
  async toggleReportStatus(
    reportId: string,
    status: 'active' | 'paused'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const supabase = await createClient();

      const { error } = await supabase
        .from('scheduled_reports')
        .update({ status })
        .eq('id', reportId);

      if (error) {
        console.error('Error toggling report status:', error);
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (err) {
      console.error('Error toggling report status:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Get report execution history
   */
  async getReportExecutions(
    reportId: string,
    limit: number = 10
  ): Promise<{ success: boolean; executions?: ReportExecution[]; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('report_executions')
        .select('*')
        .eq('report_id', reportId)
        .order('executed_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error getting report executions:', error);
        return { success: false, error: error.message };
      }

      return { success: true, executions: data || [] };
    } catch (err) {
      console.error('Error getting report executions:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Execute report immediately (manual trigger)
   */
  async executeReportNow(
    reportId: string
  ): Promise<{ success: boolean; execution?: ReportExecution; error?: string }> {
    try {
      const supabase = await createClient();

      // Get report details
      const { data: report, error: reportError } = await supabase
        .from('scheduled_reports')
        .select('*')
        .eq('id', reportId)
        .single();

      if (reportError || !report) {
        return { success: false, error: 'Report not found' };
      }

      const startTime = Date.now();

      // TODO: Generate actual report based on report_type
      // For now, just record the execution
      const execution: Omit<ReportExecution, 'id'> = {
        report_id: reportId,
        executed_at: new Date().toISOString(),
        status: 'success',
        execution_time_ms: Date.now() - startTime,
      };

      const { data, error } = await supabase
        .from('report_executions')
        .insert(execution)
        .select()
        .single();

      if (error) {
        console.error('Error recording report execution:', error);
        return { success: false, error: error.message };
      }

      // Update last_run_at
      await supabase
        .from('scheduled_reports')
        .update({ last_run_at: new Date().toISOString() })
        .eq('id', reportId);

      return { success: true, execution: data };
    } catch (err) {
      console.error('Error executing report:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Calculate next run time based on frequency and schedule config
   */
  private calculateNextRun(
    frequency: ReportFrequency,
    config: ScheduledReport['schedule_config']
  ): Date {
    const now = new Date();
    const next = new Date(now);

    const hour = config.hour || 9; // Default to 9 AM

    switch (frequency) {
      case 'daily':
        next.setHours(hour, 0, 0, 0);
        if (next <= now) {
          next.setDate(next.getDate() + 1);
        }
        break;

      case 'weekly':
        const targetDay = config.day_of_week || 1; // Default to Monday
        next.setHours(hour, 0, 0, 0);
        const daysUntilTarget = (targetDay + 7 - next.getDay()) % 7;
        next.setDate(next.getDate() + (daysUntilTarget || 7));
        break;

      case 'monthly':
        const targetDate = config.day_of_month || 1; // Default to 1st of month
        next.setHours(hour, 0, 0, 0);
        next.setDate(targetDate);
        if (next <= now) {
          next.setMonth(next.getMonth() + 1);
        }
        break;
    }

    return next;
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const scheduledReportsService = new ScheduledReportsService();
