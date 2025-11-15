/**
 * Server Actions for Query Generation Templates
 * Save and load query generation configurations
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export interface QueryGenerationTemplate {
  id: string;
  name: string;
  description?: string;
  config: {
    industry?: string;
    customIndustry?: string;
    focus?: string;
    personas?: string[];
    journeyStages?: Array<'awareness' | 'consideration' | 'decision'>;
    count?: number;
    crawlEnabled?: boolean;
    crawlDepth?: 0 | 1 | 2;
    crawlMaxPages?: number;
  };
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveTemplateRequest {
  name: string;
  description?: string;
  config: QueryGenerationTemplate['config'];
}

export interface SaveTemplateResponse {
  success: boolean;
  data?: {
    templateId: string;
    name: string;
  };
  error?: string;
}

export interface LoadTemplatesResponse {
  success: boolean;
  data?: {
    templates: QueryGenerationTemplate[];
  };
  error?: string;
}

/**
 * Save a query generation template
 */
export async function saveQueryGenerationTemplate(
  request: SaveTemplateRequest
): Promise<SaveTemplateResponse> {
  try {
    const supabase = await createClient();
    const orgContext = await getUserOrgContext();

    // Store in localStorage-like structure (using JSON column in user settings)
    // For now, we'll use a simple approach with organization metadata
    // In production, you might want a dedicated templates table

    const { data, error } = await supabase
      .from('organizations')
      .select('settings')
      .eq('id', orgContext.orgId)
      .single();

    if (error) throw error;

    const settings = (data?.settings as any) || {};
    const templates = settings.queryGenerationTemplates || [];

    const newTemplate = {
      id: `template-${Date.now()}`,
      name: request.name,
      description: request.description,
      config: request.config,
      organizationId: orgContext.orgId,
      createdBy: orgContext.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    templates.push(newTemplate);

    const { error: updateError } = await supabase
      .from('organizations')
      .update({
        settings: {
          ...settings,
          queryGenerationTemplates: templates,
        },
      })
      .eq('id', orgContext.orgId);

    if (updateError) throw updateError;

    return {
      success: true,
      data: {
        templateId: newTemplate.id,
        name: newTemplate.name,
      },
    };
  } catch (err) {
    console.error('[Save Template Error]', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save template',
    };
  }
}

/**
 * Load all query generation templates for the organization
 */
export async function loadQueryGenerationTemplates(): Promise<LoadTemplatesResponse> {
  try {
    const supabase = await createClient();
    const orgContext = await getUserOrgContext();

    const { data, error } = await supabase
      .from('organizations')
      .select('settings')
      .eq('id', orgContext.orgId)
      .single();

    if (error) throw error;

    const settings = (data?.settings as any) || {};
    const templates = settings.queryGenerationTemplates || [];

    return {
      success: true,
      data: {
        templates,
      },
    };
  } catch (err) {
    console.error('[Load Templates Error]', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to load templates',
    };
  }
}

/**
 * Delete a query generation template
 */
export async function deleteQueryGenerationTemplate(
  templateId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();
    const orgContext = await getUserOrgContext();

    const { data, error } = await supabase
      .from('organizations')
      .select('settings')
      .eq('id', orgContext.orgId)
      .single();

    if (error) throw error;

    const settings = (data?.settings as any) || {};
    const templates = settings.queryGenerationTemplates || [];

    const filteredTemplates = templates.filter((t: any) => t.id !== templateId);

    const { error: updateError } = await supabase
      .from('organizations')
      .update({
        settings: {
          ...settings,
          queryGenerationTemplates: filteredTemplates,
        },
      })
      .eq('id', orgContext.orgId);

    if (updateError) throw updateError;

    return { success: true };
  } catch (err) {
    console.error('[Delete Template Error]', err);
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete template',
    };
  }
}
