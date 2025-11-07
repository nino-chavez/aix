-- Query templates table
CREATE TABLE IF NOT EXISTS public.query_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Template details
  name TEXT NOT NULL,
  description TEXT,
  template_text TEXT NOT NULL, -- Template with {variables}
  variables JSONB DEFAULT '[]'::JSONB, -- Array of variable definitions

  -- Categorization
  category TEXT NOT NULL CHECK (category IN (
    'brand-visibility',
    'competitive-intel',
    'content-strategy',
    'seo',
    'product',
    'custom'
  )),
  tags TEXT[] DEFAULT '{}',

  -- Usage tracking
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,

  -- Visibility
  is_public BOOLEAN DEFAULT false, -- Public templates visible to all orgs
  is_system BOOLEAN DEFAULT false, -- System templates (read-only)

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS policies
ALTER TABLE public.query_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own org templates and public templates" ON public.query_templates;
CREATE POLICY "Users can view own org templates and public templates"
  ON public.query_templates
  FOR SELECT
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    OR is_public = true
  );

DROP POLICY IF EXISTS "Users can create templates in own org" ON public.query_templates;
CREATE POLICY "Users can create templates in own org"
  ON public.query_templates
  FOR INSERT
  WITH CHECK (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND auth.uid() = created_by
  );

DROP POLICY IF EXISTS "Users can update own templates" ON public.query_templates;
CREATE POLICY "Users can update own templates"
  ON public.query_templates
  FOR UPDATE
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND auth.uid() = created_by
    AND is_system = false
  );

DROP POLICY IF EXISTS "Users can delete own templates" ON public.query_templates;
CREATE POLICY "Users can delete own templates"
  ON public.query_templates
  FOR DELETE
  USING (
    organization_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
    AND auth.uid() = created_by
    AND is_system = false
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_templates_org ON public.query_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_templates_category ON public.query_templates(category);
CREATE INDEX IF NOT EXISTS idx_templates_public ON public.query_templates(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_templates_usage ON public.query_templates(usage_count DESC);

-- Function to increment usage count
CREATE OR REPLACE FUNCTION increment_template_usage(template_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.query_templates
  SET
    usage_count = usage_count + 1,
    last_used_at = NOW()
  WHERE id = template_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_query_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_query_templates_updated_at ON public.query_templates;
CREATE TRIGGER update_query_templates_updated_at
  BEFORE UPDATE ON public.query_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_query_templates_updated_at();

-- Insert system query templates
-- Note: Using a dummy UUID for system org/user - adjust as needed
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.organizations
    WHERE id = '00000000-0000-0000-0000-000000000000'::UUID
  ) THEN
    INSERT INTO public.query_templates (
      organization_id,
      created_by,
      name,
      description,
      template_text,
      variables,
      category,
      is_public,
      is_system
    )
    VALUES
    (
      '00000000-0000-0000-0000-000000000000'::UUID,
      '00000000-0000-0000-0000-000000000000'::UUID,
      'Brand Mention Check',
      'Check if your brand is mentioned for a specific use case or question',
      'What are the best {product_category} for {use_case}?',
      '[
        {"name": "product_category", "label": "Product Category", "placeholder": "e.g., project management tools", "type": "text"},
        {"name": "use_case", "label": "Use Case", "placeholder": "e.g., remote teams", "type": "text"}
      ]'::JSONB,
      'brand-visibility',
      true,
      true
    ),
    (
      '00000000-0000-0000-0000-000000000000'::UUID,
      '00000000-0000-0000-0000-000000000000'::UUID,
      'Direct Competitor Comparison',
      'Compare your brand directly against a competitor',
      'Compare {your_brand} vs {competitor} for {specific_feature}',
      '[
        {"name": "your_brand", "label": "Your Brand", "placeholder": "e.g., Slack", "type": "text"},
        {"name": "competitor", "label": "Competitor", "placeholder": "e.g., Microsoft Teams", "type": "text"},
        {"name": "specific_feature", "label": "Feature/Use Case", "placeholder": "e.g., enterprise communication", "type": "text"}
      ]'::JSONB,
      'competitive-intel',
      true,
      true
    ),
    (
      '00000000-0000-0000-0000-000000000000'::UUID,
      '00000000-0000-0000-0000-000000000000'::UUID,
      'Problem-Solution Pattern',
      'See if your brand is positioned as a solution to a specific problem',
      'How to {problem} for {target_audience}',
      '[
        {"name": "problem", "label": "Problem Statement", "placeholder": "e.g., reduce customer churn", "type": "text"},
        {"name": "target_audience", "label": "Target Audience", "placeholder": "e.g., B2B SaaS companies", "type": "text"}
      ]'::JSONB,
      'content-strategy',
      true,
      true
    )
    ON CONFLICT DO NOTHING;
  END IF;
END;
$$;

