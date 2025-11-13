/**
 * Soft Delete Utilities
 *
 * Provides type-safe soft delete operations for critical tables.
 * Records are marked as deleted (deleted_at timestamp) instead of being permanently removed.
 *
 * Benefits:
 * - Data recovery: Accidental deletions can be restored
 * - Audit trail: Track when records were deleted
 * - Compliance: Meet data retention requirements
 *
 * Usage:
 * ```typescript
 * import { softDelete, restoreDeleted, purgeOldRecords } from '@/lib/database/soft-delete';
 *
 * // Soft delete a record
 * await softDelete('organizations', orgId);
 *
 * // Restore a deleted record
 * await restoreDeleted('query_sets', querySetId);
 *
 * // Permanently delete old records (admin only)
 * const purged = await purgeOldRecords('api_keys', 90);
 * ```
 */

import { createClient } from '@/lib/supabase/server';

/**
 * Tables that support soft delete
 *
 * All tables have org_id (for multi-tenancy) and deleted_at columns:
 * - organizations (deleted_at only, no org_id - special case)
 * - query_sets (org_id + deleted_at)
 * - api_keys (org_id + deleted_at)
 * - llm_queries (org_id + user_id + deleted_at + providers)
 * - prompt_templates (org_id + created_by + deleted_at)
 * - content_library (org_id + created_by + deleted_at)
 * - batch_executions (org_id + created_by + deleted_at)
 */
export const SOFT_DELETE_TABLES = [
  'organizations',
  'query_sets',
  'api_keys',
  'llm_queries',
  'prompt_templates',
  'content_library',
  'batch_executions',
] as const;

export type SoftDeleteTable = typeof SOFT_DELETE_TABLES[number];

/**
 * Soft delete a record by setting deleted_at to current timestamp
 *
 * @param tableName - Name of the table
 * @param recordId - UUID of the record to soft delete
 * @returns true if record was soft deleted, false if not found or already deleted
 *
 * @example
 * ```typescript
 * const deleted = await softDelete('query_sets', '123e4567-e89b-12d3-a456-426614174000');
 * if (deleted) {
 *   console.log('Query set soft deleted successfully');
 * }
 * ```
 */
export async function softDelete(
  tableName: SoftDeleteTable,
  recordId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('soft_delete', {
    table_name: tableName,
    record_id: recordId,
  });

  if (error) {
    console.error(`Failed to soft delete ${tableName}:`, error);
    throw new Error(`Soft delete failed: ${error.message}`);
  }

  return data === true;
}

/**
 * Restore a soft-deleted record by setting deleted_at to NULL
 *
 * @param tableName - Name of the table
 * @param recordId - UUID of the record to restore
 * @returns true if record was restored, false if not found or not deleted
 *
 * @example
 * ```typescript
 * const restored = await restoreDeleted('organizations', '123e4567-e89b-12d3-a456-426614174000');
 * if (restored) {
 *   console.log('Organization restored successfully');
 * }
 * ```
 */
export async function restoreDeleted(
  tableName: SoftDeleteTable,
  recordId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('restore_deleted', {
    table_name: tableName,
    record_id: recordId,
  });

  if (error) {
    console.error(`Failed to restore ${tableName}:`, error);
    throw new Error(`Restore failed: ${error.message}`);
  }

  return data === true;
}

/**
 * Permanently delete soft-deleted records older than retention period
 *
 * ⚠️ ADMIN ONLY: This permanently deletes data and cannot be undone
 *
 * @param tableName - Name of the table
 * @param retentionDays - Number of days to retain deleted records (default: 90)
 * @returns Number of records permanently deleted
 *
 * @example
 * ```typescript
 * // Permanently delete API keys deleted more than 90 days ago
 * const purged = await purgeOldRecords('api_keys', 90);
 * console.log(`Purged ${purged} old API keys`);
 * ```
 */
export async function purgeOldRecords(
  tableName: SoftDeleteTable,
  retentionDays: number = 90
): Promise<number> {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('purge_old_deleted_records', {
    table_name: tableName,
    retention_days: retentionDays,
  });

  if (error) {
    console.error(`Failed to purge ${tableName}:`, error);
    throw new Error(`Purge failed: ${error.message}`);
  }

  return data || 0;
}

/**
 * Get all soft-deleted records for a table
 *
 * @param tableName - Name of the table
 * @param orgId - Organization ID (for multi-tenant filtering)
 * @returns Array of deleted records with deleted_at timestamp
 *
 * @example
 * ```typescript
 * const deleted = await getDeletedRecords('query_sets', orgId);
 * deleted.forEach(record => {
 *   console.log(`${record.name} deleted on ${record.deleted_at}`);
 * });
 * ```
 */
export async function getDeletedRecords(
  tableName: SoftDeleteTable,
  orgId: string
): Promise<any[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from(tableName)
    .select('*')
    .eq('org_id', orgId)
    .not('deleted_at', 'is', null)
    .order('deleted_at', { ascending: false });

  if (error) {
    console.error(`Failed to get deleted ${tableName}:`, error);
    throw new Error(`Get deleted records failed: ${error.message}`);
  }

  return data || [];
}

/**
 * Soft delete multiple records in batch
 *
 * @param tableName - Name of the table
 * @param recordIds - Array of UUIDs to soft delete
 * @returns Number of records successfully soft deleted
 *
 * @example
 * ```typescript
 * const ids = ['id1', 'id2', 'id3'];
 * const deleted = await bulkSoftDelete('query_sets', ids);
 * console.log(`Soft deleted ${deleted} of ${ids.length} query sets`);
 * ```
 */
export async function bulkSoftDelete(
  tableName: SoftDeleteTable,
  recordIds: string[]
): Promise<number> {
  const results = await Promise.allSettled(
    recordIds.map(id => softDelete(tableName, id))
  );

  const successCount = results.filter(
    r => r.status === 'fulfilled' && r.value === true
  ).length;

  return successCount;
}

/**
 * Check if a record is soft-deleted
 *
 * @param tableName - Name of the table
 * @param recordId - UUID of the record to check
 * @returns true if record is soft-deleted, false otherwise
 *
 * @example
 * ```typescript
 * if (await isDeleted('organizations', orgId)) {
 *   console.log('This organization has been deleted');
 * }
 * ```
 */
export async function isDeleted(
  tableName: SoftDeleteTable,
  recordId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from(tableName)
    .select('deleted_at')
    .eq('id', recordId)
    .single();

  if (error || !data) {
    return false;
  }

  return data.deleted_at !== null;
}
