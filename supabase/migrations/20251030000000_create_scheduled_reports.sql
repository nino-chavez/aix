-- Scheduled Reports System
-- Enables automated report generation and email delivery

-- =====================================================
-- report_templates: Pre-built templates (CREATE FIRST)
-- =====================================================

CREATE TABLE report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Template info
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN (
    'analytics',
    'competitive',
    'content',
    'cost',
    'executive'
  )),

  -- Template definition
  sections JSONB NOT NULL, -- array of section configurations
  default_config JSONB DEFAULT '{}'::jsonb,

  -- Preview/thumbnail
  preview_url TEXT,
  thumbnail_url TEXT,

  -- Access control
  is_system BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT system_templates_are_public CHECK (
    NOT is_system OR is_public = true
  )
);

-- Indexes
CREATE INDEX idx_report_templates_category ON report_templates(category);
CREATE INDEX idx_report_templates_public ON report_templates(is_public) WHERE is_public = true;
CREATE INDEX idx_report_templates_org ON report_templates(org_id);

-- =====================================================
-- scheduled_reports: Report configurations
-- =====================================================

CREATE TABLE scheduled_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Basic info
  name TEXT NOT NULL,
  description TEXT,

  -- Schedule configuration
  frequency TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  day_of_week INTEGER CHECK (day_of_week BETWEEN 0 AND 6), -- 0=Sunday, 6=Saturday (for weekly)
  day_of_month INTEGER CHECK (day_of_month BETWEEN 1 AND 31), -- for monthly
  time_of_day TIME NOT NULL DEFAULT '09:00:00',
  timezone TEXT NOT NULL DEFAULT 'UTC',

  -- Report template and configuration
  template_id UUID REFERENCES report_templates(id),
  template_type TEXT NOT NULL CHECK (template_type IN (
    'executive_summary',
    'detailed_analytics',
    'competitive_intel',
    'content_performance',
    'cost_analysis',
    'custom'
  )),

  -- Date range for data
  date_range_type TEXT NOT NULL CHECK (date_range_type IN (
    'last_7_days',
    'last_30_days',
    'last_week',
    'last_month',
    'month_to_date',
    'quarter_to_date',
    'year_to_date',
    'custom'
  )),

  -- Configuration (filters, metrics, customization)
  config JSONB DEFAULT '{}'::jsonb,

  -- Recipients
  recipients TEXT[] NOT NULL DEFAULT '{}',
  cc_recipients TEXT[] DEFAULT '{}',

  -- Delivery options
  format TEXT NOT NULL DEFAULT 'pdf' CHECK (format IN ('pdf', 'html', 'both')),
  include_csv BOOLEAN DEFAULT false,

  -- Status
  is_active BOOLEAN DEFAULT true,
  last_sent_at TIMESTAMP WITH TIME ZONE,
  next_scheduled_at TIMESTAMP WITH TIME ZONE,

  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_weekly_schedule CHECK (
    frequency != 'weekly' OR day_of_week IS NOT NULL
  ),
  CONSTRAINT valid_monthly_schedule CHECK (
    frequency != 'monthly' OR day_of_month IS NOT NULL
  ),
  CONSTRAINT recipients_not_empty CHECK (
    array_length(recipients, 1) > 0
  )
);

-- Indexes
CREATE INDEX idx_scheduled_reports_org ON scheduled_reports(org_id);
CREATE INDEX idx_scheduled_reports_active ON scheduled_reports(is_active) WHERE is_active = true;
CREATE INDEX idx_scheduled_reports_next_scheduled ON scheduled_reports(next_scheduled_at) WHERE is_active = true;
CREATE INDEX idx_scheduled_reports_created_by ON scheduled_reports(created_by);

-- =====================================================
-- report_executions: Execution history
-- =====================================================

CREATE TABLE report_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL REFERENCES scheduled_reports(id) ON DELETE CASCADE,

  -- Execution details
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  status TEXT NOT NULL CHECK (status IN ('pending', 'generating', 'sending', 'success', 'failed', 'partial')),

  -- Generated report data
  report_data JSONB, -- snapshot of analytics data
  pdf_url TEXT, -- S3 or storage URL
  csv_url TEXT,
  html_content TEXT,

  -- Email delivery
  recipients_sent TEXT[] DEFAULT '{}',
  recipients_failed TEXT[] DEFAULT '{}',
  email_subject TEXT,

  -- Error handling
  error_message TEXT,
  error_details JSONB,

  -- Performance
  generation_time_ms INTEGER,
  delivery_time_ms INTEGER,
  total_time_ms INTEGER,

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_report_executions_report ON report_executions(report_id);
CREATE INDEX idx_report_executions_status ON report_executions(status);
CREATE INDEX idx_report_executions_executed_at ON report_executions(executed_at DESC);


-- =====================================================
-- RLS Policies
-- =====================================================

-- scheduled_reports policies
ALTER TABLE scheduled_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_see_org_reports"
  ON scheduled_reports FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "admins_manage_reports"
  ON scheduled_reports FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- report_executions policies
ALTER TABLE report_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users_see_org_executions"
  ON report_executions FOR SELECT
  USING (
    report_id IN (
      SELECT id FROM scheduled_reports
      WHERE org_id IN (
        SELECT org_id FROM organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- report_templates policies
ALTER TABLE report_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_templates_visible"
  ON report_templates FOR SELECT
  USING (is_public = true);

CREATE POLICY "users_see_org_templates"
  ON report_templates FOR SELECT
  USING (
    org_id IS NULL OR
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "users_manage_org_templates"
  ON report_templates FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  );

-- =====================================================
-- Helper Functions
-- =====================================================

-- Calculate next scheduled execution time
CREATE OR REPLACE FUNCTION calculate_next_schedule(
  p_frequency TEXT,
  p_day_of_week INTEGER,
  p_day_of_month INTEGER,
  p_time_of_day TIME,
  p_timezone TEXT
)
RETURNS TIMESTAMP WITH TIME ZONE
LANGUAGE plpgsql
AS $$
DECLARE
  v_now TIMESTAMP WITH TIME ZONE;
  v_next TIMESTAMP WITH TIME ZONE;
  v_base_date DATE;
  v_base_time TIMESTAMP;
BEGIN
  -- Get current time in the specified timezone
  v_now := NOW() AT TIME ZONE p_timezone;

  CASE p_frequency
    WHEN 'daily' THEN
      -- Next occurrence of time_of_day
      v_base_date := CURRENT_DATE;
      v_base_time := v_base_date + p_time_of_day;

      IF v_base_time <= v_now THEN
        v_next := v_base_time + INTERVAL '1 day';
      ELSE
        v_next := v_base_time;
      END IF;

    WHEN 'weekly' THEN
      -- Next occurrence of day_of_week at time_of_day
      v_base_date := CURRENT_DATE + ((p_day_of_week - EXTRACT(DOW FROM CURRENT_DATE)::INTEGER + 7) % 7);
      v_base_time := v_base_date + p_time_of_day;

      IF v_base_time <= v_now THEN
        v_next := v_base_time + INTERVAL '7 days';
      ELSE
        v_next := v_base_time;
      END IF;

    WHEN 'monthly' THEN
      -- Next occurrence of day_of_month at time_of_day
      v_base_date := DATE_TRUNC('month', CURRENT_DATE) + (p_day_of_month - 1) * INTERVAL '1 day';
      v_base_time := v_base_date + p_time_of_day;

      IF v_base_time <= v_now THEN
        -- Move to next month
        v_base_date := DATE_TRUNC('month', CURRENT_DATE + INTERVAL '1 month') + (p_day_of_month - 1) * INTERVAL '1 day';
        v_next := v_base_date + p_time_of_day;
      ELSE
        v_next := v_base_time;
      END IF;
  END CASE;

  RETURN v_next AT TIME ZONE p_timezone;
END;
$$;

-- Trigger to update next_scheduled_at
CREATE OR REPLACE FUNCTION update_next_scheduled()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.next_scheduled_at := calculate_next_schedule(
    NEW.frequency,
    NEW.day_of_week,
    NEW.day_of_month,
    NEW.time_of_day,
    NEW.timezone
  );

  NEW.updated_at := NOW();

  RETURN NEW;
END;
$$;

CREATE TRIGGER set_next_scheduled
  BEFORE INSERT OR UPDATE OF frequency, day_of_week, day_of_month, time_of_day, timezone
  ON scheduled_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_next_scheduled();

-- =====================================================
-- Seed System Templates
-- =====================================================

INSERT INTO report_templates (id, name, description, category, is_system, is_public, sections, default_config) VALUES
(
  '00000000-0000-0000-0000-000000000001',
  'Executive Summary',
  'High-level overview of key metrics and trends for executives',
  'executive',
  true,
  true,
  '[
    {"type": "summary_stats", "title": "Key Metrics", "metrics": ["total_queries", "total_citations", "avg_citation_rate", "cost_per_citation"]},
    {"type": "trend_chart", "title": "Citation Trends", "period": "30_days"},
    {"type": "top_performers", "title": "Top Performing Queries", "limit": 10},
    {"type": "competitive_summary", "title": "Competitive Position"},
    {"type": "recommendations", "title": "Key Recommendations", "limit": 5}
  ]'::jsonb,
  '{"include_charts": true, "include_tables": false}'::jsonb
),
(
  '00000000-0000-0000-0000-000000000002',
  'Detailed Analytics',
  'Comprehensive analytics report with all metrics and breakdowns',
  'analytics',
  true,
  true,
  '[
    {"type": "summary_stats", "title": "Overview"},
    {"type": "provider_comparison", "title": "Provider Performance"},
    {"type": "citation_breakdown", "title": "Citation Analysis"},
    {"type": "query_performance", "title": "Query Performance"},
    {"type": "domain_rankings", "title": "Domain Rankings"},
    {"type": "trend_analysis", "title": "Trends Over Time"}
  ]'::jsonb,
  '{"include_charts": true, "include_tables": true, "include_raw_data": false}'::jsonb
),
(
  '00000000-0000-0000-0000-000000000003',
  'Competitive Intelligence',
  'Focus on competitive positioning and market share',
  'competitive',
  true,
  true,
  '[
    {"type": "market_share", "title": "Market Share Overview"},
    {"type": "competitor_comparison", "title": "Competitor Analysis"},
    {"type": "citation_gaps", "title": "Citation Opportunities"},
    {"type": "competitive_trends", "title": "Competitive Trends"},
    {"type": "win_loss_analysis", "title": "Win/Loss Report"}
  ]'::jsonb,
  '{"include_competitor_details": true}'::jsonb
),
(
  '00000000-0000-0000-0000-000000000004',
  'Content Performance',
  'Track content effectiveness and ROI',
  'content',
  true,
  true,
  '[
    {"type": "content_overview", "title": "Content Summary"},
    {"type": "top_content", "title": "Best Performing Content"},
    {"type": "content_gaps", "title": "Content Opportunities"},
    {"type": "topic_performance", "title": "Topic Analysis"},
    {"type": "content_recommendations", "title": "Recommended Actions"}
  ]'::jsonb,
  '{"include_urls": true}'::jsonb
),
(
  '00000000-0000-0000-0000-000000000005',
  'Cost Analysis',
  'Detailed cost tracking and optimization recommendations',
  'cost',
  true,
  true,
  '[
    {"type": "cost_summary", "title": "Cost Overview"},
    {"type": "cost_trends", "title": "Cost Trends"},
    {"type": "provider_costs", "title": "Cost by Provider"},
    {"type": "cost_per_metric", "title": "Cost Efficiency"},
    {"type": "cost_forecast", "title": "Cost Forecast"},
    {"type": "optimization_recommendations", "title": "Cost Savings Opportunities"}
  ]'::jsonb,
  '{"include_forecasts": true, "include_recommendations": true}'::jsonb
);

-- =====================================================
-- Comments
-- =====================================================

COMMENT ON TABLE scheduled_reports IS 'Scheduled report configurations for automated report generation';
COMMENT ON TABLE report_executions IS 'History of report executions and delivery status';
COMMENT ON TABLE report_templates IS 'Pre-built and custom report templates';

COMMENT ON COLUMN scheduled_reports.frequency IS 'How often the report runs: daily, weekly, or monthly';
COMMENT ON COLUMN scheduled_reports.day_of_week IS 'For weekly reports: 0=Sunday, 6=Saturday';
COMMENT ON COLUMN scheduled_reports.day_of_month IS 'For monthly reports: 1-31';
COMMENT ON COLUMN scheduled_reports.config IS 'Report-specific configuration: filters, metrics, customization options';
COMMENT ON COLUMN scheduled_reports.next_scheduled_at IS 'When this report will next execute (auto-calculated)';

COMMENT ON COLUMN report_templates.sections IS 'Array of section configurations defining report structure';
COMMENT ON COLUMN report_templates.is_system IS 'System templates cannot be modified or deleted';
