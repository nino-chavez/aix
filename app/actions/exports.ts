'use server';

/**
 * Server Actions for Data Exports
 */

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  exportService,
  type ExportFormat,
  type ExportOptions,
} from '@/lib/services/export-service';

// Re-export types
export type { ExportFormat, ExportOptions };

// ============================================================================
// Export Actions
// ============================================================================

export async function exportQueries(
  orgId: string,
  format: ExportFormat,
  filename?: string
): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
  await getUserOrgContext();
  return await exportService.exportQueries(orgId, {
    format,
    filename,
    includeHeaders: true,
    dateFormat: 'short',
  });
}

export async function exportCitations(params: {
  orgId: string;
  format: ExportFormat;
  domain?: string;
  dateRange?: { start: Date; end: Date };
  filename?: string;
}): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
  await getUserOrgContext();
  return await exportService.exportCitations(params.orgId, {
    format: params.format,
    domain: params.domain,
    dateRange: params.dateRange,
    filename: params.filename,
    includeHeaders: true,
    dateFormat: 'short',
  });
}

export async function exportAnalyticsSummary(
  orgId: string,
  format: ExportFormat,
  filename?: string
): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
  await getUserOrgContext();
  return await exportService.exportAnalyticsSummary(orgId, {
    format,
    filename,
    includeHeaders: true,
  });
}
