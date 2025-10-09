/**
 * Query Volume Estimation Schema
 *
 * Tracks estimated search volumes for queries using proxy metrics:
 * - Internal query frequency (how often we see the query)
 * - Google Trends relative volume data
 * - Related query expansion metrics
 * - Temporal trending detection
 */

-- =====================================================
-- Query Volume Estimates Table
-- =====================================================

CREATE TABLE IF NOT EXISTS query_volume_estimates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Query identification
  query_text TEXT NOT NULL,
  query_hash TEXT NOT NULL, -- Normalized hash for deduplication
  query_category TEXT, -- e.g., 'product_comparison', 'how_to', 'best_of'

  -- Volume estimates (proxy metrics)
  internal_frequency INTEGER DEFAULT 1, -- How many times we've seen this query
  estimated_monthly_volume INTEGER, -- Estimated monthly searches (derived from proxies)
  confidence_score DECIMAL(4, 3) CHECK (confidence_score >= 0 AND confidence_score <= 1),

  -- Proxy metric sources
  trends_relative_volume INTEGER, -- Google Trends score (0-100)
  related_queries_count INTEGER DEFAULT 0, -- Number of related/similar queries
  avg_response_count INTEGER, -- Average responses per query variation

  -- Trending detection
  is_trending BOOLEAN DEFAULT false,
  trend_velocity DECIMAL(8, 2), -- Change in frequency per day
  trend_direction TEXT CHECK (trend_direction IN ('rising', 'stable', 'falling')),

  -- Temporal data
  first_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_estimated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Ensure unique query per org
  UNIQUE(org_id, query_hash)
);

-- Indexes for performance
CREATE INDEX idx_query_volumes_org_trending ON query_volume_estimates(org_id, is_trending) WHERE is_trending = true;
CREATE INDEX idx_query_volumes_org_category ON query_volume_estimates(org_id, query_category);
CREATE INDEX idx_query_volumes_frequency ON query_volume_estimates(org_id, internal_frequency DESC);
CREATE INDEX idx_query_volumes_volume ON query_volume_estimates(org_id, estimated_monthly_volume DESC);
CREATE INDEX idx_query_volumes_last_seen ON query_volume_estimates(org_id, last_seen_at DESC);

-- Row Level Security
ALTER TABLE query_volume_estimates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's query volumes"
  ON query_volume_estimates FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert query volumes for their organization"
  ON query_volume_estimates FOR INSERT
  WITH CHECK (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can update their organization's query volumes"
  ON query_volume_estimates FOR UPDATE
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

-- =====================================================
-- Query Variations Table
-- =====================================================

CREATE TABLE IF NOT EXISTS query_variations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  parent_query_id UUID NOT NULL REFERENCES query_volume_estimates(id) ON DELETE CASCADE,

  -- Variation details
  variation_text TEXT NOT NULL,
  similarity_score DECIMAL(4, 3) CHECK (similarity_score >= 0 AND similarity_score <= 1),
  occurrence_count INTEGER DEFAULT 1,

  -- Links to actual queries
  query_id UUID REFERENCES llm_queries(id) ON DELETE SET NULL,

  first_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(org_id, parent_query_id, variation_text)
);

CREATE INDEX idx_query_variations_parent ON query_variations(parent_query_id);
CREATE INDEX idx_query_variations_org ON query_variations(org_id);

-- Row Level Security
ALTER TABLE query_variations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's query variations"
  ON query_variations FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert query variations for their organization"
  ON query_variations FOR INSERT
  WITH CHECK (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

-- =====================================================
-- Helper Functions
-- =====================================================

/**
 * Get trending queries based on velocity and recency
 */
CREATE OR REPLACE FUNCTION get_trending_queries(
  p_org_id UUID,
  p_limit INTEGER DEFAULT 20,
  p_lookback_days INTEGER DEFAULT 7
)
RETURNS TABLE (
  query_id UUID,
  query_text TEXT,
  query_category TEXT,
  internal_frequency INTEGER,
  estimated_monthly_volume INTEGER,
  trends_relative_volume INTEGER,
  trend_velocity DECIMAL,
  trend_direction TEXT,
  related_queries_count INTEGER,
  days_active INTEGER,
  last_seen_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    qve.id,
    qve.query_text,
    qve.query_category,
    qve.internal_frequency,
    qve.estimated_monthly_volume,
    qve.trends_relative_volume,
    qve.trend_velocity,
    qve.trend_direction,
    qve.related_queries_count,
    EXTRACT(DAY FROM (qve.last_seen_at - qve.first_seen_at))::INTEGER + 1 AS days_active,
    qve.last_seen_at
  FROM query_volume_estimates qve
  WHERE qve.org_id = p_org_id
    AND qve.last_seen_at >= NOW() - INTERVAL '1 day' * p_lookback_days
    AND qve.internal_frequency >= 2
  ORDER BY
    qve.trend_velocity DESC NULLS LAST,
    qve.internal_frequency DESC
  LIMIT p_limit;
END;
$$;

/**
 * Get query volume trends over time
 */
CREATE OR REPLACE FUNCTION get_query_volume_trends(
  p_org_id UUID,
  p_query_id UUID DEFAULT NULL,
  p_interval TEXT DEFAULT 'day',
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  period_start TIMESTAMP WITH TIME ZONE,
  query_count BIGINT,
  unique_queries BIGINT,
  avg_estimated_volume DECIMAL,
  trending_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_interval_text TEXT;
BEGIN
  -- Convert interval parameter to PostgreSQL interval
  v_interval_text := CASE p_interval
    WHEN 'hour' THEN '1 hour'
    WHEN 'day' THEN '1 day'
    WHEN 'week' THEN '1 week'
    WHEN 'month' THEN '1 month'
    ELSE '1 day'
  END;

  RETURN QUERY
  SELECT
    date_trunc(p_interval, qve.last_seen_at) AS period_start,
    COUNT(*) AS query_count,
    COUNT(DISTINCT qve.query_hash) AS unique_queries,
    AVG(qve.estimated_monthly_volume)::DECIMAL AS avg_estimated_volume,
    COUNT(*) FILTER (WHERE qve.is_trending) AS trending_count
  FROM query_volume_estimates qve
  WHERE qve.org_id = p_org_id
    AND qve.last_seen_at >= p_start_date
    AND qve.last_seen_at <= p_end_date
    AND (p_query_id IS NULL OR qve.id = p_query_id)
  GROUP BY date_trunc(p_interval, qve.last_seen_at)
  ORDER BY period_start DESC;
END;
$$;

/**
 * Get top queries by estimated volume
 */
CREATE OR REPLACE FUNCTION get_top_queries_by_volume(
  p_org_id UUID,
  p_category TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 20,
  p_min_confidence DECIMAL DEFAULT 0.5
)
RETURNS TABLE (
  query_id UUID,
  query_text TEXT,
  query_category TEXT,
  estimated_monthly_volume INTEGER,
  internal_frequency INTEGER,
  trends_relative_volume INTEGER,
  confidence_score DECIMAL,
  is_trending BOOLEAN,
  related_queries_count INTEGER,
  last_seen_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    qve.id,
    qve.query_text,
    qve.query_category,
    qve.estimated_monthly_volume,
    qve.internal_frequency,
    qve.trends_relative_volume,
    qve.confidence_score,
    qve.is_trending,
    qve.related_queries_count,
    qve.last_seen_at
  FROM query_volume_estimates qve
  WHERE qve.org_id = p_org_id
    AND (p_category IS NULL OR qve.query_category = p_category)
    AND (qve.confidence_score >= p_min_confidence OR qve.confidence_score IS NULL)
    AND qve.estimated_monthly_volume IS NOT NULL
  ORDER BY qve.estimated_monthly_volume DESC
  LIMIT p_limit;
END;
$$;

/**
 * Get query variations for a parent query
 */
CREATE OR REPLACE FUNCTION get_query_variations(
  p_query_id UUID,
  p_org_id UUID,
  p_min_similarity DECIMAL DEFAULT 0.7
)
RETURNS TABLE (
  variation_id UUID,
  variation_text TEXT,
  similarity_score DECIMAL,
  occurrence_count INTEGER,
  query_id UUID,
  first_seen_at TIMESTAMP WITH TIME ZONE,
  last_seen_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    qv.id,
    qv.variation_text,
    qv.similarity_score,
    qv.occurrence_count,
    qv.query_id,
    qv.first_seen_at,
    qv.last_seen_at
  FROM query_variations qv
  WHERE qv.parent_query_id = p_query_id
    AND qv.org_id = p_org_id
    AND (p_min_similarity IS NULL OR qv.similarity_score >= p_min_similarity)
  ORDER BY qv.occurrence_count DESC, qv.similarity_score DESC;
END;
$$;

/**
 * Increment related queries count
 */
CREATE OR REPLACE FUNCTION increment_related_queries(
  p_query_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE query_volume_estimates
  SET related_queries_count = related_queries_count + 1
  WHERE id = p_query_id;
END;
$$;

/**
 * Update query volume estimate based on new observation
 */
CREATE OR REPLACE FUNCTION update_query_volume(
  p_org_id UUID,
  p_query_text TEXT,
  p_query_hash TEXT,
  p_category TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_query_id UUID;
  v_frequency INTEGER;
  v_days_active INTEGER;
  v_old_frequency INTEGER;
BEGIN
  -- Try to find existing query
  SELECT id, internal_frequency
  INTO v_query_id, v_old_frequency
  FROM query_volume_estimates
  WHERE org_id = p_org_id AND query_hash = p_query_hash;

  IF v_query_id IS NULL THEN
    -- Create new query volume estimate
    INSERT INTO query_volume_estimates (
      org_id,
      query_text,
      query_hash,
      query_category,
      internal_frequency,
      first_seen_at,
      last_seen_at
    ) VALUES (
      p_org_id,
      p_query_text,
      p_query_hash,
      p_category,
      1,
      NOW(),
      NOW()
    )
    RETURNING id INTO v_query_id;
  ELSE
    -- Update existing query
    UPDATE query_volume_estimates
    SET
      internal_frequency = internal_frequency + 1,
      last_seen_at = NOW(),
      updated_at = NOW(),
      query_category = COALESCE(p_category, query_category)
    WHERE id = v_query_id
    RETURNING internal_frequency INTO v_frequency;

    -- Calculate velocity (queries per day)
    SELECT EXTRACT(DAY FROM (last_seen_at - first_seen_at))::INTEGER + 1
    INTO v_days_active
    FROM query_volume_estimates
    WHERE id = v_query_id;

    IF v_days_active > 0 THEN
      UPDATE query_volume_estimates
      SET trend_velocity = v_frequency::DECIMAL / v_days_active
      WHERE id = v_query_id;
    END IF;

    -- Determine trend direction
    UPDATE query_volume_estimates
    SET trend_direction = CASE
      WHEN internal_frequency > v_old_frequency * 1.5 THEN 'rising'
      WHEN internal_frequency < v_old_frequency * 0.75 THEN 'falling'
      ELSE 'stable'
    END
    WHERE id = v_query_id;
  END IF;

  RETURN v_query_id;
END;
$$;

/**
 * Estimate monthly volume using proxy metrics
 * Formula: base_volume * frequency_multiplier * trends_multiplier * confidence
 */
CREATE OR REPLACE FUNCTION estimate_monthly_volume(
  p_query_id UUID
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_internal_frequency INTEGER;
  v_trends_volume INTEGER;
  v_related_count INTEGER;
  v_base_volume INTEGER := 1000; -- Base assumption for typical query
  v_frequency_multiplier DECIMAL := 1.0;
  v_trends_multiplier DECIMAL := 1.0;
  v_related_multiplier DECIMAL := 1.0;
  v_estimated_volume INTEGER;
  v_confidence DECIMAL;
BEGIN
  -- Get current metrics
  SELECT
    internal_frequency,
    trends_relative_volume,
    related_queries_count
  INTO
    v_internal_frequency,
    v_trends_volume,
    v_related_count
  FROM query_volume_estimates
  WHERE id = p_query_id;

  -- Calculate multipliers
  -- Frequency multiplier: logarithmic scale
  IF v_internal_frequency > 1 THEN
    v_frequency_multiplier := LOG(v_internal_frequency) + 1;
  END IF;

  -- Trends multiplier: linear scale from Google Trends (0-100)
  IF v_trends_volume IS NOT NULL THEN
    v_trends_multiplier := (v_trends_volume::DECIMAL / 50.0); -- 50 = average
  END IF;

  -- Related queries multiplier: more variations = higher volume
  IF v_related_count > 0 THEN
    v_related_multiplier := LOG(v_related_count + 1) + 1;
  END IF;

  -- Calculate estimated volume
  v_estimated_volume := (
    v_base_volume *
    v_frequency_multiplier *
    v_trends_multiplier *
    v_related_multiplier
  )::INTEGER;

  -- Calculate confidence (0-1)
  v_confidence := LEAST(1.0, (
    (CASE WHEN v_internal_frequency >= 5 THEN 0.4 ELSE v_internal_frequency * 0.08 END) +
    (CASE WHEN v_trends_volume IS NOT NULL THEN 0.4 ELSE 0 END) +
    (CASE WHEN v_related_count >= 3 THEN 0.2 ELSE v_related_count * 0.067 END)
  ));

  -- Update the record
  UPDATE query_volume_estimates
  SET
    estimated_monthly_volume = v_estimated_volume,
    confidence_score = v_confidence,
    last_estimated_at = NOW()
  WHERE id = p_query_id;

  RETURN v_estimated_volume;
END;
$$;

-- =====================================================
-- Triggers
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_query_volume_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER query_volume_estimates_updated_at
  BEFORE UPDATE ON query_volume_estimates
  FOR EACH ROW
  EXECUTE FUNCTION update_query_volume_updated_at();

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE query_volume_estimates IS 'Estimated search volumes for queries using proxy metrics';
COMMENT ON TABLE query_variations IS 'Query variations and related queries for volume aggregation';
COMMENT ON FUNCTION get_trending_queries IS 'Get queries with high velocity and recent activity';
COMMENT ON FUNCTION get_query_volume_trends IS 'Get query volume trends over time intervals';
COMMENT ON FUNCTION get_top_queries_by_volume IS 'Get queries ranked by estimated monthly volume';
COMMENT ON FUNCTION update_query_volume IS 'Update or create query volume estimate from new observation';
COMMENT ON FUNCTION estimate_monthly_volume IS 'Calculate estimated monthly volume using proxy metrics';
