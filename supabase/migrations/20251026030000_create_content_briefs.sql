/**
 * Content Briefs Table
 * Phase 5, Week 13-14: Content Generation Integration
 *
 * Stores auto-generated content briefs from competitive gap analysis.
 * Each brief represents a content opportunity identified from AEO analysis.
 */

-- Create content_briefs table
CREATE TABLE IF NOT EXISTS public.content_briefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  competitive_benchmark_id UUID REFERENCES public.competitive_benchmarks(id) ON DELETE SET NULL,

  -- Brief Details
  target_query TEXT NOT NULL,
  funnel_stage TEXT NOT NULL CHECK (funnel_stage IN ('awareness', 'consideration', 'decision')),
  key_topics TEXT[] NOT NULL,
  word_count_min INT NOT NULL CHECK (word_count_min > 0),
  word_count_max INT NOT NULL CHECK (word_count_max >= word_count_min),
  content_format TEXT NOT NULL CHECK (content_format IN ('article', 'guide', 'faq', 'comparison', 'howto', 'listicle')),
  priority_score INT NOT NULL CHECK (priority_score >= 0 AND priority_score <= 100),

  -- Competitive Context
  competitive_insight JSONB,
  -- Structure: { leaderDomain, leaderCitations, clientCitations, gap, competitorStrategies }

  aeo_recommendations JSONB,
  -- Structure: { structuredData: [], entities: [], citations: [], answerQuality: {} }

  -- Status
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'content_generated', 'reviewed', 'published')),

  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id)
);

-- Add comment
COMMENT ON TABLE public.content_briefs IS 'Auto-generated content briefs from competitive gap analysis';

-- Create indexes for performance
CREATE INDEX idx_content_briefs_organization ON public.content_briefs(organization_id);
CREATE INDEX idx_content_briefs_benchmark ON public.content_briefs(competitive_benchmark_id) WHERE competitive_benchmark_id IS NOT NULL;
CREATE INDEX idx_content_briefs_priority ON public.content_briefs(priority_score DESC);
CREATE INDEX idx_content_briefs_status ON public.content_briefs(status);
CREATE INDEX idx_content_briefs_created_at ON public.content_briefs(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.content_briefs ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can view content briefs in their organization
CREATE POLICY "Users can view content briefs in their organization"
  ON public.content_briefs FOR SELECT
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policy: Users can create content briefs in their organization
CREATE POLICY "Users can create content briefs in their organization"
  ON public.content_briefs FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- RLS Policy: Users can update content briefs in their organization
CREATE POLICY "Users can update content briefs in their organization"
  ON public.content_briefs FOR UPDATE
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

-- RLS Policy: Users can delete content briefs in their organization
CREATE POLICY "Users can delete content briefs in their organization"
  ON public.content_briefs FOR DELETE
  USING (
    organization_id IN (
      SELECT organization_id
      FROM public.organization_users
      WHERE user_id = auth.uid()
    )
  );

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_content_briefs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
CREATE TRIGGER update_content_briefs_updated_at_trigger
  BEFORE UPDATE ON public.content_briefs
  FOR EACH ROW
  EXECUTE FUNCTION update_content_briefs_updated_at();
