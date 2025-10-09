/**
 * Audit Logger Service
 *
 * Provides comprehensive activity tracking for security, accountability, and compliance.
 * Logs all user actions with context including IP address, user agent, and change details.
 *
 * Features:
 * - Async logging (non-blocking)
 * - Automatic context capture
 * - Sensitive data filtering
 * - Bulk insert optimization
 * - GDPR and SOC2 compliance
 *
 * Part of Phase 13 Sprint 5: Activity Audit Log
 */

import type { SupabaseClient } from '@supabase/supabase-js';

// ============================================================================
// TYPES
// ============================================================================

export type AuditAction =
  // Authentication
  | 'auth.login'
  | 'auth.logout'
  | 'auth.failed_login'
  | 'auth.password_reset'
  // Users
  | 'user.invite'
  | 'user.remove'
  | 'user.role_change'
  | 'user.join'
  // Queries
  | 'query.execute'
  | 'query.batch_create'
  | 'query.schedule'
  | 'query.cancel'
  | 'query.delete'
  // Library
  | 'library.create'
  | 'library.update'
  | 'library.delete'
  | 'library.share'
  // Settings
  | 'settings.update'
  | 'api_key.create'
  | 'api_key.rotate'
  | 'api_key.delete'
  // Budgets
  | 'budget.create'
  | 'budget.update'
  | 'budget.delete'
  | 'budget.alert'
  // Views
  | 'view.create'
  | 'view.update'
  | 'view.delete'
  | 'view.share'
  | 'view.apply'
  | 'view.clone'
  // Bulk Operations
  | 'bulk.start'
  | 'bulk.cancel'
  | 'bulk.complete'
  // Brand Definitions
  | 'brand.create'
  | 'brand.update'
  | 'brand.delete'
  // Narratives
  | 'narrative.create'
  | 'narrative.update'
  | 'narrative.delete'
  // Templates
  | 'template.create'
  | 'template.update'
  | 'template.delete'
  // Tests
  | 'test.create'
  | 'test.run'
  | 'test.delete'
  // Exports
  | 'export.create'
  | 'export.download';

export type ResourceType =
  | 'auth'
  | 'user'
  | 'query'
  | 'library'
  | 'setting'
  | 'api_key'
  | 'budget'
  | 'view'
  | 'bulk_operation'
  | 'brand'
  | 'narrative'
  | 'template'
  | 'test'
  | 'export';

export interface AuditLogEntry {
  organizationId: string;
  userId: string;
  userEmail: string;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId?: string;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  durationMs?: number;
  success?: boolean;
  errorMessage?: string;
}

export interface AuditLog extends AuditLogEntry {
  id: string;
  createdAt: string;
}

export interface AuditSummary {
  totalEvents: number;
  uniqueUsers: number;
  successRate: number;
  byAction: Record<string, { count: number; successRate: number }>;
  byUser: Record<string, { count: number; userId: string }>;
  byResourceType: Record<string, number>;
}

// ============================================================================
// SERVICE
// ============================================================================

export class AuditLoggerService {
  private client: SupabaseClient | null = null;
  private initPromise: Promise<void> | null = null;
  private logQueue: AuditLogEntry[] = [];
  private flushTimeout: NodeJS.Timeout | null = null;
  private readonly BATCH_SIZE = 50;
  private readonly FLUSH_INTERVAL_MS = 5000; // 5 seconds

  /**
   * Initialize the service with Supabase client
   */
  private async initialize(): Promise<void> {
    if (this.client) return;

    if (!this.initPromise) {
      this.initPromise = (async () => {
        const { createClient } = await import('@/lib/supabase/server');
        this.client = await createClient();
      })();
    }

    await this.initPromise;
  }

  /**
   * Ensure client is initialized
   */
  private async getClient(): Promise<SupabaseClient> {
    await this.initialize();
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }
    return this.client;
  }

  // ==========================================================================
  // LOGGING
  // ==========================================================================

  /**
   * Log an audit event
   * Non-blocking, queues logs for batch insert
   */
  async log(entry: AuditLogEntry): Promise<void> {
    try {
      // Filter sensitive data
      const sanitized = this.sanitizeEntry(entry);

      // Add to queue
      this.logQueue.push(sanitized);

      // Flush if batch size reached
      if (this.logQueue.length >= this.BATCH_SIZE) {
        await this.flush();
      } else {
        // Schedule flush
        this.scheduleFlush();
      }
    } catch (error) {
      // Don't throw - logging failures shouldn't break app
      console.error('[AuditLogger] Failed to queue log:', error);
    }
  }

  /**
   * Log with automatic change tracking
   */
  async logChange(
    organizationId: string,
    userId: string,
    userEmail: string,
    action: AuditAction,
    resourceType: ResourceType,
    resourceId: string,
    oldValues: Record<string, unknown>,
    newValues: Record<string, unknown>,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    await this.log({
      organizationId,
      userId,
      userEmail,
      action,
      resourceType,
      resourceId,
      oldValues,
      newValues,
      metadata,
      success: true,
    });
  }

  /**
   * Log an error
   */
  async logError(
    organizationId: string,
    userId: string,
    userEmail: string,
    action: AuditAction,
    resourceType: ResourceType,
    error: Error,
    metadata?: Record<string, unknown>
  ): Promise<void> {
    await this.log({
      organizationId,
      userId,
      userEmail,
      action,
      resourceType,
      success: false,
      errorMessage: error.message,
      metadata: {
        ...metadata,
        errorStack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
    });
  }

  /**
   * Flush queued logs to database
   */
  private async flush(): Promise<void> {
    if (this.logQueue.length === 0) return;

    const logsToFlush = [...this.logQueue];
    this.logQueue = [];

    // Clear scheduled flush
    if (this.flushTimeout) {
      clearTimeout(this.flushTimeout);
      this.flushTimeout = null;
    }

    try {
      const client = await this.getClient();

      const { error } = await client.from('audit_logs').insert(
        logsToFlush.map((entry) => ({
          organization_id: entry.organizationId,
          user_id: entry.userId,
          user_email: entry.userEmail,
          action: entry.action,
          resource_type: entry.resourceType,
          resource_id: entry.resourceId || null,
          ip_address: entry.ipAddress || null,
          user_agent: entry.userAgent || null,
          request_id: entry.requestId || null,
          old_values: entry.oldValues || null,
          new_values: entry.newValues || null,
          metadata: entry.metadata || {},
          duration_ms: entry.durationMs || null,
          success: entry.success ?? true,
          error_message: entry.errorMessage || null,
        }))
      );

      if (error) {
        console.error('[AuditLogger] Failed to flush logs:', error);
        // Re-queue failed logs
        this.logQueue.push(...logsToFlush);
      }
    } catch (error) {
      console.error('[AuditLogger] Failed to flush logs:', error);
      // Re-queue failed logs
      this.logQueue.push(...logsToFlush);
    }
  }

  /**
   * Schedule automatic flush
   */
  private scheduleFlush(): void {
    if (this.flushTimeout) return;

    this.flushTimeout = setTimeout(() => {
      this.flush().catch((error) => {
        console.error('[AuditLogger] Scheduled flush failed:', error);
      });
    }, this.FLUSH_INTERVAL_MS);
  }

  /**
   * Force immediate flush (call before app shutdown)
   */
  async forceFlush(): Promise<void> {
    await this.flush();
  }

  // ==========================================================================
  // QUERYING
  // ==========================================================================

  /**
   * Get audit logs with filters
   */
  async getLogs(params: {
    organizationId: string;
    userId?: string;
    action?: AuditAction;
    resourceType?: ResourceType;
    startDate?: Date;
    endDate?: Date;
    success?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_audit_logs', {
      p_organization_id: params.organizationId,
      p_user_id: params.userId || null,
      p_action: params.action || null,
      p_resource_type: params.resourceType || null,
      p_start_date: params.startDate?.toISOString() || null,
      p_end_date: params.endDate?.toISOString() || null,
      p_success: params.success ?? null,
      p_limit: params.limit || 100,
      p_offset: params.offset || 0,
    });

    if (error) {
      throw new Error(`Failed to get audit logs: ${error.message}`);
    }

    return (data || []) as AuditLog[];
  }

  /**
   * Get audit summary statistics
   */
  async getSummary(
    organizationId: string,
    startDate: Date,
    endDate: Date
  ): Promise<AuditSummary> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_audit_summary', {
      p_organization_id: organizationId,
      p_start_date: startDate.toISOString(),
      p_end_date: endDate.toISOString(),
    });

    if (error) {
      throw new Error(`Failed to get audit summary: ${error.message}`);
    }

    if (!data || data.length === 0) {
      return {
        totalEvents: 0,
        uniqueUsers: 0,
        successRate: 1.0,
        byAction: {},
        byUser: {},
        byResourceType: {},
      };
    }

    const row = data[0];
    return {
      totalEvents: row.total_events,
      uniqueUsers: row.unique_users,
      successRate: row.success_rate,
      byAction: row.by_action || {},
      byUser: row.by_user || {},
      byResourceType: row.by_resource_type || {},
    };
  }

  /**
   * Get user activity timeline
   */
  async getUserActivity(
    userId: string,
    startDate: Date,
    endDate: Date,
    limit: number = 50
  ): Promise<Pick<AuditLog, 'action' | 'resourceType' | 'resourceId' | 'success' | 'createdAt'>[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_user_activity_timeline', {
      p_user_id: userId,
      p_start_date: startDate.toISOString(),
      p_end_date: endDate.toISOString(),
      p_limit: limit,
    });

    if (error) {
      throw new Error(`Failed to get user activity: ${error.message}`);
    }

    return (data || []) as Pick<AuditLog, 'action' | 'resourceType' | 'resourceId' | 'success' | 'createdAt'>[];
  }

  /**
   * Get resource access history
   */
  async getResourceHistory(
    organizationId: string,
    resourceType: ResourceType,
    resourceId: string,
    limit: number = 50
  ): Promise<Pick<AuditLog, 'userEmail' | 'action' | 'oldValues' | 'newValues' | 'createdAt'>[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_resource_access_history', {
      p_organization_id: organizationId,
      p_resource_type: resourceType,
      p_resource_id: resourceId,
      p_limit: limit,
    });

    if (error) {
      throw new Error(`Failed to get resource history: ${error.message}`);
    }

    return (data || []) as Pick<AuditLog, 'userEmail' | 'action' | 'oldValues' | 'newValues' | 'createdAt'>[];
  }

  // ==========================================================================
  // HELPERS
  // ==========================================================================

  /**
   * Sanitize entry to remove sensitive data
   */
  private sanitizeEntry(entry: AuditLogEntry): AuditLogEntry {
    const sanitized = { ...entry };

    // Never log these fields
    const sensitiveFields = [
      'password',
      'api_key',
      'secret',
      'token',
      'encrypted_key',
      'salt',
    ];

    // Remove sensitive fields from values
    if (sanitized.oldValues) {
      sanitized.oldValues = this.filterSensitiveData(
        sanitized.oldValues,
        sensitiveFields
      );
    }
    if (sanitized.newValues) {
      sanitized.newValues = this.filterSensitiveData(
        sanitized.newValues,
        sensitiveFields
      );
    }
    if (sanitized.metadata) {
      sanitized.metadata = this.filterSensitiveData(
        sanitized.metadata,
        sensitiveFields
      );
    }

    return sanitized;
  }

  /**
   * Filter sensitive fields from object
   */
  private filterSensitiveData(
    obj: Record<string, unknown>,
    sensitiveFields: string[]
  ): Record<string, unknown> {
    const filtered: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(obj)) {
      // Skip sensitive fields
      if (sensitiveFields.some((field) => key.toLowerCase().includes(field))) {
        filtered[key] = '[REDACTED]';
        continue;
      }

      // Recursively filter nested objects
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        filtered[key] = this.filterSensitiveData(
          value as Record<string, unknown>,
          sensitiveFields
        );
      } else {
        filtered[key] = value;
      }
    }

    return filtered;
  }
}

// Singleton instance
let serviceInstance: AuditLoggerService | null = null;

/**
 * Get AuditLoggerService singleton instance
 */
export function getAuditLogger(): AuditLoggerService {
  if (!serviceInstance) {
    serviceInstance = new AuditLoggerService();
  }
  return serviceInstance;
}
