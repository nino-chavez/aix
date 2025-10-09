/**
 * Server Actions for Prompt Template Management
 */

'use server';

import { getPromptTemplateService, type PromptTemplateInput } from '@/lib/services/prompt-template-service';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';

/**
 * Create a new prompt template
 */
export async function createPromptTemplate(input: PromptTemplateInput) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const template = await service.createTemplate(input, orgId, user.id);

    return { success: true, data: template };
  } catch (error) {
    console.error('Error creating prompt template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create template',
    };
  }
}

/**
 * Get a prompt template by ID
 */
export async function getPromptTemplate(templateId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const template = await service.getTemplate(templateId, orgId);

    if (!template) {
      return { success: false, error: 'Template not found' };
    }

    return { success: true, data: template };
  } catch (error) {
    console.error('Error fetching prompt template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch template',
    };
  }
}

/**
 * List prompt templates
 */
export async function listPromptTemplates(options?: {
  category?: string;
  latestOnly?: boolean;
  limit?: number;
  offset?: number;
}) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.listTemplates(orgId, options);

    return { success: true, data: templates };
  } catch (error) {
    console.error('Error listing prompt templates:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list templates',
    };
  }
}

/**
 * Update a prompt template
 */
export async function updatePromptTemplate(
  templateId: string,
  updates: Partial<PromptTemplateInput>
) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const template = await service.updateTemplate(templateId, updates, orgId, user.id);

    return { success: true, data: template };
  } catch (error) {
    console.error('Error updating prompt template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update template',
    };
  }
}

/**
 * Delete a prompt template
 */
export async function deletePromptTemplate(templateId: string) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    await service.deleteTemplate(templateId, orgId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error deleting prompt template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete template',
    };
  }
}

/**
 * Create a new version of a template
 */
export async function createTemplateVersion(
  parentId: string,
  updates: PromptTemplateInput
) {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const template = await service.createVersion(parentId, updates, orgId, user.id);

    return { success: true, data: template };
  } catch (error) {
    console.error('Error creating template version:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create version',
    };
  }
}

/**
 * Get version history for a template
 */
export async function getTemplateVersionHistory(templateId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const versions = await service.getVersionHistory(templateId, orgId);

    return { success: true, data: versions };
  } catch (error) {
    console.error('Error fetching version history:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch versions',
    };
  }
}

/**
 * Instantiate a template with variables
 */
export async function instantiateTemplate(
  templateId: string,
  variables: Record<string, string>
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const instantiated = await service.instantiateTemplate(templateId, variables, orgId);

    return { success: true, data: instantiated };
  } catch (error) {
    console.error('Error instantiating template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to instantiate template',
    };
  }
}

/**
 * Search templates
 */
export async function searchPromptTemplates(
  searchTerm?: string,
  category?: string,
  limit = 20
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.searchTemplates(orgId, searchTerm, category, limit);

    return { success: true, data: templates };
  } catch (error) {
    console.error('Error searching templates:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to search templates',
    };
  }
}

/**
 * Get popular templates
 */
export async function getPopularTemplates(limit = 10) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.getPopularTemplates(orgId, limit);

    return { success: true, data: templates };
  } catch (error) {
    console.error('Error fetching popular templates:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch popular templates',
    };
  }
}

/**
 * Add template to favorites
 */
export async function addTemplateToFavorites(templateId: string) {
  try {
    const user = await requireAuth();
    const service = getPromptTemplateService();

    await service.addToFavorites(templateId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error adding to favorites:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add to favorites',
    };
  }
}

/**
 * Remove template from favorites
 */
export async function removeTemplateFromFavorites(templateId: string) {
  try {
    const user = await requireAuth();
    const service = getPromptTemplateService();

    await service.removeFromFavorites(templateId, user.id);

    return { success: true };
  } catch (error) {
    console.error('Error removing from favorites:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to remove from favorites',
    };
  }
}

/**
 * Get user's favorite templates
 */
export async function getFavoriteTemplates() {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.getFavorites(user.id, orgId);

    return { success: true, data: templates };
  } catch (error) {
    console.error('Error fetching favorites:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch favorites',
    };
  }
}

/**
 * Validate a template
 */
export async function validatePromptTemplate(template: string) {
  try {
    const service = getPromptTemplateService();
    const validation = service.validateTemplate(template);

    return { success: true, data: validation };
  } catch (error) {
    console.error('Error validating template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to validate template',
    };
  }
}
