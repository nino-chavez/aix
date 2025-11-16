/**
 * Server Actions for Prompt Template Management
 */

'use server';

import { getPromptTemplateService, type PromptTemplateInput } from '@/lib/services/prompt-template-service';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';
import { createClient } from '@/lib/supabase/server';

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
  brandId?: string;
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
  limit = 20,
  brandId?: string
) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.searchTemplates(orgId, searchTerm, category, limit, brandId);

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

/**
 * Count query sets using a prompt template
 */
export async function countQuerySetsUsingTemplate(templateId: string) {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    // Count query sets where metadata.prompt_template_id matches
    const { data, error } = await supabase
      .from('query_sets')
      .select('id', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .contains('metadata', { prompt_template_id: templateId });

    if (error) {
      throw error;
    }

    return {
      success: true,
      data: { count: data?.length || 0 },
    };
  } catch (error) {
    console.error('Error counting query sets using template:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to count query sets',
      data: { count: 0 },
    };
  }
}

/**
 * Export prompt templates as CSV
 */
export async function exportPromptTemplatesCSV(options?: {
  category?: string;
  latestOnly?: boolean;
}) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.listTemplates(orgId, {
      ...options,
      limit: undefined, // Export all
    });

    // Build CSV content
    const headers = [
      'Name',
      'Description',
      'Category',
      'Tags',
      'Template',
      'Variables',
      'Version',
      'Usage Count',
      'Last Used',
      'Shared',
      'Created',
    ].join(',');

    const rows = templates.map((t) => {
      const escapeCSV = (value: any) => {
        if (value === null || value === undefined) return '';
        const str = String(value);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      return [
        escapeCSV(t.name),
        escapeCSV(t.description || ''),
        escapeCSV(t.category || ''),
        escapeCSV(t.tags.join('; ')),
        escapeCSV(t.template),
        escapeCSV(Array.isArray(t.variables) ? t.variables.join('; ') : ''),
        escapeCSV(t.version),
        escapeCSV(t.usage_count),
        escapeCSV(t.last_used_at || ''),
        escapeCSV(t.is_shared ? 'Yes' : 'No'),
        escapeCSV(new Date(t.created_at).toLocaleDateString()),
      ].join(',');
    });

    const csv = [headers, ...rows].join('\n');

    return {
      success: true,
      data: {
        content: csv,
        filename: `prompt-templates-${new Date().toISOString().split('T')[0]}.csv`,
        contentType: 'text/csv',
      },
    };
  } catch (error) {
    console.error('Error exporting templates as CSV:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export templates',
    };
  }
}

/**
 * Export prompt templates as JSON
 */
export async function exportPromptTemplatesJSON(options?: {
  category?: string;
  latestOnly?: boolean;
}) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.listTemplates(orgId, {
      ...options,
      limit: undefined, // Export all
    });

    // Build JSON with metadata
    const exportData = {
      exportDate: new Date().toISOString(),
      organizationId: orgId,
      totalTemplates: templates.length,
      filters: options || {},
      templates: templates.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        category: t.category,
        tags: t.tags,
        template: t.template,
        variables: Array.isArray(t.variables) ? t.variables : [],
        version: t.version,
        parentId: t.parent_id,
        isLatest: t.is_latest,
        usageCount: t.usage_count,
        lastUsedAt: t.last_used_at,
        isShared: t.is_shared,
        sharedWithTeam: t.shared_with_team,
        createdAt: t.created_at,
      })),
    };

    return {
      success: true,
      data: {
        content: JSON.stringify(exportData, null, 2),
        filename: `prompt-templates-${new Date().toISOString().split('T')[0]}.json`,
        contentType: 'application/json',
      },
    };
  } catch (error) {
    console.error('Error exporting templates as JSON:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export templates',
    };
  }
}

/**
 * Export prompt templates as Markdown
 */
export async function exportPromptTemplatesMarkdown(options?: {
  category?: string;
  latestOnly?: boolean;
}) {
  try {
    const { orgId } = await getUserOrgContext();
    const service = getPromptTemplateService();

    const templates = await service.listTemplates(orgId, {
      ...options,
      limit: undefined, // Export all
    });

    // Group by category
    const byCategory = templates.reduce((acc, t) => {
      const cat = t.category || 'Uncategorized';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(t);
      return acc;
    }, {} as Record<string, typeof templates>);

    // Build Markdown document
    let markdown = `# Prompt Template Library\n\n`;
    markdown += `**Exported:** ${new Date().toLocaleDateString()}\n`;
    markdown += `**Total Templates:** ${templates.length}\n\n`;
    markdown += `---\n\n`;

    // Table of Contents
    markdown += `## Table of Contents\n\n`;
    Object.keys(byCategory)
      .sort()
      .forEach((cat) => {
        markdown += `- [${cat}](#${cat.toLowerCase().replace(/\s+/g, '-')})\n`;
      });
    markdown += `\n---\n\n`;

    // Template Details by Category
    Object.keys(byCategory)
      .sort()
      .forEach((cat) => {
        markdown += `## ${cat}\n\n`;

        byCategory[cat].forEach((t) => {
          markdown += `### ${t.name}\n\n`;

          if (t.description) {
            markdown += `${t.description}\n\n`;
          }

          markdown += `**Metadata:**\n`;
          markdown += `- Version: ${t.version}${t.is_latest ? ' (latest)' : ''}\n`;
          markdown += `- Usage Count: ${t.usage_count}\n`;
          if (t.last_used_at) {
            markdown += `- Last Used: ${new Date(t.last_used_at).toLocaleDateString()}\n`;
          }
          if (t.tags.length > 0) {
            markdown += `- Tags: ${t.tags.join(', ')}\n`;
          }
          markdown += `- Shared: ${t.is_shared ? 'Yes' : 'No'}\n`;
          markdown += `\n`;

          if (Array.isArray(t.variables) && t.variables.length > 0) {
            markdown += `**Variables:**\n`;
            t.variables.forEach((v) => {
              markdown += `- \`{${v}}\`\n`;
            });
            markdown += `\n`;
          }

          markdown += `**Template:**\n\n`;
          markdown += '```\n';
          markdown += t.template;
          markdown += '\n```\n\n';

          markdown += `---\n\n`;
        });
      });

    return {
      success: true,
      data: {
        content: markdown,
        filename: `prompt-templates-${new Date().toISOString().split('T')[0]}.md`,
        contentType: 'text/markdown',
      },
    };
  } catch (error) {
    console.error('Error exporting templates as Markdown:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export templates',
    };
  }
}
