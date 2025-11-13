-- Migration: Add check constraints for data validation
-- Description: Add validation constraints to ensure data integrity
-- Date: 2025-11-13

-- ============================================================================
-- llm_queries constraints
-- ============================================================================

-- Ensure query text is not empty
ALTER TABLE llm_queries
  DROP CONSTRAINT IF EXISTS check_query_text_not_empty;

ALTER TABLE llm_queries
  ADD CONSTRAINT check_query_text_not_empty
  CHECK (LENGTH(TRIM(query_text)) > 0);

-- Ensure providers array is valid (only allowed provider names)
ALTER TABLE llm_queries
  DROP CONSTRAINT IF EXISTS check_providers_valid;

ALTER TABLE llm_queries
  ADD CONSTRAINT check_providers_valid
  CHECK (
    providers <@ ARRAY['claude', 'gpt4', 'gemini', 'perplexity']::TEXT[]
  );

-- ============================================================================
-- prompt_templates constraints
-- ============================================================================

-- Ensure template name is not empty
ALTER TABLE prompt_templates
  DROP CONSTRAINT IF EXISTS check_template_name_not_empty;

ALTER TABLE prompt_templates
  ADD CONSTRAINT check_template_name_not_empty
  CHECK (LENGTH(TRIM(name)) > 0);

-- Ensure template content is not empty
ALTER TABLE prompt_templates
  DROP CONSTRAINT IF EXISTS check_template_content_not_empty;

ALTER TABLE prompt_templates
  ADD CONSTRAINT check_template_content_not_empty
  CHECK (LENGTH(TRIM(template)) > 0);

-- Ensure version is positive
ALTER TABLE prompt_templates
  DROP CONSTRAINT IF EXISTS check_version_positive;

ALTER TABLE prompt_templates
  ADD CONSTRAINT check_version_positive
  CHECK (version > 0);

-- Ensure usage count is non-negative
ALTER TABLE prompt_templates
  DROP CONSTRAINT IF EXISTS check_usage_count_non_negative;

ALTER TABLE prompt_templates
  ADD CONSTRAINT check_usage_count_non_negative
  CHECK (usage_count >= 0);

-- ============================================================================
-- content_library constraints
-- ============================================================================

-- Ensure title is not empty
ALTER TABLE content_library
  DROP CONSTRAINT IF EXISTS check_title_not_empty;

ALTER TABLE content_library
  ADD CONSTRAINT check_title_not_empty
  CHECK (LENGTH(TRIM(title)) > 0);

-- Ensure URL is not empty and has valid format
ALTER TABLE content_library
  DROP CONSTRAINT IF EXISTS check_url_not_empty;

ALTER TABLE content_library
  ADD CONSTRAINT check_url_not_empty
  CHECK (LENGTH(TRIM(url)) > 0 AND url ~* '^https?://');

-- Ensure word count is non-negative when set
ALTER TABLE content_library
  DROP CONSTRAINT IF EXISTS check_word_count_non_negative;

ALTER TABLE content_library
  ADD CONSTRAINT check_word_count_non_negative
  CHECK (word_count IS NULL OR word_count >= 0);

-- ============================================================================
-- batch_executions constraints
-- ============================================================================

-- Ensure total_queries is non-negative
ALTER TABLE batch_executions
  DROP CONSTRAINT IF EXISTS check_total_queries_non_negative;

ALTER TABLE batch_executions
  ADD CONSTRAINT check_total_queries_non_negative
  CHECK (total_queries >= 0);

-- Ensure completed_queries is non-negative and not greater than total
ALTER TABLE batch_executions
  DROP CONSTRAINT IF EXISTS check_completed_queries_valid;

ALTER TABLE batch_executions
  ADD CONSTRAINT check_completed_queries_valid
  CHECK (completed_queries >= 0 AND completed_queries <= total_queries);

-- Ensure failed_queries is non-negative and not greater than total
ALTER TABLE batch_executions
  DROP CONSTRAINT IF EXISTS check_failed_queries_valid;

ALTER TABLE batch_executions
  ADD CONSTRAINT check_failed_queries_valid
  CHECK (failed_queries >= 0 AND failed_queries <= total_queries);

-- Ensure total_cost is non-negative
ALTER TABLE batch_executions
  DROP CONSTRAINT IF EXISTS check_total_cost_non_negative;

ALTER TABLE batch_executions
  ADD CONSTRAINT check_total_cost_non_negative
  CHECK (total_cost >= 0);

-- Ensure completed_at is after started_at when both are set
ALTER TABLE batch_executions
  DROP CONSTRAINT IF EXISTS check_completed_after_started;

ALTER TABLE batch_executions
  ADD CONSTRAINT check_completed_after_started
  CHECK (
    started_at IS NULL OR
    completed_at IS NULL OR
    completed_at >= started_at
  );

-- ============================================================================
-- llm_responses constraints
-- ============================================================================

-- Ensure response text is not empty
ALTER TABLE llm_responses
  DROP CONSTRAINT IF EXISTS check_response_text_not_empty;

ALTER TABLE llm_responses
  ADD CONSTRAINT check_response_text_not_empty
  CHECK (LENGTH(TRIM(response_text)) > 0);

-- Ensure token counts are non-negative
ALTER TABLE llm_responses
  DROP CONSTRAINT IF EXISTS check_tokens_non_negative;

ALTER TABLE llm_responses
  ADD CONSTRAINT check_tokens_non_negative
  CHECK (tokens_input >= 0 AND tokens_output >= 0);

-- Ensure cost is non-negative
ALTER TABLE llm_responses
  DROP CONSTRAINT IF EXISTS check_cost_non_negative;

ALTER TABLE llm_responses
  ADD CONSTRAINT check_cost_non_negative
  CHECK (cost >= 0);

-- Ensure latency is positive
ALTER TABLE llm_responses
  DROP CONSTRAINT IF EXISTS check_latency_positive;

ALTER TABLE llm_responses
  ADD CONSTRAINT check_latency_positive
  CHECK (latency_ms > 0);

-- ============================================================================
-- query_sets constraints
-- ============================================================================

-- Ensure query set name is not empty
ALTER TABLE query_sets
  DROP CONSTRAINT IF EXISTS check_query_set_name_not_empty;

ALTER TABLE query_sets
  ADD CONSTRAINT check_query_set_name_not_empty
  CHECK (LENGTH(TRIM(name)) > 0);

-- Ensure total_queries is non-negative
ALTER TABLE query_sets
  DROP CONSTRAINT IF EXISTS check_query_sets_total_non_negative;

ALTER TABLE query_sets
  ADD CONSTRAINT check_query_sets_total_non_negative
  CHECK (total_queries >= 0);

-- ============================================================================
-- organizations constraints
-- ============================================================================

-- Ensure organization name is not empty
ALTER TABLE organizations
  DROP CONSTRAINT IF EXISTS check_org_name_not_empty;

ALTER TABLE organizations
  ADD CONSTRAINT check_org_name_not_empty
  CHECK (LENGTH(TRIM(name)) > 0);

-- ============================================================================
-- api_keys constraints
-- ============================================================================

-- Ensure encrypted_key is not empty
ALTER TABLE api_keys
  DROP CONSTRAINT IF EXISTS check_encrypted_key_not_empty;

ALTER TABLE api_keys
  ADD CONSTRAINT check_encrypted_key_not_empty
  CHECK (LENGTH(encrypted_key) > 0);

-- ============================================================================
-- citations constraints
-- ============================================================================

-- Ensure URL is not empty
ALTER TABLE citations
  DROP CONSTRAINT IF EXISTS check_citation_url_not_empty;

ALTER TABLE citations
  ADD CONSTRAINT check_citation_url_not_empty
  CHECK (LENGTH(TRIM(url)) > 0);

-- Ensure domain is not empty
ALTER TABLE citations
  DROP CONSTRAINT IF EXISTS check_citation_domain_not_empty;

ALTER TABLE citations
  ADD CONSTRAINT check_citation_domain_not_empty
  CHECK (LENGTH(TRIM(domain)) > 0);

-- Ensure position is positive
ALTER TABLE citations
  DROP CONSTRAINT IF EXISTS check_position_positive;

ALTER TABLE citations
  ADD CONSTRAINT check_position_positive
  CHECK (position > 0);

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON CONSTRAINT check_query_text_not_empty ON llm_queries IS 'Query text must not be empty';
COMMENT ON CONSTRAINT check_providers_valid ON llm_queries IS 'Providers array must only contain valid provider names';
COMMENT ON CONSTRAINT check_template_name_not_empty ON prompt_templates IS 'Template name must not be empty';
COMMENT ON CONSTRAINT check_version_positive ON prompt_templates IS 'Template version must be positive';
COMMENT ON CONSTRAINT check_completed_after_started ON batch_executions IS 'Batch completion time must be after start time';
