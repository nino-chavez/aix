-- Migration: Add user_id and providers to llm_queries
-- Description: Add user tracking and provider array for better multi-tenancy support
-- Date: 2025-11-13

-- Add user_id column to track who created the query
ALTER TABLE llm_queries
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL;

-- Add providers array to quickly filter queries by provider without joining to responses
ALTER TABLE llm_queries
ADD COLUMN IF NOT EXISTS providers TEXT[] DEFAULT '{}';

-- Add indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_llm_queries_user_id
  ON llm_queries(user_id) WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_llm_queries_providers
  ON llm_queries USING GIN(providers) WHERE deleted_at IS NULL;

-- Add composite index for org + user queries (multi-tenant filtering)
CREATE INDEX IF NOT EXISTS idx_llm_queries_org_user
  ON llm_queries(org_id, user_id) WHERE deleted_at IS NULL;

-- Add comments
COMMENT ON COLUMN llm_queries.user_id IS 'User who created this query. Tracks query ownership within organization.';
COMMENT ON COLUMN llm_queries.providers IS 'Array of LLM providers used for this query (e.g., [''claude'', ''gpt4'']). Enables quick filtering without joining to llm_responses.';

-- Migration rollback (if needed)
-- ALTER TABLE llm_queries DROP COLUMN IF EXISTS user_id;
-- ALTER TABLE llm_queries DROP COLUMN IF EXISTS providers;
-- DROP INDEX IF EXISTS idx_llm_queries_user_id;
-- DROP INDEX IF EXISTS idx_llm_queries_providers;
-- DROP INDEX IF EXISTS idx_llm_queries_org_user;
