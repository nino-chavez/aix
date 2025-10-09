/**
 * Phase 21 Sprint 3: Quality Scoring & Query Generation Schema
 *
 * Creates tables for prompt quality assessment and synthetic query generation.
 * Enables automated quality scoring and test data generation.
 */

-- =====================================================
-- Prompt Quality Assessments Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_quality_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Prompt being assessed
  prompt_text TEXT NOT NULL,
  prompt_template_id UUID REFERENCES prompt_templates(id) ON DELETE SET NULL,

  -- Quality scores (0-100)
  overall_score DECIMAL(5, 2),
  clarity_score DECIMAL(5, 2),
  specificity_score DECIMAL(5, 2),
  citation_potential_score DECIMAL(5, 2),
  actionability_score DECIMAL(5, 2),

  -- Analysis
  suggestions JSONB DEFAULT '[]'::jsonb,
  strengths JSONB DEFAULT '[]'::jsonb,
  weaknesses JSONB DEFAULT '[]'::jsonb,

  -- Cost estimation
  estimated_cost DECIMAL(10, 6),
  estimated_tokens INTEGER,

  -- Metadata
  assessed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  assessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prompt_quality_assessments_org ON prompt_quality_assessments(org_id);
CREATE INDEX idx_prompt_quality_assessments_template ON prompt_quality_assessments(prompt_template_id);
CREATE INDEX idx_prompt_quality_assessments_overall_score ON prompt_quality_assessments(org_id, overall_score DESC);
CREATE INDEX idx_prompt_quality_assessments_assessed_at ON prompt_quality_assessments(org_id, assessed_at DESC);

-- Row Level Security
ALTER TABLE prompt_quality_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's quality assessments"
  ON prompt_quality_assessments FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create quality assessments for their organization"
  ON prompt_quality_assessments FOR INSERT
  WITH CHECK (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- =====================================================
-- Generated Queries Table
-- =====================================================

CREATE TABLE IF NOT EXISTS generated_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Generation batch tracking
  generation_batch_id UUID,
  generation_method TEXT, -- 'seed_based', 'persona_based', 'topic_based', 'random'

  -- Query details
  query_text TEXT NOT NULL,

  -- Context
  persona TEXT,
  journey_stage TEXT, -- 'awareness', 'consideration', 'decision', 'retention'
  topic TEXT,
  category TEXT,

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  source_template_id UUID REFERENCES prompt_templates(id) ON DELETE SET NULL,

  -- Usage tracking
  used_in_test_id UUID REFERENCES prompt_tests(id) ON DELETE SET NULL,
  is_used BOOLEAN DEFAULT false,

  -- Quality indicators
  estimated_quality_score DECIMAL(5, 2),

  -- Timestamps
  generated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_generated_queries_org ON generated_queries(org_id);
CREATE INDEX idx_generated_queries_batch ON generated_queries(generation_batch_id);
CREATE INDEX idx_generated_queries_persona ON generated_queries(org_id, persona);
CREATE INDEX idx_generated_queries_topic ON generated_queries(org_id, topic);
CREATE INDEX idx_generated_queries_unused ON generated_queries(org_id, is_used) WHERE is_used = false;
CREATE INDEX idx_generated_queries_generated_at ON generated_queries(org_id, generated_at DESC);

-- Row Level Security
ALTER TABLE generated_queries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's generated queries"
  ON generated_queries FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create generated queries for their organization"
  ON generated_queries FOR INSERT
  WITH CHECK (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can update their organization's generated queries"
  ON generated_queries FOR UPDATE
  USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Users can delete their organization's generated queries"
  ON generated_queries FOR DELETE
  USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- =====================================================
-- Generation Batches Table
-- =====================================================

CREATE TABLE IF NOT EXISTS query_generation_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Batch metadata
  name TEXT,
  description TEXT,

  -- Generation config
  generation_method TEXT,
  config JSONB DEFAULT '{}'::jsonb,

  -- Results
  total_generated INTEGER DEFAULT 0,
  total_used INTEGER DEFAULT 0,

  -- Status
  status TEXT CHECK (status IN ('pending', 'generating', 'completed', 'failed')) DEFAULT 'pending',
  error_message TEXT,

  -- Timestamps
  generated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_query_generation_batches_org ON query_generation_batches(org_id);
CREATE INDEX idx_query_generation_batches_status ON query_generation_batches(org_id, status);
CREATE INDEX idx_query_generation_batches_created_at ON query_generation_batches(org_id, created_at DESC);

-- Row Level Security
ALTER TABLE query_generation_batches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's generation batches"
  ON query_generation_batches FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create generation batches for their organization"
  ON query_generation_batches FOR INSERT
  WITH CHECK (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

-- =====================================================
-- Helper Functions
-- =====================================================

/**
 * Get quality assessment summary for an organization
 */
CREATE OR REPLACE FUNCTION get_quality_summary(
  p_org_id UUID,
  p_days INTEGER DEFAULT 30
)
RETURNS TABLE (
  total_assessments BIGINT,
  avg_overall_score DECIMAL,
  avg_clarity_score DECIMAL,
  avg_specificity_score DECIMAL,
  avg_citation_potential_score DECIMAL,
  high_quality_count BIGINT,
  low_quality_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) as total_assessments,
    AVG(overall_score) as avg_overall_score,
    AVG(clarity_score) as avg_clarity_score,
    AVG(specificity_score) as avg_specificity_score,
    AVG(citation_potential_score) as avg_citation_potential_score,
    COUNT(*) FILTER (WHERE overall_score >= 80) as high_quality_count,
    COUNT(*) FILTER (WHERE overall_score < 60) as low_quality_count
  FROM prompt_quality_assessments
  WHERE org_id = p_org_id
    AND assessed_at >= NOW() - (p_days || ' days')::INTERVAL;
END;
$$;

/**
 * Get generation batch statistics
 */
CREATE OR REPLACE FUNCTION get_generation_batch_stats(
  p_batch_id UUID
)
RETURNS TABLE (
  total_queries BIGINT,
  used_queries BIGINT,
  unused_queries BIGINT,
  personas_count BIGINT,
  topics_count BIGINT,
  avg_quality_score DECIMAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) as total_queries,
    COUNT(*) FILTER (WHERE is_used = true) as used_queries,
    COUNT(*) FILTER (WHERE is_used = false) as unused_queries,
    COUNT(DISTINCT persona) as personas_count,
    COUNT(DISTINCT topic) as topics_count,
    AVG(estimated_quality_score) as avg_quality_score
  FROM generated_queries
  WHERE generation_batch_id = p_batch_id;
END;
$$;

/**
 * Mark query as used in a test
 */
CREATE OR REPLACE FUNCTION mark_query_used(
  p_query_id UUID,
  p_test_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE generated_queries
  SET
    is_used = true,
    used_in_test_id = p_test_id
  WHERE id = p_query_id;

  -- Update batch stats
  UPDATE query_generation_batches
  SET total_used = (
    SELECT COUNT(*) FROM generated_queries
    WHERE generation_batch_id = (
      SELECT generation_batch_id FROM generated_queries WHERE id = p_query_id
    )
    AND is_used = true
  )
  WHERE id = (
    SELECT generation_batch_id FROM generated_queries WHERE id = p_query_id
  );
END;
$$;

/**
 * Get unused queries for testing
 */
CREATE OR REPLACE FUNCTION get_unused_queries(
  p_org_id UUID,
  p_persona TEXT DEFAULT NULL,
  p_topic TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 100
)
RETURNS TABLE (
  id UUID,
  query_text TEXT,
  persona TEXT,
  topic TEXT,
  category TEXT,
  estimated_quality_score DECIMAL,
  generated_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    gq.id,
    gq.query_text,
    gq.persona,
    gq.topic,
    gq.category,
    gq.estimated_quality_score,
    gq.generated_at
  FROM generated_queries gq
  WHERE gq.org_id = p_org_id
    AND gq.is_used = false
    AND (p_persona IS NULL OR gq.persona = p_persona)
    AND (p_topic IS NULL OR gq.topic = p_topic)
  ORDER BY gq.estimated_quality_score DESC NULLS LAST, gq.generated_at DESC
  LIMIT p_limit;
END;
$$;

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE prompt_quality_assessments IS 'AI-powered quality assessments of prompts';
COMMENT ON TABLE generated_queries IS 'Synthetically generated test queries';
COMMENT ON TABLE query_generation_batches IS 'Batch jobs for query generation';
COMMENT ON FUNCTION get_quality_summary IS 'Get quality assessment statistics';
COMMENT ON FUNCTION get_generation_batch_stats IS 'Get batch generation statistics';
COMMENT ON FUNCTION mark_query_used IS 'Mark query as used in a test';
COMMENT ON FUNCTION get_unused_queries IS 'Get available queries for testing';
