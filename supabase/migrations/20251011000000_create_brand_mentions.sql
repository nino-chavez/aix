-- Phase 20 Sprint 1: Brand Mention Tracking
-- Creates tables and functions for tracking brand mentions in LLM responses

-- =====================================================
-- Brand Definitions (Watchlist)
-- =====================================================

CREATE TABLE IF NOT EXISTS brand_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  aliases TEXT[] DEFAULT '{}',
  is_your_brand BOOLEAN DEFAULT false,
  is_competitor BOOLEAN DEFAULT false,
  category TEXT,
  domain TEXT,
  description TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_brand_per_org UNIQUE(org_id, brand_name)
);

-- Index for org-based queries
CREATE INDEX idx_brand_definitions_org_id ON brand_definitions(org_id);
CREATE INDEX idx_brand_definitions_is_your_brand ON brand_definitions(org_id, is_your_brand);
CREATE INDEX idx_brand_definitions_is_competitor ON brand_definitions(org_id, is_competitor);

-- RLS Policies for brand_definitions
ALTER TABLE brand_definitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view brands in their org"
  ON brand_definitions FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Editors can create brands"
  ON brand_definitions FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

CREATE POLICY "Editors can update brands"
  ON brand_definitions FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

CREATE POLICY "Admins can delete brands"
  ON brand_definitions FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- Service role policy for system operations
CREATE POLICY "Service role has full access to brands"
  ON brand_definitions FOR ALL
  USING (auth.jwt() ->> 'role' = 'service_role');

-- =====================================================
-- Brand Mentions (Extracted from Responses)
-- =====================================================

CREATE TABLE IF NOT EXISTS brand_mentions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  response_id UUID NOT NULL REFERENCES llm_responses(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brand_definitions(id) ON DELETE SET NULL,
  brand_name TEXT NOT NULL,
  mention_type TEXT CHECK (mention_type IN ('explicit', 'implicit', 'competitor_context')) NOT NULL,
  position_in_response INTEGER NOT NULL,
  context_snippet TEXT NOT NULL,
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative', 'mixed')) NOT NULL,
  sentiment_score DECIMAL(4, 3) CHECK (sentiment_score >= -1 AND sentiment_score <= 1),
  confidence_score DECIMAL(4, 3) CHECK (confidence_score >= 0 AND confidence_score <= 1),
  was_cited BOOLEAN DEFAULT false,
  citation_id UUID REFERENCES citations(id) ON DELETE SET NULL,
  extracted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for efficient querying
CREATE INDEX idx_brand_mentions_org_id ON brand_mentions(org_id);
CREATE INDEX idx_brand_mentions_response_id ON brand_mentions(response_id);
CREATE INDEX idx_brand_mentions_brand_id ON brand_mentions(brand_id);
CREATE INDEX idx_brand_mentions_sentiment ON brand_mentions(org_id, sentiment);
CREATE INDEX idx_brand_mentions_extracted_at ON brand_mentions(org_id, extracted_at DESC);
CREATE INDEX idx_brand_mentions_was_cited ON brand_mentions(org_id, was_cited);

-- RLS Policies for brand_mentions
ALTER TABLE brand_mentions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view mentions in their org"
  ON brand_mentions FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can insert mentions"
  ON brand_mentions FOR INSERT
  WITH CHECK (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Service role can update mentions"
  ON brand_mentions FOR UPDATE
  USING (auth.jwt() ->> 'role' = 'service_role');

CREATE POLICY "Admins can delete mentions"
  ON brand_mentions FOR DELETE
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role = 'admin'
    )
  );

-- =====================================================
-- Helper Functions
-- =====================================================

-- Calculate brand visibility score (0-100)
-- Factors: mention frequency, sentiment, citation rate
CREATE OR REPLACE FUNCTION get_brand_visibility_score(
  p_brand_id UUID,
  p_org_id UUID,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS JSONB AS $$
DECLARE
  mention_count INTEGER;
  citation_count INTEGER;
  avg_sentiment DECIMAL;
  visibility_score DECIMAL;
  result JSONB;
BEGIN
  -- Get mention statistics
  SELECT
    COUNT(*),
    COUNT(*) FILTER (WHERE was_cited = true),
    AVG(sentiment_score)
  INTO mention_count, citation_count, avg_sentiment
  FROM brand_mentions
  WHERE brand_id = p_brand_id
    AND org_id = p_org_id
    AND extracted_at BETWEEN p_start_date AND p_end_date;

  -- Handle no mentions case
  IF mention_count = 0 THEN
    RETURN jsonb_build_object(
      'score', 0,
      'mention_count', 0,
      'citation_count', 0,
      'citation_rate', 0,
      'avg_sentiment', 0,
      'grade', 'F'
    );
  END IF;

  -- Calculate visibility score
  -- Formula: (mention_frequency * 0.4) + (citation_rate * 0.4) + (sentiment_normalized * 0.2)
  visibility_score := (
    -- Mention frequency component (0-40 points)
    LEAST(mention_count::DECIMAL / 10.0 * 40, 40) +
    -- Citation rate component (0-40 points)
    (citation_count::DECIMAL / mention_count::DECIMAL * 40) +
    -- Sentiment component (0-20 points, normalized from -1..1 to 0..20)
    ((avg_sentiment + 1) / 2 * 20)
  );

  -- Build result object
  result := jsonb_build_object(
    'score', ROUND(visibility_score, 1),
    'mention_count', mention_count,
    'citation_count', citation_count,
    'citation_rate', ROUND((citation_count::DECIMAL / mention_count::DECIMAL * 100), 1),
    'avg_sentiment', ROUND(avg_sentiment, 2),
    'grade', CASE
      WHEN visibility_score >= 90 THEN 'A+'
      WHEN visibility_score >= 85 THEN 'A'
      WHEN visibility_score >= 80 THEN 'A-'
      WHEN visibility_score >= 75 THEN 'B+'
      WHEN visibility_score >= 70 THEN 'B'
      WHEN visibility_score >= 65 THEN 'B-'
      WHEN visibility_score >= 60 THEN 'C+'
      WHEN visibility_score >= 55 THEN 'C'
      WHEN visibility_score >= 50 THEN 'C-'
      WHEN visibility_score >= 45 THEN 'D+'
      WHEN visibility_score >= 40 THEN 'D'
      ELSE 'F'
    END
  );

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get brand mention trends over time
CREATE OR REPLACE FUNCTION get_brand_mention_trends(
  p_brand_id UUID,
  p_org_id UUID,
  p_interval TEXT DEFAULT 'day',
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  period TIMESTAMP WITH TIME ZONE,
  mention_count BIGINT,
  citation_count BIGINT,
  avg_sentiment DECIMAL,
  positive_count BIGINT,
  negative_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    date_trunc(p_interval, bm.extracted_at) AS period,
    COUNT(*) AS mention_count,
    COUNT(*) FILTER (WHERE bm.was_cited = true) AS citation_count,
    AVG(bm.sentiment_score) AS avg_sentiment,
    COUNT(*) FILTER (WHERE bm.sentiment = 'positive') AS positive_count,
    COUNT(*) FILTER (WHERE bm.sentiment = 'negative') AS negative_count
  FROM brand_mentions bm
  WHERE bm.brand_id = p_brand_id
    AND bm.org_id = p_org_id
    AND bm.extracted_at BETWEEN p_start_date AND p_end_date
  GROUP BY period
  ORDER BY period ASC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get top performing brands by visibility score
CREATE OR REPLACE FUNCTION get_top_brands_by_visibility(
  p_org_id UUID,
  p_limit INTEGER DEFAULT 10,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '30 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  brand_id UUID,
  brand_name TEXT,
  is_your_brand BOOLEAN,
  is_competitor BOOLEAN,
  visibility_data JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    bd.id,
    bd.brand_name,
    bd.is_your_brand,
    bd.is_competitor,
    get_brand_visibility_score(bd.id, p_org_id, p_start_date, p_end_date) AS visibility_data
  FROM brand_definitions bd
  WHERE bd.org_id = p_org_id
  ORDER BY (get_brand_visibility_score(bd.id, p_org_id, p_start_date, p_end_date)->>'score')::DECIMAL DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Updated Timestamp Triggers
-- =====================================================

CREATE OR REPLACE FUNCTION update_brand_definitions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_brand_definitions_updated_at
  BEFORE UPDATE ON brand_definitions
  FOR EACH ROW
  EXECUTE FUNCTION update_brand_definitions_updated_at();

-- =====================================================
-- Comments for Documentation
-- =====================================================

COMMENT ON TABLE brand_definitions IS 'Watchlist of brands to track in LLM responses';
COMMENT ON TABLE brand_mentions IS 'Extracted brand mentions from LLM responses with sentiment analysis';
COMMENT ON COLUMN brand_mentions.mention_type IS 'Type of mention: explicit (direct name), implicit (indirect reference), competitor_context (mentioned with competitors)';
COMMENT ON COLUMN brand_mentions.sentiment_score IS 'Sentiment score from -1 (very negative) to +1 (very positive)';
COMMENT ON COLUMN brand_mentions.confidence_score IS 'AI confidence in mention extraction from 0 (uncertain) to 1 (certain)';
COMMENT ON FUNCTION get_brand_visibility_score IS 'Calculate brand visibility score (0-100) based on mention frequency, citations, and sentiment';
COMMENT ON FUNCTION get_brand_mention_trends IS 'Get time-series data of brand mentions aggregated by day/week/month';
COMMENT ON FUNCTION get_top_brands_by_visibility IS 'Get ranked list of brands by visibility score';
