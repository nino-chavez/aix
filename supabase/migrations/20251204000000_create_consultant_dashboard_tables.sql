/**
 * Consultant Dashboard & Tools Database Schema
 * Feature 9: Week 12
 *
 * Tables:
 * - client_engagements: Track engagement status per client
 * - recommendation_templates: Pre-built recommendation templates
 * - generated_recommendations: Recommendations generated for clients
 */

-- =====================================================
-- Table: client_engagements
-- Purpose: Track client engagement status and consultant assignments
-- =====================================================

CREATE TABLE IF NOT EXISTS public.client_engagements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  consultant_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Engagement details
  engagement_status TEXT NOT NULL DEFAULT 'prospecting' CHECK (
    engagement_status IN (
      'prospecting',
      'assessment',
      'proposal',
      'active',
      'monitoring',
      'paused',
      'completed',
      'cancelled'
    )
  ),
  service_tier TEXT CHECK (service_tier IN ('starter', 'growth', 'enterprise')),

  -- Contact information
  primary_contact_name TEXT,
  primary_contact_email TEXT,

  -- Opportunity tracking
  estimated_opportunity NUMERIC(12, 2) DEFAULT 0,

  -- Notes
  consultant_notes TEXT,

  -- Dates
  engagement_started_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ DEFAULT NOW(),

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Unique constraint: one engagement per organization
  CONSTRAINT unique_org_engagement UNIQUE(organization_id)
);

-- Indexes for performance
CREATE INDEX idx_client_engagements_consultant ON public.client_engagements(consultant_id);
CREATE INDEX idx_client_engagements_status ON public.client_engagements(engagement_status);
CREATE INDEX idx_client_engagements_tier ON public.client_engagements(service_tier);
CREATE INDEX idx_client_engagements_activity ON public.client_engagements(last_activity_at DESC);

-- RLS Policies
ALTER TABLE public.client_engagements ENABLE ROW LEVEL SECURITY;

-- Policy: Consultants can view engagements they're assigned to
CREATE POLICY "Consultants can view their client engagements"
  ON public.client_engagements
  FOR SELECT
  USING (
    consultant_id = auth.uid()
    OR
    -- Or if user is admin of the organization
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- Policy: Consultants can insert engagements for organizations they have access to
CREATE POLICY "Consultants can create client engagements"
  ON public.client_engagements
  FOR INSERT
  WITH CHECK (
    consultant_id = auth.uid()
    AND organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Consultants can update their own engagements
CREATE POLICY "Consultants can update their client engagements"
  ON public.client_engagements
  FOR UPDATE
  USING (
    consultant_id = auth.uid()
    OR
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- =====================================================
-- Table: recommendation_templates
-- Purpose: Store pre-built recommendation templates
-- =====================================================

CREATE TABLE IF NOT EXISTS public.recommendation_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Template identification
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,

  -- Categorization
  priority TEXT NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  category TEXT NOT NULL CHECK (category IN ('strategy', 'technical', 'content', 'monitoring')),

  -- Trigger conditions (JSON)
  triggers JSONB DEFAULT '{}'::jsonb,

  -- Template content (supports variables)
  problem_statement TEXT NOT NULL,
  solution_overview TEXT NOT NULL,
  implementation_steps JSONB DEFAULT '[]'::jsonb, -- Array of strings
  success_metrics JSONB DEFAULT '[]'::jsonb, -- Array of strings

  -- Service offerings (JSON array)
  service_offerings JSONB DEFAULT '[]'::jsonb,

  -- Customization
  is_customizable BOOLEAN DEFAULT false,
  custom_fields JSONB DEFAULT '[]'::jsonb,

  -- Status
  is_active BOOLEAN DEFAULT true,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_recommendation_templates_type ON public.recommendation_templates(type);
CREATE INDEX idx_recommendation_templates_category ON public.recommendation_templates(category);
CREATE INDEX idx_recommendation_templates_priority ON public.recommendation_templates(priority);
CREATE INDEX idx_recommendation_templates_active ON public.recommendation_templates(is_active);

-- RLS Policies
ALTER TABLE public.recommendation_templates ENABLE ROW LEVEL SECURITY;

-- Policy: All authenticated users can view active templates
CREATE POLICY "Authenticated users can view active recommendation templates"
  ON public.recommendation_templates
  FOR SELECT
  USING (is_active = true);

-- Policy: Only admins can manage templates (insert, update, delete)
-- Note: In a real system, you might want a dedicated "template_admin" role
CREATE POLICY "Admins can manage recommendation templates"
  ON public.recommendation_templates
  FOR ALL
  USING (
    EXISTS (
      SELECT 1
      FROM public.team_members
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'owner')
    )
  );

-- =====================================================
-- Table: generated_recommendations
-- Purpose: Store recommendations generated for specific clients
-- =====================================================

CREATE TABLE IF NOT EXISTS public.generated_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  template_id UUID REFERENCES public.recommendation_templates(id) ON DELETE SET NULL,

  -- Recommendation details
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  problem_statement TEXT NOT NULL,
  solution_overview TEXT NOT NULL,
  implementation_steps JSONB DEFAULT '[]'::jsonb,
  success_metrics JSONB DEFAULT '[]'::jsonb,

  -- Service recommendation
  recommended_tier TEXT CHECK (recommended_tier IN ('starter', 'growth', 'enterprise')),
  recommended_service JSONB,
  estimated_value NUMERIC(12, 2) DEFAULT 0,

  -- Priority and status
  priority TEXT NOT NULL CHECK (priority IN ('critical', 'high', 'medium', 'low')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'presented', 'accepted', 'rejected', 'in_progress', 'completed')
  ),

  -- Customization
  custom_data JSONB DEFAULT '{}'::jsonb,

  -- Tracking
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  presented_at TIMESTAMPTZ,
  accepted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Notes
  consultant_notes TEXT,

  -- Audit fields
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_generated_recs_org ON public.generated_recommendations(organization_id);
CREATE INDEX idx_generated_recs_template ON public.generated_recommendations(template_id);
CREATE INDEX idx_generated_recs_status ON public.generated_recommendations(status);
CREATE INDEX idx_generated_recs_priority ON public.generated_recommendations(priority);
CREATE INDEX idx_generated_recs_generated ON public.generated_recommendations(generated_at DESC);

-- RLS Policies
ALTER TABLE public.generated_recommendations ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view recommendations for their organizations
CREATE POLICY "Users can view their organization's recommendations"
  ON public.generated_recommendations
  FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Users can create recommendations for their organizations
CREATE POLICY "Users can create recommendations for their organizations"
  ON public.generated_recommendations
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- Policy: Users can update recommendations for their organizations
CREATE POLICY "Users can update their organization's recommendations"
  ON public.generated_recommendations
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.team_members
      WHERE user_id = auth.uid()
    )
  );

-- =====================================================
-- Utility Functions
-- =====================================================

-- Function: Get consultant client summary
CREATE OR REPLACE FUNCTION public.get_consultant_clients(consultant_user_id UUID)
RETURNS TABLE (
  organization_id UUID,
  organization_name TEXT,
  engagement_status TEXT,
  service_tier TEXT,
  estimated_opportunity NUMERIC,
  last_activity_at TIMESTAMPTZ,
  latest_score INTEGER
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    ce.organization_id,
    o.name AS organization_name,
    ce.engagement_status,
    ce.service_tier,
    ce.estimated_opportunity,
    ce.last_activity_at,
    (
      SELECT overall
      FROM public.aeo_score_snapshots
      WHERE aeo_score_snapshots.organization_id = ce.organization_id
      ORDER BY snapshot_date DESC
      LIMIT 1
    ) AS latest_score
  FROM public.client_engagements ce
  JOIN public.organizations o ON o.id = ce.organization_id
  WHERE ce.consultant_id = consultant_user_id
  ORDER BY ce.last_activity_at DESC;
END;
$$;

-- Function: Calculate days since last activity
CREATE OR REPLACE FUNCTION public.days_since_activity(last_activity TIMESTAMPTZ)
RETURNS INTEGER
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  RETURN EXTRACT(DAY FROM (NOW() - last_activity))::INTEGER;
END;
$$;

-- Function: Auto-assign consultant to organization
CREATE OR REPLACE FUNCTION public.assign_consultant_to_organization(
  org_id UUID,
  user_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  engagement_id UUID;
BEGIN
  INSERT INTO public.client_engagements (
    organization_id,
    consultant_id,
    engagement_status,
    last_activity_at
  )
  VALUES (
    org_id,
    user_id,
    'prospecting',
    NOW()
  )
  ON CONFLICT (organization_id) DO UPDATE
  SET
    consultant_id = user_id,
    updated_at = NOW()
  RETURNING id INTO engagement_id;

  RETURN engagement_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_consultant_clients TO authenticated;
GRANT EXECUTE ON FUNCTION public.days_since_activity TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_consultant_to_organization TO authenticated;

-- Comments
COMMENT ON TABLE public.client_engagements IS 'Track client engagement status and consultant assignments';
COMMENT ON TABLE public.recommendation_templates IS 'Pre-built recommendation templates for consultants';
COMMENT ON TABLE public.generated_recommendations IS 'Recommendations generated for specific clients';
COMMENT ON FUNCTION public.get_consultant_clients IS 'Get all clients assigned to a consultant with latest scores';
COMMENT ON FUNCTION public.days_since_activity IS 'Calculate number of days since last activity';
COMMENT ON FUNCTION public.assign_consultant_to_organization IS 'Assign a consultant to an organization (creates or updates engagement)';
