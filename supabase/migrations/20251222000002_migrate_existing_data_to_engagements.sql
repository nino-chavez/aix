-- ============================================================================
-- Migration: Migrate Existing Data to Client Engagements
-- Description: Create default "Default Client Engagement" for each existing organization
--              and migrate existing brands to the default engagement
-- Date: 2025-12-22
-- ============================================================================

-- ============================================================================
-- Create Default Client Engagement for Each Organization
-- ============================================================================

-- Insert default engagement for each organization that doesn't have one
INSERT INTO client_engagements (
  org_id,
  name,
  status,
  created_at,
  updated_at
)
SELECT DISTINCT
  o.id AS org_id,
  'Default Client Engagement' AS name,
  'active' AS status,
  NOW() AS created_at,
  NOW() AS updated_at
FROM organizations o
WHERE NOT EXISTS (
  SELECT 1 FROM client_engagements ce
  WHERE ce.org_id = o.id
  AND ce.name = 'Default Client Engagement'
);

-- ============================================================================
-- Migrate Existing Brands to Default Engagement
-- ============================================================================

-- Update all existing brands (where client_engagement_id IS NULL) to point to their org's default engagement
UPDATE brand_definitions bd
SET client_engagement_id = (
  SELECT ce.id
  FROM client_engagements ce
  WHERE ce.org_id = bd.org_id
  AND ce.name = 'Default Client Engagement'
  LIMIT 1
)
WHERE bd.client_engagement_id IS NULL
AND EXISTS (
  SELECT 1 FROM client_engagements ce
  WHERE ce.org_id = bd.org_id
  AND ce.name = 'Default Client Engagement'
);

-- ============================================================================
-- Optional: Set client_engagement_id on existing queries
-- ============================================================================

-- For queries that have a brand_id, we can infer the engagement from the brand
UPDATE llm_queries lq
SET client_engagement_id = (
  SELECT bd.client_engagement_id
  FROM brand_definitions bd
  WHERE bd.id = lq.brand_id
  LIMIT 1
)
WHERE lq.client_engagement_id IS NULL
AND lq.brand_id IS NOT NULL
AND EXISTS (
  SELECT 1 FROM brand_definitions bd
  WHERE bd.id = lq.brand_id
  AND bd.client_engagement_id IS NOT NULL
);

-- For queries without brand_id but with org_id, assign to default engagement
UPDATE llm_queries lq
SET client_engagement_id = (
  SELECT ce.id
  FROM client_engagements ce
  WHERE ce.org_id = lq.org_id
  AND ce.name = 'Default Client Engagement'
  LIMIT 1
)
WHERE lq.client_engagement_id IS NULL
AND EXISTS (
  SELECT 1 FROM client_engagements ce
  WHERE ce.org_id = lq.org_id
  AND ce.name = 'Default Client Engagement'
);

-- ============================================================================
-- Verification Query (for manual checking)
-- ============================================================================

-- Uncomment to verify migration:
-- SELECT 
--   o.name AS org_name,
--   COUNT(DISTINCT ce.id) AS engagement_count,
--   COUNT(DISTINCT bd.id) AS brand_count,
--   COUNT(DISTINCT CASE WHEN bd.client_engagement_id IS NOT NULL THEN bd.id END) AS brands_with_engagement,
--   COUNT(DISTINCT lq.id) AS query_count,
--   COUNT(DISTINCT CASE WHEN lq.client_engagement_id IS NOT NULL THEN lq.id END) AS queries_with_engagement
-- FROM organizations o
-- LEFT JOIN client_engagements ce ON ce.org_id = o.id
-- LEFT JOIN brand_definitions bd ON bd.org_id = o.id
-- LEFT JOIN llm_queries lq ON lq.org_id = o.id
-- GROUP BY o.id, o.name;

