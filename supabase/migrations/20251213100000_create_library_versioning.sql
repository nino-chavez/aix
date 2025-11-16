/**
 * Library Versioning Schema
 * Track version history for query sets and prompt templates
 */

-- ============================================================================
-- Table: library_item_versions
-- Version history for query sets and templates
-- ============================================================================

CREATE TABLE library_item_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Item identification
  item_type TEXT NOT NULL CHECK (item_type IN ('query_set', 'prompt_template')),
  item_id UUID NOT NULL, -- Reference to query_sets or prompt_templates

  -- Version info
  version_number INTEGER NOT NULL,
  is_current BOOLEAN DEFAULT false,

  -- Content snapshot
  name TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL, -- Full content snapshot (queries array, template text, etc.)

  -- Metadata snapshot
  tags TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Change tracking
  change_summary TEXT, -- Brief description of what changed
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  change_type TEXT CHECK (change_type IN ('create', 'update', 'restore', 'auto_save')),

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(item_type, item_id, version_number)
);

-- Indexes for performance
CREATE INDEX idx_library_versions_item ON library_item_versions(item_type, item_id);
CREATE INDEX idx_library_versions_org_id ON library_item_versions(organization_id);
CREATE INDEX idx_library_versions_created_at ON library_item_versions(created_at DESC);
CREATE INDEX idx_library_versions_changed_by ON library_item_versions(changed_by);
CREATE INDEX idx_library_versions_is_current ON library_item_versions(is_current) WHERE is_current = true;

-- ============================================================================
-- Table: library_version_diffs
-- Detailed diff information between versions
-- ============================================================================

CREATE TABLE library_version_diffs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Version references
  from_version_id UUID NOT NULL REFERENCES library_item_versions(id) ON DELETE CASCADE,
  to_version_id UUID NOT NULL REFERENCES library_item_versions(id) ON DELETE CASCADE,

  -- Diff data
  diff_type TEXT NOT NULL CHECK (diff_type IN ('added', 'removed', 'modified')),
  field_path TEXT NOT NULL, -- JSON path to the changed field (e.g., 'queries[0].text')
  old_value JSONB,
  new_value JSONB,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(from_version_id, to_version_id, field_path)
);

-- Indexes for performance
CREATE INDEX idx_library_version_diffs_from ON library_version_diffs(from_version_id);
CREATE INDEX idx_library_version_diffs_to ON library_version_diffs(to_version_id);

-- ============================================================================
-- Functions: Version Management
-- ============================================================================

-- Function to create a new version
CREATE OR REPLACE FUNCTION create_library_item_version(
  p_item_type TEXT,
  p_item_id UUID,
  p_organization_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_content JSONB,
  p_tags TEXT[],
  p_metadata JSONB,
  p_change_summary TEXT,
  p_changed_by UUID,
  p_change_type TEXT DEFAULT 'update'
)
RETURNS UUID AS $$
DECLARE
  v_version_number INTEGER;
  v_version_id UUID;
BEGIN
  -- Get next version number
  SELECT COALESCE(MAX(version_number), 0) + 1
  INTO v_version_number
  FROM library_item_versions
  WHERE item_type = p_item_type AND item_id = p_item_id;

  -- Mark all existing versions as not current
  UPDATE library_item_versions
  SET is_current = false
  WHERE item_type = p_item_type AND item_id = p_item_id;

  -- Insert new version
  INSERT INTO library_item_versions (
    organization_id,
    item_type,
    item_id,
    version_number,
    is_current,
    name,
    description,
    content,
    tags,
    metadata,
    change_summary,
    changed_by,
    change_type
  ) VALUES (
    p_organization_id,
    p_item_type,
    p_item_id,
    v_version_number,
    true,
    p_name,
    p_description,
    p_content,
    p_tags,
    p_metadata,
    p_change_summary,
    p_changed_by,
    p_change_type
  )
  RETURNING id INTO v_version_id;

  RETURN v_version_id;
END;
$$ LANGUAGE plpgsql;

-- Function to restore a previous version
CREATE OR REPLACE FUNCTION restore_library_item_version(
  p_version_id UUID,
  p_restored_by UUID
)
RETURNS UUID AS $$
DECLARE
  v_item_type TEXT;
  v_item_id UUID;
  v_org_id UUID;
  v_name TEXT;
  v_description TEXT;
  v_content JSONB;
  v_tags TEXT[];
  v_metadata JSONB;
  v_new_version_id UUID;
BEGIN
  -- Get version data
  SELECT
    item_type,
    item_id,
    organization_id,
    name,
    description,
    content,
    tags,
    metadata
  INTO
    v_item_type,
    v_item_id,
    v_org_id,
    v_name,
    v_description,
    v_content,
    v_tags,
    v_metadata
  FROM library_item_versions
  WHERE id = p_version_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Version not found';
  END IF;

  -- Create new version as a restore
  SELECT create_library_item_version(
    v_item_type,
    v_item_id,
    v_org_id,
    v_name,
    v_description,
    v_content,
    v_tags,
    v_metadata,
    'Restored from previous version',
    p_restored_by,
    'restore'
  ) INTO v_new_version_id;

  RETURN v_new_version_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get version history
CREATE OR REPLACE FUNCTION get_library_item_version_history(
  p_item_type TEXT,
  p_item_id UUID,
  p_limit INTEGER DEFAULT 50
)
RETURNS TABLE (
  version_id UUID,
  version_number INTEGER,
  is_current BOOLEAN,
  name TEXT,
  change_summary TEXT,
  changed_by UUID,
  change_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    id,
    version_number,
    is_current,
    name,
    change_summary,
    changed_by,
    change_type,
    created_at
  FROM library_item_versions
  WHERE item_type = p_item_type AND item_id = p_item_id
    AND organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  ORDER BY version_number DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- Triggers: Auto-version on update
-- ============================================================================

-- Function to auto-create version on query set update
CREATE OR REPLACE FUNCTION auto_version_query_set()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create version if significant fields changed
  IF (OLD.name IS DISTINCT FROM NEW.name OR
      OLD.description IS DISTINCT FROM NEW.description OR
      OLD.queries IS DISTINCT FROM NEW.queries OR
      OLD.tags IS DISTINCT FROM NEW.tags) THEN

    PERFORM create_library_item_version(
      'query_set',
      NEW.id,
      NEW.organization_id,
      NEW.name,
      NEW.description,
      jsonb_build_object(
        'queries', NEW.queries,
        'industry', NEW.industry,
        'focus', NEW.focus,
        'brand_id', NEW.brand_id
      ),
      NEW.tags,
      NEW.metadata,
      'Auto-saved version',
      auth.uid(),
      'auto_save'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for query sets (optional - can be enabled/disabled)
-- CREATE TRIGGER trigger_auto_version_query_set
--   AFTER UPDATE ON query_sets
--   FOR EACH ROW
--   EXECUTE FUNCTION auto_version_query_set();

-- Function to auto-create version on template update
CREATE OR REPLACE FUNCTION auto_version_template()
RETURNS TRIGGER AS $$
BEGIN
  IF (OLD.name IS DISTINCT FROM NEW.name OR
      OLD.description IS DISTINCT FROM NEW.description OR
      OLD.template IS DISTINCT FROM NEW.template OR
      OLD.variables IS DISTINCT FROM NEW.variables OR
      OLD.tags IS DISTINCT FROM NEW.tags) THEN

    PERFORM create_library_item_version(
      'prompt_template',
      NEW.id,
      NEW.organization_id,
      NEW.name,
      NEW.description,
      jsonb_build_object(
        'template', NEW.template,
        'variables', NEW.variables,
        'category', NEW.category,
        'brand_id', NEW.brand_id
      ),
      NEW.tags,
      NEW.metadata,
      'Auto-saved version',
      auth.uid(),
      'auto_save'
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for templates (optional - can be enabled/disabled)
-- CREATE TRIGGER trigger_auto_version_template
--   AFTER UPDATE ON prompt_templates
--   FOR EACH ROW
--   EXECUTE FUNCTION auto_version_template();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE library_item_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_version_diffs ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view versions for their organization's items
CREATE POLICY library_versions_org_policy ON library_item_versions
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

-- Policy: Users can create versions for their organization's items
CREATE POLICY library_versions_insert_policy ON library_item_versions
  FOR INSERT
  WITH CHECK (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

-- Policy: System can update versions (for marking current)
CREATE POLICY library_versions_update_policy ON library_item_versions
  FOR UPDATE
  USING (true); -- Allow service role to update

-- Policy: Users can view diffs for versions they can access
CREATE POLICY library_version_diffs_policy ON library_version_diffs
  FOR SELECT
  USING (
    from_version_id IN (
      SELECT id FROM library_item_versions
      WHERE organization_id IN (
        SELECT organization_id FROM user_organizations
        WHERE user_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE library_item_versions IS 'Version history for query sets and prompt templates';
COMMENT ON TABLE library_version_diffs IS 'Detailed diff information between versions';
COMMENT ON FUNCTION create_library_item_version IS 'Creates a new version of a library item';
COMMENT ON FUNCTION restore_library_item_version IS 'Restores a previous version by creating a new version with old content';
COMMENT ON FUNCTION get_library_item_version_history IS 'Retrieves version history for a library item';
