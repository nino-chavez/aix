/**
 * Add Brand Association to Library Tables
 *
 * Purpose: Enable brand-specific library filtering for multi-client consultants
 *
 * Changes:
 * - Add brand_id column to prompt_templates
 * - Add brand_id column to query_sets
 * - Create indexes for efficient brand filtering
 * - Update RLS policies to include brand filtering
 */

-- Add brand_id to prompt_templates
ALTER TABLE prompt_templates
ADD COLUMN IF NOT EXISTS brand_id UUID REFERENCES brand_definitions(id) ON DELETE SET NULL;

-- Add brand_id to query_sets
ALTER TABLE query_sets
ADD COLUMN IF NOT EXISTS brand_id UUID REFERENCES brand_definitions(id) ON DELETE SET NULL;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_prompt_templates_brand_id
ON prompt_templates(brand_id);

CREATE INDEX IF NOT EXISTS idx_prompt_templates_org_brand
ON prompt_templates(org_id, brand_id);

CREATE INDEX IF NOT EXISTS idx_query_sets_brand_id
ON query_sets(brand_id);

CREATE INDEX IF NOT EXISTS idx_query_sets_org_brand
ON query_sets(org_id, brand_id);

-- Comment columns
COMMENT ON COLUMN prompt_templates.brand_id IS 'Optional brand association for brand-specific templates';
COMMENT ON COLUMN query_sets.brand_id IS 'Optional brand association for brand-specific query sets';

-- Note: RLS policies already filter by org_id, which ensures brand_id filtering works correctly
-- since brands are organization-scoped
