-- Phase 22 Sprint 2: Saved Views & Filters
-- Enable users to save dashboard configurations for quick access

-- =====================================================
-- TABLES
-- =====================================================

-- Saved view configurations
CREATE TABLE saved_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- View metadata
  view_name TEXT NOT NULL,
  description TEXT,
  view_type TEXT NOT NULL, -- 'queries', 'citations', 'analytics', 'brands', 'prompts', etc.

  -- Configuration (stored as JSONB for flexibility)
  config JSONB NOT NULL DEFAULT '{}', -- filters, columns, sorting, grouping, etc.

  -- Access control
  visibility TEXT NOT NULL DEFAULT 'private', -- 'private', 'team', 'org'
  shared_with UUID[] DEFAULT '{}', -- Array of user IDs for explicit sharing

  -- Settings
  is_default BOOLEAN NOT NULL DEFAULT false, -- User's default view
  is_pinned BOOLEAN NOT NULL DEFAULT false, -- Pin to top of view list

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ, -- Track usage
  access_count INTEGER NOT NULL DEFAULT 0, -- Track popularity

  -- Constraints
  CONSTRAINT valid_view_type CHECK (
    view_type IN (
      'queries', 'citations', 'analytics', 'brands', 'prompts',
      'tests', 'experiments', 'recommendations', 'costs', 'team'
    )
  ),
  CONSTRAINT valid_visibility CHECK (visibility IN ('private', 'team', 'org')),
  CONSTRAINT view_name_not_empty CHECK (char_length(view_name) > 0)
);

-- View filters (detailed filter definitions)
CREATE TABLE view_filters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  view_id UUID NOT NULL REFERENCES saved_views(id) ON DELETE CASCADE,

  -- Filter definition
  field_name TEXT NOT NULL, -- e.g., 'status', 'provider', 'created_at'
  operator TEXT NOT NULL, -- 'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains', 'between'
  value JSONB NOT NULL, -- Stored as JSONB to support arrays and complex values

  -- Filter metadata
  filter_order INTEGER NOT NULL DEFAULT 0, -- Display order
  is_active BOOLEAN NOT NULL DEFAULT true, -- Can temporarily disable filters

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT valid_operator CHECK (
    operator IN ('eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'nin', 'contains', 'between', 'exists', 'regex')
  )
);

-- View shares (explicit sharing with users)
CREATE TABLE view_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  view_id UUID NOT NULL REFERENCES saved_views(id) ON DELETE CASCADE,
  shared_with_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Share settings
  can_edit BOOLEAN NOT NULL DEFAULT false, -- Can modify the view
  can_reshare BOOLEAN NOT NULL DEFAULT false, -- Can share with others

  -- Timestamps
  shared_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_accessed_at TIMESTAMPTZ,

  -- Constraints
  UNIQUE(view_id, shared_with_user_id)
);

-- =====================================================
-- INDEXES
-- =====================================================

-- Saved views indexes
CREATE INDEX idx_saved_views_org ON saved_views(organization_id);
CREATE INDEX idx_saved_views_creator ON saved_views(created_by);
CREATE INDEX idx_saved_views_type ON saved_views(view_type);
CREATE INDEX idx_saved_views_visibility ON saved_views(visibility);
CREATE INDEX idx_saved_views_default ON saved_views(created_by, is_default) WHERE is_default = true;
CREATE INDEX idx_saved_views_pinned ON saved_views(created_by, is_pinned) WHERE is_pinned = true;
CREATE INDEX idx_saved_views_accessed ON saved_views(last_accessed_at DESC NULLS LAST);

-- View filters indexes
CREATE INDEX idx_view_filters_view ON view_filters(view_id);
CREATE INDEX idx_view_filters_field ON view_filters(field_name);
CREATE INDEX idx_view_filters_order ON view_filters(view_id, filter_order);

-- View shares indexes
CREATE INDEX idx_view_shares_view ON view_shares(view_id);
CREATE INDEX idx_view_shares_user ON view_shares(shared_with_user_id);
CREATE INDEX idx_view_shares_sharer ON view_shares(shared_by_user_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

ALTER TABLE saved_views ENABLE ROW LEVEL SECURITY;
ALTER TABLE view_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE view_shares ENABLE ROW LEVEL SECURITY;

-- Saved views policies
CREATE POLICY "Users can view own views"
  ON saved_views FOR SELECT
  USING (
    created_by = auth.uid()
    OR visibility = 'org' AND organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
    )
    OR id IN (
      SELECT view_id FROM view_shares WHERE shared_with_user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create views in their org"
  ON saved_views FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
    )
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can update own views"
  ON saved_views FOR UPDATE
  USING (
    created_by = auth.uid()
    OR id IN (
      SELECT view_id FROM view_shares
      WHERE shared_with_user_id = auth.uid() AND can_edit = true
    )
  );

CREATE POLICY "Users can delete own views"
  ON saved_views FOR DELETE
  USING (created_by = auth.uid());

-- View filters policies
CREATE POLICY "Users can manage filters for accessible views"
  ON view_filters FOR ALL
  USING (
    view_id IN (
      SELECT id FROM saved_views
      WHERE created_by = auth.uid()
      OR id IN (
        SELECT view_id FROM view_shares
        WHERE shared_with_user_id = auth.uid() AND can_edit = true
      )
    )
  );

-- View shares policies
CREATE POLICY "Users can view shares for their views"
  ON view_shares FOR SELECT
  USING (
    view_id IN (SELECT id FROM saved_views WHERE created_by = auth.uid())
    OR shared_with_user_id = auth.uid()
  );

CREATE POLICY "View owners can manage shares"
  ON view_shares FOR ALL
  USING (
    view_id IN (SELECT id FROM saved_views WHERE created_by = auth.uid())
  );

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Update last_accessed_at and increment access_count
CREATE OR REPLACE FUNCTION update_view_access(p_view_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE saved_views
  SET
    last_accessed_at = now(),
    access_count = access_count + 1
  WHERE id = p_view_id;
END;
$$;

-- Get popular views for an organization
CREATE OR REPLACE FUNCTION get_popular_views(
  p_org_id UUID,
  p_view_type TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  view_id UUID,
  view_name TEXT,
  view_type TEXT,
  access_count INTEGER,
  created_by UUID,
  creator_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sv.id,
    sv.view_name,
    sv.view_type,
    sv.access_count,
    sv.created_by,
    up.full_name
  FROM saved_views sv
  LEFT JOIN user_profiles up ON sv.created_by = up.id
  WHERE sv.organization_id = p_org_id
    AND sv.visibility = 'org'
    AND (p_view_type IS NULL OR sv.view_type = p_view_type)
    AND sv.access_count > 0
  ORDER BY sv.access_count DESC, sv.created_at DESC
  LIMIT p_limit;
END;
$$;

-- Get user's default view for a type
CREATE OR REPLACE FUNCTION get_default_view(
  p_user_id UUID,
  p_view_type TEXT
)
RETURNS TABLE (
  view_id UUID,
  view_name TEXT,
  config JSONB
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    sv.id,
    sv.view_name,
    sv.config
  FROM saved_views sv
  WHERE sv.created_by = p_user_id
    AND sv.view_type = p_view_type
    AND sv.is_default = true
  LIMIT 1;
END;
$$;

-- Clone a view (for sharing/forking)
CREATE OR REPLACE FUNCTION clone_view(
  p_source_view_id UUID,
  p_new_owner_id UUID,
  p_new_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_view_id UUID;
  v_org_id UUID;
BEGIN
  -- Get organization from source view
  SELECT organization_id INTO v_org_id
  FROM saved_views
  WHERE id = p_source_view_id;

  -- Create new view
  INSERT INTO saved_views (
    organization_id,
    created_by,
    view_name,
    description,
    view_type,
    config,
    visibility
  )
  SELECT
    v_org_id,
    p_new_owner_id,
    p_new_name,
    description,
    view_type,
    config,
    'private' -- Always create clones as private
  FROM saved_views
  WHERE id = p_source_view_id
  RETURNING id INTO v_new_view_id;

  -- Clone filters
  INSERT INTO view_filters (
    view_id,
    field_name,
    operator,
    value,
    filter_order,
    is_active
  )
  SELECT
    v_new_view_id,
    field_name,
    operator,
    value,
    filter_order,
    is_active
  FROM view_filters
  WHERE view_id = p_source_view_id;

  RETURN v_new_view_id;
END;
$$;

-- Get shared views count for a user
CREATE OR REPLACE FUNCTION get_shared_views_count(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  SELECT COUNT(*)::INTEGER INTO v_count
  FROM view_shares
  WHERE shared_with_user_id = p_user_id;

  RETURN v_count;
END;
$$;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_saved_views_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER saved_views_updated_at
  BEFORE UPDATE ON saved_views
  FOR EACH ROW
  EXECUTE FUNCTION update_saved_views_updated_at();

-- Ensure only one default view per user per type
CREATE OR REPLACE FUNCTION enforce_single_default_view()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.is_default = true THEN
    -- Unset any other default views for this user and type
    UPDATE saved_views
    SET is_default = false
    WHERE created_by = NEW.created_by
      AND view_type = NEW.view_type
      AND id != NEW.id
      AND is_default = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_default_view
  AFTER INSERT OR UPDATE OF is_default ON saved_views
  FOR EACH ROW
  WHEN (NEW.is_default = true)
  EXECUTE FUNCTION enforce_single_default_view();

-- =====================================================
-- COMMENTS
-- =====================================================

COMMENT ON TABLE saved_views IS 'User-defined view configurations for quick access to filtered/sorted data';
COMMENT ON TABLE view_filters IS 'Detailed filter definitions for saved views';
COMMENT ON TABLE view_shares IS 'Explicit view sharing between users';

COMMENT ON COLUMN saved_views.config IS 'JSONB configuration: {filters, columns, sorting, grouping, dateRange, etc}';
COMMENT ON COLUMN saved_views.visibility IS 'Access level: private (only creator), team (same role), org (all members)';
COMMENT ON COLUMN saved_views.is_default IS 'User default view for this type (only one per user per type)';

-- =====================================================
-- GRANTS
-- =====================================================

-- Grant access to authenticated users
GRANT SELECT, INSERT, UPDATE, DELETE ON saved_views TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON view_filters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON view_shares TO authenticated;

-- Grant function execution
GRANT EXECUTE ON FUNCTION update_view_access(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_popular_views(UUID, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION get_default_view(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION clone_view(UUID, UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_shared_views_count(UUID) TO authenticated;
