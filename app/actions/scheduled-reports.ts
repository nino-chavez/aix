'use server';

/**
 * Server Actions for Scheduled Reports
 */

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  scheduledReportsService,
  type ScheduledReport,
  type ReportExecution,
  type ReportFrequency,
  type ReportTemplateType,
  type ReportDateRangeType,
  type ReportFormat,
  type ReportStatus,
} from '@/lib/services/scheduled-reports';

// Re-export types
export type {
  ScheduledReport,
  ReportExecution,
  ReportFrequency,
  ReportTemplateType,
  ReportDateRangeType,
  ReportFormat,
  ReportStatus,
};

// ============================================================================
// Scheduled Report Management
// ============================================================================

export async function createScheduledReport(params: {
  orgId: string;
  createdBy: string;
  name: string;
  description?: string;
  templateId?: string;
  templateType: ReportTemplateType;
  dateRangeType: ReportDateRangeType;
  frequency: ReportFrequency;
  dayOfWeek?: number;
  dayOfMonth?: number;
  timeOfDay?: string;
  timezone?: string;
  format: ReportFormat;
  recipients: string[];
  ccRecipients?: string[];
  includeCsv?: boolean;
  config?: Record<string, unknown>;
}): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.createScheduledReport({
    org_id: params.orgId,
    created_by: params.createdBy,
    name: params.name,
    description: params.description,
    template_id: params.templateId,
    template_type: params.templateType,
    date_range_type: params.dateRangeType,
    frequency: params.frequency,
    day_of_week: params.dayOfWeek,
    day_of_month: params.dayOfMonth,
    time_of_day: params.timeOfDay,
    timezone: params.timezone,
    format: params.format,
    recipients: params.recipients,
    cc_recipients: params.ccRecipients,
    include_csv: params.includeCsv,
    config: params.config,
  });
}

export async function updateScheduledReport(
  reportId: string,
  updates: Partial<Omit<ScheduledReport, 'id' | 'org_id' | 'created_at' | 'updated_at'>>
): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.updateScheduledReport(reportId, updates);
}

export async function getScheduledReports(
  orgId: string,
  status?: ReportStatus
): Promise<{ success: boolean; reports?: ScheduledReport[]; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.getScheduledReports(orgId, status);
}

export async function deleteScheduledReport(
  reportId: string
): Promise<{ success: boolean; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.deleteScheduledReport(reportId);
}

export async function toggleReportStatus(
  reportId: string,
  status: 'active' | 'paused'
): Promise<{ success: boolean; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.toggleReportStatus(reportId, status);
}

export async function getReportExecutions(
  reportId: string,
  limit?: number
): Promise<{ success: boolean; executions?: ReportExecution[]; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.getReportExecutions(reportId, limit);
}

export async function executeReportNow(
  reportId: string,
  sendEmail: boolean = true
): Promise<{ success: boolean; execution?: ReportExecution; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.executeReportNow(reportId, sendEmail);
}

// ============================================================================
// Report Templates
// ============================================================================

export async function getReportTemplates(): Promise<{
  success: boolean;
  templates?: any[];
  error?: string;
}> {
  await getUserOrgContext();
  return await scheduledReportsService.getReportTemplates();
}
