-- Phase 14 Sprint 2: Competitive Intelligence
-- Create tables for domain tracking, competitor analysis, and market share monitoring

-- ============================================================================
-- Table: domain_citations
-- Tracks citation performance by domain over time
-- ============================================================================

CREATE TABLE IF NOT EXISTS domain_citations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Domain and query reference
  domain TEXT NOT NULL,
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),

  -- Citation details
  citation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  position INTEGER CHECK (position > 0),
  total_citations INTEGER CHECK (total_citations >= 0),
  market_share DECIMAL(5, 2) CHECK (market_share >= 0 AND market_share <= 100),

  -- URL and title
  url TEXT,
  title TEXT,
  snippet TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_market_share CHECK (market_share >= 0 AND market_share <= 100)
);

-- Indexes for domain_citations
CREATE INDEX idx_domain_citations_domain
  ON domain_citations(domain, citation_date DESC);

CREATE INDEX idx_domain_citations_query
  ON domain_citations(query_id, provider, citation_date DESC);

CREATE INDEX idx_domain_citations_date
  ON domain_citations(citation_date DESC);

-- Composite index for domain performance queries
CREATE INDEX idx_domain_performance
  ON domain_citations(domain, query_id, provider, citation_date DESC);

-- ============================================================================
-- Table: competitor_relationships
-- Defines competitor mappings and tracking
-- ============================================================================

CREATE TABLE IF NOT EXISTS competitor_relationships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Domain relationship
  primary_domain TEXT NOT NULL,
  competitor_domain TEXT NOT NULL,
  relationship_type TEXT NOT NULL DEFAULT 'monitored'
    CHECK (relationship_type IN ('direct', 'indirect', 'monitored')),

  -- Competitive metrics
  overlap_score DECIMAL(5, 2) DEFAULT 0
    CHECK (overlap_score >= 0 AND overlap_score <= 100),
  competitive_intensity DECIMAL(5, 2) DEFAULT 0
    CHECK (competitive_intensity >= 0 AND competitive_intensity <= 100),

  -- Co-occurrence tracking
  co_occurrence_count INTEGER DEFAULT 0 CHECK (co_occurrence_count >= 0),
  total_appearances INTEGER DEFAULT 0 CHECK (total_appearances >= 0),

  -- Metadata
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  last_analyzed TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT no_self_competition CHECK (primary_domain != competitor_domain),
  CONSTRAINT unique_competitor_pair UNIQUE (primary_domain, competitor_domain)
);

-- Indexes for competitor_relationships
CREATE INDEX idx_competitor_primary
  ON competitor_relationships(primary_domain)
  WHERE is_active = TRUE;

CREATE INDEX idx_competitor_both
  ON competitor_relationships(primary_domain, competitor_domain)
  WHERE is_active = TRUE;

CREATE INDEX idx_competitor_score
  ON competitor_relationships(overlap_score DESC, competitive_intensity DESC)
  WHERE is_active = TRUE;

-- ============================================================================
-- Table: market_share_snapshots
-- Tracks market share distribution over time
-- ============================================================================

CREATE TABLE IF NOT EXISTS market_share_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),

  -- Snapshot timing
  snapshot_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Market share data (JSONB array of {domain, share, citations, avg_position})
  market_shares JSONB NOT NULL DEFAULT '[]'::jsonb,

  -- Summary metrics
  total_domains INTEGER NOT NULL CHECK (total_domains >= 0),
  total_citations INTEGER NOT NULL CHECK (total_citations >= 0),

  -- Market concentration metrics
  herfindahl_index DECIMAL(10, 6) CHECK (herfindahl_index >= 0 AND herfindahl_index <= 10000),
  top_3_share DECIMAL(5, 2) CHECK (top_3_share >= 0 AND top_3_share <= 100),
  top_5_share DECIMAL(5, 2) CHECK (top_5_share >= 0 AND top_5_share <= 100),

  -- Diversity metrics
  shannon_entropy DECIMAL(10, 6), -- Market diversity measure
  effective_competitors DECIMAL(10, 2), -- 1 / HHI (normalized)

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_shares CHECK (total_domains >= 0 AND total_citations >= 0)
);

-- Indexes for market_share_snapshots
CREATE INDEX idx_market_share_query
  ON market_share_snapshots(query_id, provider, snapshot_date DESC);

CREATE INDEX idx_market_share_date
  ON market_share_snapshots(snapshot_date DESC);

CREATE INDEX idx_market_share_hhi
  ON market_share_snapshots(herfindahl_index DESC);

-- ============================================================================
-- Table: citation_overlaps
-- Tracks citation overlap between domains
-- ============================================================================

CREATE TABLE IF NOT EXISTS citation_overlaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Domain pair
  domain_a TEXT NOT NULL,
  domain_b TEXT NOT NULL,

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  query_text TEXT,
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),

  -- Overlap metrics
  overlap_count INTEGER NOT NULL CHECK (overlap_count >= 0), -- Shared citations
  overlap_percentage DECIMAL(5, 2) CHECK (overlap_percentage >= 0 AND overlap_percentage <= 100),

  -- Unique citations
  domain_a_unique INTEGER NOT NULL CHECK (domain_a_unique >= 0),
  domain_b_unique INTEGER NOT NULL CHECK (domain_b_unique >= 0),
  domain_a_total INTEGER NOT NULL CHECK (domain_a_total >= 0),
  domain_b_total INTEGER NOT NULL CHECK (domain_b_total >= 0),

  -- Jaccard similarity coefficient
  jaccard_index DECIMAL(5, 4) CHECK (jaccard_index >= 0 AND jaccard_index <= 1),

  -- Timing
  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT no_self_overlap CHECK (domain_a != domain_b),
  CONSTRAINT valid_counts CHECK (
    overlap_count <= domain_a_total AND
    overlap_count <= domain_b_total
  )
);

-- Indexes for citation_overlaps
CREATE INDEX idx_overlaps_domains
  ON citation_overlaps(domain_a, domain_b);

CREATE INDEX idx_overlaps_query
  ON citation_overlaps(query_id, analyzed_at DESC);

CREATE INDEX idx_overlaps_percentage
  ON citation_overlaps(overlap_percentage DESC);

-- Composite index for finding overlaps between specific domains
CREATE INDEX idx_overlaps_pair
  ON citation_overlaps(domain_a, domain_b, query_id);

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Function to calculate Herfindahl-Hirschman Index from market shares
CREATE OR REPLACE FUNCTION calculate_hhi(shares DECIMAL[])
RETURNS DECIMAL AS $$
DECLARE
  hhi DECIMAL := 0;
  share DECIMAL;
BEGIN
  FOREACH share IN ARRAY shares
  LOOP
    hhi := hhi + (share * share);
  END LOOP;
  RETURN hhi;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to get top N domains by citation count
CREATE OR REPLACE FUNCTION get_top_domains(
  p_query_id UUID,
  p_provider TEXT,
  p_limit INT DEFAULT 10
)
RETURNS TABLE (
  domain TEXT,
  citation_count BIGINT,
  avg_position DECIMAL,
  market_share DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.domain,
    COUNT(*)::BIGINT as citation_count,
    AVG(dc.position) as avg_position,
    AVG(dc.market_share) as market_share
  FROM domain_citations dc
  WHERE dc.query_id = p_query_id
    AND dc.provider = p_provider
  GROUP BY dc.domain
  ORDER BY citation_count DESC, avg_position ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate citation overlap between two domains
CREATE OR REPLACE FUNCTION calculate_citation_overlap(
  p_domain_a TEXT,
  p_domain_b TEXT,
  p_query_id UUID,
  p_provider TEXT
)
RETURNS TABLE (
  overlap_count INTEGER,
  domain_a_unique INTEGER,
  domain_b_unique INTEGER,
  overlap_percentage DECIMAL,
  jaccard_index DECIMAL
) AS $$
DECLARE
  domain_a_citations INTEGER;
  domain_b_citations INTEGER;
  shared_citations INTEGER;
  total_unique INTEGER;
BEGIN
  -- Count citations for domain A
  SELECT COUNT(DISTINCT citation_date)
  INTO domain_a_citations
  FROM domain_citations
  WHERE domain = p_domain_a
    AND query_id = p_query_id
    AND provider = p_provider;

  -- Count citations for domain B
  SELECT COUNT(DISTINCT citation_date)
  INTO domain_b_citations
  FROM domain_citations
  WHERE domain = p_domain_b
    AND query_id = p_query_id
    AND provider = p_provider;

  -- Count shared citations (same date)
  SELECT COUNT(DISTINCT a.citation_date)
  INTO shared_citations
  FROM domain_citations a
  INNER JOIN domain_citations b
    ON a.citation_date = b.citation_date
    AND a.query_id = b.query_id
    AND a.provider = b.provider
  WHERE a.domain = p_domain_a
    AND b.domain = p_domain_b
    AND a.query_id = p_query_id
    AND a.provider = p_provider;

  -- Calculate total unique citations
  total_unique := domain_a_citations + domain_b_citations - shared_citations;

  RETURN QUERY SELECT
    shared_citations,
    domain_a_citations - shared_citations,
    domain_b_citations - shared_citations,
    CASE
      WHEN (domain_a_citations + domain_b_citations) > 0
      THEN (shared_citations::DECIMAL / (domain_a_citations + domain_b_citations) * 100)
      ELSE 0
    END,
    CASE
      WHEN total_unique > 0
      THEN (shared_citations::DECIMAL / total_unique)
      ELSE 0
    END;
END;
$$ LANGUAGE plpgsql;

-- Function to update competitor metrics
CREATE OR REPLACE FUNCTION update_competitor_metrics(
  p_primary_domain TEXT,
  p_competitor_domain TEXT
)
RETURNS VOID AS $$
DECLARE
  v_overlap DECIMAL;
  v_intensity DECIMAL;
  v_co_occurrences INTEGER;
  v_total_appearances INTEGER;
BEGIN
  -- Calculate average overlap across all queries
  SELECT COALESCE(AVG(overlap_percentage), 0)
  INTO v_overlap
  FROM citation_overlaps
  WHERE (domain_a = p_primary_domain AND domain_b = p_competitor_domain)
     OR (domain_a = p_competitor_domain AND domain_b = p_primary_domain);

  -- Count co-occurrences and total appearances
  SELECT
    COUNT(DISTINCT CASE WHEN both_present THEN citation_date END),
    COUNT(DISTINCT citation_date)
  INTO v_co_occurrences, v_total_appearances
  FROM (
    SELECT
      dc.citation_date,
      EXISTS(
        SELECT 1 FROM domain_citations dc2
        WHERE dc2.citation_date = dc.citation_date
          AND dc2.query_id = dc.query_id
          AND dc2.provider = dc.provider
          AND dc2.domain = p_competitor_domain
      ) as both_present
    FROM domain_citations dc
    WHERE dc.domain = p_primary_domain
  ) subq;

  -- Calculate competitive intensity
  v_intensity := CASE
    WHEN v_total_appearances > 0
    THEN (v_co_occurrences::DECIMAL / v_total_appearances * 100)
    ELSE 0
  END;

  -- Update competitor relationship
  UPDATE competitor_relationships
  SET
    overlap_score = v_overlap,
    competitive_intensity = v_intensity,
    co_occurrence_count = v_co_occurrences,
    total_appearances = v_total_appearances,
    last_analyzed = NOW(),
    updated_at = NOW()
  WHERE primary_domain = p_primary_domain
    AND competitor_domain = p_competitor_domain;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Triggers
-- ============================================================================

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_competitor_relationships_updated_at
  BEFORE UPDATE ON competitor_relationships
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- RLS Policies
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE domain_citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE competitor_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_share_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE citation_overlaps ENABLE ROW LEVEL SECURITY;

-- Public read access
CREATE POLICY "Allow public read access to domain_citations"
  ON domain_citations
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public read access to competitor_relationships"
  ON competitor_relationships
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public read access to market_share_snapshots"
  ON market_share_snapshots
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public read access to citation_overlaps"
  ON citation_overlaps
  FOR SELECT
  USING (true);

-- Service role can manage all
CREATE POLICY "Service role can manage domain_citations"
  ON domain_citations
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage competitor_relationships"
  ON competitor_relationships
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage market_share_snapshots"
  ON market_share_snapshots
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage citation_overlaps"
  ON citation_overlaps
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- Grants
-- ============================================================================

GRANT SELECT ON domain_citations TO anon, authenticated;
GRANT SELECT ON competitor_relationships TO anon, authenticated;
GRANT SELECT ON market_share_snapshots TO anon, authenticated;
GRANT SELECT ON citation_overlaps TO anon, authenticated;

GRANT ALL ON domain_citations TO service_role;
GRANT ALL ON competitor_relationships TO service_role;
GRANT ALL ON market_share_snapshots TO service_role;
GRANT ALL ON citation_overlaps TO service_role;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION calculate_hhi(DECIMAL[]) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_top_domains(UUID, TEXT, INT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION calculate_citation_overlap(TEXT, TEXT, UUID, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION update_competitor_metrics(TEXT, TEXT) TO service_role;

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE domain_citations IS 'Domain-level citation tracking over time';
COMMENT ON TABLE competitor_relationships IS 'Competitor mappings and competitive metrics';
COMMENT ON TABLE market_share_snapshots IS 'Market share distribution snapshots';
COMMENT ON TABLE citation_overlaps IS 'Citation overlap analysis between domains';

COMMENT ON COLUMN market_share_snapshots.herfindahl_index IS 'HHI: Sum of squared market shares (0-10000). <1500=competitive, 1500-2500=moderate, >2500=concentrated';
COMMENT ON COLUMN citation_overlaps.jaccard_index IS 'Jaccard similarity coefficient: overlap / union (0-1)';
COMMENT ON COLUMN competitor_relationships.competitive_intensity IS 'Percentage of times domains appear together in results';

COMMENT ON FUNCTION calculate_hhi IS 'Calculate Herfindahl-Hirschman Index from market share array';
COMMENT ON FUNCTION get_top_domains IS 'Get top N domains by citation count for a query';
COMMENT ON FUNCTION calculate_citation_overlap IS 'Calculate overlap metrics between two domains';
COMMENT ON FUNCTION update_competitor_metrics IS 'Update competitive metrics for a competitor relationship';
