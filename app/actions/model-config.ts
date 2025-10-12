'use server';

/**
 * Server Actions for Model Configuration Management
 *
 * Provides API for managing LLM model configurations per organization
 */

import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { ModelConfigurationService, type FeatureType } from '@/lib/services/model-configuration-service';

export type { FeatureType };

export interface ModelConfigResult {
  success: boolean;
  error?: string;
  data?: unknown;
}

/**
 * Get organization's model configuration
 */
export async function getModelConfiguration(): Promise<ModelConfigResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const config = await ModelConfigurationService.getConfiguration(orgId);

    return {
      success: true,
      data: config,
    };
  } catch (error) {
    console.error('Get model configuration error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch model configuration',
    };
  }
}

/**
 * Get available models for organization
 * Shows which models they have API keys for
 */
export async function getAvailableModels(): Promise<ModelConfigResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const models = await ModelConfigurationService.getAvailableModels(orgId);

    return {
      success: true,
      data: models,
    };
  } catch (error) {
    console.error('Get available models error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch available models',
    };
  }
}

/**
 * Get recommended models (that org has API keys for)
 */
export async function getRecommendedModels(): Promise<ModelConfigResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const models = await ModelConfigurationService.getRecommendedModels(orgId);

    return {
      success: true,
      data: models,
    };
  } catch (error) {
    console.error('Get recommended models error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch recommended models',
    };
  }
}

/**
 * Update model for a specific feature
 */
export async function updateFeatureModel(
  feature: FeatureType | 'default',
  modelId: string
): Promise<ModelConfigResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const success = await ModelConfigurationService.updateFeatureModel(
      orgId,
      feature,
      modelId
    );

    return {
      success,
      data: { updated: success },
    };
  } catch (error) {
    console.error('Update feature model error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update model configuration',
    };
  }
}

/**
 * Reset feature to use default model
 */
export async function resetFeatureToDefault(feature: FeatureType): Promise<ModelConfigResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const success = await ModelConfigurationService.resetFeatureToDefault(orgId, feature);

    return {
      success,
      data: { reset: success },
    };
  } catch (error) {
    console.error('Reset feature model error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to reset model configuration',
    };
  }
}

/**
 * Get model cost information
 */
export async function getModelCost(modelId: string): Promise<ModelConfigResult> {
  try {
    const cost = await ModelConfigurationService.getModelCost(modelId);

    if (!cost) {
      return {
        success: false,
        error: 'Model not found or pricing unavailable',
      };
    }

    return {
      success: true,
      data: cost,
    };
  } catch (error) {
    console.error('Get model cost error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch model cost',
    };
  }
}

/**
 * Check if org has API key for a model
 */
export async function hasApiKeyForModel(modelId: string): Promise<ModelConfigResult> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const hasKey = await ModelConfigurationService.hasApiKeyForModel(orgId, modelId);

    return {
      success: true,
      data: { hasKey },
    };
  } catch (error) {
    console.error('Check API key error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to check API key',
    };
  }
}
