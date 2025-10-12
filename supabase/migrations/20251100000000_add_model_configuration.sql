-- ============================================================================
-- Model Configuration System
-- ============================================================================
-- Purpose: Allow organizations to configure which models to use for different features
-- Features: Per-feature model selection, fallback defaults, model availability

-- ============================================================================
-- Model Configurations Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS model_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  -- Feature-specific model assignments
  query_generation_model TEXT,
  narrative_extraction_model TEXT,
  brand_analysis_model TEXT,
  query_recommendations_model TEXT,
  nl_query_parsing_model TEXT,
  prompt_quality_model TEXT,

  -- Default model if feature-specific not set
  default_model TEXT NOT NULL DEFAULT 'claude-sonnet-4-5-20250929',

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- One config per org
  UNIQUE(org_id)
);

CREATE INDEX idx_model_configurations_org ON model_configurations(org_id);

COMMENT ON TABLE model_configurations IS 'Model configuration preferences per organization';
COMMENT ON COLUMN model_configurations.query_generation_model IS 'Model for generating search queries from URLs';
COMMENT ON COLUMN model_configurations.narrative_extraction_model IS 'Model for extracting narratives from content';
COMMENT ON COLUMN model_configurations.brand_analysis_model IS 'Model for brand mention analysis';
COMMENT ON COLUMN model_configurations.query_recommendations_model IS 'Model for AI query recommendations';
COMMENT ON COLUMN model_configurations.nl_query_parsing_model IS 'Model for natural language query parsing';
COMMENT ON COLUMN model_configurations.prompt_quality_model IS 'Model for prompt quality assessment';
COMMENT ON COLUMN model_configurations.default_model IS 'Fallback model when feature-specific model not configured';

-- ============================================================================
-- Available Models Reference Table
-- ============================================================================

CREATE TABLE IF NOT EXISTS available_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('anthropic', 'openai', 'google', 'perplexity')),
  model_id TEXT NOT NULL UNIQUE,
  model_name TEXT NOT NULL,
  description TEXT,

  -- Capabilities
  supports_query_generation BOOLEAN DEFAULT true,
  supports_narrative_extraction BOOLEAN DEFAULT true,
  supports_brand_analysis BOOLEAN DEFAULT true,
  supports_query_recommendations BOOLEAN DEFAULT true,
  supports_nl_query_parsing BOOLEAN DEFAULT true,
  supports_prompt_quality BOOLEAN DEFAULT true,

  -- Pricing (per 1M tokens)
  input_token_cost NUMERIC(10, 4), -- e.g., 3.0000 for $3/1M
  output_token_cost NUMERIC(10, 4), -- e.g., 15.0000 for $15/1M

  -- Status
  is_active BOOLEAN DEFAULT true,
  is_recommended BOOLEAN DEFAULT false,

  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_available_models_provider ON available_models(provider) WHERE is_active = true;
CREATE INDEX idx_available_models_recommended ON available_models(is_recommended) WHERE is_active = true AND is_recommended = true;

COMMENT ON TABLE available_models IS 'Registry of available LLM models and their capabilities';

-- ============================================================================
-- Seed Available Models
-- ============================================================================

INSERT INTO available_models (provider, model_id, model_name, description, input_token_cost, output_token_cost, is_recommended) VALUES
  -- Anthropic Claude Models (2025 - Verified from anthropic.com)
  ('anthropic', 'claude-sonnet-4-5-20250929', 'Claude Sonnet 4.5', 'Best for coding and complex agents', 3.0, 15.0, true),
  ('anthropic', 'claude-3-7-sonnet-20250219', 'Claude 3.7 Sonnet', 'Hybrid reasoning with extended thinking (includes thinking tokens)', 3.0, 15.0, true),
  ('anthropic', 'claude-3-5-haiku-20241022', 'Claude 3.5 Haiku', 'Fast and efficient - ideal for high-volume tasks', 0.80, 4.0, true),
  ('anthropic', 'claude-3-5-sonnet-20250110', 'Claude 3.5 Sonnet', 'Balanced performance', 3.0, 15.0, false),
  ('anthropic', 'claude-3-5-sonnet-20241022', 'Claude 3.5 Sonnet (Oct)', 'Previous version', 3.0, 15.0, false),
  ('anthropic', 'claude-3-opus-20240229', 'Claude 3 Opus', 'Most capable but expensive', 15.0, 75.0, false),
  ('anthropic', 'claude-3-haiku-20240307', 'Claude 3 Haiku', 'Most affordable', 0.25, 1.25, false),

  -- OpenAI Models (2025 - Verified from search results)
  ('openai', 'gpt-4o-2024-11-20', 'GPT-4o (Nov 2024)', 'Latest GPT-4o', 2.50, 10.0, true),
  ('openai', 'o3-mini', 'OpenAI o3-mini', 'Latest reasoning - efficient STEM (200K context)', 1.10, 4.40, true),
  ('openai', 'o1', 'OpenAI o1', 'Advanced reasoning model', 15.0, 60.0, false),
  ('openai', 'o1-mini', 'OpenAI o1-mini', 'Efficient reasoning', 1.10, 4.40, false),
  ('openai', 'gpt-4o', 'GPT-4o', 'Multimodal GPT-4', 5.0, 15.0, false),
  ('openai', 'gpt-4o-mini', 'GPT-4o Mini', 'Fast and affordable for high volume', 0.15, 0.60, true),
  ('openai', 'gpt-4-turbo', 'GPT-4 Turbo', 'Older GPT-4', 10.0, 30.0, false),

  -- Google Gemini Models (2025 - Verified from ai.google.dev/pricing)
  ('google', 'gemini-2-5-pro', 'Gemini 2.5 Pro', 'Most capable with thinking (up to 200K tokens)', 1.25, 10.0, true),
  ('google', 'gemini-2-5-flash', 'Gemini 2.5 Flash', 'Cost-effective with thinking', 0.30, 2.50, true),
  ('google', 'gemini-2-5-flash-lite', 'Gemini 2.5 Flash-Lite', 'Most economical for high volume', 0.10, 0.40, true),
  ('google', 'gemini-2-0-flash', 'Gemini 2.0 Flash', 'Fast multimodal workhorse', 0.10, 0.40, true),
  ('google', 'gemini-2-0-flash-lite', 'Gemini 2.0 Flash-Lite', 'Budget-friendly', 0.075, 0.30, false),
  ('google', 'gemini-1-5-pro', 'Gemini 1.5 Pro', 'Previous generation', 1.25, 5.0, false),
  ('google', 'gemini-1-5-flash', 'Gemini 1.5 Flash', 'Previous generation', 0.075, 0.30, false),

  -- Perplexity Models (2025 - Verified from perplexity docs)
  ('perplexity', 'sonar-pro', 'Sonar Pro', 'Premium with real-time search', 3.0, 15.0, true),
  ('perplexity', 'sonar', 'Sonar', 'Standard search - cost effective', 0.20, 1.0, true),
  ('perplexity', 'sonar-reasoning-pro', 'Sonar Reasoning Pro', 'Advanced reasoning with search', 5.0, 15.0, false)
ON CONFLICT (model_id) DO NOTHING;

-- ============================================================================
-- Create Default Configuration for Existing Organizations
-- ============================================================================

-- Create default configurations for all existing organizations
INSERT INTO model_configurations (org_id, default_model, created_at)
SELECT
  id,
  'claude-sonnet-4-5-20250929',
  NOW()
FROM organizations
ON CONFLICT (org_id) DO NOTHING;

-- ============================================================================
-- Helper Functions
-- ============================================================================

-- Get model to use for a specific feature
CREATE OR REPLACE FUNCTION get_model_for_feature(
  p_org_id UUID,
  p_feature TEXT -- 'query_generation', 'narrative_extraction', etc.
)
RETURNS TEXT AS $$
DECLARE
  feature_model TEXT;
  default_model TEXT;
BEGIN
  -- Get feature-specific and default models
  EXECUTE format('
    SELECT %I, default_model
    FROM model_configurations
    WHERE org_id = $1
  ', p_feature || '_model')
  INTO feature_model, default_model
  USING p_org_id;

  -- Return feature-specific model if set, otherwise default
  RETURN COALESCE(feature_model, default_model, 'claude-sonnet-4-5-20250929');
END;
$$ LANGUAGE plpgsql STABLE;

COMMENT ON FUNCTION get_model_for_feature IS 'Get the configured model for a specific feature, with fallback to default';

-- Get all models available for an organization (based on their API keys)
CREATE OR REPLACE FUNCTION get_available_models_for_org(p_org_id UUID)
RETURNS TABLE (
  model_id TEXT,
  model_name TEXT,
  provider TEXT,
  description TEXT,
  input_cost NUMERIC,
  output_cost NUMERIC,
  is_recommended BOOLEAN,
  has_api_key BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    am.model_id,
    am.model_name,
    am.provider,
    am.description,
    am.input_token_cost,
    am.output_token_cost,
    am.is_recommended,
    EXISTS(
      SELECT 1 FROM api_keys ak
      WHERE ak.org_id = p_org_id
        AND ak.provider = am.provider
        AND ak.is_active = true
    ) as has_api_key
  FROM available_models am
  WHERE am.is_active = true
  ORDER BY am.is_recommended DESC, am.provider, am.input_token_cost;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;

COMMENT ON FUNCTION get_available_models_for_org IS 'Get all available models with indication of which ones the org has API keys for';

-- Update model configuration
CREATE OR REPLACE FUNCTION update_model_configuration(
  p_org_id UUID,
  p_feature TEXT,
  p_model_id TEXT
)
RETURNS BOOLEAN AS $$
DECLARE
  valid_features TEXT[] := ARRAY[
    'query_generation',
    'narrative_extraction',
    'brand_analysis',
    'query_recommendations',
    'nl_query_parsing',
    'prompt_quality',
    'default'
  ];
BEGIN
  -- Validate feature name
  IF NOT (p_feature = ANY(valid_features)) THEN
    RAISE EXCEPTION 'Invalid feature: %. Must be one of: %', p_feature, array_to_string(valid_features, ', ');
  END IF;

  -- Validate model exists
  IF NOT EXISTS (SELECT 1 FROM available_models WHERE model_id = p_model_id AND is_active = true) THEN
    RAISE EXCEPTION 'Invalid or inactive model: %', p_model_id;
  END IF;

  -- Update configuration
  IF p_feature = 'default' THEN
    UPDATE model_configurations
    SET default_model = p_model_id, updated_at = NOW()
    WHERE org_id = p_org_id;
  ELSE
    EXECUTE format('
      UPDATE model_configurations
      SET %I = $1, updated_at = NOW()
      WHERE org_id = $2
    ', p_feature || '_model')
    USING p_model_id, p_org_id;
  END IF;

  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION update_model_configuration IS 'Update model configuration for a specific feature';

-- ============================================================================
-- Trigger: Update timestamp
-- ============================================================================

CREATE OR REPLACE FUNCTION update_model_configurations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER model_configurations_updated_at
  BEFORE UPDATE ON model_configurations
  FOR EACH ROW
  EXECUTE FUNCTION update_model_configurations_updated_at();

CREATE TRIGGER available_models_updated_at
  BEFORE UPDATE ON available_models
  FOR EACH ROW
  EXECUTE FUNCTION update_model_configurations_updated_at();

-- ============================================================================
-- Row Level Security
-- ============================================================================

ALTER TABLE model_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE available_models ENABLE ROW LEVEL SECURITY;

-- Users can see their org's model configuration
CREATE POLICY "users_see_org_model_config"
  ON model_configurations FOR SELECT
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

-- Admins can manage model configuration
CREATE POLICY "admins_manage_model_config"
  ON model_configurations FOR ALL
  USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Everyone can view available models
CREATE POLICY "everyone_can_view_available_models"
  ON available_models FOR SELECT
  USING (is_active = true);
