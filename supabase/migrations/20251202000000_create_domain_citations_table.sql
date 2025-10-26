-- Feature 5: Citation Source Analysis
-- Domain authority and citation metrics storage

-- Create domain_citations table
CREATE TABLE IF NOT EXISTS public.domain_citations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  domain_authority INTEGER CHECK (domain_authority >= 0 AND domain_authority <= 100),
  domain_rating INTEGER CHECK (domain_rating >= 0 AND domain_rating <= 100),
  trust_score INTEGER CHECK (trust_score >= 0 AND trust_score <= 100),
  industry_relevance TEXT,
  spam_score INTEGER CHECK (spam_score >= 0 AND spam_score <= 100),
  total_citations INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Unique constraint: one row per organization per domain
  UNIQUE(organization_id, domain)
);

-- Create indexes for performance
CREATE INDEX idx_domain_citations_organization_id ON public.domain_citations(organization_id);
CREATE INDEX idx_domain_citations_domain ON public.domain_citations(domain);
CREATE INDEX idx_domain_citations_domain_authority ON public.domain_citations(domain_authority DESC);
CREATE INDEX idx_domain_citations_domain_rating ON public.domain_citations(domain_rating DESC);
CREATE INDEX idx_domain_citations_trust_score ON public.domain_citations(trust_score DESC);
CREATE INDEX idx_domain_citations_last_updated ON public.domain_citations(last_updated);

-- Create composite index for common queries
CREATE INDEX idx_domain_citations_org_domain ON public.domain_citations(organization_id, domain);

-- Enable RLS
ALTER TABLE public.domain_citations ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only see domain citations for their organization
CREATE POLICY "Users can view domain citations for their organization"
  ON public.domain_citations
  FOR SELECT
  USING (
    organization_id IN (
      SELECT tm.organization_id
      FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
    )
  );

-- RLS Policy: Users can insert domain citations for their organization
CREATE POLICY "Users can insert domain citations for their organization"
  ON public.domain_citations
  FOR INSERT
  WITH CHECK (
    organization_id IN (
      SELECT tm.organization_id
      FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
    )
  );

-- RLS Policy: Users can update domain citations for their organization
CREATE POLICY "Users can update domain citations for their organization"
  ON public.domain_citations
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT tm.organization_id
      FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT tm.organization_id
      FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
    )
  );

-- RLS Policy: Users can delete domain citations for their organization
CREATE POLICY "Users can delete domain citations for their organization"
  ON public.domain_citations
  FOR DELETE
  USING (
    organization_id IN (
      SELECT tm.organization_id
      FROM public.team_members tm
      WHERE tm.user_id = auth.uid()
    )
  );

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_domain_citations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to call the function before update
CREATE TRIGGER trigger_update_domain_citations_updated_at
  BEFORE UPDATE ON public.domain_citations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_domain_citations_updated_at();

-- Function to calculate composite trust score
-- Trust score = weighted average of DA (40%), DR (40%), spam score inverse (20%)
CREATE OR REPLACE FUNCTION public.calculate_trust_score(
  p_domain_authority INTEGER,
  p_domain_rating INTEGER,
  p_spam_score INTEGER
) RETURNS INTEGER AS $$
DECLARE
  v_trust_score INTEGER;
BEGIN
  -- If any metric is null, return null
  IF p_domain_authority IS NULL OR p_domain_rating IS NULL OR p_spam_score IS NULL THEN
    RETURN NULL;
  END IF;

  -- Calculate weighted average
  -- DA: 40%, DR: 40%, Inverse Spam: 20%
  v_trust_score := ROUND(
    (p_domain_authority * 0.4) +
    (p_domain_rating * 0.4) +
    ((100 - p_spam_score) * 0.2)
  );

  -- Ensure result is within 0-100 range
  v_trust_score := GREATEST(0, LEAST(100, v_trust_score));

  RETURN v_trust_score;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Add comment to table
COMMENT ON TABLE public.domain_citations IS 'Stores domain authority metrics and citation data for source analysis';
COMMENT ON COLUMN public.domain_citations.domain_authority IS 'Moz Domain Authority (0-100)';
COMMENT ON COLUMN public.domain_citations.domain_rating IS 'Ahrefs Domain Rating (0-100)';
COMMENT ON COLUMN public.domain_citations.trust_score IS 'Composite trust score (0-100) calculated from DA, DR, and spam score';
COMMENT ON COLUMN public.domain_citations.spam_score IS 'Moz spam score (0-100, lower is better)';
COMMENT ON COLUMN public.domain_citations.total_citations IS 'Total number of citations from this domain across all queries';
COMMENT ON COLUMN public.domain_citations.metadata IS 'Additional metadata from Moz/Ahrefs APIs (backlinks, referring domains, etc.)';
