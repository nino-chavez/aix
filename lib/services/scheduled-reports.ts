/**
 * Scheduled Reports Service
 *
 * Auto-generate and email reports on a schedule.
 * Aligned with migration 20251030000000_create_scheduled_reports.sql
 */

import { createClient } from '@/lib/supabase/server';
import type {
  ReportFrequency,
  ReportTemplateType,
  ReportDateRangeType,
  ReportFormat,
  ReportExecutionStatus,
  ScheduledReport as DBScheduledReport,
  ReportExecution as DBReportExecution,
} from '@/lib/types/scheduled-reports';

// Re-export types from the schema
export type {
  ReportFrequency,
  ReportTemplateType,
  ReportDateRangeType,
  ReportFormat,
  ReportExecutionStatus,
}

// Simplified types for service layer
export type ReportStatus = 'active' | 'paused';

export interface ScheduledReport extends Omit<DBScheduledReport, 'is_active'> {
  status: ReportStatus;
}

export type ReportExecution = DBReportExecution;

// ============================================================================
// Scheduled Reports Class
// ============================================================================

export class ScheduledReportsService {
  /**
   * Create a scheduled report
   */
  async createScheduledReport(params: {
    org_id: string;
    created_by: string;
    name: string;
    description?: string;
    template_id?: string;
    template_type: ReportTemplateType;
    date_range_type: ReportDateRangeType;
    frequency: ReportFrequency;
    day_of_week?: number;
    day_of_month?: number;
    time_of_day?: string;
    timezone?: string;
    format: ReportFormat;
    recipients: string[];
    cc_recipients?: string[];
    include_csv?: boolean;
    config?: Record<string, unknown>;
  }): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('scheduled_reports')
        .insert({
          org_id: params.org_id,
          created_by: params.created_by,
          name: params.name,
          description: params.description || null,
          template_id: params.template_id || null,
          template_type: params.template_type,
          date_range_type: params.date_range_type,
          frequency: params.frequency,
          day_of_week: params.day_of_week || null,
          day_of_month: params.day_of_month || null,
          time_of_day: params.time_of_day || '09:00:00',
          timezone: params.timezone || 'UTC',
          format: params.format,
          recipients: params.recipients,
          cc_recipients: params.cc_recipients || [],
          include_csv: params.include_csv || false,
          config: params.config || {},
          is_active: true,
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating scheduled report:', error);
        return { success: false, error: error.message };
      }

      // Map is_active to status for the response
      const report = { ...data, status: data.is_active ? 'active' as const : 'paused' as const };
      return { success: true, report };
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
    updates: Partial<Omit<DBScheduledReport, 'id' | 'org_id' | 'created_at' | 'updated_at' | 'created_by'>>
  ): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
    try {
      const supabase = await createClient();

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

      // Map is_active to status for the response
      const report = { ...data, status: data.is_active ? 'active' as const : 'paused' as const };
      return { success: true, report };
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
        const isActive = status === 'active';
        query = query.eq('is_active', isActive);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error getting scheduled reports:', error);
        return { success: false, error: error.message };
      }

      // Map is_active to status for each report
      const reports = (data || []).map(report => ({
        ...report,
        status: report.is_active ? 'active' as const : 'paused' as const
      }));

      return { success: true, reports };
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

      const isActive = status === 'active';

      const { error } = await supabase
        .from('scheduled_reports')
        .update({ is_active: isActive })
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
    reportId: string,
    sendEmail: boolean = true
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
      let executionStatus: ReportExecutionStatus = 'generating';
      let errorMessage: string | null = null;
      let htmlContent: string | null = null;
      let reportData: Record<string, unknown> | null = null;
      let recipientsSent: string[] = [];
      let recipientsFailed: string[] = [];
      let deliveryTimeMs: number | null = null;

      try {
        // Import and use ReportGenerator
        const { ReportGenerator } = await import('./report-generator');
        const generator = new ReportGenerator(report.org_id);

        const result = await generator.generateReport(
          report.template_type,
          report.date_range_type
        );

        htmlContent = result.html ?? null;
        reportData = result.data as unknown as Record<string, unknown>;
        executionStatus = 'success';

        // Send email if requested and generation was successful
        if (sendEmail && htmlContent && report.recipients.length > 0) {
          executionStatus = 'sending';
          const deliveryStart = Date.now();

          try {
            const { emailService } = await import('./email-service');
            const dateRangeLabel = (reportData?.date_range as { label?: string })?.label || 'Report';

            const emailResult = await emailService.sendReport({
              to: report.recipients,
              cc: report.cc_recipients?.length > 0 ? report.cc_recipients : undefined,
              subject: emailService.generateSubject(report.name, dateRangeLabel as string),
              html_content: htmlContent,
            });

            deliveryTimeMs = Date.now() - deliveryStart;
            recipientsSent = emailResult.sent_to;
            recipientsFailed = emailResult.failed_to;

            // Update status based on delivery result
            if (emailResult.success) {
              executionStatus = 'success';
            } else {
              executionStatus = recipientsSent.length > 0 ? 'partial' : 'failed';
              errorMessage = emailResult.error || 'Email delivery failed';
            }
          } catch (emailError) {
            console.error('Error sending email:', emailError);
            executionStatus = 'partial';
            errorMessage = emailError instanceof Error ? emailError.message : 'Email sending error';
            deliveryTimeMs = Date.now() - deliveryStart;
            recipientsFailed = report.recipients;
          }
        }
      } catch (genError) {
        console.error('Error generating report:', genError);
        executionStatus = 'failed';
        errorMessage = genError instanceof Error ? genError.message : 'Unknown generation error';
      }

      const generationTimeMs = Date.now() - startTime - (deliveryTimeMs || 0);
      const totalTimeMs = Date.now() - startTime;

      // Record execution
      const { data, error } = await supabase
        .from('report_executions')
        .insert({
          report_id: reportId,
          executed_at: new Date().toISOString(),
          status: executionStatus,
          report_data: reportData,
          html_content: htmlContent,
          error_message: errorMessage,
          recipients_sent: recipientsSent,
          recipients_failed: recipientsFailed,
          generation_time_ms: generationTimeMs,
          delivery_time_ms: deliveryTimeMs,
          total_time_ms: totalTimeMs,
        })
        .select()
        .single();

      if (error) {
        console.error('Error recording report execution:', error);
        return { success: false, error: error.message };
      }

      // Update last_sent_at only if email was actually sent
      if (sendEmail && recipientsSent.length > 0) {
        await supabase
          .from('scheduled_reports')
          .update({ last_sent_at: new Date().toISOString() })
          .eq('id', reportId);
      }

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
  // Template Management
  // ============================================================================

  /**
   * Get available report templates
   */
  async getReportTemplates(): Promise<{
    success: boolean;
    templates?: any[];
    error?: string;
  }> {
    try {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from('report_templates')
        .select('*')
        .eq('is_public', true)
        .order('category', { ascending: true });

      if (error) {
        console.error('Error getting report templates:', error);
        return { success: false, error: error.message };
      }

      return { success: true, templates: data || [] };
    } catch (err) {
      console.error('Error getting report templates:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const scheduledReportsService = new ScheduledReportsService();
