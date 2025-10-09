-- ============================================================================
-- Phase 16 Sprint 2: Content Performance Tracking Database Schema
-- ============================================================================
-- Purpose: Link content assets to citations and track performance over time
-- Features: Content registration, performance snapshots, refresh recommendations

-- ============================================================================
-- Enable Extensions
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- Main Tables
-- ============================================================================

-- Content assets (blog posts, guides, product pages, etc.)
CREATE TABLE IF NOT EXISTS content_assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,

  -- Content details
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content_type TEXT CHECK (
    content_type IN (
      'blog_post',
      'guide',
      'product_page',
      'faq',
      'comparison',
      'tutorial',
      'case_study',
      'whitepaper'
    )
  ) NOT NULL,

  -- Publishing info
  published_at TIMESTAMP,
  last_updated_at TIMESTAMP,
  author_id UUID, -- Reference to user who created/owns it
  word_count INTEGER,

  -- Target queries this content should rank for
  target_queries TEXT[] DEFAULT '{}',
  primary_topic TEXT,
  tags TEXT[] DEFAULT '{}',

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  is_archived BOOLEAN DEFAULT false,
  archived_at TIMESTAMP,

  CONSTRAINT unique_org_url UNIQUE (org_id, url)
);

-- Indexes for performance
CREATE INDEX idx_content_assets_org ON content_assets(org_id) WHERE is_archived = false;
CREATE INDEX idx_content_assets_type ON content_assets(org_id, content_type) WHERE is_archived = false;
CREATE INDEX idx_content_assets_topic ON content_assets(org_id, primary_topic) WHERE is_archived = false;
CREATE INDEX idx_content_assets_published ON content_assets(org_id, published_at DESC) WHERE is_archived = false;

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_content_assets_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER content_assets_updated_at
  BEFORE UPDATE ON content_assets
  FOR EACH ROW
  EXECUTE FUNCTION update_content_assets_updated_at();

-- ============================================================================
-- Performance Snapshots
-- ============================================================================

-- Track content performance over time (weekly/monthly snapshots)
CREATE TABLE IF NOT EXISTS content_performance_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID REFERENCES content_assets(id) ON DELETE CASCADE,

  -- Performance metrics
  total_citations INTEGER DEFAULT 0,
  unique_queries_cited INTEGER DEFAULT 0,
  citation_rate DECIMAL(5, 2), -- Percentage of target queries where cited
  avg_citation_position DECIMAL(4, 2),

  -- Breakdown by provider
  citations_by_provider JSONB DEFAULT '{}'::jsonb, -- {"claude": 5, "perplexity": 3}

  -- Trends
  trend TEXT CHECK (trend IN ('trending_up', 'stable', 'trending_down', 'decaying')) DEFAULT 'stable',
  trend_percentage DECIMAL(5, 2), -- % change from previous snapshot
  trend_direction INTEGER, -- +1 for up, 0 for stable, -1 for down

  -- Last citation info
  last_cited_query TEXT,
  last_cited_at TIMESTAMP,
  last_cited_provider TEXT,

  -- Snapshot metadata
  snapshot_date DATE NOT NULL,
  snapshot_type TEXT CHECK (snapshot_type IN ('weekly', 'monthly', 'on_demand')) NOT NULL,
  period_start DATE,
  period_end DATE,

  CONSTRAINT unique_content_snapshot UNIQUE (content_id, snapshot_date, snapshot_type)
);

CREATE INDEX idx_performance_snapshots_content ON content_performance_snapshots(content_id, snapshot_date DESC);
CREATE INDEX idx_performance_snapshots_date ON content_performance_snapshots(snapshot_date DESC);
CREATE INDEX idx_performance_snapshots_trend ON content_performance_snapshots(content_id, trend);

-- ============================================================================
-- Content Refresh Recommendations
-- ============================================================================

-- Suggest when content needs updating
CREATE TABLE IF NOT EXISTS content_refresh_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID REFERENCES content_assets(id) ON DELETE CASCADE,

  -- Recommendation details
  reason TEXT CHECK (
    reason IN (
      'decaying_citations',
      'outdated_stats',
      'competitor_outranking',
      'seasonal_update',
      'topic_gap',
      'low_performance'
    )
  ) NOT NULL,
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'urgent')) NOT NULL,

  -- Suggested actions
  suggested_actions JSONB DEFAULT '[]'::jsonb,
  estimated_effort_hours INTEGER,
  estimated_impact TEXT,

  -- Detailed analysis
  analysis_data JSONB, -- Store specific metrics that triggered recommendation

  -- Status tracking
  status TEXT CHECK (status IN ('pending', 'in_progress', 'completed', 'dismissed')) DEFAULT 'pending',
  assigned_to UUID,
  due_date DATE,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  dismissed_at TIMESTAMP,
  dismissed_reason TEXT,
  completed_at TIMESTAMP
);

CREATE INDEX idx_refresh_recommendations_content ON content_refresh_recommendations(content_id, priority, status);
CREATE INDEX idx_refresh_recommendations_assigned ON content_refresh_recommendations(assigned_to, status);

-- Add org_id to refresh recommendations for easier querying
ALTER TABLE content_refresh_recommendations ADD COLUMN org_id UUID;

-- Add index after column is created
CREATE INDEX idx_refresh_recommendations_status ON content_refresh_recommendations(org_id, status, priority) WHERE status = 'pending';

-- Update org_id from content_assets
CREATE OR REPLACE FUNCTION sync_refresh_recommendation_org_id()
RETURNS TRIGGER AS $$
BEGIN
  SELECT org_id INTO NEW.org_id FROM content_assets WHERE id = NEW.content_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER refresh_recommendations_sync_org_id
  BEFORE INSERT ON content_refresh_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION sync_refresh_recommendation_org_id();

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_refresh_recommendations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER refresh_recommendations_updated_at
  BEFORE UPDATE ON content_refresh_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION update_refresh_recommendations_updated_at();

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Calculate citation rate for content
CREATE OR REPLACE FUNCTION calculate_citation_rate(
  p_content_id UUID,
  p_period_start DATE DEFAULT NULL,
  p_period_end DATE DEFAULT NULL
)
RETURNS DECIMAL AS $$
DECLARE
  target_query_count INTEGER;
  cited_query_count INTEGER;
  citation_rate DECIMAL;
BEGIN
  -- Get target queries for this content
  SELECT array_length(target_queries, 1) INTO target_query_count
  FROM content_assets
  WHERE id = p_content_id;

  IF target_query_count IS NULL OR target_query_count = 0 THEN
    RETURN 0;
  END IF;

  -- Count how many target queries have citations for this content
  -- This is a simplified version - in practice would join with citations table
  SELECT COUNT(DISTINCT unnest(target_queries)) INTO cited_query_count
  FROM content_assets
  WHERE id = p_content_id;

  citation_rate := (cited_query_count::DECIMAL / target_query_count::DECIMAL) * 100;

  RETURN ROUND(citation_rate, 2);
END;
$$ LANGUAGE plpgsql STABLE;

-- Get content performance summary
CREATE OR REPLACE FUNCTION get_content_performance_summary(
  p_org_id UUID,
  p_content_type TEXT DEFAULT NULL
)
RETURNS TABLE (
  total_content INTEGER,
  avg_citation_rate DECIMAL,
  trending_up INTEGER,
  trending_down INTEGER,
  needs_refresh INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(DISTINCT ca.id)::INTEGER AS total_content,
    ROUND(AVG(cps.citation_rate), 2) AS avg_citation_rate,
    COUNT(DISTINCT CASE WHEN cps.trend = 'trending_up' THEN ca.id END)::INTEGER AS trending_up,
    COUNT(DISTINCT CASE WHEN cps.trend IN ('trending_down', 'decaying') THEN ca.id END)::INTEGER AS trending_down,
    COUNT(DISTINCT crr.content_id)::INTEGER AS needs_refresh
  FROM content_assets ca
  LEFT JOIN LATERAL (
    SELECT * FROM content_performance_snapshots
    WHERE content_id = ca.id
    ORDER BY snapshot_date DESC
    LIMIT 1
  ) cps ON true
  LEFT JOIN content_refresh_recommendations crr ON crr.content_id = ca.id AND crr.status = 'pending'
  WHERE
    ca.org_id = p_org_id
    AND ca.is_archived = false
    AND (p_content_type IS NULL OR ca.content_type = p_content_type);
END;
$$ LANGUAGE plpgsql STABLE;

-- Get top performing content
CREATE OR REPLACE FUNCTION get_top_performing_content(
  p_org_id UUID,
  p_limit INTEGER DEFAULT 10,
  p_order_by TEXT DEFAULT 'citations' -- 'citations', 'citation_rate', 'trend'
)
RETURNS TABLE (
  content_id UUID,
  title TEXT,
  url TEXT,
  content_type TEXT,
  total_citations INTEGER,
  citation_rate DECIMAL,
  trend TEXT,
  last_cited_at TIMESTAMP
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ca.id AS content_id,
    ca.title,
    ca.url,
    ca.content_type,
    COALESCE(cps.total_citations, 0) AS total_citations,
    COALESCE(cps.citation_rate, 0) AS citation_rate,
    COALESCE(cps.trend, 'stable') AS trend,
    cps.last_cited_at
  FROM content_assets ca
  LEFT JOIN LATERAL (
    SELECT * FROM content_performance_snapshots
    WHERE content_id = ca.id
    ORDER BY snapshot_date DESC
    LIMIT 1
  ) cps ON true
  WHERE
    ca.org_id = p_org_id
    AND ca.is_archived = false
  ORDER BY
    CASE
      WHEN p_order_by = 'citations' THEN COALESCE(cps.total_citations, 0)
      WHEN p_order_by = 'citation_rate' THEN COALESCE(cps.citation_rate, 0)
      ELSE COALESCE(cps.total_citations, 0)
    END DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql STABLE;

-- Detect content that needs refresh
CREATE OR REPLACE FUNCTION detect_stale_content(
  p_org_id UUID,
  p_days_threshold INTEGER DEFAULT 90
)
RETURNS TABLE (
  content_id UUID,
  title TEXT,
  url TEXT,
  days_since_update INTEGER,
  reason TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ca.id AS content_id,
    ca.title,
    ca.url,
    EXTRACT(DAY FROM NOW() - ca.last_updated_at)::INTEGER AS days_since_update,
    CASE
      WHEN EXTRACT(DAY FROM NOW() - ca.last_updated_at) > p_days_threshold THEN 'outdated_stats'
      WHEN cps.trend = 'decaying' THEN 'decaying_citations'
      WHEN cps.citation_rate < 30 THEN 'low_performance'
      ELSE 'needs_review'
    END AS reason
  FROM content_assets ca
  LEFT JOIN LATERAL (
    SELECT * FROM content_performance_snapshots
    WHERE content_id = ca.id
    ORDER BY snapshot_date DESC
    LIMIT 1
  ) cps ON true
  WHERE
    ca.org_id = p_org_id
    AND ca.is_archived = false
    AND (
      EXTRACT(DAY FROM NOW() - ca.last_updated_at) > p_days_threshold
      OR cps.trend IN ('decaying', 'trending_down')
      OR cps.citation_rate < 30
    );
END;
$$ LANGUAGE plpgsql STABLE;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

-- Note: RLS policies deferred until organization/team features are implemented
-- TODO: Enable RLS when organization_members table exists

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE content_assets IS 'Content pieces (blog posts, guides, etc.) that should be cited';
COMMENT ON TABLE content_performance_snapshots IS 'Point-in-time performance snapshots for content';
COMMENT ON TABLE content_refresh_recommendations IS 'Suggestions for updating or refreshing content';

COMMENT ON FUNCTION calculate_citation_rate IS 'Calculates citation rate (%) for content based on target queries';
COMMENT ON FUNCTION get_content_performance_summary IS 'Returns aggregate performance metrics for all content';
COMMENT ON FUNCTION get_top_performing_content IS 'Returns top N performing content pieces';
COMMENT ON FUNCTION detect_stale_content IS 'Identifies content that needs updating or refreshing';
