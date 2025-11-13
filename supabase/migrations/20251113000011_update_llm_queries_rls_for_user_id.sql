-- Migration: Update RLS policies for llm_queries with user_id support
-- Description: Add user-based access control while maintaining org-level isolation
-- Date: 2025-11-13

-- Drop existing policies to recreate them with user_id support
DROP POLICY IF EXISTS "Users can view queries in their organization" ON llm_queries;
DROP POLICY IF EXISTS "Users can create queries in their organization" ON llm_queries;
DROP POLICY IF EXISTS "Users can update queries in their organization" ON llm_queries;
DROP POLICY IF EXISTS "Users can delete queries in their organization" ON llm_queries;

-- SELECT: Users can view active queries in their org
CREATE POLICY "Users can view queries in their organization"
  ON llm_queries FOR SELECT
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- INSERT: Users can create queries in their org (auto-set user_id)
CREATE POLICY "Users can create queries in their organization"
  ON llm_queries FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
  );

-- UPDATE: Users can update queries in their org
-- Admins and editors can update any query in org
-- Analysts and viewers can only update their own queries
CREATE POLICY "Users can update queries in their organization"
  ON llm_queries FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
    AND (
      -- Admins and editors can update any query in their org
      EXISTS (
        SELECT 1
        FROM organization_members
        WHERE user_id = auth.uid()
        AND org_id = llm_queries.org_id
        AND role IN ('admin', 'editor')
        AND deleted_at IS NULL
      )
      -- Or users can update their own queries
      OR user_id = auth.uid()
    )
  );

-- DELETE: Only admins can delete queries (soft delete)
CREATE POLICY "Admins can delete queries in their organization"
  ON llm_queries FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
      AND deleted_at IS NULL
    )
  );

-- Add comments
COMMENT ON POLICY "Users can view queries in their organization" ON llm_queries IS
  'Users can view all active queries in their organization';

COMMENT ON POLICY "Users can create queries in their organization" ON llm_queries IS
  'Users can create queries in their organization. user_id should be set by the application.';

COMMENT ON POLICY "Users can update queries in their organization" ON llm_queries IS
  'Admins and editors can update any query in their org. Analysts and viewers can only update their own queries.';

COMMENT ON POLICY "Admins can delete queries in their organization" ON llm_queries IS
  'Only admins can soft delete queries in their organization';
