-- Migration: Add created_by to batch_executions
-- Description: Add user tracking for batch executions
-- Date: 2025-11-13

-- Add created_by column to track who created the batch
ALTER TABLE batch_executions
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Add index for user's batches
CREATE INDEX IF NOT EXISTS idx_batch_executions_created_by
  ON batch_executions(created_by) WHERE deleted_at IS NULL;

-- Add composite index for org + user batches
CREATE INDEX IF NOT EXISTS idx_batch_executions_org_user
  ON batch_executions(org_id, created_by) WHERE deleted_at IS NULL;

-- Add composite index for org + status (common query pattern)
CREATE INDEX IF NOT EXISTS idx_batch_executions_org_status
  ON batch_executions(org_id, status) WHERE deleted_at IS NULL;

-- Update RLS policies to use created_by
-- Drop existing policies
DROP POLICY IF EXISTS "Users can view batch executions in their org" ON batch_executions;
DROP POLICY IF EXISTS "Users can insert batch executions in their org" ON batch_executions;
DROP POLICY IF EXISTS "Users can update batch executions in their org" ON batch_executions;

-- SELECT: Users can view batches in their org
CREATE POLICY "Users can view batch executions in their org"
  ON batch_executions FOR SELECT
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- INSERT: Users can create batches in their org
CREATE POLICY "Users can insert batch executions in their org"
  ON batch_executions FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
  );

-- UPDATE: Users can update their own batches, admins can update any
CREATE POLICY "Users can update batch executions in their org"
  ON batch_executions FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
    AND (
      -- Admins can update any batch
      EXISTS (
        SELECT 1
        FROM organization_members
        WHERE user_id = auth.uid()
        AND org_id = batch_executions.org_id
        AND role = 'admin'
        AND deleted_at IS NULL
      )
      -- Or users can update their own batches
      OR created_by = auth.uid()
    )
  );

-- Add comment
COMMENT ON COLUMN batch_executions.created_by IS 'User who created this batch execution';

-- Migration rollback (if needed)
-- ALTER TABLE batch_executions DROP COLUMN IF EXISTS created_by;
-- DROP INDEX IF EXISTS idx_batch_executions_created_by;
-- DROP INDEX IF EXISTS idx_batch_executions_org_user;
-- DROP INDEX IF EXISTS idx_batch_executions_org_status;
