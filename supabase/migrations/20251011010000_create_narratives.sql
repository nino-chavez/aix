-- Phase 20 Sprint 2: Narrative Analysis
-- Creates tables and functions for extracting and analyzing narrative themes from brand mentions

-- =====================================================
-- Narratives (Extracted Themes)
-- =====================================================

CREATE TABLE IF NOT EXISTS narratives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brand_definitions(id) ON DELETE CASCADE,
  theme TEXT NOT NULL CHECK (theme IN (
    'pricing',
    'features',
    'support',
    'reliability',
    'performance',
    'security',
    'ease_of_use',
    'integration',
    'documentation',
    'community',
    'innovation',
    'value',
    'other'
  )),
  narrative_text TEXT NOT NULL,
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', 'mixed')) NOT NULL,
  sentiment_score DECIMAL(4, 3) CHECK (sentiment_score >= -1 AND sentiment_score <= 1),
  strength TEXT CHECK (strength IN ('strong', 'moderate', 'weak')) NOT NULL,
  strength_score DECIMAL(4, 3) CHECK (strength_score >= 0 AND strength_score <= 1),
  is_trending BOOLEAN DEFAULT false,
  first_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  occurrence_count INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX idx_narratives_org_id ON narratives(org_id);
CREATE INDEX idx_narratives_brand_id ON narratives(brand_id);
CREATE INDEX idx_narratives_theme ON narratives(org_id, theme);
CREATE INDEX idx_narratives_sentiment ON narratives(org_id, sentiment);
CREATE INDEX idx_narratives_trending ON narratives(org_id, is_trending);
CREATE INDEX idx_narratives_last_seen ON narratives(org_id, last_seen_at DESC);

-- RLS Policies for narratives
ALTER TABLE narratives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view narratives in their org"
  ON narratives FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can insert narratives"
  ON narratives FOR INSERT
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can update narratives"
  ON narratives FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Admins can delete narratives"
  ON narratives FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- =====================================================
-- Narrative Instances (Links to Specific Mentions)
-- =====================================================

CREATE TABLE IF NOT EXISTS narrative_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  narrative_id UUID NOT NULL REFERENCES narratives(id) ON DELETE CASCADE,
  mention_id UUID REFERENCES brand_mentions(id) ON DELETE CASCADE,
  response_id UUID NOT NULL REFERENCES llm_responses(id) ON DELETE CASCADE,
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  context_snippet TEXT NOT NULL,
  extracted_quote TEXT,
  confidence_score DECIMAL(4, 3) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  extracted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX idx_narrative_instances_org_id ON narrative_instances(org_id);
CREATE INDEX idx_narrative_instances_narrative_id ON narrative_instances(narrative_id);
CREATE INDEX idx_narrative_instances_mention_id ON narrative_instances(mention_id);
CREATE INDEX idx_narrative_instances_response_id ON narrative_instances(response_id);
CREATE INDEX idx_narrative_instances_extracted_at ON narrative_instances(org_id, extracted_at DESC);

-- RLS Policies for narrative_instances
ALTER TABLE narrative_instances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view narrative instances in their org"
  ON narrative_instances FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Service role has full access to narrative instances"
  ON narrative_instances FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- Helper Functions
-- =====================================================

-- Get narrative theme distribution for a brand
CREATE OR REPLACE FUNCTION get_narrative_theme_distribution(
  p_brand_id UUID,
  p_org_id UUID,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  theme TEXT,
  count BIGINT,
  avg_sentiment DECIMAL,
  avg_strength DECIMAL,
  positive_count BIGINT,
  negative_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    n.theme,
    COUNT(*) AS count,
    AVG(n.sentiment_score) AS avg_sentiment,
    AVG(n.strength_score) AS avg_strength,
    COUNT(*) FILTER (WHERE n.sentiment = 'positive') AS positive_count,
    COUNT(*) FILTER (WHERE n.sentiment = 'negative') AS negative_count
  FROM narratives n
  WHERE n.brand_id = p_brand_id
    AND n.org_id = p_org_id
    AND n.last_seen_at BETWEEN p_start_date AND p_end_date
  GROUP BY n.theme
  ORDER BY count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get trending narratives
CREATE OR REPLACE FUNCTION get_trending_narratives(
  p_org_id UUID,
  p_brand_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 10,
  p_lookback_days INTEGER DEFAULT 7
)
RETURNS TABLE (
  narrative_id UUID,
  brand_id UUID,
  brand_name TEXT,
  theme TEXT,
  narrative_text TEXT,
  sentiment TEXT,
  sentiment_score DECIMAL,
  strength_score DECIMAL,
  occurrence_count INTEGER,
  first_seen_at TIMESTAMP WITH TIME ZONE,
  last_seen_at TIMESTAMP WITH TIME ZONE,
  trend_velocity DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    n.id,
    n.brand_id,
    bd.brand_name,
    n.theme,
    n.narrative_text,
    n.sentiment,
    n.sentiment_score,
    n.strength_score,
    n.occurrence_count,
    n.first_seen_at,
    n.last_seen_at,
    -- Calculate trend velocity (occurrences per day)
    (n.occurrence_count::DECIMAL / GREATEST(EXTRACT(EPOCH FROM (n.last_seen_at - n.first_seen_at)) / 86400, 1)) AS trend_velocity
  FROM narratives n
  INNER JOIN brand_definitions bd ON n.brand_id = bd.id
  WHERE n.org_id = p_org_id
    AND (p_brand_id IS NULL OR n.brand_id = p_brand_id)
    AND n.last_seen_at >= NOW() - (p_lookback_days || ' days')::INTERVAL
    AND n.occurrence_count >= 2 -- Must occur at least twice to be trending
  ORDER BY trend_velocity DESC, n.occurrence_count DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get narrative timeline (track narrative evolution)
CREATE OR REPLACE FUNCTION get_narrative_timeline(
  p_narrative_id UUID,
  p_org_id UUID
)
RETURNS TABLE (
  instance_id UUID,
  extracted_at TIMESTAMP WITH TIME ZONE,
  context_snippet TEXT,
  extracted_quote TEXT,
  confidence_score DECIMAL,
  query_text TEXT,
  provider TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ni.id,
    ni.extracted_at,
    ni.context_snippet,
    ni.extracted_quote,
    ni.confidence_score,
    q.query_text,
    r.provider
  FROM narrative_instances ni
  INNER JOIN llm_responses r ON ni.response_id = r.id
  LEFT JOIN llm_queries q ON ni.query_id = q.id
  WHERE ni.narrative_id = p_narrative_id
    AND ni.org_id = p_org_id
  ORDER BY ni.extracted_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Compare brand narratives (competitive analysis)
CREATE OR REPLACE FUNCTION compare_brand_narratives(
  p_brand_ids UUID[],
  p_org_id UUID,
  p_theme TEXT DEFAULT NULL,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  brand_id UUID,
  brand_name TEXT,
  theme TEXT,
  narrative_count BIGINT,
  avg_sentiment DECIMAL,
  avg_strength DECIMAL,
  positive_percentage DECIMAL,
  negative_percentage DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    bd.id,
    bd.brand_name,
    n.theme,
    COUNT(*) AS narrative_count,
    AVG(n.sentiment_score) AS avg_sentiment,
    AVG(n.strength_score) AS avg_strength,
    (COUNT(*) FILTER (WHERE n.sentiment = 'positive')::DECIMAL / COUNT(*) * 100) AS positive_percentage,
    (COUNT(*) FILTER (WHERE n.sentiment = 'negative')::DECIMAL / COUNT(*) * 100) AS negative_percentage
  FROM brand_definitions bd
  LEFT JOIN narratives n ON bd.id = n.brand_id
    AND n.last_seen_at BETWEEN p_start_date AND p_end_date
    AND (p_theme IS NULL OR n.theme = p_theme)
  WHERE bd.id = ANY(p_brand_ids)
    AND bd.org_id = p_org_id
  GROUP BY bd.id, bd.brand_name, n.theme
  HAVING COUNT(*) > 0
  ORDER BY narrative_count DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Detect narrative shifts (sudden changes in sentiment or frequency)
CREATE OR REPLACE FUNCTION detect_narrative_shifts(
  p_brand_id UUID,
  p_org_id UUID,
  p_lookback_days INTEGER DEFAULT 30,
  p_threshold DECIMAL DEFAULT 0.3
)
RETURNS TABLE (
  narrative_id UUID,
  theme TEXT,
  narrative_text TEXT,
  sentiment_change DECIMAL,
  frequency_change DECIMAL,
  current_sentiment DECIMAL,
  previous_sentiment DECIMAL,
  current_frequency INTEGER,
  previous_frequency INTEGER,
  shift_detected_at TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
  midpoint_date TIMESTAMP WITH TIME ZONE;
BEGIN
  midpoint_date := NOW() - (p_lookback_days / 2 || ' days')::INTERVAL;

  RETURN QUERY
  WITH current_period AS (
    SELECT
      n.id,
      n.theme,
      n.narrative_text,
      AVG(n.sentiment_score) AS avg_sentiment,
      COUNT(*) AS frequency
    FROM narratives n
    WHERE n.brand_id = p_brand_id
      AND n.org_id = p_org_id
      AND n.last_seen_at >= midpoint_date
    GROUP BY n.id, n.theme, n.narrative_text
  ),
  previous_period AS (
    SELECT
      n.id,
      AVG(n.sentiment_score) AS avg_sentiment,
      COUNT(*) AS frequency
    FROM narratives n
    WHERE n.brand_id = p_brand_id
      AND n.org_id = p_org_id
      AND n.last_seen_at < midpoint_date
      AND n.last_seen_at >= NOW() - (p_lookback_days || ' days')::INTERVAL
    GROUP BY n.id
  )
  SELECT
    cp.id,
    cp.theme,
    cp.narrative_text,
    (cp.avg_sentiment - COALESCE(pp.avg_sentiment, 0)) AS sentiment_change,
    ((cp.frequency - COALESCE(pp.frequency, 0))::DECIMAL / GREATEST(COALESCE(pp.frequency, 1), 1)) AS frequency_change,
    cp.avg_sentiment AS current_sentiment,
    COALESCE(pp.avg_sentiment, 0) AS previous_sentiment,
    cp.frequency::INTEGER AS current_frequency,
    COALESCE(pp.frequency, 0)::INTEGER AS previous_frequency,
    NOW() AS shift_detected_at
  FROM current_period cp
  LEFT JOIN previous_period pp ON cp.id = pp.id
  WHERE
    ABS(cp.avg_sentiment - COALESCE(pp.avg_sentiment, 0)) >= p_threshold
    OR ABS((cp.frequency - COALESCE(pp.frequency, 0))::DECIMAL / GREATEST(COALESCE(pp.frequency, 1), 1)) >= p_threshold
  ORDER BY ABS(cp.avg_sentiment - COALESCE(pp.avg_sentiment, 0)) DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Updated Timestamp Triggers
-- =====================================================

CREATE OR REPLACE FUNCTION update_narratives_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_narratives_updated_at
  BEFORE UPDATE ON narratives
  FOR EACH ROW
  EXECUTE FUNCTION update_narratives_updated_at();

-- =====================================================
-- Comments for Documentation
-- =====================================================

COMMENT ON TABLE narratives IS 'Extracted narrative themes from brand mentions (pricing, features, support, etc.)';
COMMENT ON TABLE narrative_instances IS 'Specific occurrences of narratives linked to mentions and responses';
COMMENT ON COLUMN narratives.theme IS 'Narrative theme category (pricing, features, support, reliability, etc.)';
COMMENT ON COLUMN narratives.strength IS 'Narrative strength: strong (definitive), moderate (suggestive), weak (mentioned)';
COMMENT ON COLUMN narratives.is_trending IS 'Whether this narrative is currently trending based on velocity';
COMMENT ON COLUMN narratives.occurrence_count IS 'Number of times this narrative has been observed';
COMMENT ON FUNCTION get_narrative_theme_distribution IS 'Get distribution of narrative themes for a brand';
COMMENT ON FUNCTION get_trending_narratives IS 'Get narratives with high velocity (trending)';
COMMENT ON FUNCTION get_narrative_timeline IS 'Get chronological instances of a specific narrative';
COMMENT ON FUNCTION compare_brand_narratives IS 'Compare narrative themes across multiple brands';
COMMENT ON FUNCTION detect_narrative_shifts IS 'Detect sudden changes in narrative sentiment or frequency';
