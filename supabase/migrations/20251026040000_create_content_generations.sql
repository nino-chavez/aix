/**
 * Content Generations Table
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Stores AI-generated content drafts, cost tracking, and quality metrics.
 * Supports Claude and GPT-4 models with fallback capability.
 */

-- Create content_generations table
CREATE TABLE IF NOT EXISTS public.content_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_brief_id UUID NOT NULL REFERENCES public.content_briefs(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Generation Details
  model TEXT NOT NULL CHECK (model IN ('claude-sonnet-4-5', 'claude-sonnet-3-5', 'gpt-4', 'gpt-4-turbo')),
  prompt JSONB NOT NULL,
  -- Structure: { targetQuery, wordCount, format, keyTopics, aeoOptimization, clientContext, competitiveIntel }

  content_draft TEXT NOT NULL,
  word_count INT NOT NULL CHECK (word_count > 0),

  -- Quality Metrics
  quality_score INT CHECK (quality_score >= 0 AND quality_score <= 100),
  -- Manual review score (0-100)

  aeo_readiness_estimate JSONB,
  -- Structure: { visibility, contentReadiness, dataQuality, aiOptimization }

  -- Cost Tracking
  tokens_used INT NOT NULL CHECK (tokens_used > 0),
  cost_usd DECIMAL(10, 4) NOT NULL CHECK (cost_usd >= 0),
  generation_time_ms INT NOT NULL CHECK (generation_time_ms > 0),

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'reviewed', 'approved', 'published')),

  -- Error Tracking
  error_message TEXT,
  retry_count INT NOT NULL DEFAULT 0,

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Add comment
COMMENT ON TABLE public.content_generations IS 'AI-generated content drafts with cost and quality tracking';

-- Create indexes for performance
CREATE INDEX idx_content_generations_brief ON public.content_generations(content_brief_id);
CREATE INDEX idx_content_generations_organization ON public.content_generations(organization_id);
CREATE INDEX idx_content_generations_model ON public.content_generations(model);
CREATE INDEX idx_content_generations_status ON public.content_generations(status);
CREATE INDEX idx_content_generations_created_at ON public.content_generations(created_at DESC);
CREATE INDEX idx_content_generations_quality ON public.content_generations(quality_score DESC) WHERE quality_score IS NOT NULL;

-- Enable Row Level Security
ALTER TABLE public.content_generations ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view content generations in their organization
CREATE POLICY "Users can view content generations in their organization"
  ON public.content_generations FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policy: Users can create content generations in their organization
CREATE POLICY "Users can create content generations in their organization"
  ON public.content_generations FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policy: Users can update content generations in their organization
CREATE POLICY "Users can update content generations in their organization"
  ON public.content_generations FOR UPDATE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policy: Users can delete content generations in their organization
CREATE POLICY "Users can delete content generations in their organization"
  ON public.content_generations FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_content_generations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_content_generations_updated_at_trigger
  BEFORE UPDATE ON public.content_generations
  FOR EACH ROW
  EXECUTE FUNCTION update_content_generations_updated_at();

-- Create view for cost analytics
CREATE OR REPLACE VIEW public.content_generation_analytics AS
SELECT
  organization_id,
  model,
  COUNT(*) as generation_count,
  SUM(tokens_used) as total_tokens,
  SUM(cost_usd) as total_cost_usd,
  AVG(cost_usd) as avg_cost_usd,
  AVG(generation_time_ms) as avg_generation_time_ms,
  AVG(quality_score) as avg_quality_score,
  AVG(word_count) as avg_word_count,
  DATE_TRUNC('day', created_at) as date
FROM public.content_generations
GROUP BY organization_id, model, DATE_TRUNC('day', created_at);

COMMENT ON VIEW public.content_generation_analytics IS 'Aggregated cost and quality metrics for content generation';

-- Grant access to authenticated users
GRANT SELECT ON public.content_generation_analytics TO authenticated;
