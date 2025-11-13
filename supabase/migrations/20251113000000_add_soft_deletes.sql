-- Migration: Add Soft Delete Support
-- Adds deleted_at column to critical tables for data recovery and audit trail
-- Part of Database Remediation Plan C2

-- ============================================================================
-- Add deleted_at columns to critical tables
-- ============================================================================

-- 1. Organizations
ALTER TABLE organizations ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 2. LLM Queries
ALTER TABLE llm_queries ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 3. Query Sets
ALTER TABLE query_sets ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 4. Prompt Templates
ALTER TABLE prompt_templates ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 5. Content Library
ALTER TABLE content_library ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 6. Batch Executions
ALTER TABLE batch_executions ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 7. API Keys
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- ============================================================================
-- Create indexes for efficient filtering of active records
-- ============================================================================

-- Index for active organizations (deleted_at IS NULL)
CREATE INDEX IF NOT EXISTS idx_organizations_active
  ON organizations(id) WHERE deleted_at IS NULL;

-- Index for active llm_queries
CREATE INDEX IF NOT EXISTS idx_llm_queries_active
  ON llm_queries(id) WHERE deleted_at IS NULL;

-- Index for active query_sets
CREATE INDEX IF NOT EXISTS idx_query_sets_active
  ON query_sets(id) WHERE deleted_at IS NULL;

-- Index for active prompt_templates
CREATE INDEX IF NOT EXISTS idx_prompt_templates_active
  ON prompt_templates(id) WHERE deleted_at IS NULL;

-- Index for active content_library
CREATE INDEX IF NOT EXISTS idx_content_library_active
  ON content_library(id) WHERE deleted_at IS NULL;

-- Index for active batch_executions
CREATE INDEX IF NOT EXISTS idx_batch_executions_active
  ON batch_executions(id) WHERE deleted_at IS NULL;

-- Index for active api_keys
CREATE INDEX IF NOT EXISTS idx_api_keys_active
  ON api_keys(id) WHERE deleted_at IS NULL;

-- ============================================================================
-- Helper function: Soft delete a record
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
  -- Only tables with deleted_at column support soft delete
  IF table_name NOT IN (
    'organizations',
    'query_sets',
    'api_keys'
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
-- Helper function: Restore a soft-deleted record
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
  -- Only tables with deleted_at column support soft delete
  IF table_name NOT IN (
    'organizations',
    'query_sets',
    'api_keys'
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
-- Helper function: Permanently delete old soft-deleted records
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
  -- Only tables with deleted_at column support soft delete
  IF table_name NOT IN (
    'organizations',
    'query_sets',
    'api_keys'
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
-- Scheduled job: Purge old deleted records (requires pg_cron extension)
-- ============================================================================

-- Note: Uncomment this section if pg_cron extension is available
-- This will run daily at 2:00 AM to permanently delete records older than 90 days

/*
-- Enable pg_cron extension (requires superuser)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule purge job for each table
SELECT cron.schedule(
  'purge-old-organizations',
  '0 2 * * *',  -- Daily at 2:00 AM
  $$SELECT purge_old_deleted_records('organizations', 90)$$
);

SELECT cron.schedule(
  'purge-old-llm-queries',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('llm_queries', 90)$$
);

SELECT cron.schedule(
  'purge-old-query-sets',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('query_sets', 90)$$
);

SELECT cron.schedule(
  'purge-old-prompt-templates',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('prompt_templates', 90)$$
);

SELECT cron.schedule(
  'purge-old-content-library',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('content_library', 90)$$
);

SELECT cron.schedule(
  'purge-old-batch-executions',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('batch_executions', 90)$$
);

SELECT cron.schedule(
  'purge-old-api-keys',
  '0 2 * * *',
  $$SELECT purge_old_deleted_records('api_keys', 90)$$
);
*/

-- ============================================================================
-- Comments for documentation
-- ============================================================================

COMMENT ON COLUMN organizations.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';
COMMENT ON COLUMN llm_queries.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';
COMMENT ON COLUMN query_sets.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';
COMMENT ON COLUMN prompt_templates.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';
COMMENT ON COLUMN content_library.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';
COMMENT ON COLUMN batch_executions.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';
COMMENT ON COLUMN api_keys.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';

COMMENT ON FUNCTION soft_delete IS 'Soft delete a record by setting deleted_at to current timestamp';
COMMENT ON FUNCTION restore_deleted IS 'Restore a soft-deleted record by setting deleted_at to NULL';
COMMENT ON FUNCTION purge_old_deleted_records IS 'Permanently delete soft-deleted records older than retention period (default 90 days)';
