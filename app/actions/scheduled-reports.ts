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
  type ReportFormat,
  type ReportStatus,
} from '@/lib/services/scheduled-reports';

// Re-export types
export type { ScheduledReport, ReportExecution, ReportFrequency, ReportFormat, ReportStatus };

// ============================================================================
// Scheduled Report Management
// ============================================================================

export async function createScheduledReport(params: {
  orgId: string;
  name: string;
  description?: string;
  reportType: string;
  frequency: ReportFrequency;
  scheduleConfig: ScheduledReport['schedule_config'];
  format: ReportFormat;
  recipients: string[];
  filters?: Record<string, any>;
  template?: string;
  createdBy: string;
}): Promise<{ success: boolean; report?: ScheduledReport; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.createScheduledReport({
    org_id: params.orgId,
    name: params.name,
    description: params.description,
    report_type: params.reportType,
    frequency: params.frequency,
    schedule_config: params.scheduleConfig,
    format: params.format,
    recipients: params.recipients,
    filters: params.filters,
    template: params.template,
    created_by: params.createdBy,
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
  reportId: string
): Promise<{ success: boolean; execution?: ReportExecution; error?: string }> {
  await getUserOrgContext();
  return await scheduledReportsService.executeReportNow(reportId);
}
