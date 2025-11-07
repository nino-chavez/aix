-- Migration: Create Shared Query Links Table
-- Purpose: Enable shareable links for query results (P0-006)
-- Created: 2025-01-06

-- Table: shared_query_links
-- Stores shareable links for query results with optional password protection and expiration
CREATE TABLE IF NOT EXISTS public.shared_query_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query_id UUID NOT NULL REFERENCES public.llm_queries(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  password_hash TEXT, -- Optional password protection (bcrypt hash)
  expires_at TIMESTAMP WITH TIME ZONE,
  access_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true, -- Allow revoking links
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_shared_query_links_token
  ON public.shared_query_links(token);

CREATE INDEX IF NOT EXISTS idx_shared_query_links_query_id
  ON public.shared_query_links(query_id);

CREATE INDEX IF NOT EXISTS idx_shared_query_links_created_by
  ON public.shared_query_links(created_by);

CREATE INDEX IF NOT EXISTS idx_shared_query_links_expires_at
  ON public.shared_query_links(expires_at)
  WHERE expires_at IS NOT NULL;

-- Row Level Security (RLS)
ALTER TABLE public.shared_query_links ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own shared links
CREATE POLICY "Users can view their own shared links"
  ON public.shared_query_links
  FOR SELECT
  USING (auth.uid() = created_by);

-- Policy: Users can create shared links for their queries
CREATE POLICY "Users can create shared links"
  ON public.shared_query_links
  FOR INSERT
  WITH CHECK (
    auth.uid() = created_by
    AND EXISTS (
      SELECT 1 FROM public.llm_queries q
      WHERE q.id = query_id
      AND q.org_id IN (
        SELECT org_id
        FROM public.organization_members
        WHERE user_id = auth.uid()
      )
    )
  );

-- Policy: Users can update their own shared links (for revocation)
CREATE POLICY "Users can update their own shared links"
  ON public.shared_query_links
  FOR UPDATE
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

-- Policy: Users can delete their own shared links
CREATE POLICY "Users can delete their own shared links"
  ON public.shared_query_links
  FOR DELETE
  USING (auth.uid() = created_by);

-- Function to increment access count
CREATE OR REPLACE FUNCTION public.increment_share_access_count(link_token TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.shared_query_links
  SET
    access_count = access_count + 1,
    last_accessed_at = NOW()
  WHERE token = link_token
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > NOW());
END;
$$;

-- Function to clean up expired links (optional, can be run via cron)
CREATE OR REPLACE FUNCTION public.cleanup_expired_shared_links()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.shared_query_links
  WHERE expires_at IS NOT NULL
    AND expires_at < NOW() - INTERVAL '30 days'; -- Keep expired links for 30 days

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$;

-- Updated at trigger
CREATE OR REPLACE FUNCTION public.update_shared_query_links_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER update_shared_query_links_updated_at
  BEFORE UPDATE ON public.shared_query_links
  FOR EACH ROW
  EXECUTE FUNCTION public.update_shared_query_links_updated_at();

-- Comments
COMMENT ON TABLE public.shared_query_links IS 'Shareable links for query results with optional password protection and expiration';
COMMENT ON COLUMN public.shared_query_links.token IS 'Unique token for the shareable link (URL-safe random string)';
COMMENT ON COLUMN public.shared_query_links.password_hash IS 'Optional bcrypt hash for password-protected links';
COMMENT ON COLUMN public.shared_query_links.is_active IS 'Allows revoking links without deletion';
COMMENT ON COLUMN public.shared_query_links.access_count IS 'Number of times the link has been accessed';
