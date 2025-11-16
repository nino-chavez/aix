-- Fix domain_citations table for Competitive Intelligence feature
-- Adds missing columns required by DomainTrackingService
-- This migration is safe to run even if columns already exist

-- ============================================================================
-- Add Competitive Intelligence columns to domain_citations
-- ============================================================================

DO $$
BEGIN
  -- Add query_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'query_id'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN query_id UUID REFERENCES public.llm_queries(id) ON DELETE CASCADE;
  END IF;

  -- Add provider column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'provider'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN provider TEXT CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity'));
  END IF;

  -- Add citation_date column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'citation_date'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN citation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW();
  END IF;

  -- Add position column if it doesn't exist (this is the one causing the error)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'position'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN position INTEGER CHECK (position > 0);
  END IF;

  -- Add market_share column if it doesn't exist (this is also required)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'market_share'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN market_share DECIMAL(5, 2) CHECK (market_share >= 0 AND market_share <= 100);
  END IF;

  -- Add url column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'url'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN url TEXT;
  END IF;

  -- Add title column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'title'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN title TEXT;
  END IF;

  -- Add snippet column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'snippet'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN snippet TEXT;
  END IF;

  -- Ensure total_citations exists (might be named differently)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'domain_citations' AND column_name = 'total_citations'
  ) THEN
    ALTER TABLE public.domain_citations
      ADD COLUMN total_citations INTEGER CHECK (total_citations >= 0) DEFAULT 0;
  END IF;
END $$;

-- ============================================================================
-- Create indexes for competitive intelligence queries
-- ============================================================================

-- Index for domain and citation_date (for domain performance queries)
CREATE INDEX IF NOT EXISTS idx_domain_citations_domain_date
  ON public.domain_citations(domain, citation_date DESC);

-- Index for query_id and provider (for query-specific queries)
CREATE INDEX IF NOT EXISTS idx_domain_citations_query_provider
  ON public.domain_citations(query_id, provider, citation_date DESC)
  WHERE query_id IS NOT NULL AND provider IS NOT NULL;

-- Index for citation_date (for time-based queries)
CREATE INDEX IF NOT EXISTS idx_domain_citations_citation_date
  ON public.domain_citations(citation_date DESC)
  WHERE citation_date IS NOT NULL;

-- Composite index for domain performance queries
CREATE INDEX IF NOT EXISTS idx_domain_performance
  ON public.domain_citations(domain, query_id, provider, citation_date DESC)
  WHERE query_id IS NOT NULL AND provider IS NOT NULL AND citation_date IS NOT NULL;

-- ============================================================================
-- Update RLS policies to handle both schemas
-- ============================================================================

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "users_see_org_domain_citations" ON public.domain_citations;
DROP POLICY IF EXISTS "users_manage_org_domain_citations" ON public.domain_citations;
DROP POLICY IF EXISTS "Users can view domain citations for their organization" ON public.domain_citations;
DROP POLICY IF EXISTS "Users can insert domain citations for their organization" ON public.domain_citations;
DROP POLICY IF EXISTS "Users can update domain citations for their organization" ON public.domain_citations;
DROP POLICY IF EXISTS "Users can delete domain citations for their organization" ON public.domain_citations;
DROP POLICY IF EXISTS "Allow public read access to domain_citations" ON public.domain_citations;
DROP POLICY IF EXISTS "Service role can manage domain_citations" ON public.domain_citations;

-- RLS Policy: Users can view domain citations for their organization
-- Handles both organization_id (source authority) and query_id (competitive intelligence) schemas
CREATE POLICY "users_view_domain_citations"
  ON public.domain_citations
  FOR SELECT
  USING (
    -- Source authority schema: check organization_id
    organization_id IN (
      SELECT om.org_id
      FROM public.organization_members om
      WHERE om.user_id = auth.uid()
    )
    OR
    -- Competitive intelligence schema: check via query_id
    query_id IN (
      SELECT q.id
      FROM public.llm_queries q
      WHERE q.org_id IN (
        SELECT om.org_id
        FROM public.organization_members om
        WHERE om.user_id = auth.uid()
      )
    )
  );

-- RLS Policy: Users can insert domain citations for their organization
CREATE POLICY "users_insert_domain_citations"
  ON public.domain_citations
  FOR INSERT
  WITH CHECK (
    -- Source authority schema
    organization_id IN (
      SELECT om.org_id
      FROM public.organization_members om
      WHERE om.user_id = auth.uid()
    )
    OR
    -- Competitive intelligence schema: check via query_id
    query_id IN (
      SELECT q.id
      FROM public.llm_queries q
      WHERE q.org_id IN (
        SELECT om.org_id
        FROM public.organization_members om
        WHERE om.user_id = auth.uid()
      )
    )
  );

-- RLS Policy: Users can update domain citations for their organization
CREATE POLICY "users_update_domain_citations"
  ON public.domain_citations
  FOR UPDATE
  USING (
    organization_id IN (
      SELECT om.org_id
      FROM public.organization_members om
      WHERE om.user_id = auth.uid()
    )
    OR
    query_id IN (
      SELECT q.id
      FROM public.llm_queries q
      WHERE q.org_id IN (
        SELECT om.org_id
        FROM public.organization_members om
        WHERE om.user_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT om.org_id
      FROM public.organization_members om
      WHERE om.user_id = auth.uid()
    )
    OR
    query_id IN (
      SELECT q.id
      FROM public.llm_queries q
      WHERE q.org_id IN (
        SELECT om.org_id
        FROM public.organization_members om
        WHERE om.user_id = auth.uid()
      )
    )
  );

-- RLS Policy: Users can delete domain citations for their organization
CREATE POLICY "users_delete_domain_citations"
  ON public.domain_citations
  FOR DELETE
  USING (
    organization_id IN (
      SELECT om.org_id
      FROM public.organization_members om
      WHERE om.user_id = auth.uid()
    )
    OR
    query_id IN (
      SELECT q.id
      FROM public.llm_queries q
      WHERE q.org_id IN (
        SELECT om.org_id
        FROM public.organization_members om
        WHERE om.user_id = auth.uid()
      )
    )
  );

-- Service role can manage all
CREATE POLICY "service_role_manage_domain_citations"
  ON public.domain_citations
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON COLUMN public.domain_citations.query_id IS 'Reference to llm_queries for competitive intelligence tracking';
COMMENT ON COLUMN public.domain_citations.provider IS 'LLM provider (claude, gemini, gpt4, perplexity)';
COMMENT ON COLUMN public.domain_citations.citation_date IS 'Date when citation was observed';
COMMENT ON COLUMN public.domain_citations.position IS 'Position of citation in response (1-based)';
COMMENT ON COLUMN public.domain_citations.market_share IS 'Market share percentage (0-100)';
COMMENT ON COLUMN public.domain_citations.url IS 'Full URL of the citation';
COMMENT ON COLUMN public.domain_citations.title IS 'Title of the cited page';
COMMENT ON COLUMN public.domain_citations.snippet IS 'Snippet text from the citation';

