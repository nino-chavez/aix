/**
 * Library Analytics Schema
 * Tracks usage, performance, and trends for query sets and prompt templates
 */

-- ============================================================================
-- Table: library_usage_events
-- Tracks individual usage events for analytics
-- ============================================================================

CREATE TABLE library_usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Item identification
  item_type TEXT NOT NULL CHECK (item_type IN ('query_set', 'prompt_template')),
  item_id UUID NOT NULL,
  item_name TEXT NOT NULL,

  -- Event details
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'execute', 'export', 'share', 'copy')),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,

  -- Execution context (for execute events)
  execution_id UUID, -- Reference to batch_executions or other execution records
  provider TEXT, -- LLM provider used (if applicable)
  success BOOLEAN DEFAULT true,
  error_message TEXT,

  -- Performance metrics
  duration_ms INTEGER, -- Time taken to complete the operation
  token_count INTEGER, -- Tokens used (if applicable)
  cost_usd DECIMAL(10, 6), -- Cost incurred (if applicable)

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_library_usage_events_org_id ON library_usage_events(organization_id);
CREATE INDEX idx_library_usage_events_item_type_id ON library_usage_events(item_type, item_id);
CREATE INDEX idx_library_usage_events_event_type ON library_usage_events(event_type);
CREATE INDEX idx_library_usage_events_created_at ON library_usage_events(created_at DESC);
CREATE INDEX idx_library_usage_events_user_id ON library_usage_events(user_id);

-- ============================================================================
-- Table: library_daily_metrics
-- Aggregated daily metrics for query sets and templates
-- ============================================================================

CREATE TABLE library_daily_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Item identification
  item_type TEXT NOT NULL CHECK (item_type IN ('query_set', 'prompt_template')),
  item_id UUID NOT NULL,
  item_name TEXT NOT NULL,

  -- Date for metrics
  metric_date DATE NOT NULL,

  -- Usage counts
  view_count INTEGER DEFAULT 0,
  execute_count INTEGER DEFAULT 0,
  export_count INTEGER DEFAULT 0,
  share_count INTEGER DEFAULT 0,
  copy_count INTEGER DEFAULT 0,

  -- Performance metrics
  total_executions INTEGER DEFAULT 0,
  successful_executions INTEGER DEFAULT 0,
  failed_executions INTEGER DEFAULT 0,
  avg_duration_ms INTEGER,
  total_token_count BIGINT DEFAULT 0,
  total_cost_usd DECIMAL(10, 4) DEFAULT 0,

  -- User engagement
  unique_users INTEGER DEFAULT 0,
  user_ids JSONB DEFAULT '[]'::jsonb, -- Array of user IDs

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(organization_id, item_type, item_id, metric_date)
);

-- Indexes for performance
CREATE INDEX idx_library_daily_metrics_org_id ON library_daily_metrics(organization_id);
CREATE INDEX idx_library_daily_metrics_item_type_id ON library_daily_metrics(item_type, item_id);
CREATE INDEX idx_library_daily_metrics_date ON library_daily_metrics(metric_date DESC);
CREATE INDEX idx_library_daily_metrics_execute_count ON library_daily_metrics(execute_count DESC);

-- ============================================================================
-- Table: library_performance_trends
-- Time-series trend data for performance analysis
-- ============================================================================

CREATE TABLE library_performance_trends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Item identification
  item_type TEXT NOT NULL CHECK (item_type IN ('query_set', 'prompt_template')),
  item_id UUID NOT NULL,

  -- Time period
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,

  -- Trend metrics
  total_usage INTEGER DEFAULT 0,
  usage_trend DECIMAL(10, 2), -- Percentage change from previous period
  success_rate DECIMAL(5, 2), -- Success rate percentage
  avg_performance_score DECIMAL(5, 2), -- Custom performance score (0-100)

  -- Cost trends
  total_cost_usd DECIMAL(10, 4) DEFAULT 0,
  cost_trend DECIMAL(10, 2), -- Percentage change from previous period
  cost_per_execution DECIMAL(10, 6),

  -- Engagement trends
  unique_users INTEGER DEFAULT 0,
  user_growth DECIMAL(10, 2), -- Percentage change in users

  -- Rankings
  org_rank INTEGER, -- Rank within organization (most used = 1)
  category_rank INTEGER, -- Rank within category/industry

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(organization_id, item_type, item_id, period_type, period_start)
);

-- Indexes for performance
CREATE INDEX idx_library_perf_trends_org_id ON library_performance_trends(organization_id);
CREATE INDEX idx_library_perf_trends_item_type_id ON library_performance_trends(item_type, item_id);
CREATE INDEX idx_library_perf_trends_period ON library_performance_trends(period_type, period_start DESC);
CREATE INDEX idx_library_perf_trends_total_usage ON library_performance_trends(total_usage DESC);

-- ============================================================================
-- Table: library_comparative_metrics
-- Cross-item comparison metrics
-- ============================================================================

CREATE TABLE library_comparative_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Comparison context
  comparison_type TEXT NOT NULL CHECK (comparison_type IN ('industry', 'category', 'tag', 'brand')),
  comparison_value TEXT NOT NULL, -- The industry, category, tag, or brand being compared

  -- Time period
  period_type TEXT NOT NULL CHECK (period_type IN ('daily', 'weekly', 'monthly')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,

  -- Aggregate metrics
  total_items INTEGER DEFAULT 0,
  total_executions INTEGER DEFAULT 0,
  avg_success_rate DECIMAL(5, 2),
  total_cost_usd DECIMAL(10, 4) DEFAULT 0,

  -- Top performers
  top_query_sets JSONB DEFAULT '[]'::jsonb, -- Array of {id, name, metric}
  top_templates JSONB DEFAULT '[]'::jsonb, -- Array of {id, name, metric}

  -- Trends
  execution_trend DECIMAL(10, 2), -- Percentage change
  cost_trend DECIMAL(10, 2),

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(organization_id, comparison_type, comparison_value, period_type, period_start)
);

-- Indexes for performance
CREATE INDEX idx_library_comp_metrics_org_id ON library_comparative_metrics(organization_id);
CREATE INDEX idx_library_comp_metrics_type_value ON library_comparative_metrics(comparison_type, comparison_value);
CREATE INDEX idx_library_comp_metrics_period ON library_comparative_metrics(period_type, period_start DESC);

-- ============================================================================
-- Functions: Analytics Aggregation
-- ============================================================================

-- Function to aggregate daily metrics from usage events
CREATE OR REPLACE FUNCTION aggregate_library_daily_metrics(target_date DATE DEFAULT CURRENT_DATE)
RETURNS void AS $$
BEGIN
  INSERT INTO library_daily_metrics (
    organization_id,
    item_type,
    item_id,
    item_name,
    metric_date,
    view_count,
    execute_count,
    export_count,
    share_count,
    copy_count,
    total_executions,
    successful_executions,
    failed_executions,
    avg_duration_ms,
    total_token_count,
    total_cost_usd,
    unique_users,
    user_ids
  )
  SELECT
    organization_id,
    item_type,
    item_id,
    item_name,
    target_date,
    COUNT(*) FILTER (WHERE event_type = 'view'),
    COUNT(*) FILTER (WHERE event_type = 'execute'),
    COUNT(*) FILTER (WHERE event_type = 'export'),
    COUNT(*) FILTER (WHERE event_type = 'share'),
    COUNT(*) FILTER (WHERE event_type = 'copy'),
    COUNT(*) FILTER (WHERE event_type = 'execute'),
    COUNT(*) FILTER (WHERE event_type = 'execute' AND success = true),
    COUNT(*) FILTER (WHERE event_type = 'execute' AND success = false),
    AVG(duration_ms)::INTEGER,
    SUM(COALESCE(token_count, 0)),
    SUM(COALESCE(cost_usd, 0)),
    COUNT(DISTINCT user_id),
    jsonb_agg(DISTINCT user_id) FILTER (WHERE user_id IS NOT NULL)
  FROM library_usage_events
  WHERE DATE(created_at) = target_date
  GROUP BY organization_id, item_type, item_id, item_name
  ON CONFLICT (organization_id, item_type, item_id, metric_date)
  DO UPDATE SET
    view_count = EXCLUDED.view_count,
    execute_count = EXCLUDED.execute_count,
    export_count = EXCLUDED.export_count,
    share_count = EXCLUDED.share_count,
    copy_count = EXCLUDED.copy_count,
    total_executions = EXCLUDED.total_executions,
    successful_executions = EXCLUDED.successful_executions,
    failed_executions = EXCLUDED.failed_executions,
    avg_duration_ms = EXCLUDED.avg_duration_ms,
    total_token_count = EXCLUDED.total_token_count,
    total_cost_usd = EXCLUDED.total_cost_usd,
    unique_users = EXCLUDED.unique_users,
    user_ids = EXCLUDED.user_ids,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Function to calculate performance trends
CREATE OR REPLACE FUNCTION calculate_library_performance_trends(
  target_period_type TEXT DEFAULT 'daily',
  target_period_start DATE DEFAULT CURRENT_DATE
)
RETURNS void AS $$
DECLARE
  period_end_date DATE;
  prev_period_start DATE;
  prev_period_end DATE;
BEGIN
  -- Calculate period end based on type
  CASE target_period_type
    WHEN 'daily' THEN
      period_end_date := target_period_start;
      prev_period_start := target_period_start - INTERVAL '1 day';
      prev_period_end := prev_period_start;
    WHEN 'weekly' THEN
      period_end_date := target_period_start + INTERVAL '6 days';
      prev_period_start := target_period_start - INTERVAL '7 days';
      prev_period_end := prev_period_start + INTERVAL '6 days';
    WHEN 'monthly' THEN
      period_end_date := (target_period_start + INTERVAL '1 month' - INTERVAL '1 day')::DATE;
      prev_period_start := (target_period_start - INTERVAL '1 month')::DATE;
      prev_period_end := (target_period_start - INTERVAL '1 day')::DATE;
  END CASE;

  -- Aggregate performance trends
  INSERT INTO library_performance_trends (
    organization_id,
    item_type,
    item_id,
    period_type,
    period_start,
    period_end,
    total_usage,
    usage_trend,
    success_rate,
    total_cost_usd,
    cost_trend,
    cost_per_execution,
    unique_users
  )
  SELECT
    curr.organization_id,
    curr.item_type,
    curr.item_id,
    target_period_type,
    target_period_start,
    period_end_date,
    SUM(curr.execute_count) AS total_usage,
    CASE
      WHEN SUM(prev.execute_count) > 0 THEN
        ((SUM(curr.execute_count)::DECIMAL - SUM(prev.execute_count)) / SUM(prev.execute_count) * 100)
      ELSE NULL
    END AS usage_trend,
    CASE
      WHEN SUM(curr.total_executions) > 0 THEN
        (SUM(curr.successful_executions)::DECIMAL / SUM(curr.total_executions) * 100)
      ELSE 0
    END AS success_rate,
    SUM(curr.total_cost_usd),
    CASE
      WHEN SUM(prev.total_cost_usd) > 0 THEN
        ((SUM(curr.total_cost_usd) - SUM(prev.total_cost_usd)) / SUM(prev.total_cost_usd) * 100)
      ELSE NULL
    END AS cost_trend,
    CASE
      WHEN SUM(curr.total_executions) > 0 THEN
        SUM(curr.total_cost_usd) / SUM(curr.total_executions)
      ELSE 0
    END AS cost_per_execution,
    SUM(curr.unique_users)
  FROM library_daily_metrics curr
  LEFT JOIN library_daily_metrics prev ON
    curr.organization_id = prev.organization_id AND
    curr.item_type = prev.item_type AND
    curr.item_id = prev.item_id AND
    prev.metric_date BETWEEN prev_period_start AND prev_period_end
  WHERE curr.metric_date BETWEEN target_period_start AND period_end_date
  GROUP BY curr.organization_id, curr.item_type, curr.item_id
  ON CONFLICT (organization_id, item_type, item_id, period_type, period_start)
  DO UPDATE SET
    total_usage = EXCLUDED.total_usage,
    usage_trend = EXCLUDED.usage_trend,
    success_rate = EXCLUDED.success_rate,
    total_cost_usd = EXCLUDED.total_cost_usd,
    cost_trend = EXCLUDED.cost_trend,
    cost_per_execution = EXCLUDED.cost_per_execution,
    unique_users = EXCLUDED.unique_users,
    updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE library_usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_daily_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_performance_trends ENABLE ROW LEVEL SECURITY;
ALTER TABLE library_comparative_metrics ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their organization's analytics
CREATE POLICY library_usage_events_org_policy ON library_usage_events
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

CREATE POLICY library_daily_metrics_org_policy ON library_daily_metrics
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

CREATE POLICY library_perf_trends_org_policy ON library_performance_trends
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

CREATE POLICY library_comp_metrics_org_policy ON library_comparative_metrics
  FOR SELECT
  USING (organization_id IN (
    SELECT organization_id FROM user_organizations
    WHERE user_id = auth.uid()
  ));

-- Policy: System can insert/update analytics (for aggregation functions)
CREATE POLICY library_usage_events_insert_policy ON library_usage_events
  FOR INSERT
  WITH CHECK (true); -- Allow service role to insert

CREATE POLICY library_daily_metrics_upsert_policy ON library_daily_metrics
  FOR ALL
  USING (true); -- Allow service role to upsert

CREATE POLICY library_perf_trends_upsert_policy ON library_performance_trends
  FOR ALL
  USING (true); -- Allow service role to upsert

CREATE POLICY library_comp_metrics_upsert_policy ON library_comparative_metrics
  FOR ALL
  USING (true); -- Allow service role to upsert

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE library_usage_events IS 'Individual usage events for query sets and prompt templates';
COMMENT ON TABLE library_daily_metrics IS 'Aggregated daily metrics for library items';
COMMENT ON TABLE library_performance_trends IS 'Time-series trend data for performance analysis';
COMMENT ON TABLE library_comparative_metrics IS 'Cross-item comparison metrics by industry, category, tag, or brand';
COMMENT ON FUNCTION aggregate_library_daily_metrics IS 'Aggregates usage events into daily metrics (run daily via cron)';
COMMENT ON FUNCTION calculate_library_performance_trends IS 'Calculates performance trends from daily metrics (run daily/weekly/monthly)';
