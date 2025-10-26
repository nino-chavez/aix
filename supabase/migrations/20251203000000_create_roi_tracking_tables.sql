/**
 * ROI Tracking & Attribution Database Schema
 * Feature 8: Week 11
 *
 * Tables:
 * - aeo_score_snapshots: Historical AEO score tracking
 * - ga4_configurations: GA4 integration settings
 * - roi_calculations: Stored ROI calculation results
 */

-- =====================================================
-- Table: aeo_score_snapshots
-- Purpose: Store AEO score history for trend analysis
-- =====================================================

CREATE TABLE IF NOT EXISTS public.aeo_score_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  snapshot_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Overall score
  overall INTEGER NOT NULL CHECK (overall >= 0 AND overall <= 100),

  -- Dimension scores (4 weighted dimensions)
  visibility INTEGER NOT NULL CHECK (visibility >= 0 AND visibility <= 100),
  content_readiness INTEGER NOT NULL CHECK (content_readiness >= 0 AND content_readiness <= 100),
  data_quality INTEGER NOT NULL CHECK (data_quality >= 0 AND data_quality <= 100),
  ai_optimization INTEGER NOT NULL CHECK (ai_optimization >= 0 AND ai_optimization <= 100),

  -- Status based on overall score
  status TEXT NOT NULL CHECK (status IN ('critical', 'needs-improvement', 'good', 'excellent')),

  -- Metadata about the snapshot
  metadata JSONB DEFAULT '{}'::jsonb,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Indexes
  CONSTRAINT unique_org_snapshot_date UNIQUE(organization_id, snapshot_date)
);

-- Indexes for performance
CREATE INDEX idx_aeo_snapshots_org_id ON public.aeo_score_snapshots(organization_id);
CREATE INDEX idx_aeo_snapshots_snapshot_date ON public.aeo_score_snapshots(snapshot_date DESC);
CREATE INDEX idx_aeo_snapshots_org_date ON public.aeo_score_snapshots(organization_id, snapshot_date DESC);
CREATE INDEX idx_aeo_snapshots_overall_score ON public.aeo_score_snapshots(overall DESC);

-- RLS Policies
ALTER TABLE public.aeo_score_snapshots ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view snapshots for their organization
CREATE POLICY "Users can view their organization's snapshots"
  ON public.aeo_score_snapshots
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Users can insert snapshots for their organization
CREATE POLICY "Users can insert snapshots for their organization"
  ON public.aeo_score_snapshots
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Users can update snapshots for their organization
CREATE POLICY "Users can update their organization's snapshots"
  ON public.aeo_score_snapshots
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- =====================================================
-- Table: ga4_configurations
-- Purpose: Store GA4 integration settings per organization
-- =====================================================

CREATE TABLE IF NOT EXISTS public.ga4_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- GA4 property details
  property_id TEXT NOT NULL, -- GA4 property ID
  measurement_id TEXT NOT NULL, -- GA4 measurement ID (G-XXXXXXXXXX)

  -- Service account credentials (encrypted)
  credentials_json TEXT, -- Encrypted JSON service account credentials

  -- Configuration metadata
  start_date TIMESTAMPTZ NOT NULL DEFAULT NOW(), -- When to start tracking
  timezone TEXT NOT NULL DEFAULT 'America/New_York', -- Property timezone

  -- Status
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_synced_at TIMESTAMPTZ, -- Last successful data sync
  sync_error TEXT, -- Last sync error message (if any)

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Unique constraint: one GA4 config per organization
  CONSTRAINT unique_org_ga4_config UNIQUE(organization_id)
);

-- Indexes for performance
CREATE INDEX idx_ga4_configs_org_id ON public.ga4_configurations(organization_id);
CREATE INDEX idx_ga4_configs_active ON public.ga4_configurations(is_active);

-- RLS Policies
ALTER TABLE public.ga4_configurations ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view GA4 config for their organization
CREATE POLICY "Users can view their organization's GA4 config"
  ON public.ga4_configurations
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Admins can insert GA4 config for their organization
CREATE POLICY "Admins can insert GA4 config for their organization"
  ON public.ga4_configurations
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- Policy: Admins can update GA4 config for their organization
CREATE POLICY "Admins can update their organization's GA4 config"
  ON public.ga4_configurations
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- Policy: Admins can delete GA4 config for their organization
CREATE POLICY "Admins can delete their organization's GA4 config"
  ON public.ga4_configurations
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- =====================================================
-- Table: roi_calculations
-- Purpose: Store ROI calculation results for reporting
-- =====================================================

CREATE TABLE IF NOT EXISTS public.roi_calculations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Date range for this calculation
  date_range_start TIMESTAMPTZ NOT NULL,
  date_range_end TIMESTAMPTZ NOT NULL,

  -- Investment data
  investment_assessment_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  investment_strategy_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  investment_implementation_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  investment_total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,

  -- Baseline metrics (before optimization)
  baseline_ai_traffic_sessions INTEGER NOT NULL DEFAULT 0,
  baseline_ai_traffic_revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
  baseline_aeo_score INTEGER NOT NULL DEFAULT 0 CHECK (baseline_aeo_score >= 0 AND baseline_aeo_score <= 100),

  -- Current metrics (after optimization)
  current_ai_traffic_sessions INTEGER NOT NULL DEFAULT 0,
  current_ai_traffic_revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
  current_aeo_score INTEGER NOT NULL DEFAULT 0 CHECK (current_aeo_score >= 0 AND current_aeo_score <= 100),

  -- Calculated impact
  impact_traffic_growth NUMERIC(8, 2) NOT NULL DEFAULT 0, -- % increase
  impact_revenue_growth NUMERIC(12, 2) NOT NULL DEFAULT 0, -- $ increase
  impact_score_improvement INTEGER NOT NULL DEFAULT 0, -- Points improvement

  -- ROI metrics
  roi_return_on_investment NUMERIC(8, 2) NOT NULL DEFAULT 0, -- ROI %
  roi_payback_period NUMERIC(8, 2) NOT NULL DEFAULT 0, -- Months to break even
  roi_net_return NUMERIC(12, 2) NOT NULL DEFAULT 0, -- Net return in USD
  roi_revenue_multiple NUMERIC(8, 2) NOT NULL DEFAULT 0, -- Revenue / Investment ratio

  -- Forecast data
  forecast_projected_annual_revenue NUMERIC(12, 2),
  forecast_projected_monthly_growth NUMERIC(8, 2),
  forecast_confidence_level INTEGER CHECK (forecast_confidence_level >= 0 AND forecast_confidence_level <= 100),

  -- Audit fields
  calculated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_roi_calcs_org_id ON public.roi_calculations(organization_id);
CREATE INDEX idx_roi_calcs_date_range ON public.roi_calculations(date_range_start DESC, date_range_end DESC);
CREATE INDEX idx_roi_calcs_org_date ON public.roi_calculations(organization_id, date_range_start DESC);
CREATE INDEX idx_roi_calcs_roi ON public.roi_calculations(roi_return_on_investment DESC);

-- RLS Policies
ALTER TABLE public.roi_calculations ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view ROI calculations for their organization
CREATE POLICY "Users can view their organization's ROI calculations"
  ON public.roi_calculations
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Users can insert ROI calculations for their organization
CREATE POLICY "Users can insert ROI calculations for their organization"
  ON public.roi_calculations
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- =====================================================
-- Utility Functions
-- =====================================================

-- Function: Calculate trend direction
CREATE OR REPLACE FUNCTION public.calculate_trend_direction(
  current_value NUMERIC,
  previous_value NUMERIC,
  threshold NUMERIC DEFAULT 2.0
)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  change_percent NUMERIC;
BEGIN
  IF previous_value = 0 THEN
    RETURN 'stable';
  END IF;

  change_percent := ((current_value - previous_value) / previous_value) * 100;

  IF change_percent > threshold THEN
    RETURN 'up';
  ELSIF change_percent < -threshold THEN
    RETURN 'down';
  ELSE
    RETURN 'stable';
  END IF;
END;
$$;

-- Function: Get latest AEO snapshot for organization
CREATE OR REPLACE FUNCTION public.get_latest_aeo_snapshot(org_id UUID)
RETURNS public.aeo_score_snapshots
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  latest_snapshot public.aeo_score_snapshots;
BEGIN
  SELECT *
  INTO latest_snapshot
  FROM public.aeo_score_snapshots
  WHERE organization_id = org_id
  ORDER BY snapshot_date DESC
  LIMIT 1;

  RETURN latest_snapshot;
END;
$$;

-- Function: Get AEO score trend for date range
CREATE OR REPLACE FUNCTION public.get_aeo_score_trend(
  org_id UUID,
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ
)
RETURNS TABLE (
  snapshot_date TIMESTAMPTZ,
  overall INTEGER,
  visibility INTEGER,
  content_readiness INTEGER,
  data_quality INTEGER,
  ai_optimization INTEGER,
  status TEXT
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    s.snapshot_date,
    s.overall,
    s.visibility,
    s.content_readiness,
    s.data_quality,
    s.ai_optimization,
    s.status
  FROM public.aeo_score_snapshots s
  WHERE s.organization_id = org_id
    AND s.snapshot_date >= start_date
    AND s.snapshot_date <= end_date
  ORDER BY s.snapshot_date ASC;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.calculate_trend_direction TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_latest_aeo_snapshot TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_aeo_score_trend TO authenticated;

-- Comments
COMMENT ON TABLE public.aeo_score_snapshots IS 'Historical AEO score tracking for trend analysis';
COMMENT ON TABLE public.ga4_configurations IS 'GA4 integration settings per organization';
COMMENT ON TABLE public.roi_calculations IS 'Stored ROI calculation results for reporting';
COMMENT ON FUNCTION public.calculate_trend_direction IS 'Determine trend direction (up/down/stable) based on value change';
COMMENT ON FUNCTION public.get_latest_aeo_snapshot IS 'Get the most recent AEO score snapshot for an organization';
COMMENT ON FUNCTION public.get_aeo_score_trend IS 'Get AEO score history for a date range';
