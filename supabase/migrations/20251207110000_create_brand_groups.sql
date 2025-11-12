-- Migration: Create brand_groups for organizing brands
-- Description: Enable consultants to group brands by industry, category, or custom criteria
-- Date: 2025-12-07

-- Table: brand_groups
-- Allows organizing brands into groups (e.g., "Electronics Retailers", "Jewelry Brands")
CREATE TABLE brand_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT, -- Hex color for UI theming (e.g., "#5B7CFF")
  icon TEXT, -- Optional icon identifier
  metadata JSONB DEFAULT '{}', -- Flexible storage for custom attributes
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure unique group names per organization
  CONSTRAINT unique_brand_group_per_org UNIQUE(org_id, name)
);

-- Table: brand_group_members
-- Junction table for many-to-many relationship between brands and groups
CREATE TABLE brand_group_members (
  brand_group_id UUID NOT NULL REFERENCES brand_groups(id) ON DELETE CASCADE,
  brand_id UUID NOT NULL REFERENCES brand_definitions(id) ON DELETE CASCADE,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  added_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  PRIMARY KEY (brand_group_id, brand_id)
);

-- Indexes for performance
CREATE INDEX idx_brand_groups_org_id ON brand_groups(org_id);
CREATE INDEX idx_brand_group_members_brand_id ON brand_group_members(brand_id);
CREATE INDEX idx_brand_group_members_group_id ON brand_group_members(brand_group_id);

-- Comments
COMMENT ON TABLE brand_groups IS 'Organize brands into custom groups for consultant workflows (e.g., industry categories, client portfolios)';
COMMENT ON TABLE brand_group_members IS 'Junction table linking brands to groups (many-to-many relationship)';

-- RLS Policies
ALTER TABLE brand_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE brand_group_members ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view brand groups in their organization
CREATE POLICY brand_groups_view_policy ON brand_groups
  FOR SELECT
  USING (
    org_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins and editors can create brand groups
CREATE POLICY brand_groups_insert_policy ON brand_groups
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Policy: Admins and editors can update brand groups
CREATE POLICY brand_groups_update_policy ON brand_groups
  FOR UPDATE
  USING (
    org_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Policy: Admins can delete brand groups
CREATE POLICY brand_groups_delete_policy ON brand_groups
  FOR DELETE
  USING (
    org_id IN (
      SELECT organization_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Policy: Users can view brand group members in their organization
CREATE POLICY brand_group_members_view_policy ON brand_group_members
  FOR SELECT
  USING (
    brand_group_id IN (
      SELECT id FROM brand_groups
      WHERE org_id IN (
        SELECT organization_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Policy: Admins and editors can manage brand group members
CREATE POLICY brand_group_members_insert_policy ON brand_group_members
  FOR INSERT
  WITH CHECK (
    brand_group_id IN (
      SELECT id FROM brand_groups
      WHERE org_id IN (
        SELECT organization_id FROM organization_members
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
      )
    )
  );

CREATE POLICY brand_group_members_delete_policy ON brand_group_members
  FOR DELETE
  USING (
    brand_group_id IN (
      SELECT id FROM brand_groups
      WHERE org_id IN (
        SELECT organization_id FROM organization_members
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
      )
    )
  );

-- Migration rollback (if needed)
-- DROP TABLE IF EXISTS brand_group_members CASCADE;
-- DROP TABLE IF EXISTS brand_groups CASCADE;
