/**
 * Template service for query templates
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export interface QueryTemplateVariable {
  name: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  required?: boolean;
  defaultValue?: string;
}

export interface QueryTemplate {
  id: string;
  organizationId: string;
  createdBy: string;
  name: string;
  description: string | null;
  templateText: string;
  variables: QueryTemplateVariable[];
  category: string;
  tags: string[];
  usageCount: number;
  lastUsedAt: string | null;
  isPublic: boolean;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Get query templates for the current organization
 */
export async function getQueryTemplates(options?: {
  category?: string;
  includePublic?: boolean;
}): Promise<QueryTemplate[]> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    let query = supabase
      .from('query_templates')
      .select('*')
      .or(`organization_id.eq.${orgId},is_public.eq.true`)
      .order('usage_count', { ascending: false });

    if (options?.category) {
      query = query.eq('category', options.category);
    }

    const { data, error } = await query;

    if (error) throw error;

    return (data || []).map(transformTemplate);
  } catch (error) {
    console.error('Error getting query templates:', error);
    return [];
  }
}

/**
 * Create a query template
 */
export async function createQueryTemplate(
  template: Omit<
    QueryTemplate,
    'id' | 'usageCount' | 'lastUsedAt' | 'createdAt' | 'updatedAt' | 'organizationId' | 'createdBy'
  >
): Promise<QueryTemplate | null> {
  try {
    const { userId, orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_templates')
      .insert({
        organization_id: orgId,
        created_by: userId,
        name: template.name,
        description: template.description,
        template_text: template.templateText,
        variables: template.variables,
        category: template.category,
        tags: template.tags,
        is_public: template.isPublic,
      })
      .select()
      .single();

    if (error) throw error;

    return transformTemplate(data);
  } catch (error) {
    console.error('Error creating query template:', error);
    return null;
  }
}

/**
 * Increment template usage count
 */
export async function incrementTemplateUsage(templateId: string): Promise<void> {
  try {
    const supabase = await createClient();

    await supabase.rpc('increment_template_usage', {
      template_id: templateId,
    });
  } catch (error) {
    console.error('Error incrementing template usage:', error);
  }
}

function transformTemplate(data: any): QueryTemplate {
  return {
    id: data.id,
    organizationId: data.organization_id,
    createdBy: data.created_by,
    name: data.name,
    description: data.description,
    templateText: data.template_text,
    variables: data.variables || [],
    category: data.category,
    tags: data.tags || [],
    usageCount: data.usage_count,
    lastUsedAt: data.last_used_at,
    isPublic: data.is_public,
    isSystem: data.is_system,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

