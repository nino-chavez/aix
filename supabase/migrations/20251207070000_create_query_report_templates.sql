-- ============================================================================
-- Query Report Templates
-- ============================================================================
-- Purpose: Allow organizations to save reusable report configurations
-- Feature: P1-028 Report Templates
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.query_report_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  name TEXT NOT NULL,
  description TEXT,
  options JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE public.query_report_templates IS 'Saved report configurations for query-level PDF generation';
COMMENT ON COLUMN public.query_report_templates.options IS 'Serialized QueryReportOptions payload';

CREATE INDEX IF NOT EXISTS idx_query_report_templates_org
  ON public.query_report_templates(org_id);

-- ============================================================================
-- Row Level Security
-- ============================================================================

ALTER TABLE public.query_report_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "query_report_templates_select"
  ON public.query_report_templates
  FOR SELECT
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "query_report_templates_insert"
  ON public.query_report_templates
  FOR INSERT
  WITH CHECK (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  );

CREATE POLICY "query_report_templates_update"
  ON public.query_report_templates
  FOR UPDATE
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  )
  WITH CHECK (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  );

CREATE POLICY "query_report_templates_delete"
  ON public.query_report_templates
  FOR DELETE
  USING (
    org_id IN (
      SELECT org_id
      FROM organization_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'editor')
    )
  );

-- ============================================================================
-- Triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION update_query_report_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_query_report_templates_updated_at
  ON public.query_report_templates;

CREATE TRIGGER trg_query_report_templates_updated_at
  BEFORE UPDATE ON public.query_report_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_query_report_templates_updated_at();

