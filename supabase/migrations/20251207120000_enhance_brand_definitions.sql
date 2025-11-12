-- Migration: Enhance brand_definitions with industry taxonomy
-- Description: Add fields for better brand organization and categorization
-- Date: 2025-12-07

-- Add industry taxonomy fields
ALTER TABLE brand_definitions
ADD COLUMN industry_category TEXT, -- Standardized industry (e.g., "Electronics Retail", "Healthcare", "SaaS")
ADD COLUMN client_type TEXT CHECK (client_type IN ('direct', 'consulting_client', 'competitor', 'other')),
ADD COLUMN is_active BOOLEAN DEFAULT true,
ADD COLUMN logo_url TEXT, -- Optional brand logo for UI
ADD COLUMN website_url TEXT, -- Primary website
ADD COLUMN notes TEXT; -- Internal notes about the brand/client

-- Update metadata column comment
COMMENT ON COLUMN brand_definitions.metadata IS 'Flexible JSONB storage for custom client data (e.g., contract details, account manager, engagement dates)';

-- Add indexes for common queries
CREATE INDEX idx_brand_definitions_industry_category ON brand_definitions(org_id, industry_category) WHERE industry_category IS NOT NULL;
CREATE INDEX idx_brand_definitions_client_type ON brand_definitions(org_id, client_type) WHERE client_type IS NOT NULL;
CREATE INDEX idx_brand_definitions_is_active ON brand_definitions(org_id, is_active);

-- Add comments
COMMENT ON COLUMN brand_definitions.industry_category IS 'Standardized industry classification for benchmarking and grouping';
COMMENT ON COLUMN brand_definitions.client_type IS 'Type of brand relationship (direct client, consulting client, competitor, etc.)';
COMMENT ON COLUMN brand_definitions.is_active IS 'Whether brand is actively tracked (allows soft delete without losing history)';
COMMENT ON COLUMN brand_definitions.logo_url IS 'URL to brand logo for display in UI';
COMMENT ON COLUMN brand_definitions.website_url IS 'Primary website URL for the brand';
COMMENT ON COLUMN brand_definitions.notes IS 'Internal notes about the brand/client relationship';

-- Create a helper view for active brands with group membership
CREATE OR REPLACE VIEW active_brands_with_groups AS
SELECT
  bd.id,
  bd.org_id,
  bd.brand_name,
  bd.domain,
  bd.industry_category,
  bd.client_type,
  bd.logo_url,
  bd.website_url,
  bd.is_your_brand,
  bd.is_competitor,
  bd.created_at,
  bd.updated_at,
  COALESCE(
    json_agg(
      json_build_object(
        'group_id', bg.id,
        'group_name', bg.name,
        'group_color', bg.color
      )
    ) FILTER (WHERE bg.id IS NOT NULL),
    '[]'::json
  ) AS groups
FROM brand_definitions bd
LEFT JOIN brand_group_members bgm ON bd.id = bgm.brand_id
LEFT JOIN brand_groups bg ON bgm.brand_group_id = bg.id
WHERE bd.is_active = true
GROUP BY bd.id, bd.org_id, bd.brand_name, bd.domain, bd.industry_category,
         bd.client_type, bd.logo_url, bd.website_url, bd.is_your_brand,
         bd.is_competitor, bd.created_at, bd.updated_at;

COMMENT ON VIEW active_brands_with_groups IS 'Active brands with their group memberships for easy querying';

-- Industry category taxonomy (reference - not enforced)
-- Common values:
-- - Electronics Retail
-- - Jewelry & Luxury
-- - Healthcare & Pharmaceuticals
-- - B2B SaaS
-- - Professional Services
-- - E-commerce
-- - Financial Services
-- - Technology
-- - Consumer Goods
-- - Hospitality & Travel

-- Migration rollback (if needed)
-- DROP VIEW IF EXISTS active_brands_with_groups;
-- ALTER TABLE brand_definitions
--   DROP COLUMN IF EXISTS industry_category,
--   DROP COLUMN IF EXISTS client_type,
--   DROP COLUMN IF EXISTS is_active,
--   DROP COLUMN IF EXISTS logo_url,
--   DROP COLUMN IF EXISTS website_url,
--   DROP COLUMN IF EXISTS notes;
