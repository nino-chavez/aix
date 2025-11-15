-- Migration: Add Query Generation Mode Support
-- Date: 2025-11-15
-- Purpose: Phase 4 - Track query generation mode and quality metadata for executed queries

-- Add query generation mode to llm_queries table
ALTER TABLE llm_queries
ADD COLUMN IF NOT EXISTS query_generation_mode TEXT
  CHECK (query_generation_mode IN ('simple', 'default', 'rich', 'premium'))
  DEFAULT 'default';

-- Add quality assessment metadata (for Rich and Premium modes)
ALTER TABLE llm_queries
ADD COLUMN IF NOT EXISTS quality_assessment JSONB;

-- Add perspective testing results (for Premium mode)
ALTER TABLE llm_queries
ADD COLUMN IF NOT EXISTS perspective_results JSONB;

-- Add index for mode filtering
CREATE INDEX IF NOT EXISTS idx_llm_queries_generation_mode
  ON llm_queries(query_generation_mode);

-- Add index for quality score filtering (JSON path index)
CREATE INDEX IF NOT EXISTS idx_llm_queries_quality_score
  ON llm_queries USING GIN ((quality_assessment -> 'overallScore'));

-- Add comments for documentation
COMMENT ON COLUMN llm_queries.query_generation_mode IS
  'Query generation mode used: simple (basic), default (standard), rich (quality-validated), premium (multi-perspective tested)';

COMMENT ON COLUMN llm_queries.quality_assessment IS
  'Quality assessment metadata from QueryQualityService (Rich/Premium modes only). Schema: { overallScore, complexity, conversationality, intent, answerability, issues, recommendations }';

COMMENT ON COLUMN llm_queries.perspective_results IS
  'Multi-perspective testing results from MultiPerspectiveTestingService (Premium mode only). Schema: { perspectives: [...], segmentAnalysis: {...}, recommendations: [...] }';

-- Create function to validate quality_assessment schema
CREATE OR REPLACE FUNCTION validate_quality_assessment(assessment JSONB)
RETURNS BOOLEAN AS $$
BEGIN
  -- Must have overallScore if present
  IF assessment IS NOT NULL AND NOT (assessment ? 'overallScore') THEN
    RETURN FALSE;
  END IF;

  -- overallScore must be 0-100
  IF assessment ? 'overallScore' AND
     ((assessment->>'overallScore')::NUMERIC < 0 OR
      (assessment->>'overallScore')::NUMERIC > 100) THEN
    RETURN FALSE;
  END IF;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add check constraint for quality_assessment schema
ALTER TABLE llm_queries
ADD CONSTRAINT quality_assessment_valid
  CHECK (validate_quality_assessment(quality_assessment));

-- Create view for query mode analytics
CREATE OR REPLACE VIEW query_mode_analytics AS
SELECT
  query_generation_mode,
  COUNT(*) as query_count,
  AVG((quality_assessment->>'overallScore')::NUMERIC) as avg_quality_score,
  AVG(ARRAY_LENGTH(
    (SELECT ARRAY_AGG(r.provider)
     FROM llm_responses r
     WHERE r.query_id = llm_queries.id), 1
  )) as avg_providers_per_query,
  SUM(
    (SELECT SUM(r.cost)
     FROM llm_responses r
     WHERE r.query_id = llm_queries.id)
  ) as total_cost,
  AVG(
    (SELECT AVG(r.latency_ms)
     FROM llm_responses r
     WHERE r.query_id = llm_queries.id)
  ) as avg_latency_ms
FROM llm_queries
GROUP BY query_generation_mode;

COMMENT ON VIEW query_mode_analytics IS
  'Analytics view showing performance and cost metrics by query generation mode';

-- Grant permissions
GRANT SELECT ON query_mode_analytics TO authenticated;
