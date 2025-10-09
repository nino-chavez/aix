-- ============================================================================
-- Natural Language Query Parsing Schema
-- Part of Phase 22 Sprint 4: Natural Language Query Builder
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For fuzzy text matching

-- ============================================================================
-- TABLES
-- ============================================================================

-- Natural Language Query Templates
-- Stores pre-defined query templates that users can select from
CREATE TABLE nl_query_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Template metadata
  template_name TEXT NOT NULL,
  template_category TEXT NOT NULL, -- 'brand', 'sentiment', 'performance', 'comparison', 'trend'
  description TEXT,

  -- Natural language examples
  example_queries TEXT[] NOT NULL DEFAULT '{}', -- Array of example phrases

  -- Parsed filter structure
  filter_config JSONB NOT NULL DEFAULT '{}',

  -- Usage tracking
  usage_count INTEGER NOT NULL DEFAULT 0,
  last_used_at TIMESTAMPTZ,

  -- Metadata
  is_system_template BOOLEAN NOT NULL DEFAULT false, -- System vs user-created
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_category CHECK (template_category IN (
    'brand', 'sentiment', 'performance', 'comparison', 'trend', 'custom'
  ))
);

-- Natural Language Query Parsing History
-- Stores parsed queries for learning and improvement
CREATE TABLE nl_query_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Natural language query
  natural_language_query TEXT NOT NULL,

  -- AI parsing results
  parsed_filters JSONB NOT NULL DEFAULT '{}',
  confidence_score NUMERIC(3,2), -- 0.00 to 1.00
  ai_model TEXT NOT NULL DEFAULT 'claude-3-5-sonnet-20241022',
  ai_tokens_used INTEGER,
  parse_duration_ms INTEGER,

  -- User feedback
  user_accepted BOOLEAN, -- Did user accept the parsed result?
  user_modified BOOLEAN DEFAULT false, -- Did user modify the result?
  final_filters JSONB, -- Final filters after user modifications

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Full-text search index
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', natural_language_query)
  ) STORED
);

-- Natural Language Query Suggestions
-- Stores AI-generated query suggestions based on user patterns
CREATE TABLE nl_query_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Suggestion metadata
  suggestion_text TEXT NOT NULL,
  suggestion_category TEXT NOT NULL,
  target_filters JSONB NOT NULL DEFAULT '{}',

  -- Relevance scoring
  relevance_score NUMERIC(3,2) DEFAULT 0.50,
  popularity_score INTEGER NOT NULL DEFAULT 0,

  -- Metadata
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- INDEXES
-- ============================================================================

-- nl_query_templates indexes
CREATE INDEX idx_nl_templates_org ON nl_query_templates(organization_id);
CREATE INDEX idx_nl_templates_category ON nl_query_templates(template_category);
CREATE INDEX idx_nl_templates_system ON nl_query_templates(is_system_template);
CREATE INDEX idx_nl_templates_usage ON nl_query_templates(usage_count DESC);

-- nl_query_history indexes
CREATE INDEX idx_nl_history_org_user ON nl_query_history(organization_id, user_id);
CREATE INDEX idx_nl_history_created ON nl_query_history(created_at DESC);
CREATE INDEX idx_nl_history_accepted ON nl_query_history(user_accepted) WHERE user_accepted IS NOT NULL;
CREATE INDEX idx_nl_history_search ON nl_query_history USING gin(search_vector);
CREATE INDEX idx_nl_history_query_trgm ON nl_query_history USING gin(natural_language_query gin_trgm_ops);

-- nl_query_suggestions indexes
CREATE INDEX idx_nl_suggestions_org ON nl_query_suggestions(organization_id);
CREATE INDEX idx_nl_suggestions_category ON nl_query_suggestions(suggestion_category);
CREATE INDEX idx_nl_suggestions_active ON nl_query_suggestions(is_active) WHERE is_active = true;
CREATE INDEX idx_nl_suggestions_relevance ON nl_query_suggestions(relevance_score DESC);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS
ALTER TABLE nl_query_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE nl_query_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE nl_query_suggestions ENABLE ROW LEVEL SECURITY;

-- nl_query_templates policies
CREATE POLICY "Users can view templates in their organization"
  ON nl_query_templates FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
    OR is_system_template = true
  );

CREATE POLICY "Users can create templates in their organization"
  ON nl_query_templates FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can update their own templates"
  ON nl_query_templates FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
    AND created_by = auth.uid()
    AND is_system_template = false
  );

CREATE POLICY "Users can delete their own templates"
  ON nl_query_templates FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
    AND created_by = auth.uid()
    AND is_system_template = false
  );

-- nl_query_history policies
CREATE POLICY "Users can view their own query history"
  ON nl_query_history FOR SELECT
  USING (
    user_id = auth.uid()
    AND organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own query history"
  ON nl_query_history FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    AND organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own query history"
  ON nl_query_history FOR UPDATE
  USING (
    user_id = auth.uid()
    AND organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
  );

-- nl_query_suggestions policies
CREATE POLICY "Users can view suggestions in their organization"
  ON nl_query_suggestions FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id FROM user_organizations
      WHERE user_id = auth.uid()
    )
    AND is_active = true
  );

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Auto-update updated_at timestamps
CREATE TRIGGER update_nl_templates_updated_at
  BEFORE UPDATE ON nl_query_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_nl_suggestions_updated_at
  BEFORE UPDATE ON nl_query_suggestions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Get popular query templates
CREATE OR REPLACE FUNCTION get_popular_nl_templates(
  p_organization_id UUID,
  p_category TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  template_name TEXT,
  template_category TEXT,
  description TEXT,
  example_queries TEXT[],
  filter_config JSONB,
  usage_count INTEGER,
  last_used_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id,
    t.template_name,
    t.template_category,
    t.description,
    t.example_queries,
    t.filter_config,
    t.usage_count,
    t.last_used_at
  FROM nl_query_templates t
  WHERE (t.organization_id = p_organization_id OR t.is_system_template = true)
    AND (p_category IS NULL OR t.template_category = p_category)
  ORDER BY t.usage_count DESC, t.last_used_at DESC NULLS LAST
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Increment template usage
CREATE OR REPLACE FUNCTION increment_template_usage(
  p_template_id UUID
)
RETURNS void AS $$
BEGIN
  UPDATE nl_query_templates
  SET
    usage_count = usage_count + 1,
    last_used_at = NOW()
  WHERE id = p_template_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Record NL query parse
CREATE OR REPLACE FUNCTION record_nl_query_parse(
  p_organization_id UUID,
  p_user_id UUID,
  p_query TEXT,
  p_parsed_filters JSONB,
  p_confidence NUMERIC,
  p_model TEXT,
  p_tokens INTEGER,
  p_duration_ms INTEGER
)
RETURNS UUID AS $$
DECLARE
  v_history_id UUID;
BEGIN
  INSERT INTO nl_query_history (
    organization_id,
    user_id,
    natural_language_query,
    parsed_filters,
    confidence_score,
    ai_model,
    ai_tokens_used,
    parse_duration_ms
  ) VALUES (
    p_organization_id,
    p_user_id,
    p_query,
    p_parsed_filters,
    p_confidence,
    p_model,
    p_tokens,
    p_duration_ms
  )
  RETURNING id INTO v_history_id;

  RETURN v_history_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update query history with user feedback
CREATE OR REPLACE FUNCTION update_query_feedback(
  p_history_id UUID,
  p_user_accepted BOOLEAN,
  p_user_modified BOOLEAN DEFAULT false,
  p_final_filters JSONB DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  UPDATE nl_query_history
  SET
    user_accepted = p_user_accepted,
    user_modified = p_user_modified,
    final_filters = COALESCE(p_final_filters, parsed_filters)
  WHERE id = p_history_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Search query history
CREATE OR REPLACE FUNCTION search_query_history(
  p_organization_id UUID,
  p_user_id UUID,
  p_search_term TEXT,
  p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  natural_language_query TEXT,
  parsed_filters JSONB,
  confidence_score NUMERIC,
  user_accepted BOOLEAN,
  created_at TIMESTAMPTZ,
  similarity REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    h.id,
    h.natural_language_query,
    h.parsed_filters,
    h.confidence_score,
    h.user_accepted,
    h.created_at,
    similarity(h.natural_language_query, p_search_term) AS similarity
  FROM nl_query_history h
  WHERE h.organization_id = p_organization_id
    AND h.user_id = p_user_id
    AND h.natural_language_query % p_search_term -- Trigram similarity
  ORDER BY similarity DESC, h.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get relevant suggestions
CREATE OR REPLACE FUNCTION get_relevant_suggestions(
  p_organization_id UUID,
  p_category TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  suggestion_text TEXT,
  suggestion_category TEXT,
  target_filters JSONB,
  relevance_score NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    s.id,
    s.suggestion_text,
    s.suggestion_category,
    s.target_filters,
    s.relevance_score
  FROM nl_query_suggestions s
  WHERE s.organization_id = p_organization_id
    AND s.is_active = true
    AND (p_category IS NULL OR s.suggestion_category = p_category)
  ORDER BY s.relevance_score DESC, s.popularity_score DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- SEED DATA: System Templates
-- ============================================================================

-- Insert system-wide templates (available to all organizations)
INSERT INTO nl_query_templates (
  organization_id,
  template_name,
  template_category,
  description,
  example_queries,
  filter_config,
  is_system_template
) VALUES
  -- Brand templates
  (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'Brand Mentions',
    'brand',
    'Find all mentions of a specific brand',
    ARRAY['show me all Nike mentions', 'find mentions of Adidas', 'where is Tesla mentioned'],
    '{"filters": [{"field": "brand_name", "operator": "contains", "value": "{brand}"}]}'::JSONB,
    true
  ),
  (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'Brand Sentiment',
    'sentiment',
    'Analyze sentiment for a specific brand',
    ARRAY['what is the sentiment for Apple?', 'show positive mentions of Google', 'negative sentiment for Amazon'],
    '{"filters": [{"field": "brand_name", "operator": "equals", "value": "{brand}"}, {"field": "sentiment", "operator": "equals", "value": "{sentiment}"}]}'::JSONB,
    true
  ),

  -- Performance templates
  (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'High Visibility Queries',
    'performance',
    'Find queries with high brand visibility',
    ARRAY['show queries with high visibility', 'which queries perform best', 'top visibility scores'],
    '{"filters": [{"field": "visibility_score", "operator": "gte", "value": 80}], "sort": [{"field": "visibility_score", "direction": "desc"}]}'::JSONB,
    true
  ),
  (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'Recent Activity',
    'trend',
    'Show recent query activity',
    ARRAY['show recent queries', 'what happened in the last week', 'latest activity'],
    '{"filters": [{"field": "created_at", "operator": "gte", "value": "7d"}], "sort": [{"field": "created_at", "direction": "desc"}]}'::JSONB,
    true
  ),

  -- Comparison templates
  (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'Brand Comparison',
    'comparison',
    'Compare multiple brands',
    ARRAY['compare Nike and Adidas', 'Apple vs Samsung', 'Tesla compared to Ford'],
    '{"filters": [{"field": "brand_name", "operator": "in", "value": ["{brand1}", "{brand2}"]}], "group_by": "brand_name"}'::JSONB,
    true
  ),

  -- Trend templates
  (
    '00000000-0000-0000-0000-000000000000'::UUID,
    'Trending Narratives',
    'trend',
    'Identify trending brand narratives',
    ARRAY['what narratives are trending', 'show emerging trends', 'popular brand stories'],
    '{"filters": [{"field": "mention_count", "operator": "gte", "value": 10}], "sort": [{"field": "mention_count", "direction": "desc"}], "time_range": "30d"}'::JSONB,
    true
  );

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE nl_query_templates IS 'Pre-defined natural language query templates';
COMMENT ON TABLE nl_query_history IS 'History of parsed natural language queries for learning';
COMMENT ON TABLE nl_query_suggestions IS 'AI-generated query suggestions based on patterns';

COMMENT ON COLUMN nl_query_templates.example_queries IS 'Array of example natural language phrases';
COMMENT ON COLUMN nl_query_templates.filter_config IS 'JSONB structure representing parsed filters';
COMMENT ON COLUMN nl_query_history.confidence_score IS 'AI confidence in parsing accuracy (0.00-1.00)';
COMMENT ON COLUMN nl_query_history.user_accepted IS 'Whether user accepted the AI-parsed result';
COMMENT ON COLUMN nl_query_history.final_filters IS 'Final filters after user modifications';
