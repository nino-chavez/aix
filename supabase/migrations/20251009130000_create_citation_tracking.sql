-- Phase 14 Sprint 1: Citation Attribution & Change Detection
-- Create tables for tracking citation changes over time

-- ============================================================================
-- Table: citation_snapshots
-- Stores point-in-time snapshots of citations for a query
-- ============================================================================

CREATE TABLE IF NOT EXISTS citation_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,

  -- Snapshot metadata
  snapshot_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),

  -- Citations at this point in time (stored as JSONB for flexibility)
  citations JSONB NOT NULL DEFAULT '[]'::jsonb,
  citation_count INTEGER NOT NULL DEFAULT 0,

  -- Hash for quick comparison (MD5 of sorted domain list)
  citations_hash TEXT NOT NULL,

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_citation_count CHECK (citation_count >= 0)
);

-- Indexes for citation_snapshots
CREATE INDEX idx_citation_snapshots_query
  ON citation_snapshots(query_id, snapshot_date DESC);

CREATE INDEX idx_citation_snapshots_date
  ON citation_snapshots(snapshot_date DESC);

CREATE INDEX idx_citation_snapshots_hash
  ON citation_snapshots(citations_hash);

CREATE INDEX idx_citation_snapshots_provider
  ON citation_snapshots(provider, snapshot_date DESC);

-- Composite index for finding latest snapshot per query+provider
CREATE INDEX idx_citation_snapshots_latest
  ON citation_snapshots(query_id, provider, snapshot_date DESC);

-- ============================================================================
-- Table: citation_changes
-- Records detected changes between citation snapshots
-- ============================================================================

CREATE TABLE IF NOT EXISTS citation_changes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),

  -- Change details
  change_type TEXT NOT NULL CHECK (change_type IN ('gained', 'lost', 'rank_up', 'rank_down', 'rank_stable')),
  domain TEXT NOT NULL,
  url TEXT,

  -- Position changes
  old_position INTEGER, -- NULL if newly gained
  new_position INTEGER, -- NULL if lost
  position_change INTEGER, -- Negative = moved down, positive = moved up

  -- Snapshots involved in comparison
  old_snapshot_id UUID REFERENCES citation_snapshots(id) ON DELETE SET NULL,
  new_snapshot_id UUID REFERENCES citation_snapshots(id) ON DELETE SET NULL,

  -- Change metadata
  detected_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  severity TEXT NOT NULL DEFAULT 'minor' CHECK (severity IN ('minor', 'moderate', 'significant', 'critical')),

  -- Attribution (potential causes)
  potential_causes JSONB DEFAULT '[]'::jsonb,

  -- Alert status
  alert_sent BOOLEAN DEFAULT FALSE,
  alert_sent_at TIMESTAMP WITH TIME ZONE,

  -- Additional metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_positions CHECK (
    (old_position IS NULL OR old_position > 0) AND
    (new_position IS NULL OR new_position > 0)
  )
);

-- Indexes for citation_changes
CREATE INDEX idx_citation_changes_query
  ON citation_changes(query_id, detected_at DESC);

CREATE INDEX idx_citation_changes_domain
  ON citation_changes(domain, detected_at DESC);

CREATE INDEX idx_citation_changes_type
  ON citation_changes(change_type, detected_at DESC);

CREATE INDEX idx_citation_changes_severity
  ON citation_changes(severity, detected_at DESC);

CREATE INDEX idx_citation_changes_alert
  ON citation_changes(alert_sent, severity)
  WHERE alert_sent = FALSE;

CREATE INDEX idx_citation_changes_provider
  ON citation_changes(provider, detected_at DESC);

-- Composite index for query + date range queries
CREATE INDEX idx_citation_changes_query_date
  ON citation_changes(query_id, detected_at DESC, change_type);

-- ============================================================================
-- Table: citation_volatility
-- Tracks volatility metrics for queries over time
-- ============================================================================

CREATE TABLE IF NOT EXISTS citation_volatility (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),

  -- Time period
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,
  period_days INTEGER GENERATED ALWAYS AS (
    EXTRACT(EPOCH FROM (period_end - period_start)) / 86400
  ) STORED,

  -- Volatility metrics
  volatility_score DECIMAL(5, 2) NOT NULL CHECK (volatility_score >= 0 AND volatility_score <= 100),

  change_frequency INTEGER NOT NULL DEFAULT 0, -- Number of changes in period
  gained_count INTEGER NOT NULL DEFAULT 0,
  lost_count INTEGER NOT NULL DEFAULT 0,
  rank_change_count INTEGER NOT NULL DEFAULT 0,

  unique_domains INTEGER NOT NULL DEFAULT 0, -- Number of unique domains cited
  avg_position_change DECIMAL(5, 2) DEFAULT 0, -- Average position movement

  -- Stability classification
  stability TEXT NOT NULL CHECK (stability IN ('very_stable', 'stable', 'moderate', 'volatile', 'highly_volatile')),

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_period CHECK (period_end > period_start),
  CONSTRAINT valid_counts CHECK (
    change_frequency >= 0 AND
    gained_count >= 0 AND
    lost_count >= 0 AND
    rank_change_count >= 0 AND
    unique_domains >= 0
  )
);

-- Indexes for citation_volatility
CREATE INDEX idx_citation_volatility_query
  ON citation_volatility(query_id, period_end DESC);

CREATE INDEX idx_citation_volatility_score
  ON citation_volatility(volatility_score DESC);

CREATE INDEX idx_citation_volatility_stability
  ON citation_volatility(stability, calculated_at DESC);

CREATE INDEX idx_citation_volatility_provider
  ON citation_volatility(provider, period_end DESC);

-- Composite index for finding recent volatility
CREATE INDEX idx_citation_volatility_recent
  ON citation_volatility(query_id, provider, period_end DESC);

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Function to get the latest snapshot for a query
CREATE OR REPLACE FUNCTION get_latest_citation_snapshot(
  p_query_id UUID,
  p_provider TEXT
)
RETURNS TABLE (
  id UUID,
  snapshot_date TIMESTAMP WITH TIME ZONE,
  citations JSONB,
  citation_count INTEGER,
  citations_hash TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cs.id,
    cs.snapshot_date,
    cs.citations,
    cs.citation_count,
    cs.citations_hash
  FROM citation_snapshots cs
  WHERE cs.query_id = p_query_id
    AND cs.provider = p_provider
  ORDER BY cs.snapshot_date DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Function to count changes by type for a query
CREATE OR REPLACE FUNCTION count_citation_changes(
  p_query_id UUID,
  p_start_date TIMESTAMP WITH TIME ZONE,
  p_end_date TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
  change_type TEXT,
  count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cc.change_type,
    COUNT(*)::BIGINT as count
  FROM citation_changes cc
  WHERE cc.query_id = p_query_id
    AND cc.detected_at >= p_start_date
    AND cc.detected_at <= p_end_date
  GROUP BY cc.change_type
  ORDER BY count DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate basic volatility score
CREATE OR REPLACE FUNCTION calculate_volatility_score(
  p_change_frequency INTEGER,
  p_unique_domains INTEGER,
  p_avg_position_change DECIMAL,
  p_period_days INTEGER
)
RETURNS DECIMAL AS $$
DECLARE
  changes_per_day DECIMAL;
  change_score DECIMAL;
  domain_churn_score DECIMAL;
  position_score DECIMAL;
  total_score DECIMAL;
BEGIN
  -- Normalize change frequency (changes per day)
  changes_per_day := CASE WHEN p_period_days > 0 THEN p_change_frequency::DECIMAL / p_period_days ELSE 0 END;

  -- Change score (max 40 points)
  change_score := LEAST(changes_per_day * 20, 40);

  -- Domain churn score (max 30 points)
  domain_churn_score := LEAST(p_unique_domains * 2, 30);

  -- Position volatility score (max 30 points)
  position_score := LEAST(ABS(p_avg_position_change) * 10, 30);

  -- Total score (0-100)
  total_score := change_score + domain_churn_score + position_score;

  RETURN LEAST(total_score, 100);
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- RLS Policies
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE citation_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE citation_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE citation_volatility ENABLE ROW LEVEL SECURITY;

-- Public read access (same as other tables for now)
CREATE POLICY "Allow public read access to citation_snapshots"
  ON citation_snapshots
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public read access to citation_changes"
  ON citation_changes
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public read access to citation_volatility"
  ON citation_volatility
  FOR SELECT
  USING (true);

-- Service role can do everything (for server actions)
CREATE POLICY "Service role can manage citation_snapshots"
  ON citation_snapshots
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage citation_changes"
  ON citation_changes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage citation_volatility"
  ON citation_volatility
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- Grants
-- ============================================================================

GRANT SELECT ON citation_snapshots TO anon, authenticated;
GRANT SELECT ON citation_changes TO anon, authenticated;
GRANT SELECT ON citation_volatility TO anon, authenticated;

GRANT ALL ON citation_snapshots TO service_role;
GRANT ALL ON citation_changes TO service_role;
GRANT ALL ON citation_volatility TO service_role;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION get_latest_citation_snapshot(UUID, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION count_citation_changes(UUID, TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION calculate_volatility_score(INTEGER, INTEGER, DECIMAL, INTEGER) TO anon, authenticated, service_role;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE citation_snapshots IS 'Point-in-time snapshots of citations for queries';
COMMENT ON TABLE citation_changes IS 'Detected changes between citation snapshots';
COMMENT ON TABLE citation_volatility IS 'Volatility metrics for queries over time';

COMMENT ON COLUMN citation_snapshots.citations_hash IS 'MD5 hash of sorted domain list for quick comparison';
COMMENT ON COLUMN citation_changes.severity IS 'Change severity: minor, moderate, significant, critical';
COMMENT ON COLUMN citation_volatility.volatility_score IS 'Volatility score from 0 (stable) to 100 (highly volatile)';

COMMENT ON FUNCTION get_latest_citation_snapshot IS 'Get the most recent snapshot for a query and provider';
COMMENT ON FUNCTION count_citation_changes IS 'Count changes by type for a query in a date range';
COMMENT ON FUNCTION calculate_volatility_score IS 'Calculate volatility score from metrics';
