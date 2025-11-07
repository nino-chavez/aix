-- Migration: Add Query Versioning Support
-- P1-020: Query Versioning
-- Enables tracking multiple versions of the same query over time

-- Add versioning columns to llm_queries table
ALTER TABLE public.llm_queries
ADD COLUMN IF NOT EXISTS parent_query_id UUID REFERENCES public.llm_queries(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS version INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS is_latest_version BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS version_notes TEXT,
ADD COLUMN IF NOT EXISTS version_created_by UUID REFERENCES auth.users(id);

-- Create index for versioning queries
CREATE INDEX IF NOT EXISTS idx_llm_queries_parent ON public.llm_queries(parent_query_id) WHERE parent_query_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_llm_queries_version ON public.llm_queries(parent_query_id, version) WHERE parent_query_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_llm_queries_latest ON public.llm_queries(parent_query_id, is_latest_version) WHERE parent_query_id IS NOT NULL AND is_latest_version = true;

-- Function to create a new version of a query
CREATE OR REPLACE FUNCTION create_query_version(
  p_parent_id UUID,
  p_query_text TEXT,
  p_version_notes TEXT DEFAULT NULL,
  p_created_by UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_new_version INTEGER;
  v_new_id UUID;
  v_parent_record RECORD;
BEGIN
  -- Get parent query details
  SELECT * INTO v_parent_record
  FROM llm_queries
  WHERE id = p_parent_id;

  IF v_parent_record.id IS NULL THEN
    RAISE EXCEPTION 'Parent query not found';
  END IF;

  -- Get next version number
  SELECT COALESCE(MAX(version), 0) + 1
  INTO v_new_version
  FROM llm_queries
  WHERE parent_query_id = COALESCE(v_parent_record.parent_query_id, v_parent_record.id)
     OR id = COALESCE(v_parent_record.parent_query_id, v_parent_record.id);

  -- Mark previous versions as not latest
  UPDATE llm_queries
  SET is_latest_version = false
  WHERE (parent_query_id = COALESCE(v_parent_record.parent_query_id, v_parent_record.id)
         OR id = COALESCE(v_parent_record.parent_query_id, v_parent_record.id))
    AND is_latest_version = true;

  -- Create new version (copy structure, new query text)
  -- Build dynamic INSERT based on whether org_id exists
  INSERT INTO llm_queries (
    query_text,
    persona_id,
    journey_stage,
    problem_focused,
    metadata,
    parent_query_id,
    version,
    is_latest_version,
    version_notes,
    version_created_by,
    org_id
  )
  SELECT
    p_query_text,
    v_parent_record.persona_id,
    v_parent_record.journey_stage,
    v_parent_record.problem_focused,
    v_parent_record.metadata,
    COALESCE(v_parent_record.parent_query_id, v_parent_record.id) as parent_query_id,
    v_new_version,
    true,
    p_version_notes,
    p_created_by,
    COALESCE(v_parent_record.org_id, NULL) as org_id
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

-- Function to get query version history
CREATE OR REPLACE FUNCTION get_query_versions(p_query_id UUID)
RETURNS TABLE (
  id UUID,
  query_text TEXT,
  version INTEGER,
  is_latest_version BOOLEAN,
  version_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  created_by UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_root_id UUID;
BEGIN
  -- Find root query (original query without parent)
  SELECT COALESCE(parent_query_id, id)
  INTO v_root_id
  FROM llm_queries
  WHERE id = p_query_id;

  -- Return all versions
  RETURN QUERY
  SELECT
    q.id,
    q.query_text,
    q.version,
    q.is_latest_version,
    q.version_notes,
    q.created_at,
    q.version_created_by
  FROM llm_queries q
  WHERE (q.id = v_root_id OR q.parent_query_id = v_root_id)
  ORDER BY q.version DESC;
END;
$$;

-- Add comments
COMMENT ON COLUMN public.llm_queries.parent_query_id IS 'Reference to the parent/original query for versioning (P1-020)';
COMMENT ON COLUMN public.llm_queries.version IS 'Version number of this query (P1-020)';
COMMENT ON COLUMN public.llm_queries.is_latest_version IS 'Whether this is the latest version of the query (P1-020)';
COMMENT ON COLUMN public.llm_queries.version_notes IS 'Notes about changes in this version (P1-020)';
COMMENT ON FUNCTION create_query_version IS 'Creates a new version of an existing query (P1-020)';
COMMENT ON FUNCTION get_query_versions IS 'Returns version history for a query (P1-020)';

