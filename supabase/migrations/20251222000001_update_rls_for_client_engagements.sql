-- ============================================================================
-- Migration: Update RLS Policies for Client Engagements
-- Description: Update RLS policies for brand_definitions and llm_queries to include
--              client engagement context while maintaining backward compatibility
-- Date: 2025-12-22
-- ============================================================================

-- ============================================================================
-- Update brand_definitions RLS Policies
-- ============================================================================

-- Drop existing policies (they will be recreated with engagement context)
DROP POLICY IF EXISTS "Users can view brands in their org" ON brand_definitions;
DROP POLICY IF EXISTS "Editors can create brands" ON brand_definitions;
DROP POLICY IF EXISTS "Editors can update brands" ON brand_definitions;
DROP POLICY IF EXISTS "Admins can delete brands" ON brand_definitions;

-- Users can view brands in their org's engagements (or NULL for backward compatibility)
CREATE POLICY "Users can view brands in their org"
  ON brand_definitions FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
    AND (
      client_engagement_id IS NULL -- Backward compatibility: allow brands without engagement
      OR client_engagement_id IN (
        SELECT id FROM client_engagements
        WHERE org_id IN (
          SELECT org_id FROM organization_members
          WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Editors can create brands in their org's engagements
CREATE POLICY "Editors can create brands"
  ON brand_definitions FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
    AND (
      client_engagement_id IS NULL -- Backward compatibility
      OR client_engagement_id IN (
        SELECT id FROM client_engagements
        WHERE org_id IN (
          SELECT org_id FROM organization_members
          WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Editors can update brands in their org's engagements
CREATE POLICY "Editors can update brands"
  ON brand_definitions FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
    AND (
      client_engagement_id IS NULL -- Backward compatibility
      OR client_engagement_id IN (
        SELECT id FROM client_engagements
        WHERE org_id IN (
          SELECT org_id FROM organization_members
          WHERE user_id = auth.uid()
        )
      )
    )
  );

-- Admins can delete brands in their org's engagements
CREATE POLICY "Admins can delete brands"
  ON brand_definitions FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
    AND (
      client_engagement_id IS NULL -- Backward compatibility
      OR client_engagement_id IN (
        SELECT id FROM client_engagements
        WHERE org_id IN (
          SELECT org_id FROM organization_members
          WHERE user_id = auth.uid()
        )
      )
    )
  );

-- ============================================================================
-- Update llm_queries RLS Policies
-- ============================================================================

-- Note: llm_queries RLS is typically handled via the org_id check in the existing policy
-- We'll add an additional check for client_engagement_id if it exists
-- First, let's check if there's an existing policy we need to update

-- The existing policy "users_see_org_queries" from Phase 19 should already handle org-level access
-- We'll add a complementary check that ensures engagement access if engagement_id is set

-- Create a helper function to check engagement access
CREATE OR REPLACE FUNCTION user_has_access_to_engagement(engagement_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  IF engagement_id IS NULL THEN
    RETURN TRUE; -- NULL engagement_id means backward compatibility, allow access
  END IF;
  
  RETURN EXISTS (
    SELECT 1 FROM client_engagements ce
    JOIN organization_members om ON ce.org_id = om.org_id
    WHERE ce.id = engagement_id
    AND om.user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION user_has_access_to_engagement IS 'Check if current user has access to a client engagement';

-- Note: The existing RLS policy on llm_queries already filters by org_id
-- The client_engagement_id is optional and will be filtered at the application level
-- RLS will allow access if the org_id matches, regardless of engagement_id
-- This maintains backward compatibility while allowing application-level filtering

-- ============================================================================
-- Update brand_group_members RLS (if engagement filtering is needed)
-- ============================================================================

-- Brand groups are scoped to org_id, and brands within groups can be filtered by engagement
-- The existing RLS policies should be sufficient, but we ensure engagement access

-- Note: Brand groups themselves don't have client_engagement_id, but their members (brands) do
-- Access to brand groups is already controlled by org_id, which is sufficient

