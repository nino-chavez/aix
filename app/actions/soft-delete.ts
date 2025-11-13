/**
 * Soft Delete Server Actions
 *
 * Server Actions for soft delete operations that can be called from Client Components.
 */

'use server';

import { revalidatePath } from 'next/cache';
import {
  softDelete as dbSoftDelete,
  restoreDeleted as dbRestoreDeleted,
  getDeletedRecords as dbGetDeletedRecords,
  bulkSoftDelete as dbBulkSoftDelete,
  isDeleted as dbIsDeleted,
  type SoftDeleteTable,
} from '@/lib/database/soft-delete';

export type { SoftDeleteTable };

/**
 * Soft delete a record
 */
export async function softDeleteRecord(
  tableName: SoftDeleteTable,
  recordId: string,
  revalidatePaths?: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const deleted = await dbSoftDelete(tableName, recordId);

    if (deleted && revalidatePaths) {
      revalidatePaths.forEach(path => revalidatePath(path));
    }

    return { success: deleted };
  } catch (error) {
    console.error('Soft delete error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Restore a soft-deleted record
 */
export async function restoreRecord(
  tableName: SoftDeleteTable,
  recordId: string,
  revalidatePaths?: string[]
): Promise<{ success: boolean; error?: string }> {
  try {
    const restored = await dbRestoreDeleted(tableName, recordId);

    if (restored && revalidatePaths) {
      revalidatePaths.forEach(path => revalidatePath(path));
    }

    return { success: restored };
  } catch (error) {
    console.error('Restore error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get all deleted records for a table
 */
export async function getDeletedRecords(
  tableName: SoftDeleteTable,
  orgId: string
): Promise<{ data: any[]; error?: string }> {
  try {
    const data = await dbGetDeletedRecords(tableName, orgId);
    return { data };
  } catch (error) {
    console.error('Get deleted records error:', error);
    return {
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Bulk soft delete multiple records
 */
export async function bulkSoftDelete(
  tableName: SoftDeleteTable,
  recordIds: string[],
  revalidatePaths?: string[]
): Promise<{ deletedCount: number; error?: string }> {
  try {
    const deletedCount = await dbBulkSoftDelete(tableName, recordIds);

    if (deletedCount > 0 && revalidatePaths) {
      revalidatePaths.forEach(path => revalidatePath(path));
    }

    return { deletedCount };
  } catch (error) {
    console.error('Bulk soft delete error:', error);
    return {
      deletedCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Check if a record is deleted
 */
export async function checkIsDeleted(
  tableName: SoftDeleteTable,
  recordId: string
): Promise<{ isDeleted: boolean; error?: string }> {
  try {
    const isDeleted = await dbIsDeleted(tableName, recordId);
    return { isDeleted };
  } catch (error) {
    console.error('Check deleted error:', error);
    return {
      isDeleted: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
