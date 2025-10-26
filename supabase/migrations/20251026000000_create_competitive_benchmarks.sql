/**
 * Competitive Benchmarking Schema
 * Phase 1, Week 3: Competitive Analysis
 *
 * Stores competitive benchmark data for organizations, including:
 * - Competitor AEO scores
 * - Rankings (overall + dimensional)
 * - Gap analysis
 * - Share of voice metrics
 */

-- =====================================================
-- Table: competitive_benchmarks
-- =====================================================

CREATE TABLE IF NOT EXISTS public.competitive_benchmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Competitor configuration
  competitor_domains TEXT[] NOT NULL,
  benchmark_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Score data (JSONB for flexibility)
  client_score JSONB NOT NULL,           -- Full AEO score breakdown for client
  competitor_scores JSONB NOT NULL,      -- Array of competitor scores with domains

  -- Rankings (overall + 4 dimensions)
  rankings JSONB NOT NULL,               -- { overall: {...}, visibility: {...}, ... }

  -- Gap analysis
  gaps JSONB NOT NULL,                   -- { toLeader: X, toAverage: Y, toTop3Average: Z }

  -- Optional: Share of voice
  share_of_voice JSONB,                  -- Citation share analysis

  -- Metadata
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

-- =====================================================
-- Indexes for Performance
-- =====================================================

CREATE INDEX idx_competitive_benchmarks_org
  ON public.competitive_benchmarks(organization_id);

CREATE INDEX idx_competitive_benchmarks_date
  ON public.competitive_benchmarks(benchmark_date DESC);

CREATE INDEX idx_competitive_benchmarks_created_at
  ON public.competitive_benchmarks(created_at DESC);

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

ALTER TABLE public.competitive_benchmarks ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view benchmarks for their organizations
CREATE POLICY "Users can view benchmarks for their organizations"
  ON public.competitive_benchmarks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.organization_id = competitive_benchmarks.organization_id
      AND tm.user_id = auth.uid()
    )
  );

-- Policy: Users can create benchmarks for their organizations
CREATE POLICY "Users can create benchmarks for their organizations"
  ON public.competitive_benchmarks
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.organization_id = competitive_benchmarks.organization_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('admin', 'owner', 'editor')
    )
  );

-- Policy: Users can update benchmarks for their organizations
CREATE POLICY "Users can update benchmarks for their organizations"
  ON public.competitive_benchmarks
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.organization_id = competitive_benchmarks.organization_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('admin', 'owner', 'editor')
    )
  );

-- Policy: Users can delete benchmarks for their organizations
CREATE POLICY "Users can delete benchmarks for their organizations"
  ON public.competitive_benchmarks
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.team_members tm
      WHERE tm.organization_id = competitive_benchmarks.organization_id
      AND tm.user_id = auth.uid()
      AND tm.role IN ('admin', 'owner')
    )
  );

-- =====================================================
-- Utility Functions
-- =====================================================

/**
 * Get latest competitive benchmark for organization
 */
CREATE OR REPLACE FUNCTION public.get_latest_competitive_benchmark(
  org_id UUID
)
RETURNS TABLE (
  id UUID,
  organization_id UUID,
  competitor_domains TEXT[],
  benchmark_date TIMESTAMPTZ,
  client_score JSONB,
  competitor_scores JSONB,
  rankings JSONB,
  gaps JSONB,
  share_of_voice JSONB,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    cb.id,
    cb.organization_id,
    cb.competitor_domains,
    cb.benchmark_date,
    cb.client_score,
    cb.competitor_scores,
    cb.rankings,
    cb.gaps,
    cb.share_of_voice,
    cb.created_at
  FROM public.competitive_benchmarks cb
  WHERE cb.organization_id = org_id
  ORDER BY cb.benchmark_date DESC
  LIMIT 1;
END;
$$;

/**
 * Get competitive benchmark history for organization
 */
CREATE OR REPLACE FUNCTION public.get_competitive_benchmark_history(
  org_id UUID,
  limit_count INT DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  benchmark_date TIMESTAMPTZ,
  client_overall_score INT,
  client_rank INT,
  total_competitors INT,
  gap_to_leader INT,
  gap_to_average INT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    cb.id,
    cb.benchmark_date,
    (cb.client_score->>'overall')::INT as client_overall_score,
    (cb.rankings->'overall'->>'clientRank')::INT as client_rank,
    (cb.rankings->'overall'->>'totalBrands')::INT as total_competitors,
    (cb.gaps->>'toLeader')::INT as gap_to_leader,
    (cb.gaps->>'toAverage')::INT as gap_to_average
  FROM public.competitive_benchmarks cb
  WHERE cb.organization_id = org_id
  ORDER BY cb.benchmark_date DESC
  LIMIT limit_count;
END;
$$;

-- =====================================================
-- Comments for Documentation
-- =====================================================

COMMENT ON TABLE public.competitive_benchmarks IS
  'Stores competitive benchmark analysis results for organizations';

COMMENT ON COLUMN public.competitive_benchmarks.client_score IS
  'Full AEO score breakdown for the client organization';

COMMENT ON COLUMN public.competitive_benchmarks.competitor_scores IS
  'Array of AEO scores for competitor domains with metadata';

COMMENT ON COLUMN public.competitive_benchmarks.rankings IS
  'Competitive rankings for overall score and each dimension';

COMMENT ON COLUMN public.competitive_benchmarks.gaps IS
  'Gap analysis: points to leader, industry average, and top 3 average';

COMMENT ON COLUMN public.competitive_benchmarks.share_of_voice IS
  'Citation share analysis across all brands';
