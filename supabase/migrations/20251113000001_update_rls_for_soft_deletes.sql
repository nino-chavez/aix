-- Migration: Update RLS Policies for Soft Deletes (Conditional)
-- Updates RLS policies to exclude soft-deleted records
-- Only applies to tables that have the required columns
-- Part of Database Remediation Plan C2

-- ============================================================================
-- Helper function to check if column exists
-- ============================================================================

CREATE OR REPLACE FUNCTION column_exists(
  p_table_name TEXT,
  p_column_name TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = p_table_name
      AND column_name = p_column_name
  );
END;
$$;

-- ============================================================================
-- Organizations Table RLS Policies
-- ============================================================================

DO $$
BEGIN
  IF column_exists('organizations', 'deleted_at') THEN
    -- Drop existing policies
    DROP POLICY IF EXISTS "users_see_own_org" ON organizations;
    DROP POLICY IF EXISTS "users_update_own_org" ON organizations;
    DROP POLICY IF EXISTS "users_delete_own_org" ON organizations;
    DROP POLICY IF EXISTS "admins_can_soft_delete_org" ON organizations;

    -- Recreate with soft delete filtering
    CREATE POLICY "users_see_own_org"
      ON organizations
      FOR SELECT
      USING (
        id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "users_update_own_org"
      ON organizations
      FOR UPDATE
      USING (
        id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
            AND role = 'admin'
        )
      );

    RAISE NOTICE 'Updated organizations RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped organizations - deleted_at column not found';
  END IF;
END $$;

-- ============================================================================
-- Query Sets Table RLS Policies
-- ============================================================================

DO $$
BEGIN
  IF column_exists('query_sets', 'org_id') AND column_exists('query_sets', 'deleted_at') THEN
    DROP POLICY IF EXISTS "users_see_org_query_sets" ON query_sets;
    DROP POLICY IF EXISTS "users_manage_org_query_sets" ON query_sets;
    DROP POLICY IF EXISTS "editors_manage_org_query_sets" ON query_sets;

    CREATE POLICY "users_see_org_query_sets"
      ON query_sets
      FOR SELECT
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "editors_manage_org_query_sets"
      ON query_sets
      FOR ALL
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
            AND role IN ('admin', 'editor')
        )
      );

    RAISE NOTICE 'Updated query_sets RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped query_sets - missing required columns';
  END IF;
END $$;

-- ============================================================================
-- API Keys Table RLS Policies
-- ============================================================================

DO $$
BEGIN
  IF column_exists('api_keys', 'org_id') AND column_exists('api_keys', 'deleted_at') THEN
    DROP POLICY IF EXISTS "users_see_org_api_keys" ON api_keys;
    DROP POLICY IF EXISTS "admins_manage_api_keys" ON api_keys;

    CREATE POLICY "users_see_org_api_keys"
      ON api_keys
      FOR SELECT
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "admins_manage_api_keys"
      ON api_keys
      FOR ALL
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
            AND role = 'admin'
        )
      );

    RAISE NOTICE 'Updated api_keys RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped api_keys - missing required columns';
  END IF;
END $$;

-- ============================================================================
-- Prompt Templates Table RLS Policies (Conditional)
-- ============================================================================

DO $$
BEGIN
  IF column_exists('prompt_templates', 'org_id') AND column_exists('prompt_templates', 'deleted_at') THEN
    DROP POLICY IF EXISTS "users_see_org_templates" ON prompt_templates;
    DROP POLICY IF EXISTS "admins_manage_templates" ON prompt_templates;

    CREATE POLICY "users_see_org_templates"
      ON prompt_templates
      FOR SELECT
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "admins_manage_templates"
      ON prompt_templates
      FOR ALL
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
            AND role = 'admin'
        )
      );

    RAISE NOTICE 'Updated prompt_templates RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped prompt_templates - missing required columns';
  END IF;
END $$;

-- ============================================================================
-- Content Library Table RLS Policies (Conditional)
-- ============================================================================

DO $$
BEGIN
  IF column_exists('content_library', 'org_id') AND column_exists('content_library', 'deleted_at') THEN
    DROP POLICY IF EXISTS "users_see_org_content" ON content_library;
    DROP POLICY IF EXISTS "editors_manage_content" ON content_library;

    CREATE POLICY "users_see_org_content"
      ON content_library
      FOR SELECT
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "editors_manage_content"
      ON content_library
      FOR ALL
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
            AND role IN ('admin', 'editor')
        )
      );

    RAISE NOTICE 'Updated content_library RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped content_library - missing required columns';
  END IF;
END $$;

-- ============================================================================
-- Batch Executions Table RLS Policies (Conditional)
-- ============================================================================

DO $$
BEGIN
  IF column_exists('batch_executions', 'org_id') AND column_exists('batch_executions', 'deleted_at') THEN
    DROP POLICY IF EXISTS "users_see_org_batches" ON batch_executions;
    DROP POLICY IF EXISTS "users_manage_org_batches" ON batch_executions;

    CREATE POLICY "users_see_org_batches"
      ON batch_executions
      FOR SELECT
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "users_manage_org_batches"
      ON batch_executions
      FOR ALL
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
      );

    RAISE NOTICE 'Updated batch_executions RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped batch_executions - missing required columns';
  END IF;
END $$;

-- ============================================================================
-- LLM Queries Table RLS Policies (Conditional)
-- ============================================================================

DO $$
BEGIN
  IF column_exists('llm_queries', 'org_id') AND column_exists('llm_queries', 'deleted_at') THEN
    DROP POLICY IF EXISTS "users_see_org_queries" ON llm_queries;
    DROP POLICY IF EXISTS "users_manage_org_queries" ON llm_queries;

    CREATE POLICY "users_see_org_queries"
      ON llm_queries
      FOR SELECT
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
        AND deleted_at IS NULL
      );

    CREATE POLICY "users_manage_org_queries"
      ON llm_queries
      FOR ALL
      USING (
        org_id IN (
          SELECT org_id
          FROM organization_members
          WHERE user_id = auth.uid()
        )
      );

    RAISE NOTICE 'Updated llm_queries RLS policies for soft delete';
  ELSE
    RAISE NOTICE 'Skipped llm_queries - missing required columns';
  END IF;
END $$;

-- ============================================================================
-- Grant execute permissions on soft delete functions
-- ============================================================================

-- Grant permissions if functions exist
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'soft_delete') THEN
    GRANT EXECUTE ON FUNCTION soft_delete(TEXT, UUID) TO authenticated;
    RAISE NOTICE 'Granted execute on soft_delete function';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'restore_deleted') THEN
    GRANT EXECUTE ON FUNCTION restore_deleted(TEXT, UUID) TO authenticated;
    RAISE NOTICE 'Granted execute on restore_deleted function';
  END IF;

  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'purge_old_deleted_records') THEN
    GRANT EXECUTE ON FUNCTION purge_old_deleted_records(TEXT, INTEGER) TO service_role;
    RAISE NOTICE 'Granted execute on purge_old_deleted_records function';
  END IF;
END $$;

-- Clean up helper function
DROP FUNCTION IF EXISTS column_exists(TEXT, TEXT);
