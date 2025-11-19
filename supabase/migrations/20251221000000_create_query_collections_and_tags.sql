-- Migration: Create query_collections and query_tags
-- Description: Enable flexible query organization with user-defined collections and tags
-- Date: 2025-12-21

-- Table: query_collections
-- User-defined groupings for queries (e.g., "Sales Queries", "Service Queries", "Product Research")
CREATE TABLE query_collections (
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

  -- Ensure unique collection names per organization
  CONSTRAINT unique_collection_per_org UNIQUE(org_id, name)
);

-- Table: query_tags
-- Flexible tagging system for queries (e.g., "sales", "service", "location-based", "high-priority")
CREATE TABLE query_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT, -- Optional color coding
  category TEXT, -- Optional: 'business_function', 'industry', 'custom'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure unique tag names per organization
  CONSTRAINT unique_tag_per_org UNIQUE(org_id, name)
);

-- Table: query_collection_members
-- Junction table for many-to-many relationship between queries and collections
CREATE TABLE query_collection_members (
  collection_id UUID NOT NULL REFERENCES query_collections(id) ON DELETE CASCADE,
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  PRIMARY KEY (collection_id, query_id)
);

-- Table: query_tag_assignments
-- Junction table for many-to-many relationship between queries and tags
CREATE TABLE query_tag_assignments (
  query_id UUID NOT NULL REFERENCES llm_queries(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES query_tags(id) ON DELETE CASCADE,

  PRIMARY KEY (query_id, tag_id)
);

-- Indexes for performance
CREATE INDEX idx_query_collections_org_id ON query_collections(org_id);
CREATE INDEX idx_query_collections_name ON query_collections(org_id, name);
CREATE INDEX idx_query_tags_org_id ON query_tags(org_id);
CREATE INDEX idx_query_tags_name ON query_tags(org_id, name);
CREATE INDEX idx_query_tags_category ON query_tags(org_id, category) WHERE category IS NOT NULL;
CREATE INDEX idx_query_collection_members_collection_id ON query_collection_members(collection_id);
CREATE INDEX idx_query_collection_members_query_id ON query_collection_members(query_id);
CREATE INDEX idx_query_tag_assignments_query_id ON query_tag_assignments(query_id);
CREATE INDEX idx_query_tag_assignments_tag_id ON query_tag_assignments(tag_id);

-- Comments
COMMENT ON TABLE query_collections IS 'User-defined collections for organizing queries (e.g., Sales, Service, Product Research)';
COMMENT ON TABLE query_tags IS 'Flexible tagging system for categorizing queries';
COMMENT ON TABLE query_collection_members IS 'Junction table linking queries to collections (many-to-many relationship)';
COMMENT ON TABLE query_tag_assignments IS 'Junction table linking queries to tags (many-to-many relationship)';

-- RLS Policies
ALTER TABLE query_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_collection_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_tag_assignments ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view query collections in their organization
CREATE POLICY query_collections_view_policy ON query_collections
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins and editors can create query collections
CREATE POLICY query_collections_insert_policy ON query_collections
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Policy: Admins and editors can update query collections
CREATE POLICY query_collections_update_policy ON query_collections
  FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Policy: Admins can delete query collections
CREATE POLICY query_collections_delete_policy ON query_collections
  FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Policy: Users can view query tags in their organization
CREATE POLICY query_tags_view_policy ON query_tags
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins and editors can create query tags
CREATE POLICY query_tags_insert_policy ON query_tags
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Policy: Admins and editors can update query tags
CREATE POLICY query_tags_update_policy ON query_tags
  FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- Policy: Admins can delete query tags
CREATE POLICY query_tags_delete_policy ON query_tags
  FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Policy: Users can view query collection members in their organization
CREATE POLICY query_collection_members_view_policy ON query_collection_members
  FOR SELECT
  USING (
    collection_id IN (
      SELECT id FROM query_collections
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Policy: Admins and editors can manage query collection members
CREATE POLICY query_collection_members_insert_policy ON query_collection_members
  FOR INSERT
  WITH CHECK (
    collection_id IN (
      SELECT id FROM query_collections
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
      )
    )
  );

CREATE POLICY query_collection_members_delete_policy ON query_collection_members
  FOR DELETE
  USING (
    collection_id IN (
      SELECT id FROM query_collections
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
      )
    )
  );

-- Policy: Users can view query tag assignments in their organization
CREATE POLICY query_tag_assignments_view_policy ON query_tag_assignments
  FOR SELECT
  USING (
    tag_id IN (
      SELECT id FROM query_tags
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Policy: Admins and editors can manage query tag assignments
CREATE POLICY query_tag_assignments_insert_policy ON query_tag_assignments
  FOR INSERT
  WITH CHECK (
    tag_id IN (
      SELECT id FROM query_tags
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
      )
    )
  );

CREATE POLICY query_tag_assignments_delete_policy ON query_tag_assignments
  FOR DELETE
  USING (
    tag_id IN (
      SELECT id FROM query_tags
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
      )
    )
  );

-- Migration rollback (if needed)
-- DROP TABLE IF EXISTS query_tag_assignments CASCADE;
-- DROP TABLE IF EXISTS query_collection_members CASCADE;
-- DROP TABLE IF EXISTS query_tags CASCADE;
-- DROP TABLE IF EXISTS query_collections CASCADE;

