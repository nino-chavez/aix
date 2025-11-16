-- =====================================================
-- Phase 22 Sprint 1: Smart Query Recommendations
-- Migration: Create query_recommendations tables and functions
-- =====================================================

-- =====================================================
-- Table: query_recommendations
-- Stores AI-generated query recommendations
-- =====================================================

CREATE TABLE IF NOT EXISTS query_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Recommendation content
  query_text TEXT NOT NULL,
  rationale TEXT,
  recommendation_type TEXT NOT NULL CHECK (
    recommendation_type IN ('trending', 'similar', 'ai_generated', 'rule_based', 'performance_based')
  ),

  -- Scoring
  confidence_score DECIMAL(5, 2) CHECK (confidence_score >= 0 AND confidence_score <= 100),
  expected_citation_count INTEGER,
  expected_quality_score DECIMAL(5, 2),

  -- Context
  target_persona TEXT,
  target_industry TEXT,
  business_context JSONB DEFAULT '{}'::jsonb,

  -- Source query (if similarity-based)
  source_query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,

  -- Engagement tracking
  views_count INTEGER DEFAULT 0,
  clicks_count INTEGER DEFAULT 0,
  executions_count INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  not_helpful_count INTEGER DEFAULT 0,

  -- Status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'dismissed', 'executed', 'expired')),
  dismissed_at TIMESTAMPTZ,
  executed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  -- Metadata
  generation_method TEXT,
  ai_model TEXT,
  estimated_cost DECIMAL(10, 6),
  estimated_tokens INTEGER,
  generated_at TIMESTAMPTZ DEFAULT NOW(),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Indexes
  CONSTRAINT unique_recommendation_per_user UNIQUE (org_id, user_id, query_text, recommendation_type)
);

CREATE INDEX idx_recommendations_org_user ON query_recommendations(org_id, user_id);
CREATE INDEX idx_recommendations_status ON query_recommendations(status);
CREATE INDEX idx_recommendations_type ON query_recommendations(recommendation_type);
CREATE INDEX idx_recommendations_confidence ON query_recommendations(confidence_score DESC);
CREATE INDEX idx_recommendations_generated_at ON query_recommendations(generated_at DESC);
CREATE INDEX idx_recommendations_source ON query_recommendations(source_query_id) WHERE source_query_id IS NOT NULL;

-- =====================================================
-- Table: recommendation_rules
-- Configurable rules for recommendation generation
-- =====================================================

CREATE TABLE IF NOT EXISTS recommendation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  rule_name TEXT NOT NULL,
  description TEXT,
  rule_type TEXT NOT NULL CHECK (
    rule_type IN ('trending', 'performance', 'similarity', 'persona', 'custom')
  ),

  -- Rule configuration
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  -- Example config:
  -- {
  --   "min_citation_count": 5,
  --   "lookback_days": 7,
  --   "persona_filter": "cto",
  --   "industry_filter": "saas"
  -- }

  -- Scoring weights
  confidence_weight DECIMAL(3, 2) DEFAULT 1.0,

  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0,

  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_rule_name_per_org UNIQUE (org_id, rule_name)
);

CREATE INDEX idx_recommendation_rules_org ON recommendation_rules(org_id);
CREATE INDEX idx_recommendation_rules_active ON recommendation_rules(is_active) WHERE is_active = true;
CREATE INDEX idx_recommendation_rules_type ON recommendation_rules(rule_type);

-- =====================================================
-- Table: recommendation_feedback
-- User feedback on recommendations
-- =====================================================

CREATE TABLE IF NOT EXISTS recommendation_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recommendation_id UUID NOT NULL REFERENCES query_recommendations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  feedback_type TEXT NOT NULL CHECK (feedback_type IN ('helpful', 'not_helpful', 'irrelevant', 'already_tried')),
  comment TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_feedback_per_user UNIQUE (recommendation_id, user_id)
);

CREATE INDEX idx_recommendation_feedback_recommendation ON recommendation_feedback(recommendation_id);
CREATE INDEX idx_recommendation_feedback_user ON recommendation_feedback(user_id);
CREATE INDEX idx_recommendation_feedback_type ON recommendation_feedback(feedback_type);

-- =====================================================
-- Table: user_recommendation_preferences
-- Per-user recommendation settings
-- =====================================================

CREATE TABLE IF NOT EXISTS user_recommendation_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Enabled recommendation types
  enabled_types JSONB DEFAULT '["trending", "similar", "ai_generated", "performance_based"]'::jsonb,

  -- Frequency settings
  max_recommendations_per_day INTEGER DEFAULT 10,
  max_recommendations_per_session INTEGER DEFAULT 5,

  -- Filters
  persona_filter TEXT[],
  industry_filter TEXT[],
  min_confidence_score INTEGER DEFAULT 70,

  -- Notification preferences
  email_notifications BOOLEAN DEFAULT false,
  in_app_notifications BOOLEAN DEFAULT true,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT unique_preferences_per_user UNIQUE (user_id, org_id)
);

CREATE INDEX idx_recommendation_preferences_user ON user_recommendation_preferences(user_id);

-- =====================================================
-- Function: get_trending_queries
-- Identify trending query patterns
-- =====================================================

DROP FUNCTION IF EXISTS get_trending_query_recommendations(UUID, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION get_trending_query_recommendations(
  p_org_id UUID,
  p_days INTEGER DEFAULT 7,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  query_text TEXT,
  execution_count BIGINT,
  avg_citation_count DECIMAL,
  avg_quality_score DECIMAL,
  trend_score DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    q.query_text,
    COUNT(*)::BIGINT AS execution_count,
    AVG(COALESCE(c.total_citations, 0))::DECIMAL AS avg_citation_count,
    AVG(COALESCE(
      CASE 
        WHEN q.quality_assessment IS NOT NULL AND q.quality_assessment ? 'overallScore'
        THEN (q.quality_assessment->>'overallScore')::DECIMAL
        ELSE 0
      END, 
      0
    ))::DECIMAL AS avg_quality_score,
    (
      COUNT(*)::DECIMAL * 0.4 +
      AVG(COALESCE(c.total_citations, 0))::DECIMAL * 0.3 +
      AVG(COALESCE(
        CASE 
          WHEN q.quality_assessment IS NOT NULL AND q.quality_assessment ? 'overallScore'
          THEN (q.quality_assessment->>'overallScore')::DECIMAL
          ELSE 0
        END, 
        0
      ))::DECIMAL * 0.3
    ) AS trend_score
  FROM llm_queries q
  LEFT JOIN (
    SELECT r.query_id, COUNT(*) AS total_citations
    FROM citations cit
    JOIN llm_responses r ON cit.response_id = r.id
    GROUP BY r.query_id
  ) c ON q.id = c.query_id
  WHERE
    q.org_id = p_org_id
    AND q.created_at >= NOW() - (p_days || ' days')::INTERVAL
    AND (q.execution_status = 'completed' OR q.execution_status IS NULL)
  GROUP BY q.query_text
  HAVING COUNT(*) > 1
  ORDER BY trend_score DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Function: get_similar_high_performing_queries
-- Find similar queries with high performance
-- =====================================================

CREATE OR REPLACE FUNCTION get_similar_high_performing_queries(
  p_org_id UUID,
  p_query_id UUID,
  p_min_citation_count INTEGER DEFAULT 3,
  p_limit INTEGER DEFAULT 5
)
RETURNS TABLE (
  query_id UUID,
  query_text TEXT,
  citation_count INTEGER,
  quality_score DECIMAL,
  similarity_score DECIMAL
) AS $$
DECLARE
  v_source_text TEXT;
  v_source_persona TEXT;
BEGIN
  -- Get source query details
  SELECT q.query_text, q.persona
  INTO v_source_text, v_source_persona
  FROM queries q
  WHERE q.id = p_query_id;

  IF v_source_text IS NULL THEN
    RETURN;
  END IF;

  -- Find similar queries
  -- This is a simplified version - in production would use vector similarity
  RETURN QUERY
  SELECT
    q.id AS query_id,
    q.query_text,
    COALESCE(c.total_citations, 0)::INTEGER AS citation_count,
    COALESCE(q.quality_score, 0)::DECIMAL AS quality_score,
    (
      CASE
        WHEN q.persona = v_source_persona THEN 0.3
        ELSE 0.0
      END +
      CASE
        WHEN COALESCE(c.total_citations, 0) >= p_min_citation_count THEN 0.4
        ELSE 0.0
      END +
      CASE
        WHEN COALESCE(q.quality_score, 0) >= 70 THEN 0.3
        ELSE 0.0
      END
    ) AS similarity_score
  FROM llm_queries q
  LEFT JOIN (
    SELECT query_id, COUNT(*) AS total_citations
    FROM citations
    GROUP BY query_id
  ) c ON q.id = c.query_id
  WHERE
    q.org_id = p_org_id
    AND q.id != p_query_id
    AND q.status = 'completed'
    AND COALESCE(c.total_citations, 0) >= p_min_citation_count
  ORDER BY similarity_score DESC, COALESCE(c.total_citations, 0) DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Function: record_recommendation_interaction
-- Track recommendation clicks and views
-- =====================================================

CREATE OR REPLACE FUNCTION record_recommendation_interaction(
  p_recommendation_id UUID,
  p_interaction_type TEXT -- 'view', 'click', 'execute', 'dismiss'
)
RETURNS VOID AS $$
BEGIN
  IF p_interaction_type = 'view' THEN
    UPDATE query_recommendations
    SET views_count = views_count + 1
    WHERE id = p_recommendation_id;

  ELSIF p_interaction_type = 'click' THEN
    UPDATE query_recommendations
    SET clicks_count = clicks_count + 1
    WHERE id = p_recommendation_id;

  ELSIF p_interaction_type = 'execute' THEN
    UPDATE query_recommendations
    SET
      executions_count = executions_count + 1,
      executed_at = NOW(),
      status = 'executed'
    WHERE id = p_recommendation_id;

  ELSIF p_interaction_type = 'dismiss' THEN
    UPDATE query_recommendations
    SET
      dismissed_at = NOW(),
      status = 'dismissed'
    WHERE id = p_recommendation_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Function: get_recommendation_stats
-- Analytics on recommendation performance
-- =====================================================

CREATE OR REPLACE FUNCTION get_recommendation_stats(
  p_org_id UUID,
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
  total_recommendations BIGINT,
  total_views BIGINT,
  total_clicks BIGINT,
  total_executions BIGINT,
  avg_confidence_score DECIMAL,
  click_through_rate DECIMAL,
  execution_rate DECIMAL,
  helpful_rate DECIMAL
) AS $$
DECLARE
  v_total_recommendations BIGINT;
  v_total_views BIGINT;
  v_total_clicks BIGINT;
  v_total_executions BIGINT;
  v_avg_confidence DECIMAL;
  v_total_helpful BIGINT;
  v_total_feedback BIGINT;
BEGIN
  -- Get recommendation stats
  SELECT
    COUNT(*),
    SUM(views_count),
    SUM(clicks_count),
    SUM(executions_count),
    AVG(confidence_score)
  INTO
    v_total_recommendations,
    v_total_views,
    v_total_clicks,
    v_total_executions,
    v_avg_confidence
  FROM query_recommendations
  WHERE
    org_id = p_org_id
    AND generated_at >= NOW() - (p_days || ' days')::INTERVAL;

  -- Get feedback stats
  SELECT
    COUNT(*) FILTER (WHERE feedback_type = 'helpful'),
    COUNT(*)
  INTO v_total_helpful, v_total_feedback
  FROM recommendation_feedback rf
  JOIN query_recommendations qr ON rf.recommendation_id = qr.id
  WHERE
    qr.org_id = p_org_id
    AND rf.created_at >= NOW() - (p_days || ' days')::INTERVAL;

  RETURN QUERY
  SELECT
    COALESCE(v_total_recommendations, 0),
    COALESCE(v_total_views, 0),
    COALESCE(v_total_clicks, 0),
    COALESCE(v_total_executions, 0),
    COALESCE(v_avg_confidence, 0),
    CASE
      WHEN v_total_views > 0 THEN (v_total_clicks::DECIMAL / v_total_views::DECIMAL) * 100
      ELSE 0
    END AS click_through_rate,
    CASE
      WHEN v_total_clicks > 0 THEN (v_total_executions::DECIMAL / v_total_clicks::DECIMAL) * 100
      ELSE 0
    END AS execution_rate,
    CASE
      WHEN v_total_feedback > 0 THEN (v_total_helpful::DECIMAL / v_total_feedback::DECIMAL) * 100
      ELSE 0
    END AS helpful_rate;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Function: expire_old_recommendations
-- Automatically expire recommendations older than threshold
-- =====================================================

CREATE OR REPLACE FUNCTION expire_old_recommendations()
RETURNS INTEGER AS $$
DECLARE
  v_expired_count INTEGER;
BEGIN
  UPDATE query_recommendations
  SET status = 'expired'
  WHERE
    status = 'active'
    AND (
      expires_at IS NOT NULL AND expires_at < NOW()
      OR generated_at < NOW() - INTERVAL '7 days'
    );

  GET DIAGNOSTICS v_expired_count = ROW_COUNT;
  RETURN v_expired_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Row Level Security Policies
-- =====================================================

ALTER TABLE query_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendation_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_recommendation_preferences ENABLE ROW LEVEL SECURITY;

-- Recommendations: Users can view their org's recommendations
CREATE POLICY query_recommendations_select_policy ON query_recommendations
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Recommendations: Users can insert recommendations for their org
CREATE POLICY query_recommendations_insert_policy ON query_recommendations
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Recommendations: Users can update their own recommendations
CREATE POLICY query_recommendations_update_policy ON query_recommendations
  FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Rules: Users can view their org's rules
CREATE POLICY recommendation_rules_select_policy ON recommendation_rules
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Rules: Users can manage their org's rules
CREATE POLICY recommendation_rules_all_policy ON recommendation_rules
  FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  );

-- Feedback: Users can view and manage their own feedback
CREATE POLICY recommendation_feedback_all_policy ON recommendation_feedback
  FOR ALL
  USING (user_id = auth.uid());

-- Preferences: Users can manage their own preferences
CREATE POLICY user_recommendation_preferences_all_policy ON user_recommendation_preferences
  FOR ALL
  USING (user_id = auth.uid());

-- =====================================================
-- Triggers
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_recommendation_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_query_recommendations_updated_at
  BEFORE UPDATE ON query_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION update_recommendation_updated_at();

CREATE TRIGGER update_recommendation_rules_updated_at
  BEFORE UPDATE ON recommendation_rules
  FOR EACH ROW
  EXECUTE FUNCTION update_recommendation_updated_at();

CREATE TRIGGER update_user_recommendation_preferences_updated_at
  BEFORE UPDATE ON user_recommendation_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_recommendation_updated_at();

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE query_recommendations IS 'AI-generated query recommendations with engagement tracking';
COMMENT ON TABLE recommendation_rules IS 'Configurable rules for recommendation generation';
COMMENT ON TABLE recommendation_feedback IS 'User feedback on recommendation quality';
COMMENT ON TABLE user_recommendation_preferences IS 'Per-user recommendation settings and preferences';

COMMENT ON FUNCTION get_trending_queries IS 'Identify trending query patterns based on execution frequency and performance';
COMMENT ON FUNCTION get_similar_high_performing_queries IS 'Find similar queries with high citation counts';
COMMENT ON FUNCTION record_recommendation_interaction IS 'Track recommendation views, clicks, executions, and dismissals';
COMMENT ON FUNCTION get_recommendation_stats IS 'Calculate recommendation performance analytics';
COMMENT ON FUNCTION expire_old_recommendations IS 'Automatically expire stale recommendations';
