/**
 * Fix get_trending_queries function conflict
 * 
 * There were two functions with the same name but different signatures:
 * 1. From query_volumes migration: Returns query volume data
 * 2. From query_recommendations migration: Returns recommendation data
 * 
 * This migration:
 * - Renames the second function to get_trending_query_recommendations
 * - Fixes column references (citations.response_id not query_id, execution_status not status)
 * - Fixes quality_score extraction from JSONB
 */

-- Drop the conflicting function
DROP FUNCTION IF EXISTS get_trending_queries(UUID, INTEGER, INTEGER);

-- Create the renamed function with fixed column references
CREATE OR REPLACE FUNCTION get_trending_query_recommendations(
  p_org_id UUID,
  p_days INTEGER DEFAULT 7,
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  query_text TEXT,
  execution_count BIGINT,
  avg_citation_count DECIMAL,
  avg_quality_score DECIMAL,
  trend_score DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    q.query_text,
    COUNT(*)::BIGINT AS execution_count,
    AVG(COALESCE(c.total_citations, 0))::DECIMAL AS avg_citation_count,
    AVG(COALESCE(
      CASE 
        WHEN q.quality_assessment IS NOT NULL AND q.quality_assessment ? 'overallScore'
        THEN (q.quality_assessment->>'overallScore')::DECIMAL
        ELSE 0
      END, 
      0
    ))::DECIMAL AS avg_quality_score,
    (
      COUNT(*)::DECIMAL * 0.4 +
      AVG(COALESCE(c.total_citations, 0))::DECIMAL * 0.3 +
      AVG(COALESCE(
        CASE 
          WHEN q.quality_assessment IS NOT NULL AND q.quality_assessment ? 'overallScore'
          THEN (q.quality_assessment->>'overallScore')::DECIMAL
          ELSE 0
        END, 
        0
      ))::DECIMAL * 0.3
    ) AS trend_score
  FROM llm_queries q
  LEFT JOIN (
    SELECT r.query_id, COUNT(*) AS total_citations
    FROM citations cit
    JOIN llm_responses r ON cit.response_id = r.id
    GROUP BY r.query_id
  ) c ON q.id = c.query_id
  WHERE
    q.org_id = p_org_id
    AND q.created_at >= NOW() - (p_days || ' days')::INTERVAL
    AND (q.execution_status = 'completed' OR q.execution_status IS NULL)
  GROUP BY q.query_text
  HAVING COUNT(*) > 1
  ORDER BY trend_score DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_trending_query_recommendations IS 'Get trending queries for recommendation engine. Returns query text, execution counts, citation metrics, and quality scores.';

