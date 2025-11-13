-- Migration: Add created_by and deleted_at to content_library
-- Description: Add user tracking and soft delete support for content library
-- Date: 2025-11-13

-- Add created_by column to track who added the content
ALTER TABLE content_library
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Add deleted_at column for soft delete
ALTER TABLE content_library
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Add indexes
CREATE INDEX IF NOT EXISTS idx_content_library_created_by
  ON content_library(created_by) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_content_library_active
  ON content_library(id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_content_library_org_active
  ON content_library(organization_id, content_type) WHERE deleted_at IS NULL;

-- Update RLS policies to exclude deleted content
DROP POLICY IF EXISTS "Users can view own organization content" ON content_library;

CREATE POLICY "Users can view own organization content"
  ON content_library FOR SELECT
  USING (
    organization_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- Update INSERT policy to set created_by
DROP POLICY IF EXISTS "Users can insert own organization content" ON content_library;

CREATE POLICY "Users can insert own organization content"
  ON content_library FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
  );

-- Update UPDATE policy to exclude deleted
DROP POLICY IF EXISTS "Users can update own organization content" ON content_library;

CREATE POLICY "Users can update own organization content"
  ON content_library FOR UPDATE
  USING (
    organization_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- Replace DELETE policy with soft delete via UPDATE
DROP POLICY IF EXISTS "Users can delete own organization content" ON content_library;

CREATE POLICY "Admins can delete own organization content"
  ON content_library FOR UPDATE
  USING (
    organization_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
      AND deleted_at IS NULL
    )
  );

-- Add comments
COMMENT ON COLUMN content_library.created_by IS 'User who added this content to the library';
COMMENT ON COLUMN content_library.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';

-- Migration rollback (if needed)
-- ALTER TABLE content_library DROP COLUMN IF EXISTS created_by;
-- ALTER TABLE content_library DROP COLUMN IF EXISTS deleted_at;
-- DROP INDEX IF EXISTS idx_content_library_created_by;
-- DROP INDEX IF EXISTS idx_content_library_active;
-- DROP INDEX IF EXISTS idx_content_library_org_active;
