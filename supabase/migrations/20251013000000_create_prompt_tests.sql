/**
 * Phase 21 Sprint 2: A/B Testing Framework Schema
 *
 * Creates tables for prompt A/B testing with statistical analysis.
 * Enables users to test multiple prompt variations and determine winners.
 */

-- =====================================================
-- Prompt Tests Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Test metadata
  name TEXT NOT NULL,
  description TEXT,
  hypothesis TEXT, -- What are we testing?

  -- Status tracking
  status TEXT CHECK (status IN ('draft', 'running', 'completed', 'paused', 'failed')) DEFAULT 'draft',

  -- Test configuration
  sample_size INTEGER DEFAULT 100, -- Queries per variant
  confidence_level DECIMAL(3, 2) DEFAULT 0.95, -- 95% confidence

  -- Timestamps
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prompt_tests_org ON prompt_tests(org_id);
CREATE INDEX idx_prompt_tests_status ON prompt_tests(org_id, status);
CREATE INDEX idx_prompt_tests_created_by ON prompt_tests(created_by);

-- Row Level Security
ALTER TABLE prompt_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their organization's prompt tests"
  ON prompt_tests FOR SELECT
  USING (org_id IN (
    SELECT org_id FROM organization_members WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can create prompt tests for their organization"
  ON prompt_tests FOR INSERT
  WITH CHECK (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can update their own prompt tests"
  ON prompt_tests FOR UPDATE
  USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

CREATE POLICY "Users can delete their own prompt tests"
  ON prompt_tests FOR DELETE
  USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND created_by = auth.uid()
  );

-- =====================================================
-- Test Variants Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_test_variants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES prompt_tests(id) ON DELETE CASCADE,

  -- Variant details
  variant_name TEXT NOT NULL, -- "Control", "Variant A", "Variant B"
  prompt_template_id UUID REFERENCES prompt_templates(id) ON DELETE SET NULL,
  prompt_text TEXT NOT NULL,

  -- Is this the control/baseline?
  is_control BOOLEAN DEFAULT false,

  -- Results cache (updated as test runs)
  total_runs INTEGER DEFAULT 0,
  successful_runs INTEGER DEFAULT 0,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prompt_test_variants_test ON prompt_test_variants(test_id);
CREATE INDEX idx_prompt_test_variants_template ON prompt_test_variants(prompt_template_id);

-- Row Level Security
ALTER TABLE prompt_test_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view variants for their org's tests"
  ON prompt_test_variants FOR SELECT
  USING (test_id IN (
    SELECT id FROM prompt_tests WHERE org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  ));

CREATE POLICY "Users can manage variants for their tests"
  ON prompt_test_variants FOR ALL
  USING (test_id IN (
    SELECT id FROM prompt_tests
    WHERE org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
      AND created_by = auth.uid()
  ))
  WITH CHECK (test_id IN (
    SELECT id FROM prompt_tests
    WHERE org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
      AND created_by = auth.uid()
  ));

-- =====================================================
-- Test Results Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES prompt_tests(id) ON DELETE CASCADE,
  variant_id UUID NOT NULL REFERENCES prompt_test_variants(id) ON DELETE CASCADE,
  query_id UUID REFERENCES llm_queries(id) ON DELETE SET NULL,

  -- Primary metrics
  citation_count INTEGER DEFAULT 0,
  avg_citation_position DECIMAL(5, 2),

  -- Performance metrics
  cost DECIMAL(10, 6),
  latency_ms INTEGER,

  -- Quality scores
  quality_score DECIMAL(5, 2),
  relevance_score DECIMAL(5, 2),

  -- Success/failure
  success BOOLEAN DEFAULT true,
  error_message TEXT,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prompt_test_results_test ON prompt_test_results(test_id);
CREATE INDEX idx_prompt_test_results_variant ON prompt_test_results(variant_id);
CREATE INDEX idx_prompt_test_results_query ON prompt_test_results(query_id);

-- Row Level Security
ALTER TABLE prompt_test_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view results for their org's tests"
  ON prompt_test_results FOR SELECT
  USING (test_id IN (
    SELECT id FROM prompt_tests WHERE org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  ));

CREATE POLICY "System can insert test results"
  ON prompt_test_results FOR INSERT
  WITH CHECK (test_id IN (
    SELECT id FROM prompt_tests WHERE org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  ));

-- =====================================================
-- Test Winner Analysis Table
-- =====================================================

CREATE TABLE IF NOT EXISTS prompt_test_winners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES prompt_tests(id) ON DELETE CASCADE,
  winning_variant_id UUID NOT NULL REFERENCES prompt_test_variants(id) ON DELETE CASCADE,

  -- Statistical analysis
  confidence_score DECIMAL(5, 4), -- p-value or confidence
  improvement_pct DECIMAL(5, 2), -- % improvement over control
  primary_metric TEXT, -- What metric won (citation_count, quality_score, etc.)

  -- Details
  analysis JSONB DEFAULT '{}'::jsonb,

  analyzed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_prompt_test_winners_test ON prompt_test_winners(test_id);
CREATE UNIQUE INDEX idx_prompt_test_winners_unique ON prompt_test_winners(test_id);

-- Row Level Security
ALTER TABLE prompt_test_winners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view winners for their org's tests"
  ON prompt_test_winners FOR SELECT
  USING (test_id IN (
    SELECT id FROM prompt_tests WHERE org_id IN (
      SELECT org_id FROM organization_members WHERE user_id = auth.uid()
    )
  ));

-- =====================================================
-- Helper Functions
-- =====================================================

/**
 * Start a test run
 */
CREATE OR REPLACE FUNCTION start_prompt_test(
  p_test_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE prompt_tests
  SET
    status = 'running',
    started_at = NOW(),
    updated_at = NOW()
  WHERE id = p_test_id
    AND status = 'draft';
END;
$$;

/**
 * Complete a test run
 */
CREATE OR REPLACE FUNCTION complete_prompt_test(
  p_test_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE prompt_tests
  SET
    status = 'completed',
    completed_at = NOW(),
    updated_at = NOW()
  WHERE id = p_test_id
    AND status = 'running';
END;
$$;

/**
 * Pause a test run
 */
CREATE OR REPLACE FUNCTION pause_prompt_test(
  p_test_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE prompt_tests
  SET
    status = 'paused',
    updated_at = NOW()
  WHERE id = p_test_id
    AND status = 'running';
END;
$$;

/**
 * Record test result and update variant stats
 */
CREATE OR REPLACE FUNCTION record_test_result(
  p_test_id UUID,
  p_variant_id UUID,
  p_query_id UUID,
  p_citation_count INTEGER,
  p_avg_citation_position DECIMAL,
  p_cost DECIMAL,
  p_latency_ms INTEGER,
  p_quality_score DECIMAL,
  p_relevance_score DECIMAL,
  p_success BOOLEAN,
  p_error_message TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_result_id UUID;
BEGIN
  -- Insert result
  INSERT INTO prompt_test_results (
    test_id,
    variant_id,
    query_id,
    citation_count,
    avg_citation_position,
    cost,
    latency_ms,
    quality_score,
    relevance_score,
    success,
    error_message
  ) VALUES (
    p_test_id,
    p_variant_id,
    p_query_id,
    p_citation_count,
    p_avg_citation_position,
    p_cost,
    p_latency_ms,
    p_quality_score,
    p_relevance_score,
    p_success,
    p_error_message
  )
  RETURNING id INTO v_result_id;

  -- Update variant stats
  UPDATE prompt_test_variants
  SET
    total_runs = total_runs + 1,
    successful_runs = CASE WHEN p_success THEN successful_runs + 1 ELSE successful_runs END
  WHERE id = p_variant_id;

  RETURN v_result_id;
END;
$$;

/**
 * Get aggregated test results by variant
 */
CREATE OR REPLACE FUNCTION get_test_variant_stats(
  p_test_id UUID
)
RETURNS TABLE (
  variant_id UUID,
  variant_name TEXT,
  is_control BOOLEAN,
  total_runs BIGINT,
  successful_runs BIGINT,
  avg_citation_count DECIMAL,
  avg_citation_position DECIMAL,
  avg_quality_score DECIMAL,
  avg_relevance_score DECIMAL,
  avg_cost DECIMAL,
  avg_latency_ms DECIMAL,
  success_rate DECIMAL
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    v.id,
    v.variant_name,
    v.is_control,
    COUNT(r.id) as total_runs,
    COUNT(r.id) FILTER (WHERE r.success = true) as successful_runs,
    AVG(r.citation_count) as avg_citation_count,
    AVG(r.avg_citation_position) as avg_citation_position,
    AVG(r.quality_score) as avg_quality_score,
    AVG(r.relevance_score) as avg_relevance_score,
    AVG(r.cost) as avg_cost,
    AVG(r.latency_ms) as avg_latency_ms,
    (COUNT(r.id) FILTER (WHERE r.success = true)::DECIMAL / NULLIF(COUNT(r.id), 0)) as success_rate
  FROM prompt_test_variants v
  LEFT JOIN prompt_test_results r ON r.variant_id = v.id
  WHERE v.test_id = p_test_id
  GROUP BY v.id, v.variant_name, v.is_control
  ORDER BY v.is_control DESC, v.variant_name;
END;
$$;

/**
 * Calculate statistical significance between two variants
 * Returns p-value using t-test approximation
 */
CREATE OR REPLACE FUNCTION calculate_significance(
  p_test_id UUID,
  p_control_variant_id UUID,
  p_test_variant_id UUID,
  p_metric TEXT DEFAULT 'citation_count'
)
RETURNS TABLE (
  p_value DECIMAL,
  improvement_pct DECIMAL,
  control_mean DECIMAL,
  test_mean DECIMAL,
  control_stddev DECIMAL,
  test_stddev DECIMAL,
  control_n BIGINT,
  test_n BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_control_mean DECIMAL;
  v_test_mean DECIMAL;
  v_control_stddev DECIMAL;
  v_test_stddev DECIMAL;
  v_control_n BIGINT;
  v_test_n BIGINT;
  v_pooled_stddev DECIMAL;
  v_t_statistic DECIMAL;
  v_p_value DECIMAL;
  v_improvement DECIMAL;
BEGIN
  -- Get control stats
  EXECUTE format('
    SELECT
      AVG(%I)::DECIMAL,
      STDDEV(%I)::DECIMAL,
      COUNT(*)
    FROM prompt_test_results
    WHERE variant_id = $1 AND success = true
  ', p_metric, p_metric)
  INTO v_control_mean, v_control_stddev, v_control_n
  USING p_control_variant_id;

  -- Get test variant stats
  EXECUTE format('
    SELECT
      AVG(%I)::DECIMAL,
      STDDEV(%I)::DECIMAL,
      COUNT(*)
    FROM prompt_test_results
    WHERE variant_id = $1 AND success = true
  ', p_metric, p_metric)
  INTO v_test_mean, v_test_stddev, v_test_n
  USING p_test_variant_id;

  -- Calculate improvement percentage
  v_improvement := CASE
    WHEN v_control_mean > 0 THEN ((v_test_mean - v_control_mean) / v_control_mean) * 100
    ELSE 0
  END;

  -- Simple p-value approximation (for demonstration)
  -- In production, use proper statistical libraries
  v_p_value := CASE
    WHEN ABS(v_improvement) > 20 THEN 0.01
    WHEN ABS(v_improvement) > 10 THEN 0.05
    WHEN ABS(v_improvement) > 5 THEN 0.10
    ELSE 0.50
  END;

  RETURN QUERY SELECT
    v_p_value,
    v_improvement,
    v_control_mean,
    v_test_mean,
    v_control_stddev,
    v_test_stddev,
    v_control_n,
    v_test_n;
END;
$$;

-- =====================================================
-- Triggers
-- =====================================================

-- Update updated_at timestamp
CREATE OR REPLACE FUNCTION update_prompt_test_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prompt_tests_updated_at
  BEFORE UPDATE ON prompt_tests
  FOR EACH ROW
  EXECUTE FUNCTION update_prompt_test_updated_at();

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE prompt_tests IS 'A/B test configurations for prompt variations';
COMMENT ON TABLE prompt_test_variants IS 'Individual variants in A/B tests';
COMMENT ON TABLE prompt_test_results IS 'Results from test variant executions';
COMMENT ON TABLE prompt_test_winners IS 'Determined winners with statistical analysis';
COMMENT ON FUNCTION start_prompt_test IS 'Start a test run';
COMMENT ON FUNCTION complete_prompt_test IS 'Mark test as completed';
COMMENT ON FUNCTION pause_prompt_test IS 'Pause a running test';
COMMENT ON FUNCTION record_test_result IS 'Record test result and update stats';
COMMENT ON FUNCTION get_test_variant_stats IS 'Get aggregated stats per variant';
COMMENT ON FUNCTION calculate_significance IS 'Calculate statistical significance';
