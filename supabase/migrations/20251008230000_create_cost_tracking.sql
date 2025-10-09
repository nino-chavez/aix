-- Migration: Create Cost Tracking System
-- Created: 2025-10-08
-- Purpose: Track LLM API costs for budget management and forecasting

-- ============================================================================
-- Table: cost_tracking
-- ============================================================================
-- Stores individual cost records for each query execution
-- Enables cost analytics, budgeting, and forecasting

CREATE TABLE IF NOT EXISTS cost_tracking (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Future: Organization and team context (Phase 13+)
  org_id UUID, -- Will reference organizations(id) when multi-tenant added
  user_id UUID REFERENCES auth.users(id),
  workspace_id UUID, -- Will reference workspaces(id) when added

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,
  query_type TEXT DEFAULT 'single' CHECK (query_type IN ('single', 'batch', 'scheduled')),

  -- Provider and model information
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),
  model TEXT NOT NULL,

  -- Cost breakdown
  cost_usd DECIMAL(10, 6) NOT NULL,
  tokens_input INTEGER NOT NULL DEFAULT 0,
  tokens_output INTEGER NOT NULL DEFAULT 0,
  tokens_total INTEGER GENERATED ALWAYS AS (tokens_input + tokens_output) STORED,

  -- Cost calculation details (for audit trail)
  input_cost_per_token DECIMAL(12, 10),
  output_cost_per_token DECIMAL(12, 10),

  -- Metadata (flexible for future extensions)
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT positive_cost CHECK (cost_usd >= 0),
  CONSTRAINT positive_tokens CHECK (
    tokens_input >= 0 AND
    tokens_output >= 0
  )
);

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Primary query pattern: Recent costs
CREATE INDEX idx_cost_tracking_created_at
  ON cost_tracking(created_at DESC);

-- Filter by user
CREATE INDEX idx_cost_tracking_user_date
  ON cost_tracking(user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

-- Filter by provider
CREATE INDEX idx_cost_tracking_provider
  ON cost_tracking(provider, created_at DESC);

-- Lookup costs for specific query
CREATE INDEX idx_cost_tracking_query
  ON cost_tracking(query_id)
  WHERE query_id IS NOT NULL;

-- Note: Aggregation queries will use idx_cost_tracking_created_at
-- DATE() function cannot be used in index expressions (not IMMUTABLE)

-- Composite index for common dashboard queries
CREATE INDEX idx_cost_tracking_user_provider_date
  ON cost_tracking(user_id, provider, created_at DESC)
  WHERE user_id IS NOT NULL;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE cost_tracking ENABLE ROW LEVEL SECURITY;

-- Policy 1: Public read access (for now, matches other tables)
-- Future: Will restrict to org members only
CREATE POLICY "Allow public read access to cost_tracking"
  ON cost_tracking
  FOR SELECT
  USING (true);

-- Policy 2: Only authenticated users can insert
-- Future: Will add org_id validation
CREATE POLICY "Authenticated users can insert cost records"
  ON cost_tracking
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Future policies (commented out for now):
-- CREATE POLICY "Users can view costs in their org"
--   ON cost_tracking
--   FOR SELECT
--   USING (
--     org_id IN (
--       SELECT org_id FROM organization_members
--       WHERE user_id = auth.uid()
--     )
--   );

-- ============================================================================
-- Materialized View: daily_cost_summary
-- ============================================================================
-- Pre-aggregated daily costs for fast dashboard loading

CREATE MATERIALIZED VIEW daily_cost_summary AS
SELECT
  DATE(created_at) as date,
  provider,
  COUNT(*) as query_count,
  SUM(cost_usd) as total_cost,
  AVG(cost_usd) as avg_cost_per_query,
  MIN(cost_usd) as min_cost,
  MAX(cost_usd) as max_cost,
  SUM(tokens_input) as total_tokens_input,
  SUM(tokens_output) as total_tokens_output,
  SUM(tokens_total) as total_tokens,
  AVG(tokens_total) as avg_tokens_per_query
FROM cost_tracking
GROUP BY DATE(created_at), provider
ORDER BY date DESC, provider;

-- Indexes on materialized view
CREATE INDEX idx_daily_cost_summary_date
  ON daily_cost_summary(date DESC);

CREATE INDEX idx_daily_cost_summary_provider
  ON daily_cost_summary(provider);

CREATE INDEX idx_daily_cost_summary_date_provider
  ON daily_cost_summary(date DESC, provider);

-- ============================================================================
-- Function: refresh_daily_cost_summary()
-- ============================================================================
-- Call this daily via cron or after large batch imports

CREATE OR REPLACE FUNCTION refresh_daily_cost_summary()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Note: CONCURRENTLY requires a unique index on the view
  -- For now, we refresh without CONCURRENTLY (locks briefly but acceptable for low traffic)
  REFRESH MATERIALIZED VIEW daily_cost_summary;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION refresh_daily_cost_summary() TO authenticated;

-- ============================================================================
-- Helper Function: get_cost_summary()
-- ============================================================================
-- Quick summary stats for a date range

CREATE OR REPLACE FUNCTION get_cost_summary(
  start_date TIMESTAMP WITH TIME ZONE,
  end_date TIMESTAMP WITH TIME ZONE
)
RETURNS TABLE (
  total_cost DECIMAL(10, 2),
  total_queries BIGINT,
  avg_cost_per_query DECIMAL(10, 6),
  total_tokens BIGINT,
  by_provider JSONB
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  WITH summary AS (
    SELECT
      SUM(cost_usd) as sum_cost,
      COUNT(*) as count_queries,
      AVG(cost_usd) as avg_cost,
      SUM(tokens_total) as sum_tokens
    FROM cost_tracking
    WHERE created_at >= start_date
      AND created_at <= end_date
  ),
  provider_stats AS (
    SELECT
      provider,
      SUM(cost_usd) as total_cost,
      COUNT(*) as total_queries,
      SUM(tokens_total) as total_tokens
    FROM cost_tracking
    WHERE created_at >= start_date
      AND created_at <= end_date
    GROUP BY provider
  ),
  provider_breakdown AS (
    SELECT
      jsonb_object_agg(
        ps.provider,
        jsonb_build_object(
          'cost', ps.total_cost,
          'queries', ps.total_queries,
          'tokens', ps.total_tokens
        )
      ) as breakdown
    FROM provider_stats ps
  )
  SELECT
    COALESCE(s.sum_cost, 0)::DECIMAL(10, 2),
    COALESCE(s.count_queries, 0),
    COALESCE(s.avg_cost, 0)::DECIMAL(10, 6),
    COALESCE(s.sum_tokens, 0),
    COALESCE(p.breakdown, '{}'::jsonb)
  FROM summary s
  CROSS JOIN provider_breakdown p;
END;
$$;

-- Grant execute to public (matches other policies)
GRANT EXECUTE ON FUNCTION get_cost_summary(TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE) TO anon, authenticated;

-- ============================================================================
-- Grants
-- ============================================================================

-- Grant SELECT on materialized view to everyone (matches RLS policy)
GRANT SELECT ON daily_cost_summary TO anon, authenticated;

-- ============================================================================
-- Comments (Documentation)
-- ============================================================================

COMMENT ON TABLE cost_tracking IS 'Tracks individual LLM API query costs for budget management, forecasting, and analytics';
COMMENT ON COLUMN cost_tracking.cost_usd IS 'Total cost in USD (input cost + output cost)';
COMMENT ON COLUMN cost_tracking.tokens_total IS 'Total tokens (input + output), computed column';
COMMENT ON COLUMN cost_tracking.query_type IS 'Type of query execution: single, batch, or scheduled';
COMMENT ON COLUMN cost_tracking.metadata IS 'Flexible JSONB for future extensions (tags, categories, etc.)';

COMMENT ON MATERIALIZED VIEW daily_cost_summary IS 'Pre-aggregated daily cost statistics by provider for fast dashboard queries';
COMMENT ON FUNCTION refresh_daily_cost_summary() IS 'Refresh the daily_cost_summary materialized view. Call daily via cron.';
COMMENT ON FUNCTION get_cost_summary(TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE) IS 'Get quick cost summary for a date range with provider breakdown';

-- ============================================================================
-- Migration Complete
-- ============================================================================
-- Next steps:
-- 1. Deploy migration: supabase db push (or via Supabase dashboard)
-- 2. Implement cost tracking in app/actions/queries.ts
-- 3. Create cost analytics server actions
-- 4. Build Cost Dashboard UI
