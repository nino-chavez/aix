-- Migration: Create brand group aggregation functions
-- Description: SQL functions for aggregating citations and metrics across brand groups
-- Date: 2025-12-21

-- Function: Get citation summary for a brand group
-- Aggregates citation counts across all brands in a group
CREATE OR REPLACE FUNCTION get_group_citation_summary(
  p_group_id UUID,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS TABLE (
  total_citations BIGINT,
  citation_rate NUMERIC,
  platform_coverage TEXT[],
  avg_visibility_score NUMERIC,
  share_of_voice NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  WITH group_brands AS (
    SELECT brand_id
    FROM brand_group_members
    WHERE brand_group_id = p_group_id
  ),
  group_citations AS (
    SELECT 
      c.id,
      c.response_id,
      c.domain,
      lr.provider,
      lr.created_at
    FROM citations c
    INNER JOIN llm_responses lr ON c.response_id = lr.id
    INNER JOIN llm_queries lq ON lr.query_id = lq.id
    INNER JOIN brand_mentions bm ON lq.id = bm.query_id
    INNER JOIN group_brands gb ON bm.brand_id = gb.brand_id
    WHERE (p_start_date IS NULL OR lr.created_at >= p_start_date)
      AND (p_end_date IS NULL OR lr.created_at <= p_end_date)
  ),
  total_queries AS (
    SELECT COUNT(DISTINCT lq.id)::NUMERIC as count
    FROM llm_queries lq
    INNER JOIN brand_mentions bm ON lq.id = bm.query_id
    INNER JOIN group_brands gb ON bm.brand_id = gb.brand_id
    WHERE (p_start_date IS NULL OR lq.created_at >= p_start_date)
      AND (p_end_date IS NULL OR lq.created_at <= p_end_date)
  ),
  all_citations AS (
    SELECT COUNT(*)::NUMERIC as count
    FROM citations c
    INNER JOIN llm_responses lr ON c.response_id = lr.id
    WHERE (p_start_date IS NULL OR lr.created_at >= p_start_date)
      AND (p_end_date IS NULL OR lr.created_at <= p_end_date)
  )
  SELECT
    COUNT(DISTINCT gc.id)::BIGINT as total_citations,
    CASE 
      WHEN tq.count > 0 THEN (COUNT(DISTINCT gc.id)::NUMERIC / tq.count) * 100
      ELSE 0
    END as citation_rate,
    ARRAY_AGG(DISTINCT gc.provider) FILTER (WHERE gc.provider IS NOT NULL) as platform_coverage,
    NULL::NUMERIC as avg_visibility_score, -- TODO: Calculate from visibility scores
    CASE 
      WHEN ac.count > 0 THEN (COUNT(DISTINCT gc.id)::NUMERIC / ac.count) * 100
      ELSE 0
    END as share_of_voice
  FROM group_citations gc
  CROSS JOIN total_queries tq
  CROSS JOIN all_citations ac
  GROUP BY tq.count, ac.count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Calculate group visibility score
-- Aggregates visibility metrics across all brands in a group
CREATE OR REPLACE FUNCTION get_group_visibility_score(
  p_group_id UUID
)
RETURNS NUMERIC AS $$
DECLARE
  v_score NUMERIC;
BEGIN
  WITH group_brands AS (
    SELECT brand_id
    FROM brand_group_members
    WHERE brand_group_id = p_group_id
  ),
  brand_metrics AS (
    SELECT 
      bm.brand_id,
      COUNT(DISTINCT bm.id) as mention_count,
      COUNT(DISTINCT CASE WHEN c.id IS NOT NULL THEN c.id END) as citation_count,
      COUNT(DISTINCT lr.provider) as platform_count
    FROM brand_mentions bm
    LEFT JOIN llm_queries lq ON bm.query_id = lq.id
    LEFT JOIN llm_responses lr ON lq.id = lr.query_id
    LEFT JOIN citations c ON lr.id = c.response_id AND c.domain = (SELECT domain FROM brand_definitions WHERE id = bm.brand_id)
    INNER JOIN group_brands gb ON bm.brand_id = gb.brand_id
    GROUP BY bm.brand_id
  )
  SELECT 
    CASE 
      WHEN COUNT(*) > 0 THEN
        AVG(
          (mention_count::NUMERIC / NULLIF((SELECT COUNT(*) FROM llm_queries), 0)) * 40 +
          (citation_count::NUMERIC / NULLIF(mention_count, 0)) * 40 +
          (platform_count::NUMERIC / 4.0) * 20
        )
      ELSE 0
    END
  INTO v_score
  FROM brand_metrics;
  
  RETURN COALESCE(v_score, 0);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function: Get group mention trends
-- Time-series aggregation of mentions for a group
CREATE OR REPLACE FUNCTION get_group_mention_trends(
  p_group_id UUID,
  p_interval TEXT DEFAULT 'day'
)
RETURNS TABLE (
  period TIMESTAMP WITH TIME ZONE,
  mention_count BIGINT,
  citation_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  WITH group_brands AS (
    SELECT brand_id
    FROM brand_group_members
    WHERE brand_group_id = p_group_id
  ),
  mentions_with_periods AS (
    SELECT
      CASE p_interval
        WHEN 'day' THEN DATE_TRUNC('day', bm.extracted_at)
        WHEN 'week' THEN DATE_TRUNC('week', bm.extracted_at)
        WHEN 'month' THEN DATE_TRUNC('month', bm.extracted_at)
        ELSE DATE_TRUNC('day', bm.extracted_at)
      END as period,
      bm.id as mention_id,
      CASE WHEN c.id IS NOT NULL THEN 1 ELSE 0 END as is_citation
    FROM brand_mentions bm
    INNER JOIN group_brands gb ON bm.brand_id = gb.brand_id
    LEFT JOIN llm_queries lq ON bm.query_id = lq.id
    LEFT JOIN llm_responses lr ON lq.id = lr.query_id
    LEFT JOIN citations c ON lr.id = c.response_id
      AND c.domain = (SELECT domain FROM brand_definitions WHERE id = bm.brand_id)
  )
  SELECT
    mwp.period,
    COUNT(DISTINCT mwp.mention_id)::BIGINT as mention_count,
    SUM(mwp.is_citation)::BIGINT as citation_count
  FROM mentions_with_periods mwp
  GROUP BY mwp.period
  ORDER BY mwp.period DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comments
COMMENT ON FUNCTION get_group_citation_summary IS 'Aggregates citation counts and metrics for all brands in a group';
COMMENT ON FUNCTION get_group_visibility_score IS 'Calculates aggregated visibility score for a brand group';
COMMENT ON FUNCTION get_group_mention_trends IS 'Returns time-series mention and citation data for a brand group';

