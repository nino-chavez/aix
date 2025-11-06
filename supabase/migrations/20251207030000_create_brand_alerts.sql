-- Create brand alerts system
-- P1-021: Brand Alerts
-- Stream 6: Notifications & Alerts

-- Brand alerts configuration
CREATE TABLE IF NOT EXISTS public.brand_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Alert configuration
  name TEXT NOT NULL,
  description TEXT,
  brand_keywords TEXT[] NOT NULL, -- Brand names to track
  competitor_keywords TEXT[] DEFAULT '{}',

  -- Alert conditions
  trigger_on_mention BOOLEAN DEFAULT true,
  trigger_on_ranking_change BOOLEAN DEFAULT true,
  trigger_on_sentiment_change BOOLEAN DEFAULT false,
  min_ranking_change INTEGER DEFAULT 1, -- Minimum ranking change to trigger

  -- Alert schedule
  check_frequency INTERVAL DEFAULT '1 hour', -- How often to check
  last_checked_at TIMESTAMP WITH TIME ZONE,
  next_check_at TIMESTAMP WITH TIME ZONE,

  -- Status
  is_active BOOLEAN DEFAULT true,
  alert_count INTEGER DEFAULT 0,
  last_alert_at TIMESTAMP WITH TIME ZONE,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT brand_keywords_not_empty CHECK (array_length(brand_keywords, 1) > 0)
);

-- Brand alert results (history)
CREATE TABLE IF NOT EXISTS public.brand_alert_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES public.brand_alerts(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Query execution
  query_id UUID REFERENCES public.llm_queries(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,

  -- Results
  brand_mentioned BOOLEAN DEFAULT false,
  brand_ranking INTEGER, -- Position in response (1-N)
  competitor_rankings JSONB DEFAULT '{}', -- {competitor: ranking}
  sentiment TEXT CHECK (sentiment IN ('positive', 'neutral', 'negative')),

  -- Changes from last check
  ranking_change INTEGER,
  new_mention BOOLEAN DEFAULT false,

  -- Notification
  notification_sent BOOLEAN DEFAULT false,
  notification_id UUID REFERENCES public.notifications(id),

  checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.brand_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_alert_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for brand_alerts
CREATE POLICY "Users can view own org brand alerts"
  ON public.brand_alerts
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create brand alerts in own org"
  ON public.brand_alerts
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
    )
    AND auth.uid() = created_by
  );

CREATE POLICY "Users can update own org brand alerts"
  ON public.brand_alerts
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own brand alerts"
  ON public.brand_alerts
  FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
    )
    AND created_by = auth.uid()
  );

-- RLS Policies for brand_alert_results
CREATE POLICY "Users can view own org brand alert results"
  ON public.brand_alert_results
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert brand alert results"
  ON public.brand_alert_results
  FOR INSERT
  WITH CHECK (true); -- Allow system to create results

-- Indexes
CREATE INDEX idx_brand_alerts_org ON public.brand_alerts(organization_id);
CREATE INDEX idx_brand_alerts_active ON public.brand_alerts(is_active, next_check_at);
CREATE INDEX idx_brand_alerts_created_by ON public.brand_alerts(created_by);
CREATE INDEX idx_alert_results_alert ON public.brand_alert_results(alert_id);
CREATE INDEX idx_alert_results_checked ON public.brand_alert_results(checked_at DESC);
CREATE INDEX idx_alert_results_org ON public.brand_alert_results(organization_id);
CREATE INDEX idx_alert_results_query ON public.brand_alert_results(query_id) WHERE query_id IS NOT NULL;

-- Function to get active alerts due for checking
CREATE OR REPLACE FUNCTION get_alerts_due_for_check()
RETURNS SETOF public.brand_alerts AS $$
BEGIN
  RETURN QUERY
  SELECT *
  FROM public.brand_alerts
  WHERE is_active = true
    AND (next_check_at IS NULL OR next_check_at <= NOW());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update alert next check time
CREATE OR REPLACE FUNCTION update_alert_next_check(
  p_alert_id UUID,
  p_frequency INTERVAL
)
RETURNS void AS $$
BEGIN
  UPDATE public.brand_alerts
  SET
    last_checked_at = NOW(),
    next_check_at = NOW() + p_frequency,
    updated_at = NOW()
  WHERE id = p_alert_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment alert count
CREATE OR REPLACE FUNCTION increment_alert_count(p_alert_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.brand_alerts
  SET
    alert_count = alert_count + 1,
    last_alert_at = NOW(),
    updated_at = NOW()
  WHERE id = p_alert_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get alert statistics
CREATE OR REPLACE FUNCTION get_alert_statistics(p_alert_id UUID)
RETURNS TABLE(
  total_checks INTEGER,
  mentions_detected INTEGER,
  avg_ranking NUMERIC,
  last_check TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::INTEGER as total_checks,
    COUNT(*) FILTER (WHERE brand_mentioned = true)::INTEGER as mentions_detected,
    AVG(brand_ranking) FILTER (WHERE brand_ranking IS NOT NULL) as avg_ranking,
    MAX(checked_at) as last_check
  FROM public.brand_alert_results
  WHERE alert_id = p_alert_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment on tables
COMMENT ON TABLE public.brand_alerts IS 'Brand alert configurations for monitoring brand mentions in AI responses';
COMMENT ON TABLE public.brand_alert_results IS 'Historical results from brand alert checks';

-- Comment on columns
COMMENT ON COLUMN public.brand_alerts.check_frequency IS 'PostgreSQL interval for how often to check (e.g., ''1 hour'', ''1 day'')';
COMMENT ON COLUMN public.brand_alerts.min_ranking_change IS 'Minimum change in ranking position to trigger alert';
COMMENT ON COLUMN public.brand_alert_results.brand_ranking IS 'Position where brand was mentioned (1 = first, higher = later)';
COMMENT ON COLUMN public.brand_alert_results.competitor_rankings IS 'JSONB object mapping competitor names to their ranking positions';
