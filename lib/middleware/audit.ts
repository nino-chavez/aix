/**
 * Audit Middleware
 *
 * Provides wrapper functions to automatically log actions with full context.
 * Captures timing, success/failure, IP address, user agent, and changes.
 *
 * Usage:
 * ```typescript
 * export async function deleteQuery(queryId: string) {
 *   return withAudit({
 *     action: 'query.delete',
 *     resourceType: 'query',
 *     resourceId: queryId,
 *     handler: async (ctx) => {
 *       // Capture old state
 *       const query = await getQuery(queryId);
 *       ctx.setOldValues(query);
 *
 *       // Perform action
 *       await supabase.from('llm_queries').delete().eq('id', queryId);
 *     },
 *   });
 * }
 * ```
 *
 * Part of Phase 13 Sprint 5: Activity Audit Log
 */

import { headers } from 'next/headers';
import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { getAuditLogger, type AuditAction, type ResourceType } from '@/lib/services/audit-logger';
import type { User } from '@supabase/supabase-js';

// ============================================================================
// TYPES
// ============================================================================

export interface AuditContext {
  user: User;
  organizationId: string;
  ipAddress?: string;
  userAgent?: string;
  setOldValues: (values: Record<string, unknown>) => void;
  setNewValues: (values: Record<string, unknown>) => void;
  setMetadata: (metadata: Record<string, unknown>) => void;
}

export interface WithAuditOptions<T> {
  action: AuditAction;
  resourceType: ResourceType;
  resourceId?: string;
  skipAuth?: boolean; // For auth actions like login
  handler: (ctx: AuditContext) => Promise<T>;
}

// ============================================================================
// MIDDLEWARE
// ============================================================================

/**
 * Wrap a server action with automatic audit logging
 */
export async function withAudit<T>({
  action,
  resourceType,
  resourceId,
  skipAuth = false,
  handler,
}: WithAuditOptions<T>): Promise<T> {
  const startTime = Date.now();
  const auditLogger = getAuditLogger();

  let user: User;
  let organizationId: string;
  let ipAddress: string | undefined;
  let userAgent: string | undefined;
  let oldValues: Record<string, unknown> | undefined;
  let newValues: Record<string, unknown> | undefined;
  let metadata: Record<string, unknown> | undefined;
  let result: T;
  let error: Error | undefined;

  try {
    // Get user context (unless this is auth action)
    if (!skipAuth) {
      user = await requireAuth();
      const orgContext = await getUserOrgContext();
      organizationId = orgContext.orgId;
    } else {
      // For auth actions, we'll need to get user differently
      throw new Error('skipAuth not yet implemented - need to handle auth actions differently');
    }

    // Get request context
    const requestHeaders = await headers();
    ipAddress = requestHeaders.get('x-forwarded-for') || requestHeaders.get('x-real-ip') || undefined;
    userAgent = requestHeaders.get('user-agent') || undefined;

    // Create audit context
    const ctx: AuditContext = {
      user,
      organizationId,
      ipAddress,
      userAgent,
      setOldValues: (values) => {
        oldValues = values;
      },
      setNewValues: (values) => {
        newValues = values;
      },
      setMetadata: (meta) => {
        metadata = meta;
      },
    };

    // Execute handler
    result = await handler(ctx);

    // Log success
    await auditLogger.log({
      organizationId,
      userId: user.id,
      userEmail: user.email || 'unknown',
      action,
      resourceType,
      resourceId,
      ipAddress,
      userAgent,
      oldValues,
      newValues,
      metadata,
      durationMs: Date.now() - startTime,
      success: true,
    });

    return result;
  } catch (e) {
    error = e as Error;

    // Log failure
    await auditLogger.logError(
      organizationId!,
      user!.id,
      user!.email || 'unknown',
      action,
      resourceType,
      error,
      {
        ...metadata,
        resourceId,
        durationMs: Date.now() - startTime,
      }
    );

    throw error;
  }
}

/**
 * Simplified wrapper for actions without value tracking
 */
export async function auditAction<T>(
  action: AuditAction,
  resourceType: ResourceType,
  resourceId: string | undefined,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action,
    resourceType,
    resourceId,
    handler: async () => handler(),
  });
}

/**
 * Audit a simple change (create/update/delete)
 */
export async function auditChange<T>(
  action: AuditAction,
  resourceType: ResourceType,
  resourceId: string,
  oldValues: Record<string, unknown> | null,
  newValues: Record<string, unknown> | null,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action,
    resourceType,
    resourceId,
    handler: async (ctx) => {
      if (oldValues) ctx.setOldValues(oldValues);
      if (newValues) ctx.setNewValues(newValues);
      return handler();
    },
  });
}

// ============================================================================
// CONVENIENCE WRAPPERS
// ============================================================================

/**
 * Audit a query execution
 */
export async function auditQueryExecution<T>(
  queryId: string,
  metadata: Record<string, unknown>,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action: 'query.execute',
    resourceType: 'query',
    resourceId: queryId,
    handler: async (ctx) => {
      ctx.setMetadata(metadata);
      return handler();
    },
  });
}

/**
 * Audit a user action (invite, remove, role change)
 */
export async function auditUserAction<T>(
  action: Extract<AuditAction, 'user.invite' | 'user.remove' | 'user.role_change'>,
  targetUserId: string,
  details: Record<string, unknown>,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action,
    resourceType: 'user',
    resourceId: targetUserId,
    handler: async (ctx) => {
      ctx.setMetadata(details);
      return handler();
    },
  });
}

/**
 * Audit a settings change
 */
export async function auditSettingsChange<T>(
  settingKey: string,
  oldValue: unknown,
  newValue: unknown,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action: 'settings.update',
    resourceType: 'setting',
    resourceId: settingKey,
    handler: async (ctx) => {
      ctx.setOldValues({ [settingKey]: oldValue });
      ctx.setNewValues({ [settingKey]: newValue });
      return handler();
    },
  });
}

/**
 * Audit an API key operation
 */
export async function auditApiKeyAction<T>(
  action: Extract<AuditAction, 'api_key.create' | 'api_key.rotate' | 'api_key.delete'>,
  keyId: string,
  provider: string,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action,
    resourceType: 'api_key',
    resourceId: keyId,
    handler: async (ctx) => {
      ctx.setMetadata({ provider });
      return handler();
    },
  });
}

/**
 * Audit a budget operation
 */
export async function auditBudgetAction<T>(
  action: Extract<AuditAction, 'budget.create' | 'budget.update' | 'budget.delete' | 'budget.alert'>,
  budgetId: string,
  budgetDetails: Record<string, unknown>,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action,
    resourceType: 'budget',
    resourceId: budgetId,
    handler: async (ctx) => {
      if (action === 'budget.create') {
        ctx.setNewValues(budgetDetails);
      } else if (action === 'budget.update') {
        ctx.setMetadata(budgetDetails);
      } else if (action === 'budget.alert') {
        ctx.setMetadata(budgetDetails);
      }
      return handler();
    },
  });
}

/**
 * Audit a bulk operation
 */
export async function auditBulkOperation<T>(
  action: Extract<AuditAction, 'bulk.start' | 'bulk.cancel' | 'bulk.complete'>,
  operationId: string,
  operationDetails: Record<string, unknown>,
  handler: () => Promise<T>
): Promise<T> {
  return withAudit({
    action,
    resourceType: 'bulk_operation',
    resourceId: operationId,
    handler: async (ctx) => {
      ctx.setMetadata(operationDetails);
      return handler();
    },
  });
}
