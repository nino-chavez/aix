-- ============================================================================
-- Custom Metrics Infrastructure
-- ============================================================================
-- Purpose: Enable organizations to define derived analytics metrics (DV-06)
-- Feature: Phase 4 / Stream 9 - DV-06 Custom metrics missing
-- Author: GPT-5 Codex
-- Date: 2025-12-07
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.custom_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  name TEXT NOT NULL,
  description TEXT,
  expression TEXT NOT NULL,
  timeframe TEXT NOT NULL DEFAULT '30d' CHECK (timeframe IN ('7d', '30d', '90d', 'all_time')),
  format TEXT NOT NULL DEFAULT 'number' CHECK (format IN ('number', 'currency', 'percentage')),
  decimal_places INTEGER NOT NULL DEFAULT 2 CHECK (decimal_places BETWEEN 0 AND 6),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE public.custom_metrics IS 'Organization-defined analytics metrics composed from base KPI variables.';
COMMENT ON COLUMN public.custom_metrics.expression IS 'Expression evaluated with analytics base variables (e.g. totalQueries, totalCost).';
COMMENT ON COLUMN public.custom_metrics.timeframe IS 'Time window the metric should use (7d, 30d, 90d, all_time).';
COMMENT ON COLUMN public.custom_metrics.format IS 'Display format (number, currency, percentage).';

CREATE INDEX IF NOT EXISTS idx_custom_metrics_org
  ON public.custom_metrics(org_id, timeframe)
  WHERE is_active = true;

-- ============================================================================
-- Row Level Security
-- ============================================================================

ALTER TABLE public.custom_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY custom_metrics_select ON public.custom_metrics
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY custom_metrics_insert ON public.custom_metrics
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  );

CREATE POLICY custom_metrics_update ON public.custom_metrics
  FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  );

CREATE POLICY custom_metrics_delete ON public.custom_metrics
  FOR DELETE
  USING (
    org_id IN (
      SELECT org_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  );

-- ============================================================================
-- Trigger: Maintain updated_at timestamp
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_custom_metrics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_custom_metrics_updated_at ON public.custom_metrics;

CREATE TRIGGER trg_custom_metrics_updated_at
  BEFORE UPDATE ON public.custom_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_custom_metrics_updated_at();

-- ============================================================================
-- Helper Function: Aggregate base analytics metrics for an org/timeframe
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_org_metric_base(
  p_org_id UUID,
  p_start TIMESTAMP WITH TIME ZONE DEFAULT NULL,
  p_end TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS TABLE (
  total_queries BIGINT,
  total_responses BIGINT,
  total_citations BIGINT,
  total_cost NUMERIC,
  avg_cost_per_query NUMERIC,
  avg_latency_ms NUMERIC,
  total_tokens NUMERIC,
  avg_tokens_per_query NUMERIC,
  verified_citations BIGINT,
  verification_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  -- Ensure the requesting user belongs to the organization when not using the service role
  IF v_user_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.organization_members
      WHERE org_id = p_org_id
        AND user_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'Access denied for organization %', p_org_id;
    END IF;
  END IF;

  RETURN QUERY
  WITH filtered_queries AS (
    SELECT id
    FROM public.llm_queries
    WHERE org_id = p_org_id
      AND (p_start IS NULL OR created_at >= p_start)
      AND (p_end IS NULL OR created_at <= p_end)
  ),
  filtered_responses AS (
    SELECT r.*
    FROM public.llm_responses r
    JOIN filtered_queries q ON r.query_id = q.id
  ),
  response_stats AS (
    SELECT
      COUNT(*)::BIGINT AS response_count,
      COALESCE(SUM(cost)::NUMERIC, 0) AS total_cost,
      COALESCE(AVG(latency_ms)::NUMERIC, 0) AS avg_latency_ms,
      COALESCE(SUM(tokens_total)::NUMERIC, 0) AS total_tokens
    FROM filtered_responses
  ),
  citation_stats AS (
    SELECT
      COUNT(*)::BIGINT AS citation_count,
      COALESCE(SUM(CASE WHEN verified THEN 1 ELSE 0 END)::BIGINT, 0) AS verified_citations
    FROM (
      SELECT c.*
      FROM public.citations c
      JOIN filtered_responses r ON c.response_id = r.id
    ) scoped_citations
  ),
  query_stats AS (
    SELECT COUNT(*)::BIGINT AS query_count
    FROM filtered_queries
  )
  SELECT
    query_stats.query_count,
    response_stats.response_count,
    citation_stats.citation_count,
    response_stats.total_cost,
    CASE
      WHEN query_stats.query_count > 0 THEN response_stats.total_cost / query_stats.query_count
      ELSE 0
    END,
    response_stats.avg_latency_ms,
    response_stats.total_tokens,
    CASE
      WHEN query_stats.query_count > 0 THEN response_stats.total_tokens / query_stats.query_count
      ELSE 0
    END,
    citation_stats.verified_citations,
    CASE
      WHEN citation_stats.citation_count > 0 THEN ROUND((citation_stats.verified_citations::NUMERIC / citation_stats.citation_count::NUMERIC) * 100, 2)
      ELSE 0
    END
  FROM query_stats, response_stats, citation_stats;
END;
$$;

COMMENT ON FUNCTION public.get_org_metric_base(UUID, TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE)
  IS 'Aggregate analytics base metrics for the specified organization and timeframe (used by custom metric evaluator).';


