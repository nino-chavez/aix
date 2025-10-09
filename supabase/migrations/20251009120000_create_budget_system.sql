-- Migration: Create Budget Management System
-- Created: 2025-10-09
-- Purpose: Budget configuration, alerts, and real-time consumption tracking

-- ============================================================================
-- Table: budgets
-- ============================================================================
-- Stores budget configurations for different scopes (org, workspace, user, provider)

CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Scope configuration
  scope TEXT NOT NULL CHECK (scope IN ('organization', 'workspace', 'user', 'provider')),
  scope_id UUID, -- org_id, workspace_id, user_id, or NULL for provider scope
  provider TEXT CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')), -- Only for provider scope

  -- Budget configuration
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'quarterly', 'annual')),
  amount_usd DECIMAL(10, 2) NOT NULL,
  enforcement_mode TEXT NOT NULL DEFAULT 'soft' CHECK (enforcement_mode IN ('hard', 'soft')),

  -- Alert thresholds (percentage-based triggers)
  alert_at_50 BOOLEAN DEFAULT true,
  alert_at_80 BOOLEAN DEFAULT true,
  alert_at_90 BOOLEAN DEFAULT true,
  alert_at_100 BOOLEAN DEFAULT true,

  -- Alert channels
  email_alerts BOOLEAN DEFAULT true,
  slack_alerts BOOLEAN DEFAULT false,
  slack_webhook_url TEXT,

  -- Status
  is_active BOOLEAN DEFAULT true,

  -- Metadata
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT positive_amount CHECK (amount_usd > 0),
  CONSTRAINT provider_scope_check CHECK (
    (scope = 'provider' AND provider IS NOT NULL) OR
    (scope != 'provider' AND provider IS NULL)
  )
);

-- ============================================================================
-- Table: budget_alerts
-- ============================================================================
-- Stores alert history when budget thresholds are crossed

CREATE TABLE IF NOT EXISTS budget_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Budget reference
  budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,

  -- Alert details
  threshold_percentage INTEGER NOT NULL CHECK (threshold_percentage IN (50, 80, 90, 100)),
  current_spend DECIMAL(10, 2) NOT NULL,
  budget_amount DECIMAL(10, 2) NOT NULL,
  percentage_consumed DECIMAL(5, 2) NOT NULL,

  -- Period context
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,

  -- Alert status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  channels_sent JSONB DEFAULT '[]'::jsonb, -- ['email', 'slack', 'in_app']

  -- Notification details
  email_sent_at TIMESTAMP WITH TIME ZONE,
  slack_sent_at TIMESTAMP WITH TIME ZONE,
  in_app_sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Find active budgets
CREATE INDEX idx_budgets_active
  ON budgets(is_active)
  WHERE is_active = true;

-- Find budgets by scope
CREATE INDEX idx_budgets_scope
  ON budgets(scope, scope_id)
  WHERE is_active = true;

-- Find provider budgets
CREATE INDEX idx_budgets_provider
  ON budgets(provider)
  WHERE scope = 'provider' AND is_active = true;

-- Find alerts by budget
CREATE INDEX idx_budget_alerts_budget_id
  ON budget_alerts(budget_id, created_at DESC);

-- Find pending alerts
CREATE INDEX idx_budget_alerts_status
  ON budget_alerts(status, created_at DESC)
  WHERE status = 'pending';

-- ============================================================================
-- Function: get_period_boundaries
-- ============================================================================
-- Helper function to calculate period start/end dates

CREATE OR REPLACE FUNCTION get_period_boundaries(
  period_type TEXT,
  reference_date TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
  period_start TIMESTAMP WITH TIME ZONE,
  period_end TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    CASE period_type
      WHEN 'daily' THEN DATE_TRUNC('day', reference_date)
      WHEN 'weekly' THEN DATE_TRUNC('week', reference_date)
      WHEN 'monthly' THEN DATE_TRUNC('month', reference_date)
      WHEN 'quarterly' THEN DATE_TRUNC('quarter', reference_date)
      WHEN 'annual' THEN DATE_TRUNC('year', reference_date)
    END AS period_start,

    CASE period_type
      WHEN 'daily' THEN DATE_TRUNC('day', reference_date) + INTERVAL '1 day'
      WHEN 'weekly' THEN DATE_TRUNC('week', reference_date) + INTERVAL '1 week'
      WHEN 'monthly' THEN DATE_TRUNC('month', reference_date) + INTERVAL '1 month'
      WHEN 'quarterly' THEN DATE_TRUNC('quarter', reference_date) + INTERVAL '3 months'
      WHEN 'annual' THEN DATE_TRUNC('year', reference_date) + INTERVAL '1 year'
    END AS period_end;
END;
$$;

-- ============================================================================
-- Function: calculate_budget_consumption
-- ============================================================================
-- Calculate current spend for a budget in its current period

CREATE OR REPLACE FUNCTION calculate_budget_consumption(budget_record budgets)
RETURNS TABLE (
  current_spend DECIMAL(10, 2),
  percentage_consumed DECIMAL(5, 2),
  status TEXT
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  period_bounds RECORD;
  spend DECIMAL(10, 2);
  percentage DECIMAL(5, 2);
BEGIN
  -- Get period boundaries
  SELECT * INTO period_bounds
  FROM get_period_boundaries(budget_record.period);

  -- Calculate spend based on scope
  CASE budget_record.scope
    WHEN 'organization' THEN
      SELECT COALESCE(SUM(cost_usd), 0) INTO spend
      FROM cost_tracking
      WHERE org_id = budget_record.scope_id
        AND created_at >= period_bounds.period_start
        AND created_at < period_bounds.period_end;

    WHEN 'workspace' THEN
      SELECT COALESCE(SUM(cost_usd), 0) INTO spend
      FROM cost_tracking
      WHERE workspace_id = budget_record.scope_id
        AND created_at >= period_bounds.period_start
        AND created_at < period_bounds.period_end;

    WHEN 'user' THEN
      SELECT COALESCE(SUM(cost_usd), 0) INTO spend
      FROM cost_tracking
      WHERE user_id = budget_record.scope_id
        AND created_at >= period_bounds.period_start
        AND created_at < period_bounds.period_end;

    WHEN 'provider' THEN
      SELECT COALESCE(SUM(cost_usd), 0) INTO spend
      FROM cost_tracking
      WHERE provider = budget_record.provider
        AND created_at >= period_bounds.period_start
        AND created_at < period_bounds.period_end;
  END CASE;

  -- Calculate percentage
  IF budget_record.amount_usd > 0 THEN
    percentage := (spend / budget_record.amount_usd) * 100;
  ELSE
    percentage := 0;
  END IF;

  -- Determine status
  RETURN QUERY
  SELECT
    spend,
    percentage,
    CASE
      WHEN percentage >= 100 THEN 'exceeded'::TEXT
      WHEN percentage >= 90 THEN 'warning'::TEXT
      WHEN percentage >= 80 THEN 'caution'::TEXT
      ELSE 'ok'::TEXT
    END;
END;
$$;

-- ============================================================================
-- Function: check_budget_alert_needed
-- ============================================================================
-- Check if an alert should be sent for a budget threshold

CREATE OR REPLACE FUNCTION check_budget_alert_needed(
  budget_id_param UUID,
  threshold_param INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
  budget_rec RECORD;
  consumption RECORD;
  period_bounds RECORD;
  alert_exists BOOLEAN;
BEGIN
  -- Get budget
  SELECT * INTO budget_rec FROM budgets WHERE id = budget_id_param AND is_active = true;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  -- Check if threshold is enabled
  CASE threshold_param
    WHEN 50 THEN IF NOT budget_rec.alert_at_50 THEN RETURN false; END IF;
    WHEN 80 THEN IF NOT budget_rec.alert_at_80 THEN RETURN false; END IF;
    WHEN 90 THEN IF NOT budget_rec.alert_at_90 THEN RETURN false; END IF;
    WHEN 100 THEN IF NOT budget_rec.alert_at_100 THEN RETURN false; END IF;
    ELSE RETURN false;
  END CASE;

  -- Get current consumption
  SELECT * INTO consumption FROM calculate_budget_consumption(budget_rec);

  -- Check if threshold crossed
  IF consumption.percentage_consumed < threshold_param THEN
    RETURN false;
  END IF;

  -- Get period boundaries
  SELECT * INTO period_bounds FROM get_period_boundaries(budget_rec.period);

  -- Check if alert already sent for this threshold in this period
  SELECT EXISTS (
    SELECT 1 FROM budget_alerts
    WHERE budget_id = budget_id_param
      AND threshold_percentage = threshold_param
      AND period_start = period_bounds.period_start
      AND status = 'sent'
  ) INTO alert_exists;

  RETURN NOT alert_exists;
END;
$$;

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_alerts ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view budgets they created or are scoped to
CREATE POLICY "Users can view their budgets"
  ON budgets
  FOR SELECT
  TO authenticated
  USING (
    created_by = auth.uid() OR
    (scope = 'user' AND scope_id = auth.uid())
  );

-- Policy: Users can create budgets (admins only - add role check later)
CREATE POLICY "Authenticated users can create budgets"
  ON budgets
  FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

-- Policy: Users can update their own budgets
CREATE POLICY "Users can update their own budgets"
  ON budgets
  FOR UPDATE
  TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

-- Policy: Users can delete their own budgets
CREATE POLICY "Users can delete their own budgets"
  ON budgets
  FOR DELETE
  TO authenticated
  USING (created_by = auth.uid());

-- Policy: Service role has full access
CREATE POLICY "Service role has full access to budgets"
  ON budgets
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Policy: Users can view alerts for their budgets
CREATE POLICY "Users can view their budget alerts"
  ON budget_alerts
  FOR SELECT
  TO authenticated
  USING (
    budget_id IN (
      SELECT id FROM budgets
      WHERE created_by = auth.uid()
        OR (scope = 'user' AND scope_id = auth.uid())
    )
  );

-- Policy: Service role has full access to alerts
CREATE POLICY "Service role has full access to budget alerts"
  ON budget_alerts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- Grants
-- ============================================================================

GRANT SELECT ON budgets TO authenticated;
GRANT SELECT ON budget_alerts TO authenticated;

GRANT EXECUTE ON FUNCTION get_period_boundaries(TEXT, TIMESTAMP WITH TIME ZONE) TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_budget_consumption(budgets) TO authenticated;
GRANT EXECUTE ON FUNCTION check_budget_alert_needed(UUID, INTEGER) TO authenticated;

-- ============================================================================
-- Triggers
-- ============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_budgets_updated_at
  BEFORE UPDATE ON budgets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_budget_alerts_updated_at
  BEFORE UPDATE ON budget_alerts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Comments (Documentation)
-- ============================================================================

COMMENT ON TABLE budgets IS 'Budget configurations for different scopes (organization, workspace, user, provider)';
COMMENT ON TABLE budget_alerts IS 'Alert history when budget thresholds are crossed';

COMMENT ON COLUMN budgets.scope IS 'Budget scope: organization, workspace, user, or provider';
COMMENT ON COLUMN budgets.enforcement_mode IS 'hard = block queries when exceeded, soft = warn but allow';
COMMENT ON COLUMN budgets.period IS 'Budget period: daily, weekly, monthly, quarterly, or annual';

COMMENT ON FUNCTION get_period_boundaries(TEXT, TIMESTAMP WITH TIME ZONE) IS 'Calculate start/end timestamps for a given period type';
COMMENT ON FUNCTION calculate_budget_consumption(budgets) IS 'Calculate current spend and percentage for a budget';
COMMENT ON FUNCTION check_budget_alert_needed(UUID, INTEGER) IS 'Check if alert should be sent for budget threshold';

-- ============================================================================
-- Migration Complete
-- ============================================================================
-- Next steps:
-- 1. Deploy migration: supabase db reset (or apply via Supabase dashboard)
-- 2. Implement budget server actions
-- 3. Create budget UI components
-- 4. Integrate with query execution flow
