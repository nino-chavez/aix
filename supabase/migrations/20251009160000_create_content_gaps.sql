-- ============================================================================
-- Phase 16 Sprint 1: Content Gap Analysis Database Schema
-- ============================================================================
-- Purpose: Track competitive citation data to identify content opportunities
-- Features: Gap analysis, opportunity scoring, content type suggestions

-- ============================================================================
-- Enable Extensions
-- ============================================================================

-- Required for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- Main Tables
-- ============================================================================

-- Track competitive citation gaps for content opportunities
CREATE TABLE IF NOT EXISTS citation_gaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,
  query_text TEXT NOT NULL,
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,

  -- Your domain's performance
  your_domain TEXT,
  your_citations INTEGER DEFAULT 0,
  your_avg_position DECIMAL(4, 2),
  your_last_cited TIMESTAMP,

  -- Competitor performance
  competitor_citations INTEGER DEFAULT 0,
  competitor_avg_position DECIMAL(4, 2),
  competitor_count INTEGER DEFAULT 0, -- Number of unique competitor domains
  top_competitor_domain TEXT,
  top_competitor_citations INTEGER,

  -- Opportunity metrics
  opportunity_score DECIMAL(8, 2) NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('low', 'medium', 'high')) NOT NULL,
  estimated_value INTEGER CHECK (estimated_value >= 0 AND estimated_value <= 100),

  -- Content suggestions
  suggested_content_type TEXT CHECK (
    suggested_content_type IN (
      'blog_post',
      'guide',
      'comparison',
      'faq',
      'tutorial',
      'case_study',
      'whitepaper'
    )
  ),
  suggested_topics JSONB DEFAULT '[]'::jsonb,
  suggested_keywords JSONB DEFAULT '[]'::jsonb,

  -- Analysis metadata
  analyzed_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  is_dismissed BOOLEAN DEFAULT false,
  dismissed_at TIMESTAMP,
  dismissed_reason TEXT,

  CONSTRAINT unique_org_query_gap UNIQUE (org_id, query_text)
);

-- Indexes for performance
CREATE INDEX idx_citation_gaps_org ON citation_gaps(org_id);
CREATE INDEX idx_citation_gaps_opportunity ON citation_gaps(org_id, opportunity_score DESC) WHERE is_dismissed = false;
CREATE INDEX idx_citation_gaps_difficulty ON citation_gaps(org_id, difficulty) WHERE is_dismissed = false;
CREATE INDEX idx_citation_gaps_content_type ON citation_gaps(org_id, suggested_content_type) WHERE is_dismissed = false;
CREATE INDEX idx_citation_gaps_query ON citation_gaps(query_id);

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_citation_gaps_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER citation_gaps_updated_at
  BEFORE UPDATE ON citation_gaps
  FOR EACH ROW
  EXECUTE FUNCTION update_citation_gaps_updated_at();

-- ============================================================================
-- Gap Analysis Run Tracking
-- ============================================================================

-- Track each gap analysis run for historical purposes
CREATE TABLE IF NOT EXISTS gap_analysis_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,

  -- Analysis scope
  query_count INTEGER NOT NULL,
  analyzed_queries JSONB, -- Array of query IDs analyzed

  -- Results summary
  gaps_found INTEGER NOT NULL,
  gaps_by_difficulty JSONB, -- {"low": 10, "medium": 15, "high": 5}
  total_opportunity_score DECIMAL(10, 2),
  avg_opportunity_score DECIMAL(8, 2),

  -- Top opportunities
  top_gaps JSONB, -- Top 10 gaps for quick reference

  -- Run metadata
  run_at TIMESTAMP DEFAULT NOW(),
  run_duration_ms INTEGER,
  filters JSONB, -- Applied filters during analysis
  error TEXT, -- If run failed
  status TEXT CHECK (status IN ('running', 'completed', 'failed')) DEFAULT 'completed'
);

CREATE INDEX idx_gap_runs_org ON gap_analysis_runs(org_id, run_at DESC);
CREATE INDEX idx_gap_runs_status ON gap_analysis_runs(org_id, status);

-- ============================================================================
-- Content Recommendations
-- ============================================================================

-- Store actionable content recommendations based on gaps
CREATE TABLE IF NOT EXISTS content_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,
  gap_id UUID REFERENCES citation_gaps(id) ON DELETE CASCADE,

  -- Recommendation details
  title TEXT NOT NULL, -- e.g., "Create comprehensive guide: Best SEO Tools 2025"
  description TEXT,
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'urgent')) NOT NULL,

  -- Recommended actions
  actions JSONB DEFAULT '[]'::jsonb, -- [{"action": "Research competitors", "estimated_hours": 2}, ...]
  estimated_effort_hours INTEGER,
  estimated_impact TEXT, -- Description of expected outcome

  -- Status tracking
  status TEXT CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')) DEFAULT 'pending',
  assigned_to UUID, -- User ID if assigned
  due_date DATE,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

CREATE INDEX idx_content_recommendations_org ON content_recommendations(org_id, priority, status);
CREATE INDEX idx_content_recommendations_gap ON content_recommendations(gap_id);
CREATE INDEX idx_content_recommendations_assigned ON content_recommendations(assigned_to, status);

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_content_recommendations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER content_recommendations_updated_at
  BEFORE UPDATE ON content_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION update_content_recommendations_updated_at();

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Calculate opportunity score for a gap
-- Formula: (competitor_citations * 2) + (query_frequency * 1.5) - (difficulty_penalty)
CREATE OR REPLACE FUNCTION calculate_opportunity_score(
  p_competitor_citations INTEGER,
  p_competitor_avg_position DECIMAL,
  p_competitor_count INTEGER,
  p_your_citations INTEGER DEFAULT 0
)
RETURNS DECIMAL AS $$
DECLARE
  competitor_strength DECIMAL;
  difficulty_penalty DECIMAL;
  opportunity DECIMAL;
BEGIN
  -- Competitor strength (higher citations and better position = bigger opportunity)
  competitor_strength := (p_competitor_citations * 2.0);

  IF p_competitor_avg_position IS NOT NULL THEN
    competitor_strength := competitor_strength + ((5 - p_competitor_avg_position) * 1.5);
  END IF;

  -- Difficulty penalty (more competitors and better positions = harder to win)
  difficulty_penalty := 0;
  IF p_competitor_count > 5 THEN
    difficulty_penalty := difficulty_penalty + 10;
  END IF;
  IF p_competitor_avg_position < 3 THEN
    difficulty_penalty := difficulty_penalty + 15;
  END IF;

  -- Calculate final opportunity score
  opportunity := competitor_strength - difficulty_penalty;

  -- Normalize to 0-100 range
  opportunity := GREATEST(0, LEAST(100, opportunity));

  RETURN ROUND(opportunity, 2);
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Determine difficulty level based on competitor metrics
CREATE OR REPLACE FUNCTION calculate_difficulty_level(
  p_competitor_avg_position DECIMAL,
  p_competitor_count INTEGER
)
RETURNS TEXT AS $$
BEGIN
  -- High difficulty: Top positions (1-3) AND many competitors (5+)
  IF p_competitor_avg_position <= 3 AND p_competitor_count >= 5 THEN
    RETURN 'high';
  END IF;

  -- Low difficulty: Lower positions (6+) AND few competitors (<3)
  IF p_competitor_avg_position >= 6 OR p_competitor_count < 3 THEN
    RETURN 'low';
  END IF;

  -- Medium difficulty: Everything else
  RETURN 'medium';
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Get content gaps with filtering
CREATE OR REPLACE FUNCTION get_content_gaps(
  p_org_id UUID,
  p_min_opportunity_score DECIMAL DEFAULT 0,
  p_difficulty TEXT DEFAULT NULL,
  p_content_type TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  query_text TEXT,
  opportunity_score DECIMAL,
  difficulty TEXT,
  suggested_content_type TEXT,
  your_citations INTEGER,
  competitor_citations INTEGER,
  competitor_count INTEGER,
  top_competitor_domain TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    cg.id,
    cg.query_text,
    cg.opportunity_score,
    cg.difficulty,
    cg.suggested_content_type,
    cg.your_citations,
    cg.competitor_citations,
    cg.competitor_count,
    cg.top_competitor_domain
  FROM citation_gaps cg
  WHERE
    cg.org_id = p_org_id
    AND cg.is_dismissed = false
    AND cg.opportunity_score >= p_min_opportunity_score
    AND (p_difficulty IS NULL OR cg.difficulty = p_difficulty)
    AND (p_content_type IS NULL OR cg.suggested_content_type = p_content_type)
  ORDER BY cg.opportunity_score DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$ LANGUAGE plpgsql STABLE;

-- Get gap analysis summary statistics
CREATE OR REPLACE FUNCTION get_gap_analysis_summary(
  p_org_id UUID
)
RETURNS TABLE (
  total_gaps INTEGER,
  avg_opportunity_score DECIMAL,
  gaps_by_difficulty JSONB,
  gaps_by_content_type JSONB,
  total_competitor_citations INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER AS total_gaps,
    ROUND(AVG(cg.opportunity_score), 2) AS avg_opportunity_score,
    jsonb_object_agg(
      cg.difficulty,
      COUNT(*)
    ) FILTER (WHERE cg.difficulty IS NOT NULL) AS gaps_by_difficulty,
    jsonb_object_agg(
      cg.suggested_content_type,
      COUNT(*)
    ) FILTER (WHERE cg.suggested_content_type IS NOT NULL) AS gaps_by_content_type,
    SUM(cg.competitor_citations)::INTEGER AS total_competitor_citations
  FROM citation_gaps cg
  WHERE
    cg.org_id = p_org_id
    AND cg.is_dismissed = false;
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

-- Note: RLS is not enabled yet - will be added when organization/team features
-- are implemented in a future phase. For now, using service role access.

-- TODO: Enable RLS when organization_members table exists
-- ALTER TABLE citation_gaps ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE gap_analysis_runs ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE content_recommendations ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE citation_gaps IS 'Tracks competitive citation gaps to identify content opportunities';
COMMENT ON TABLE gap_analysis_runs IS 'Historical record of gap analysis executions';
COMMENT ON TABLE content_recommendations IS 'Actionable content creation recommendations based on gaps';

COMMENT ON FUNCTION calculate_opportunity_score IS 'Calculates 0-100 opportunity score based on competitor performance';
COMMENT ON FUNCTION calculate_difficulty_level IS 'Determines difficulty level (low/medium/high) for winning a citation';
COMMENT ON FUNCTION get_content_gaps IS 'Retrieves filtered and sorted content gaps';
COMMENT ON FUNCTION get_gap_analysis_summary IS 'Returns summary statistics for gap analysis';
