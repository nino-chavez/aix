-- Migration: Add Citation Verification Columns
-- Purpose: Enable citation verification workflow (P0-008)
-- Created: 2025-01-06

-- Add verification columns to citations table
ALTER TABLE public.citations
  ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS verified_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS verification_status TEXT CHECK (
    verification_status IN ('unverified', 'valid', 'invalid', 'inaccessible', 'error')
  ) DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verification_error TEXT,
  ADD COLUMN IF NOT EXISTS verification_metadata JSONB DEFAULT '{}';

-- Index for filtering by verification status
CREATE INDEX IF NOT EXISTS idx_citations_verified
  ON public.citations(verified);

CREATE INDEX IF NOT EXISTS idx_citations_verification_status
  ON public.citations(verification_status);

CREATE INDEX IF NOT EXISTS idx_citations_verified_by
  ON public.citations(verified_by)
  WHERE verified_by IS NOT NULL;

-- Function to verify citation URL
CREATE OR REPLACE FUNCTION public.verify_citation(
  citation_id UUID,
  user_id UUID,
  status TEXT,
  error_message TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Verify user has access to this citation
  IF NOT EXISTS (
    SELECT 1
    FROM public.citations c
    JOIN public.llm_responses r ON c.response_id = r.id
    JOIN public.llm_queries q ON r.query_id = q.id
    WHERE c.id = citation_id
      AND q.created_by = user_id
  ) THEN
    RAISE EXCEPTION 'Access denied: Citation not found or user does not have permission';
  END IF;

  -- Update verification status
  UPDATE public.citations
  SET
    verified = (status = 'valid'),
    verified_at = NOW(),
    verified_by = user_id,
    verification_status = status,
    verification_error = error_message,
    updated_at = NOW()
  WHERE id = citation_id;
END;
$$;

-- Function to get citation verification stats for a query
CREATE OR REPLACE FUNCTION public.get_query_citation_stats(query_id_param UUID)
RETURNS TABLE (
  total_citations BIGINT,
  verified_citations BIGINT,
  valid_citations BIGINT,
  invalid_citations BIGINT,
  inaccessible_citations BIGINT,
  unverified_citations BIGINT,
  verification_rate NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*) as total_citations,
    COUNT(*) FILTER (WHERE verified = true) as verified_citations,
    COUNT(*) FILTER (WHERE verification_status = 'valid') as valid_citations,
    COUNT(*) FILTER (WHERE verification_status = 'invalid') as invalid_citations,
    COUNT(*) FILTER (WHERE verification_status = 'inaccessible') as inaccessible_citations,
    COUNT(*) FILTER (WHERE verification_status = 'unverified') as unverified_citations,
    CASE
      WHEN COUNT(*) > 0 THEN
        ROUND((COUNT(*) FILTER (WHERE verified = true)::NUMERIC / COUNT(*)::NUMERIC) * 100, 2)
      ELSE 0
    END as verification_rate
  FROM public.citations c
  JOIN public.llm_responses r ON c.response_id = r.id
  WHERE r.query_id = query_id_param;
END;
$$;

-- Comments
COMMENT ON COLUMN public.citations.verified IS 'True if citation has been verified and is valid';
COMMENT ON COLUMN public.citations.verified_at IS 'Timestamp when citation was verified';
COMMENT ON COLUMN public.citations.verified_by IS 'User who verified the citation';
COMMENT ON COLUMN public.citations.verification_status IS 'Detailed verification status (unverified, valid, invalid, inaccessible, error)';
COMMENT ON COLUMN public.citations.verification_error IS 'Error message if verification failed';
COMMENT ON COLUMN public.citations.verification_metadata IS 'Additional verification data (response code, content-type, etc.)';
