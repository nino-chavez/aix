/**
 * Phase 21 Sprint 1: Prompt Library & Versioning Schema
 *
 * Creates tables for prompt templates, versioning, and template management.
 * Enables users to save, version, and share prompt templates across teams.
 */

-- =====================================================
-- Prompt Templates Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Template metadata
  name TEXT NOT NULL,
  description TEXT,
  category TEXT, -- e.g., 'comparison', 'how_to', 'research'
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],

  -- Template content
  template TEXT NOT NULL, -- e.g., "What are the best {category} for {use_case}?"
  variables JSONB DEFAULT '[]'::jsonb, -- ['category', 'use_case']

  -- Versioning
  version INTEGER DEFAULT 1,
  parent_id UUID REFERENCES prompt_templates(id) ON DELETE SET NULL,
  is_latest BOOLEAN DEFAULT true,

  -- Usage tracking
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,

  -- Sharing
  is_shared BOOLEAN DEFAULT false,
  shared_with_team BOOLEAN DEFAULT false,

  -- Metadata
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prompt_templates_org ON prompt_templates(org_id);
CREATE INDEX idx_prompt_templates_created_by ON prompt_templates(created_by);
CREATE INDEX idx_prompt_templates_parent ON prompt_templates(parent_id);
CREATE INDEX idx_prompt_templates_category ON prompt_templates(org_id, category);
CREATE INDEX idx_prompt_templates_latest ON prompt_templates(org_id, is_latest) WHERE is_latest = true;
CREATE INDEX idx_prompt_templates_tags ON prompt_templates USING GIN(tags);

-- Row Level Security
ALTER TABLE prompt_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's prompt templates"
  ON prompt_templates FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create prompt templates for their organization"
  ON prompt_templates FOR INSERT
  WITH CHECK (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can update their own prompt templates"
  ON prompt_templates FOR UPDATE
  USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can delete their own prompt templates"
  ON prompt_templates FOR DELETE
  USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

-- =====================================================
-- Prompt Favorites Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  template_id UUID NOT NULL REFERENCES prompt_templates(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, template_id)
);

CREATE INDEX idx_prompt_favorites_user ON prompt_favorites(user_id);
CREATE INDEX idx_prompt_favorites_template ON prompt_favorites(template_id);

-- Row Level Security
ALTER TABLE prompt_favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own favorites"
  ON prompt_favorites FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================
-- Helper Functions
-- =====================================================

/**
 * Create a new version of a template
 */
CREATE OR REPLACE FUNCTION create_template_version(
  p_parent_id UUID,
  p_name TEXT,
  p_description TEXT,
  p_template TEXT,
  p_variables JSONB,
  p_category TEXT,
  p_tags TEXT[],
  p_created_by UUID,
  p_org_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_version INTEGER;
  v_new_id UUID;
BEGIN
  -- Get next version number
  SELECT COALESCE(MAX(version), 0) + 1
  INTO v_new_version
  FROM prompt_templates
  WHERE parent_id = p_parent_id OR id = p_parent_id;

  -- Mark previous versions as not latest
  UPDATE prompt_templates
  SET is_latest = false
  WHERE (parent_id = p_parent_id OR id = p_parent_id)
    AND is_latest = true;

  -- Create new version
  INSERT INTO prompt_templates (
    org_id,
    name,
    description,
    category,
    tags,
    template,
    variables,
    version,
    parent_id,
    is_latest,
    created_by
  ) VALUES (
    p_org_id,
    p_name,
    p_description,
    p_category,
    p_tags,
    p_template,
    p_variables,
    v_new_version,
    p_parent_id,
    true,
    p_created_by
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

/**
 * Get template version history
 */
CREATE OR REPLACE FUNCTION get_template_versions(
  p_template_id UUID,
  p_org_id UUID
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  template TEXT,
  version INTEGER,
  is_latest BOOLEAN,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_root_id UUID;
BEGIN
  -- Find root template
  SELECT COALESCE(parent_id, id)
  INTO v_root_id
  FROM prompt_templates
  WHERE id = p_template_id AND org_id = p_org_id;

  -- Return all versions
  RETURN QUERY
  SELECT
    pt.id,
    pt.name,
    pt.description,
    pt.template,
    pt.version,
    pt.is_latest,
    pt.created_by,
    pt.created_at
  FROM prompt_templates pt
  WHERE (pt.id = v_root_id OR pt.parent_id = v_root_id)
    AND pt.org_id = p_org_id
  ORDER BY pt.version DESC;
END;
$$;

/**
 * Increment template usage count
 */
CREATE OR REPLACE FUNCTION increment_template_usage(
  p_template_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE prompt_templates
  SET
    usage_count = usage_count + 1,
    last_used_at = NOW()
  WHERE id = p_template_id;
END;
$$;

/**
 * Get popular templates
 */
CREATE OR REPLACE FUNCTION get_popular_templates(
  p_org_id UUID,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  category TEXT,
  template TEXT,
  variables JSONB,
  usage_count INTEGER,
  is_shared BOOLEAN,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    pt.id,
    pt.name,
    pt.description,
    pt.category,
    pt.template,
    pt.variables,
    pt.usage_count,
    pt.is_shared,
    pt.created_by,
    pt.created_at
  FROM prompt_templates pt
  WHERE pt.org_id = p_org_id
    AND pt.is_latest = true
  ORDER BY pt.usage_count DESC, pt.created_at DESC
  LIMIT p_limit;
END;
$$;

/**
 * Search templates
 */
CREATE OR REPLACE FUNCTION search_templates(
  p_org_id UUID,
  p_search_term TEXT,
  p_category TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  description TEXT,
  category TEXT,
  template TEXT,
  variables JSONB,
  tags TEXT[],
  usage_count INTEGER,
  created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    pt.id,
    pt.name,
    pt.description,
    pt.category,
    pt.template,
    pt.variables,
    pt.tags,
    pt.usage_count,
    pt.created_at
  FROM prompt_templates pt
  WHERE pt.org_id = p_org_id
    AND pt.is_latest = true
    AND (
      p_search_term IS NULL
      OR pt.name ILIKE '%' || p_search_term || '%'
      OR pt.description ILIKE '%' || p_search_term || '%'
      OR pt.template ILIKE '%' || p_search_term || '%'
      OR p_search_term = ANY(pt.tags)
    )
    AND (p_category IS NULL OR pt.category = p_category)
  ORDER BY pt.usage_count DESC, pt.created_at DESC
  LIMIT p_limit;
END;
$$;

-- =====================================================
-- Triggers
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_prompt_template_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prompt_templates_updated_at
  BEFORE UPDATE ON prompt_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_prompt_template_updated_at();

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE prompt_templates IS 'Reusable prompt templates with versioning';
COMMENT ON TABLE prompt_favorites IS 'User favorites for quick access';
COMMENT ON FUNCTION create_template_version IS 'Create new version of template';
COMMENT ON FUNCTION get_template_versions IS 'Get version history';
COMMENT ON FUNCTION increment_template_usage IS 'Track template usage';
COMMENT ON FUNCTION get_popular_templates IS 'Get most used templates';
COMMENT ON FUNCTION search_templates IS 'Full-text search for templates';
