-- ============================================================================
-- Brand Performance Metrics Function
-- ============================================================================
-- Provides aggregated brand performance metrics for analytics dashboards
-- Feature: DV-04 Brand performance metrics limited
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_brand_performance_metrics(
  p_org_id UUID,
  p_limit INTEGER DEFAULT 10,
  p_start_date TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '7 days',
  p_end_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  brand_id UUID,
  brand_name TEXT,
  is_your_brand BOOLEAN,
  is_competitor BOOLEAN,
  mention_count BIGINT,
  mention_previous BIGINT,
  citation_count BIGINT,
  citation_previous BIGINT,
  share_of_voice NUMERIC,
  avg_sentiment NUMERIC,
  alerts_open BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_window INTERVAL;
BEGIN
  IF p_end_date <= p_start_date THEN
    RAISE EXCEPTION 'End date must be after start date';
  END IF;

  v_window := p_end_date - p_start_date;

  RETURN QUERY
  WITH params AS (
    SELECT
      p_org_id AS org_id,
      p_start_date AS start_date,
      p_end_date AS end_date,
      p_start_date - v_window AS prev_start,
      p_start_date AS prev_end
  ),
  brand_data AS (
    SELECT
      bd.id AS brand_id,
      bd.brand_name,
      bd.is_your_brand,
      bd.is_competitor,
      COUNT(bm.id) FILTER (
        WHERE bm.extracted_at >= params.start_date
          AND bm.extracted_at < params.end_date
      ) AS mention_current,
      COUNT(bm.id) FILTER (
        WHERE bm.extracted_at >= params.prev_start
          AND bm.extracted_at < params.prev_end
      ) AS mention_previous,
      COUNT(bm.id) FILTER (
        WHERE bm.was_cited = true
          AND bm.extracted_at >= params.start_date
          AND bm.extracted_at < params.end_date
      ) AS citation_current,
      COUNT(bm.id) FILTER (
        WHERE bm.was_cited = true
          AND bm.extracted_at >= params.prev_start
          AND bm.extracted_at < params.prev_end
      ) AS citation_previous,
      AVG(bm.sentiment_score) FILTER (
        WHERE bm.extracted_at >= params.start_date
          AND bm.extracted_at < params.end_date
      ) AS avg_sentiment,
      COALESCE(
        (
          SELECT COUNT(*)
          FROM brand_alerts ba
          WHERE ba.brand_id = bd.id
            AND ba.org_id = bd.org_id
            AND ba.status IN ('open', 'investigating')
        ),
        0
      ) AS alerts_open
    FROM brand_definitions bd
    CROSS JOIN params
    LEFT JOIN brand_mentions bm
      ON bm.brand_id = bd.id
     AND bm.org_id = bd.org_id
     AND bm.extracted_at >= params.prev_start
     AND bm.extracted_at < params.end_date
    WHERE bd.org_id = params.org_id
    GROUP BY bd.id, bd.brand_name, bd.is_your_brand, bd.is_competitor, alerts_open
  ),
  totals AS (
    SELECT SUM(mention_current) AS total_mentions
    FROM brand_data
  )
  SELECT
    bd.brand_id,
    bd.brand_name,
    bd.is_your_brand,
    bd.is_competitor,
    COALESCE(bd.mention_current, 0) AS mention_count,
    COALESCE(bd.mention_previous, 0) AS mention_previous,
    COALESCE(bd.citation_current, 0) AS citation_count,
    COALESCE(bd.citation_previous, 0) AS citation_previous,
    CASE
      WHEN totals.total_mentions > 0 THEN ROUND((bd.mention_current::NUMERIC / totals.total_mentions::NUMERIC) * 100, 2)
      ELSE 0
    END AS share_of_voice,
    COALESCE(ROUND(bd.avg_sentiment, 3), 0) AS avg_sentiment,
    COALESCE(bd.alerts_open, 0) AS alerts_open
  FROM brand_data bd
  CROSS JOIN totals
  ORDER BY mention_count DESC
  LIMIT p_limit;
END;
$$;

COMMENT ON FUNCTION public.get_brand_performance_metrics IS 'Aggregated brand performance metrics including mentions, citations, share of voice, sentiment, and alerts.';

