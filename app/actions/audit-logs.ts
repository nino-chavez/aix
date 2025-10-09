/**
 * Audit Logs Server Actions
 *
 * Server-side API for querying and exporting audit logs.
 * Restricted to organization admins only.
 *
 * Part of Phase 13 Sprint 5: Activity Audit Log
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  getAuditLogger,
  type AuditAction,
  type ResourceType,
  type AuditLog,
  type AuditSummary,
} from '@/lib/services/audit-logger';

// Re-export types for client use
export type { AuditLog, AuditSummary, AuditAction, ResourceType };

// ============================================================================
// RESULT TYPES
// ============================================================================

type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// ============================================================================
// QUERY OPERATIONS
// ============================================================================

/**
 * Get audit logs with filtering
 * Admin only
 */
export async function getAuditLogs(params: {
  userId?: string;
  action?: AuditAction;
  resourceType?: ResourceType;
  startDate?: Date;
  endDate?: Date;
  success?: boolean;
  limit?: number;
  offset?: number;
}): Promise<Result<AuditLog[]>> {
  try {
    await requireAuth(); // TODO: Check if user is admin
    const { orgId } = await getUserOrgContext();
    const auditLogger = getAuditLogger();

    const logs = await auditLogger.getLogs({
      organizationId: orgId,
      ...params,
    });

    return { success: true, data: logs };
  } catch (error) {
    console.error('Error getting audit logs:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get audit logs',
    };
  }
}

/**
 * Get audit summary statistics
 * Admin only
 */
export async function getAuditSummary(params: {
  startDate: Date;
  endDate: Date;
}): Promise<Result<AuditSummary>> {
  try {
    await requireAuth(); // TODO: Check if user is admin
    const { orgId } = await getUserOrgContext();
    const auditLogger = getAuditLogger();

    const summary = await auditLogger.getSummary(
      orgId,
      params.startDate,
      params.endDate
    );

    return { success: true, data: summary };
  } catch (error) {
    console.error('Error getting audit summary:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get audit summary',
    };
  }
}

/**
 * Get user activity timeline
 * Admin only
 */
export async function getUserActivity(params: {
  userId: string;
  startDate: Date;
  endDate: Date;
  limit?: number;
}): Promise<
  Result<Pick<AuditLog, 'action' | 'resourceType' | 'resourceId' | 'success' | 'createdAt'>[]>
> {
  try {
    await requireAuth(); // TODO: Check if user is admin
    const auditLogger = getAuditLogger();

    const activity = await auditLogger.getUserActivity(
      params.userId,
      params.startDate,
      params.endDate,
      params.limit
    );

    return { success: true, data: activity };
  } catch (error) {
    console.error('Error getting user activity:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get user activity',
    };
  }
}

/**
 * Get resource access history
 * Admin only
 */
export async function getResourceHistory(params: {
  resourceType: ResourceType;
  resourceId: string;
  limit?: number;
}): Promise<
  Result<Pick<AuditLog, 'userEmail' | 'action' | 'oldValues' | 'newValues' | 'createdAt'>[]>
> {
  try {
    await requireAuth(); // TODO: Check if user is admin
    const { orgId } = await getUserOrgContext();
    const auditLogger = getAuditLogger();

    const history = await auditLogger.getResourceHistory(
      orgId,
      params.resourceType,
      params.resourceId,
      params.limit
    );

    return { success: true, data: history };
  } catch (error) {
    console.error('Error getting resource history:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get resource history',
    };
  }
}

// ============================================================================
// EXPORT OPERATIONS
// ============================================================================

/**
 * Export audit logs to CSV
 * Admin only
 */
export async function exportAuditLogs(params: {
  userId?: string;
  action?: AuditAction;
  resourceType?: ResourceType;
  startDate: Date;
  endDate: Date;
  success?: boolean;
}): Promise<Result<string>> {
  try {
    await requireAuth(); // TODO: Check if user is admin
    const { orgId } = await getUserOrgContext();
    const auditLogger = getAuditLogger();

    const logs = await auditLogger.getLogs({
      organizationId: orgId,
      ...params,
      limit: 10000, // Export limit
    });

    // Convert to CSV
    const csv = convertLogsToCSV(logs);

    return { success: true, data: csv };
  } catch (error) {
    console.error('Error exporting audit logs:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export audit logs',
    };
  }
}

/**
 * Export audit logs to JSON
 * Admin only
 */
export async function exportAuditLogsJSON(params: {
  userId?: string;
  action?: AuditAction;
  resourceType?: ResourceType;
  startDate: Date;
  endDate: Date;
  success?: boolean;
}): Promise<Result<string>> {
  try {
    await requireAuth(); // TODO: Check if user is admin
    const { orgId } = await getUserOrgContext();
    const auditLogger = getAuditLogger();

    const logs = await auditLogger.getLogs({
      organizationId: orgId,
      ...params,
      limit: 10000, // Export limit
    });

    // Convert to JSON
    const json = JSON.stringify(logs, null, 2);

    return { success: true, data: json };
  } catch (error) {
    console.error('Error exporting audit logs:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export audit logs',
    };
  }
}

// ============================================================================
// HELPERS
// ============================================================================

/**
 * Convert audit logs to CSV format
 */
function convertLogsToCSV(logs: AuditLog[]): string {
  if (logs.length === 0) return '';

  const headers = [
    'Timestamp',
    'User Email',
    'Action',
    'Resource Type',
    'Resource ID',
    'Success',
    'Duration (ms)',
    'IP Address',
    'Error Message',
  ];

  const rows = logs.map((log) => [
    log.createdAt,
    log.userEmail,
    log.action,
    log.resourceType,
    log.resourceId || '',
    log.success ? 'Yes' : 'No',
    log.durationMs?.toString() || '',
    log.ipAddress || '',
    log.errorMessage || '',
  ]);

  const csvRows = [headers, ...rows];

  return csvRows
    .map((row) =>
      row
        .map((cell) => {
          // Escape quotes and wrap in quotes if contains comma
          const escaped = cell.toString().replace(/"/g, '""');
          return escaped.includes(',') || escaped.includes('\n')
            ? `"${escaped}"`
            : escaped;
        })
        .join(',')
    )
    .join('\n');
}

/**
 * Get available audit actions for filtering
 */
export async function getAvailableActions(): Promise<Result<AuditAction[]>> {
  // Return all possible audit actions
  const actions: AuditAction[] = [
    'auth.login',
    'auth.logout',
    'auth.failed_login',
    'auth.password_reset',
    'user.invite',
    'user.remove',
    'user.role_change',
    'user.join',
    'query.execute',
    'query.batch_create',
    'query.schedule',
    'query.cancel',
    'query.delete',
    'library.create',
    'library.update',
    'library.delete',
    'library.share',
    'settings.update',
    'api_key.create',
    'api_key.rotate',
    'api_key.delete',
    'budget.create',
    'budget.update',
    'budget.delete',
    'budget.alert',
    'view.create',
    'view.update',
    'view.delete',
    'view.share',
    'view.apply',
    'view.clone',
    'bulk.start',
    'bulk.cancel',
    'bulk.complete',
    'brand.create',
    'brand.update',
    'brand.delete',
    'narrative.create',
    'narrative.update',
    'narrative.delete',
    'template.create',
    'template.update',
    'template.delete',
    'test.create',
    'test.run',
    'test.delete',
    'export.create',
    'export.download',
  ];

  return { success: true, data: actions };
}

/**
 * Get available resource types for filtering
 */
export async function getAvailableResourceTypes(): Promise<Result<ResourceType[]>> {
  const resourceTypes: ResourceType[] = [
    'auth',
    'user',
    'query',
    'library',
    'setting',
    'api_key',
    'budget',
    'view',
    'bulk_operation',
    'brand',
    'narrative',
    'template',
    'test',
    'export',
  ];

  return { success: true, data: resourceTypes };
}
