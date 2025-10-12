/**
 * Model Configuration Service
 *
 * Manages LLM model selection per feature and organization.
 * Provides configuration management and model availability checking.
 */

import { createClient } from '@/lib/supabase/server';

export type FeatureType =
  | 'query_generation'
  | 'narrative_extraction'
  | 'brand_analysis'
  | 'query_recommendations'
  | 'nl_query_parsing'
  | 'prompt_quality';

export interface ModelConfiguration {
  id: string;
  org_id: string;
  query_generation_model: string | null;
  narrative_extraction_model: string | null;
  brand_analysis_model: string | null;
  query_recommendations_model: string | null;
  nl_query_parsing_model: string | null;
  prompt_quality_model: string | null;
  default_model: string;
  created_at: string;
  updated_at: string;
  created_by: string | null;
}

export interface AvailableModel {
  model_id: string;
  model_name: string;
  provider: 'anthropic' | 'openai' | 'google' | 'perplexity';
  description: string | null;
  input_cost: number;
  output_cost: number;
  is_recommended: boolean;
  has_api_key: boolean;
}

export class ModelConfigurationService {
  /**
   * Get the model to use for a specific feature
   */
  static async getModelForFeature(
    orgId: string,
    feature: FeatureType
  ): Promise<string> {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_model_for_feature', {
      p_org_id: orgId,
      p_feature: feature,
    });

    if (error) {
      console.error(
        `Error getting model for feature ${feature}:`,
        error
      );
      // Fallback to default
      return 'claude-sonnet-4-5-20250929';
    }

    return data || 'claude-sonnet-4-5-20250929';
  }

  /**
   * Get organization's model configuration
   */
  static async getConfiguration(
    orgId: string
  ): Promise<ModelConfiguration | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('model_configurations')
      .select('*')
      .eq('org_id', orgId)
      .single();

    if (error) {
      console.error('Error fetching model configuration:', error);
      return null;
    }

    return data as ModelConfiguration;
  }

  /**
   * Get available models for an organization
   * Shows which models they have API keys for
   */
  static async getAvailableModels(
    orgId: string
  ): Promise<AvailableModel[]> {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_available_models_for_org', {
      p_org_id: orgId,
    });

    if (error) {
      console.error('Error fetching available models:', error);
      return [];
    }

    return (data || []) as AvailableModel[];
  }

  /**
   * Update model for a specific feature
   */
  static async updateFeatureModel(
    orgId: string,
    feature: FeatureType | 'default',
    modelId: string
  ): Promise<boolean> {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('update_model_configuration', {
      p_org_id: orgId,
      p_feature: feature,
      p_model_id: modelId,
    });

    if (error) {
      console.error('Error updating model configuration:', error);
      throw new Error(`Failed to update model: ${error.message}`);
    }

    return data === true;
  }

  /**
   * Reset feature to use default model
   */
  static async resetFeatureToDefault(
    orgId: string,
    feature: FeatureType
  ): Promise<boolean> {
    const supabase = await createClient();

    const columnName = `${feature}_model`;

    const { error } = await supabase
      .from('model_configurations')
      .update({ [columnName]: null })
      .eq('org_id', orgId);

    if (error) {
      console.error('Error resetting feature model:', error);
      return false;
    }

    return true;
  }

  /**
   * Create configuration for new organization
   */
  static async createConfiguration(
    orgId: string,
    userId?: string
  ): Promise<ModelConfiguration | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('model_configurations')
      .insert({
        org_id: orgId,
        default_model: 'claude-sonnet-4-5-20250929',
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating model configuration:', error);
      return null;
    }

    return data as ModelConfiguration;
  }

  /**
   * Get cost estimate for a model
   */
  static async getModelCost(
    modelId: string
  ): Promise<{ input: number; output: number } | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('available_models')
      .select('input_token_cost, output_token_cost')
      .eq('model_id', modelId)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      return null;
    }

    return {
      input: data.input_token_cost,
      output: data.output_token_cost,
    };
  }

  /**
   * Get recommended models (that the org has API keys for)
   */
  static async getRecommendedModels(
    orgId: string
  ): Promise<AvailableModel[]> {
    const models = await this.getAvailableModels(orgId);
    return models.filter((m) => m.is_recommended && m.has_api_key);
  }

  /**
   * Check if organization has API key for a model's provider
   */
  static async hasApiKeyForModel(
    orgId: string,
    modelId: string
  ): Promise<boolean> {
    const supabase = await createClient();

    // Get model's provider
    const { data: model } = await supabase
      .from('available_models')
      .select('provider')
      .eq('model_id', modelId)
      .single();

    if (!model) return false;

    // Check for API key
    const { data: apiKey } = await supabase
      .from('api_keys')
      .select('id')
      .eq('org_id', orgId)
      .eq('provider', model.provider)
      .eq('is_active', true)
      .single();

    return !!apiKey;
  }

  /**
   * Get feature name display label
   */
  static getFeatureLabel(feature: FeatureType): string {
    const labels: Record<FeatureType, string> = {
      query_generation: 'Query Generation',
      narrative_extraction: 'Narrative Extraction',
      brand_analysis: 'Brand Analysis',
      query_recommendations: 'Query Recommendations',
      nl_query_parsing: 'Natural Language Parsing',
      prompt_quality: 'Prompt Quality Assessment',
    };

    return labels[feature];
  }

  /**
   * Get feature description
   */
  static getFeatureDescription(feature: FeatureType): string {
    const descriptions: Record<FeatureType, string> = {
      query_generation:
        'Generate search queries from URLs and content analysis',
      narrative_extraction:
        'Extract narratives and themes from search results',
      brand_analysis: 'Analyze brand mentions and sentiment in content',
      query_recommendations:
        'Generate AI-powered query suggestions based on context',
      nl_query_parsing:
        'Parse natural language queries into structured filters',
      prompt_quality:
        'Assess and improve prompt quality for better results',
    };

    return descriptions[feature];
  }
}
