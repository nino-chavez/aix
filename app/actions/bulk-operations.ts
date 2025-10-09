/**
 * Bulk Operations Server Actions
 *
 * Server-side API for batch operations including:
 * - Operation creation and management
 * - Progress tracking
 * - Item processing
 * - Status updates
 *
 * Part of Phase 22 Sprint 3: Bulk Operations
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  getBulkOperationsService,
  type OperationType,
  type OperationStatus,
  type TargetTable,
  type BulkOperation,
  type BulkOperationItem,
  type OperationSummary,
  type ActiveOperation,
} from '@/lib/services/bulk-operations-service';

// Re-export types for client use
export type {
  OperationType,
  OperationStatus,
  TargetTable,
  BulkOperation,
  BulkOperationItem,
  OperationSummary,
} from '@/lib/services/bulk-operations-service';

// ============================================================================
// RESULT TYPES
// ============================================================================

type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// ============================================================================
// OPERATION MANAGEMENT
// ============================================================================

/**
 * Create a new bulk operation
 */
export async function createBulkOperation(params: {
  operationType: OperationType;
  targetTable: TargetTable;
  operationName: string;
  itemIds: string[];
  canUndo?: boolean;
}): Promise<Result<BulkOperation>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getBulkOperationsService();

    const operation = await service.createOperation({
      organizationId: orgId,
      createdBy: user.id,
      operationType: params.operationType,
      targetTable: params.targetTable,
      operationName: params.operationName,
      itemIds: params.itemIds,
      canUndo: params.canUndo,
    });

    return { success: true, data: operation };
  } catch (error) {
    console.error('Error creating bulk operation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create operation',
    };
  }
}

/**
 * Get operation by ID
 */
export async function getBulkOperation(
  operationId: string
): Promise<Result<BulkOperation | null>> {
  try {
    await requireAuth();
    const service = getBulkOperationsService();

    const operation = await service.getOperation(operationId);
    return { success: true, data: operation };
  } catch (error) {
    console.error('Error getting bulk operation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get operation',
    };
  }
}

/**
 * Get all operations
 */
export async function getBulkOperations(params?: {
  status?: OperationStatus;
  operationType?: OperationType;
  limit?: number;
}): Promise<Result<BulkOperation[]>> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getBulkOperationsService();

    const operations = await service.getOperations({
      organizationId: orgId,
      ...params,
    });

    return { success: true, data: operations };
  } catch (error) {
    console.error('Error getting bulk operations:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get operations',
    };
  }
}

/**
 * Get active operations for current user
 */
export async function getActiveOperations(
  limit: number = 10
): Promise<Result<ActiveOperation[]>> {
  try {
    const user = await requireAuth();
    const service = getBulkOperationsService();

    const operations = await service.getActiveOperations(user.id, limit);
    return { success: true, data: operations };
  } catch (error) {
    console.error('Error getting active operations:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get active operations',
    };
  }
}

/**
 * Cancel an operation
 */
export async function cancelBulkOperation(
  operationId: string
): Promise<Result<boolean>> {
  try {
    await requireAuth();
    const service = getBulkOperationsService();

    const cancelled = await service.cancelOperation(operationId);
    return { success: true, data: cancelled };
  } catch (error) {
    console.error('Error cancelling operation:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to cancel operation',
    };
  }
}

// ============================================================================
// ITEM MANAGEMENT
// ============================================================================

/**
 * Get items for an operation
 */
export async function getOperationItems(
  operationId: string
): Promise<Result<BulkOperationItem[]>> {
  try {
    await requireAuth();
    const service = getBulkOperationsService();

    const items = await service.getOperationItems(operationId);
    return { success: true, data: items };
  } catch (error) {
    console.error('Error getting operation items:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get items',
    };
  }
}

// ============================================================================
// ANALYTICS
// ============================================================================

/**
 * Get operation summary
 */
export async function getOperationSummary(
  operationId: string
): Promise<Result<OperationSummary | null>> {
  try {
    await requireAuth();
    const service = getBulkOperationsService();

    const summary = await service.getOperationSummary(operationId);
    return { success: true, data: summary };
  } catch (error) {
    console.error('Error getting operation summary:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get summary',
    };
  }
}

// ============================================================================
// BULK ACTION HANDLERS
// ============================================================================

/**
 * Execute bulk delete
 */
export async function executeBulkDelete(params: {
  targetTable: TargetTable;
  itemIds: string[];
}): Promise<Result<BulkOperation>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getBulkOperationsService();

    // Create operation
    const operation = await service.createOperation({
      organizationId: orgId,
      createdBy: user.id,
      operationType: 'delete',
      targetTable: params.targetTable,
      operationName: `Delete ${params.itemIds.length} items`,
      itemIds: params.itemIds,
      canUndo: false,
    });

    // Process items (simplified - in production would be async job)
    await service.addLog(
      operation.id,
      'info',
      `Started deleting ${params.itemIds.length} items`
    );

    return { success: true, data: operation };
  } catch (error) {
    console.error('Error executing bulk delete:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to execute delete',
    };
  }
}

/**
 * Execute bulk export
 */
export async function executeBulkExport(params: {
  targetTable: TargetTable;
  itemIds: string[];
  format: 'csv' | 'json';
}): Promise<Result<BulkOperation>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getBulkOperationsService();

    // Create operation
    const operation = await service.createOperation({
      organizationId: orgId,
      createdBy: user.id,
      operationType: 'export',
      targetTable: params.targetTable,
      operationName: `Export ${params.itemIds.length} items as ${params.format.toUpperCase()}`,
      itemIds: params.itemIds,
      canUndo: false,
    });

    await service.addLog(
      operation.id,
      'info',
      `Started exporting ${params.itemIds.length} items`
    );

    return { success: true, data: operation };
  } catch (error) {
    console.error('Error executing bulk export:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to execute export',
    };
  }
}
