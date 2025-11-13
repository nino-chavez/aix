-- Migration: Add deleted_at to prompt_templates for soft delete
-- Description: Enable soft delete for prompt templates
-- Date: 2025-11-13

-- Add deleted_at column
ALTER TABLE prompt_templates
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- Add index for active templates (excluding deleted)
CREATE INDEX IF NOT EXISTS idx_prompt_templates_active
  ON prompt_templates(id) WHERE deleted_at IS NULL;

-- Add composite index for org + active templates
CREATE INDEX IF NOT EXISTS idx_prompt_templates_org_active
  ON prompt_templates(org_id, is_latest) WHERE deleted_at IS NULL AND is_latest = true;

-- Update RLS policies to exclude deleted templates
DROP POLICY IF EXISTS "Users can view their organization's prompt templates" ON prompt_templates;

CREATE POLICY "Users can view their organization's prompt templates"
  ON prompt_templates FOR SELECT
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
      AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- Add comment
COMMENT ON COLUMN prompt_templates.deleted_at IS 'Soft delete timestamp. NULL = active, NOT NULL = deleted';

-- Migration rollback (if needed)
-- ALTER TABLE prompt_templates DROP COLUMN IF EXISTS deleted_at;
-- DROP INDEX IF EXISTS idx_prompt_templates_active;
-- DROP INDEX IF EXISTS idx_prompt_templates_org_active;
