-- ============================================================================
-- Fix Claude Model References
-- ============================================================================
-- Purpose: Update references to deprecated claude-3-5-sonnet-20241022
-- Replace with: claude-sonnet-4-5-20250929 (current recommended model)
--
-- Anthropic deprecated claude-3-5-sonnet-20241022 and it no longer exists in their API
-- This migration updates all references to use the latest valid model

-- ============================================================================
-- Update Model Configurations
-- ============================================================================

-- Update any configurations using the old model as default
UPDATE model_configurations
SET
  default_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE default_model = 'claude-3-5-sonnet-20241022';

-- Update any feature-specific configurations using the old model
UPDATE model_configurations
SET
  query_generation_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE query_generation_model = 'claude-3-5-sonnet-20241022';

UPDATE model_configurations
SET
  narrative_extraction_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE narrative_extraction_model = 'claude-3-5-sonnet-20241022';

UPDATE model_configurations
SET
  brand_analysis_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE brand_analysis_model = 'claude-3-5-sonnet-20241022';

UPDATE model_configurations
SET
  query_recommendations_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE query_recommendations_model = 'claude-3-5-sonnet-20241022';

UPDATE model_configurations
SET
  nl_query_parsing_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE nl_query_parsing_model = 'claude-3-5-sonnet-20241022';

UPDATE model_configurations
SET
  prompt_quality_model = 'claude-sonnet-4-5-20250929',
  updated_at = NOW()
WHERE prompt_quality_model = 'claude-3-5-sonnet-20241022';

-- ============================================================================
-- Mark Deprecated Models as Inactive
-- ============================================================================

-- Mark claude-3-5-sonnet-20241022 as inactive so it won't appear in UI
UPDATE available_models
SET
  is_active = false,
  is_recommended = false,
  description = 'DEPRECATED - Use claude-sonnet-4-5-20250929 instead',
  updated_at = NOW()
WHERE model_id = 'claude-3-5-sonnet-20241022';

-- Also mark older Claude 3.5 Sonnet as not recommended (but keep active for now)
UPDATE available_models
SET
  is_recommended = false,
  updated_at = NOW()
WHERE model_id = 'claude-3-5-sonnet-20250110';

-- ============================================================================
-- Verification Query (for manual checking)
-- ============================================================================

-- Uncomment to verify the changes:
-- SELECT
--   org_id,
--   default_model,
--   query_generation_model,
--   narrative_extraction_model
-- FROM model_configurations
-- WHERE default_model LIKE '%claude%'
--    OR query_generation_model LIKE '%claude%';
