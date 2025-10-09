/**
 * BulkOperationsService
 *
 * Manages batch operations on multiple items including:
 * - Operation creation and queue management
 * - Progress tracking
 * - Item processing
 * - Undo support
 * - Logging and audit trail
 *
 * Part of Phase 22 Sprint 3: Bulk Operations
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/database.types';

// ============================================================================
// TYPES
// ============================================================================

export type OperationType =
  | 'delete'
  | 'export'
  | 'tag'
  | 'categorize'
  | 'update_status'
  | 'archive'
  | 'restore'
  | 'assign'
  | 'bulk_update'
  | 'duplicate';

export type OperationStatus =
  | 'pending'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type ItemStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'skipped';

export type TargetTable =
  | 'llm_queries'
  | 'prompt_templates'
  | 'prompt_tests'
  | 'ab_tests'
  | 'brand_definitions'
  | 'saved_views'
  | 'query_recommendations';

export interface BulkOperation {
  id: string;
  organization_id: string;
  created_by: string;
  operation_type: OperationType;
  target_table: TargetTable;
  operation_name: string;
  status: OperationStatus;
  progress_current: number;
  progress_total: number;
  successful_count: number;
  failed_count: number;
  error_message?: string;
  result_data?: unknown;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  can_undo: boolean;
  undo_data?: unknown;
}

export interface BulkOperationItem {
  id: string;
  bulk_operation_id: string;
  item_id: string;
  item_order: number;
  status: ItemStatus;
  error_message?: string;
  created_at: string;
  processed_at?: string;
  item_data?: unknown;
}

export interface BulkOperationLog {
  id: string;
  bulk_operation_id: string;
  log_level: 'info' | 'warning' | 'error';
  message: string;
  details?: unknown;
  created_at: string;
}

export interface OperationSummary {
  total_items: number;
  completed_items: number;
  failed_items: number;
  pending_items: number;
  duration_seconds: number;
}

export interface ActiveOperation {
  operation_id: string;
  operation_name: string;
  operation_type: OperationType;
  status: OperationStatus;
  progress_current: number;
  progress_total: number;
  created_at: string;
}

// ============================================================================
// SERVICE
// ============================================================================

export class BulkOperationsService {
  private client: SupabaseClient<Database> | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the service with Supabase client
   */
  private async initialize(): Promise<void> {
    if (this.client) return;

    if (!this.initPromise) {
      this.initPromise = (async () => {
        const { createServerClient } = await import('@/lib/supabase/server');
        this.client = await createServerClient();
      })();
    }

    await this.initPromise;
  }

  /**
   * Ensure client is initialized
   */
  private async getClient(): Promise<SupabaseClient<Database>> {
    await this.initialize();
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }
    return this.client;
  }

  // ==========================================================================
  // OPERATION MANAGEMENT
  // ==========================================================================

  /**
   * Create a new bulk operation
   */
  async createOperation(params: {
    organizationId: string;
    createdBy: string;
    operationType: OperationType;
    targetTable: TargetTable;
    operationName: string;
    itemIds: string[];
    canUndo?: boolean;
  }): Promise<BulkOperation> {
    const client = await this.getClient();

    // Create the operation
    const { data: operation, error } = await client
      .from('bulk_operations')
      .insert({
        organization_id: params.organizationId,
        created_by: params.createdBy,
        operation_type: params.operationType,
        target_table: params.targetTable,
        operation_name: params.operationName,
        progress_total: params.itemIds.length,
        can_undo: params.canUndo || false,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create operation: ${error.message}`);
    }

    // Create items
    const items = params.itemIds.map((itemId, index) => ({
      bulk_operation_id: operation.id,
      item_id: itemId,
      item_order: index,
    }));

    const { error: itemsError } = await client
      .from('bulk_operation_items')
      .insert(items);

    if (itemsError) {
      // Clean up operation if items creation fails
      await client.from('bulk_operations').delete().eq('id', operation.id);
      throw new Error(`Failed to create operation items: ${itemsError.message}`);
    }

    return operation as BulkOperation;
  }

  /**
   * Get operation by ID
   */
  async getOperation(operationId: string): Promise<BulkOperation | null> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('bulk_operations')
      .select('*')
      .eq('id', operationId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(`Failed to get operation: ${error.message}`);
    }

    return data as BulkOperation;
  }

  /**
   * Get all operations for an organization
   */
  async getOperations(params: {
    organizationId: string;
    status?: OperationStatus;
    operationType?: OperationType;
    limit?: number;
  }): Promise<BulkOperation[]> {
    const client = await this.getClient();

    let query = client
      .from('bulk_operations')
      .select('*')
      .eq('organization_id', params.organizationId);

    if (params.status) {
      query = query.eq('status', params.status);
    }

    if (params.operationType) {
      query = query.eq('operation_type', params.operationType);
    }

    query = query.order('created_at', { ascending: false });

    if (params.limit) {
      query = query.limit(params.limit);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get operations: ${error.message}`);
    }

    return (data || []) as BulkOperation[];
  }

  /**
   * Get active operations for a user
   */
  async getActiveOperations(
    userId: string,
    limit: number = 10
  ): Promise<ActiveOperation[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_active_operations', {
      p_user_id: userId,
      p_limit: limit,
    });

    if (error) {
      throw new Error(`Failed to get active operations: ${error.message}`);
    }

    return (data || []) as ActiveOperation[];
  }

  /**
   * Update operation status
   */
  async updateOperationStatus(
    operationId: string,
    status: OperationStatus,
    errorMessage?: string
  ): Promise<void> {
    const client = await this.getClient();

    const { error } = await client
      .from('bulk_operations')
      .update({
        status,
        error_message: errorMessage,
      })
      .eq('id', operationId);

    if (error) {
      throw new Error(`Failed to update operation status: ${error.message}`);
    }
  }

  /**
   * Cancel an operation
   */
  async cancelOperation(operationId: string): Promise<boolean> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('cancel_bulk_operation', {
      p_operation_id: operationId,
    });

    if (error) {
      throw new Error(`Failed to cancel operation: ${error.message}`);
    }

    return data as boolean;
  }

  // ==========================================================================
  // ITEM MANAGEMENT
  // ==========================================================================

  /**
   * Get items for an operation
   */
  async getOperationItems(
    operationId: string,
    status?: ItemStatus
  ): Promise<BulkOperationItem[]> {
    const client = await this.getClient();

    let query = client
      .from('bulk_operation_items')
      .select('*')
      .eq('bulk_operation_id', operationId);

    if (status) {
      query = query.eq('status', status);
    }

    query = query.order('item_order');

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get operation items: ${error.message}`);
    }

    return (data || []) as BulkOperationItem[];
  }

  /**
   * Update item status
   */
  async updateItemStatus(
    itemId: string,
    status: ItemStatus,
    errorMessage?: string
  ): Promise<void> {
    const client = await this.getClient();

    const { error } = await client
      .from('bulk_operation_items')
      .update({
        status,
        error_message: errorMessage,
        processed_at: status !== 'pending' ? new Date().toISOString() : undefined,
      })
      .eq('id', itemId);

    if (error) {
      throw new Error(`Failed to update item status: ${error.message}`);
    }
  }

  /**
   * Mark item as completed
   */
  async markItemCompleted(
    itemId: string,
    success: boolean = true,
    errorMessage?: string
  ): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.rpc('mark_bulk_item_completed', {
      p_item_id: itemId,
      p_success: success,
      p_error_message: errorMessage,
    });

    if (error) {
      throw new Error(`Failed to mark item completed: ${error.message}`);
    }
  }

  /**
   * Update operation progress
   */
  async updateProgress(
    operationId: string,
    increment: number = 1
  ): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.rpc('update_bulk_operation_progress', {
      p_operation_id: operationId,
      p_increment: increment,
    });

    if (error) {
      throw new Error(`Failed to update progress: ${error.message}`);
    }
  }

  // ==========================================================================
  // ANALYTICS & HELPERS
  // ==========================================================================

  /**
   * Get operation summary
   */
  async getOperationSummary(
    operationId: string
  ): Promise<OperationSummary | null> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_bulk_operation_summary', {
      p_operation_id: operationId,
    });

    if (error) {
      throw new Error(`Failed to get operation summary: ${error.message}`);
    }

    if (!data || data.length === 0) return null;

    return data[0] as OperationSummary;
  }

  /**
   * Add log entry
   */
  async addLog(
    operationId: string,
    level: 'info' | 'warning' | 'error',
    message: string,
    details?: unknown
  ): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.rpc('add_bulk_operation_log', {
      p_operation_id: operationId,
      p_level: level,
      p_message: message,
      p_details: details as unknown,
    });

    if (error) {
      throw new Error(`Failed to add log: ${error.message}`);
    }
  }

  /**
   * Get logs for an operation
   */
  async getLogs(operationId: string): Promise<BulkOperationLog[]> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('bulk_operation_logs')
      .select('*')
      .eq('bulk_operation_id', operationId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get logs: ${error.message}`);
    }

    return (data || []) as BulkOperationLog[];
  }

  /**
   * Delete completed operations older than specified days
   */
  async cleanupOldOperations(
    organizationId: string,
    olderThanDays: number = 30
  ): Promise<number> {
    const client = await this.getClient();

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const { error } = await client
      .from('bulk_operations')
      .delete()
      .eq('organization_id', organizationId)
      .eq('status', 'completed')
      .lt('completed_at', cutoffDate.toISOString());

    if (error) {
      throw new Error(`Failed to cleanup operations: ${error.message}`);
    }

    return 0; // Supabase doesn't return count for deletes
  }
}

// Singleton instance
let serviceInstance: BulkOperationsService | null = null;

/**
 * Get BulkOperationsService singleton instance
 */
export function getBulkOperationsService(): BulkOperationsService {
  if (!serviceInstance) {
    serviceInstance = new BulkOperationsService();
  }
  return serviceInstance;
}
