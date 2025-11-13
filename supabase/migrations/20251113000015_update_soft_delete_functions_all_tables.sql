-- Migration: Update soft delete functions to support all 7 tables
-- Description: Enable soft delete/restore/purge for all tables with deleted_at column
-- Date: 2025-11-13

-- ============================================================================
-- Update soft_delete function to support all tables
-- ============================================================================

CREATE OR REPLACE FUNCTION soft_delete(
  table_name TEXT,
  record_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  query TEXT;
  rows_affected INTEGER;
BEGIN
  -- Validate table name to prevent SQL injection
  -- All tables with deleted_at column support soft delete
  IF table_name NOT IN (
    'organizations',
    'query_sets',
    'api_keys',
    'llm_queries',
    'prompt_templates',
    'content_library',
    'batch_executions'
  ) THEN
    RAISE EXCEPTION 'Invalid table name or table does not support soft delete: %', table_name;
  END IF;

  -- Build and execute update query
  query := format(
    'UPDATE %I SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL',
    table_name
  );

  EXECUTE query USING record_id;
  GET DIAGNOSTICS rows_affected = ROW_COUNT;

  RETURN rows_affected > 0;
END;
$$;

-- ============================================================================
-- Update restore_deleted function to support all tables
-- ============================================================================

CREATE OR REPLACE FUNCTION restore_deleted(
  table_name TEXT,
  record_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  query TEXT;
  rows_affected INTEGER;
BEGIN
  -- Validate table name to prevent SQL injection
  -- All tables with deleted_at column support soft delete
  IF table_name NOT IN (
    'organizations',
    'query_sets',
    'api_keys',
    'llm_queries',
    'prompt_templates',
    'content_library',
    'batch_executions'
  ) THEN
    RAISE EXCEPTION 'Invalid table name or table does not support soft delete: %', table_name;
  END IF;

  -- Build and execute update query
  query := format(
    'UPDATE %I SET deleted_at = NULL WHERE id = $1 AND deleted_at IS NOT NULL',
    table_name
  );

  EXECUTE query USING record_id;
  GET DIAGNOSTICS rows_affected = ROW_COUNT;

  RETURN rows_affected > 0;
END;
$$;

-- ============================================================================
-- Update purge_old_deleted_records function to support all tables
-- ============================================================================

CREATE OR REPLACE FUNCTION purge_old_deleted_records(
  table_name TEXT,
  retention_days INTEGER DEFAULT 90
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  query TEXT;
  rows_affected INTEGER;
  cutoff_date TIMESTAMPTZ;
BEGIN
  -- Validate table name to prevent SQL injection
  IF table_name NOT IN (
    'organizations',
    'query_sets',
    'api_keys',
    'llm_queries',
    'prompt_templates',
    'content_library',
    'batch_executions'
  ) THEN
    RAISE EXCEPTION 'Invalid table name or table does not support soft delete: %', table_name;
  END IF;

  -- Calculate cutoff date
  cutoff_date := NOW() - (retention_days || ' days')::INTERVAL;

  -- Build and execute delete query
  query := format(
    'DELETE FROM %I WHERE deleted_at IS NOT NULL AND deleted_at < $1',
    table_name
  );

  EXECUTE query USING cutoff_date;
  GET DIAGNOSTICS rows_affected = ROW_COUNT;

  RETURN rows_affected;
END;
$$;

-- ============================================================================
-- Add comments
-- ============================================================================

COMMENT ON FUNCTION soft_delete IS 'Soft delete a record by setting deleted_at to NOW(). Supports: organizations, query_sets, api_keys, llm_queries, prompt_templates, content_library, batch_executions';
COMMENT ON FUNCTION restore_deleted IS 'Restore a soft-deleted record by setting deleted_at to NULL. Supports: organizations, query_sets, api_keys, llm_queries, prompt_templates, content_library, batch_executions';
COMMENT ON FUNCTION purge_old_deleted_records IS 'Permanently delete soft-deleted records older than retention period. Admin only. Supports all tables with deleted_at column.';
