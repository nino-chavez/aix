-- ============================================================================
-- Migration: Create Client Engagements
-- Description: Add client_engagements table to support multi-client consultant workflows
-- Date: 2025-12-22
-- Purpose: Enable consultants to work with multiple clients (e.g., Microsoft, Signet Jewelers)
--          in isolated contexts with easy switching between engagements
-- ============================================================================

-- ============================================================================
-- Client Engagements Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS client_engagements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL, -- "Microsoft Stores", "Signet Jewelers"
  client_domain TEXT, -- Primary domain for this client
  industry_category TEXT, -- "Electronics Retail", "Jewelry & Luxury"
  status TEXT CHECK (status IN ('active', 'archived', 'completed')) DEFAULT 'active',
  engagement_start_date DATE,
  engagement_end_date DATE,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_client_name_per_org UNIQUE(org_id, name)
);

-- Indexes for client_engagements
CREATE INDEX idx_client_engagements_org_id ON client_engagements(org_id);
CREATE INDEX idx_client_engagements_status ON client_engagements(org_id, status);
CREATE INDEX idx_client_engagements_industry ON client_engagements(org_id, industry_category) WHERE industry_category IS NOT NULL;

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_client_engagements_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER client_engagements_updated_at
  BEFORE UPDATE ON client_engagements
  FOR EACH ROW
  EXECUTE FUNCTION update_client_engagements_updated_at();

COMMENT ON TABLE client_engagements IS 'Client engagements represent consultant work for specific clients, enabling multi-client workflows';
COMMENT ON COLUMN client_engagements.name IS 'Client engagement name (e.g., "Microsoft Stores", "Signet Jewelers")';
COMMENT ON COLUMN client_engagements.client_domain IS 'Primary domain for this client engagement';
COMMENT ON COLUMN client_engagements.industry_category IS 'Industry classification for the client';
COMMENT ON COLUMN client_engagements.status IS 'Engagement status: active, archived, or completed';

-- ============================================================================
-- Add client_engagement_id to brand_definitions
-- ============================================================================

ALTER TABLE brand_definitions
ADD COLUMN client_engagement_id UUID REFERENCES client_engagements(id) ON DELETE CASCADE;

CREATE INDEX idx_brand_definitions_client_engagement ON brand_definitions(client_engagement_id);
CREATE INDEX idx_brand_definitions_org_engagement ON brand_definitions(org_id, client_engagement_id) WHERE client_engagement_id IS NOT NULL;

COMMENT ON COLUMN brand_definitions.client_engagement_id IS 'Client engagement this brand belongs to. NULL for backward compatibility with existing brands.';

-- ============================================================================
-- Add client_engagement_id to llm_queries
-- ============================================================================

ALTER TABLE llm_queries
ADD COLUMN client_engagement_id UUID REFERENCES client_engagements(id) ON DELETE SET NULL;

CREATE INDEX idx_llm_queries_client_engagement ON llm_queries(client_engagement_id);
CREATE INDEX idx_llm_queries_org_engagement ON llm_queries(org_id, client_engagement_id) WHERE client_engagement_id IS NOT NULL;

COMMENT ON COLUMN llm_queries.client_engagement_id IS 'Client engagement this query belongs to. NULL for backward compatibility with existing queries.';

-- ============================================================================
-- RLS Policies for client_engagements
-- ============================================================================

ALTER TABLE client_engagements ENABLE ROW LEVEL SECURITY;

-- Users can view engagements in their org
CREATE POLICY "Users can view engagements in their org"
  ON client_engagements FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Editors can create engagements
CREATE POLICY "Editors can create engagements"
  ON client_engagements FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Editors can update engagements
CREATE POLICY "Editors can update engagements"
  ON client_engagements FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Admins can delete engagements
CREATE POLICY "Admins can delete engagements"
  ON client_engagements FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

