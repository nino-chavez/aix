/**
 * Prompt Template Service
 *
 * Manages prompt templates with versioning, variables, and sharing.
 * Enables systematic prompt engineering and optimization.
 */

import { createClient } from '@/lib/supabase/server';

// =====================================================
// Types
// =====================================================

export interface PromptTemplate {
  id: string;
  org_id: string;
  brand_id?: string;
  name: string;
  description?: string;
  category?: string;
  tags: string[];
  template: string;
  variables: string[];
  version: number;
  parent_id?: string;
  is_latest: boolean;
  usage_count: number;
  last_used_at?: string;
  is_shared: boolean;
  shared_with_team: boolean;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface PromptTemplateInput {
  name: string;
  description?: string;
  category?: string;
  tags?: string[];
  template: string;
  variables?: string[];
  is_shared?: boolean;
  shared_with_team?: boolean;
  brand_id?: string;
}

export interface TemplateInstantiationParams {
  template_id: string;
  variables: Record<string, string>;
}

export interface TemplateVersion {
  id: string;
  name: string;
  description?: string;
  template: string;
  version: number;
  is_latest: boolean;
  created_by?: string;
  created_at: string;
}

// =====================================================
// Prompt Template Service
// =====================================================

export class PromptTemplateService {
  private supabase: Awaited<ReturnType<typeof createClient>>;

  constructor() {
    // Lazy initialization for async createClient()
    this.supabase = null as any;
  }

  private async getSupabase() {
    if (!this.supabase) {
      this.supabase = await createClient();
    }
    return this.supabase;
  }

  /**
   * Extract variables from a template string
   * Variables are denoted by {variable_name}
   */
  private extractVariables(template: string): string[] {
    const regex = /\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g;
    const variables = new Set<string>();
    let match;

    while ((match = regex.exec(template)) !== null) {
      variables.add(match[1]);
    }

    return Array.from(variables);
  }

  /**
   * Create a new prompt template
   */
  async createTemplate(
    input: PromptTemplateInput,
    orgId: string,
    userId: string
  ): Promise<PromptTemplate> {
    const supabase = await this.getSupabase();

    // Extract variables from template if not provided
    const variables = input.variables || this.extractVariables(input.template);

    const { data, error } = await supabase
      .from('prompt_templates')
      .insert({
        org_id: orgId,
        brand_id: input.brand_id || null,
        name: input.name,
        description: input.description,
        category: input.category,
        tags: input.tags || [],
        template: input.template,
        variables: JSON.stringify(variables),
        is_shared: input.is_shared || false,
        shared_with_team: input.shared_with_team || false,
        created_by: userId,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating template:', error);
      throw error;
    }

    return data as PromptTemplate;
  }

  /**
   * Get a template by ID
   */
  async getTemplate(templateId: string, orgId: string): Promise<PromptTemplate | null> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('prompt_templates')
      .select('*')
      .eq('id', templateId)
      .eq('org_id', orgId)
      .single();

    if (error) {
      console.error('Error fetching template:', error);
      return null;
    }

    return data as PromptTemplate;
  }

  /**
   * List templates for an organization
   */
  async listTemplates(
    orgId: string,
    options?: {
      category?: string;
      brandId?: string;
      latestOnly?: boolean;
      limit?: number;
      offset?: number;
    }
  ): Promise<PromptTemplate[]> {
    const supabase = await this.getSupabase();
    let query = supabase
      .from('prompt_templates')
      .select('*')
      .eq('org_id', orgId);

    if (options?.category) {
      query = query.eq('category', options.category);
    }

    if (options?.brandId) {
      query = query.eq('brand_id', options.brandId);
    }

    if (options?.latestOnly !== false) {
      query = query.eq('is_latest', true);
    }

    query = query
      .order('usage_count', { ascending: false })
      .order('created_at', { ascending: false });

    if (options?.limit) {
      query = query.range(
        options.offset || 0,
        (options.offset || 0) + options.limit - 1
      );
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error listing templates:', error);
      throw error;
    }

    return (data || []) as PromptTemplate[];
  }

  /**
   * Update a template
   */
  async updateTemplate(
    templateId: string,
    updates: Partial<PromptTemplateInput>,
    orgId: string,
    userId: string
  ): Promise<PromptTemplate> {
    const supabase = await this.getSupabase();

    // If template text is updated, extract new variables
    const updateData: any = { ...updates };
    if (updates.template) {
      updateData.variables = JSON.stringify(
        updates.variables || this.extractVariables(updates.template)
      );
    }

    const { data, error } = await supabase
      .from('prompt_templates')
      .update(updateData)
      .eq('id', templateId)
      .eq('org_id', orgId)
      .eq('created_by', userId)
      .select()
      .single();

    if (error) {
      console.error('Error updating template:', error);
      throw error;
    }

    return data as PromptTemplate;
  }

  /**
   * Delete a template
   */
  async deleteTemplate(
    templateId: string,
    orgId: string,
    userId: string
  ): Promise<void> {
    const supabase = await this.getSupabase();
    const { error } = await supabase
      .from('prompt_templates')
      .delete()
      .eq('id', templateId)
      .eq('org_id', orgId)
      .eq('created_by', userId);

    if (error) {
      console.error('Error deleting template:', error);
      throw error;
    }
  }

  /**
   * Create a new version of a template
   */
  async createVersion(
    parentId: string,
    updates: PromptTemplateInput,
    orgId: string,
    userId: string
  ): Promise<PromptTemplate> {
    const supabase = await this.getSupabase();

    const variables = updates.variables || this.extractVariables(updates.template);

    const { data, error } = await supabase.rpc('create_template_version', {
      p_parent_id: parentId,
      p_name: updates.name,
      p_description: updates.description || null,
      p_template: updates.template,
      p_variables: JSON.stringify(variables),
      p_category: updates.category || null,
      p_tags: updates.tags || [],
      p_created_by: userId,
      p_org_id: orgId,
    });

    if (error) {
      console.error('Error creating version:', error);
      throw error;
    }

    // Fetch the newly created version
    return await this.getTemplate(data as string, orgId) as PromptTemplate;
  }

  /**
   * Get version history for a template
   */
  async getVersionHistory(
    templateId: string,
    orgId: string
  ): Promise<TemplateVersion[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_template_versions', {
      p_template_id: templateId,
      p_org_id: orgId,
    });

    if (error) {
      console.error('Error fetching version history:', error);
      throw error;
    }

    return (data || []) as TemplateVersion[];
  }

  /**
   * Instantiate a template with variable values
   */
  async instantiateTemplate(
    templateId: string,
    variables: Record<string, string>,
    orgId: string
  ): Promise<string> {
    const template = await this.getTemplate(templateId, orgId);

    if (!template) {
      throw new Error('Template not found');
    }

    let instantiated = template.template;

    // Replace each variable
    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`\\{${key}\\}`, 'g');
      instantiated = instantiated.replace(regex, value);
    }

    // Increment usage count
    const supabase = await this.getSupabase();
    await supabase.rpc('increment_template_usage', {
      p_template_id: templateId,
    });

    return instantiated;
  }

  /**
   * Search templates
   */
  async searchTemplates(
    orgId: string,
    searchTerm?: string,
    category?: string,
    limit = 20,
    brandId?: string
  ): Promise<PromptTemplate[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('search_templates', {
      p_org_id: orgId,
      p_search_term: searchTerm || null,
      p_category: category || null,
      p_brand_id: brandId || null,
      p_limit: limit,
    });

    if (error) {
      console.error('Error searching templates:', error);
      throw error;
    }

    return (data || []) as PromptTemplate[];
  }

  /**
   * Get popular templates
   */
  async getPopularTemplates(orgId: string, limit = 10): Promise<PromptTemplate[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase.rpc('get_popular_templates', {
      p_org_id: orgId,
      p_limit: limit,
    });

    if (error) {
      console.error('Error fetching popular templates:', error);
      throw error;
    }

    return (data || []) as PromptTemplate[];
  }

  /**
   * Add template to favorites
   */
  async addToFavorites(
    templateId: string,
    userId: string
  ): Promise<void> {
    const supabase = await this.getSupabase();
    const { error } = await supabase
      .from('prompt_favorites')
      .insert({
        user_id: userId,
        template_id: templateId,
      });

    if (error && error.code !== '23505') { // Ignore duplicate key
      console.error('Error adding to favorites:', error);
      throw error;
    }
  }

  /**
   * Remove template from favorites
   */
  async removeFromFavorites(
    templateId: string,
    userId: string
  ): Promise<void> {
    const supabase = await this.getSupabase();
    const { error } = await supabase
      .from('prompt_favorites')
      .delete()
      .eq('user_id', userId)
      .eq('template_id', templateId);

    if (error) {
      console.error('Error removing from favorites:', error);
      throw error;
    }
  }

  /**
   * Get user's favorite templates
   */
  async getFavorites(userId: string, orgId: string): Promise<PromptTemplate[]> {
    const supabase = await this.getSupabase();
    const { data, error } = await supabase
      .from('prompt_favorites')
      .select('template_id, prompt_templates(*)')
      .eq('user_id', userId)
      .eq('prompt_templates.org_id', orgId);

    if (error) {
      console.error('Error fetching favorites:', error);
      throw error;
    }

    return (data || []).map((row: any) => row.prompt_templates) as PromptTemplate[];
  }

  /**
   * Validate template variables
   */
  validateTemplate(template: string): {
    valid: boolean;
    variables: string[];
    errors: string[];
  } {
    const errors: string[] = [];
    const variables = this.extractVariables(template);

    // Check for balanced braces
    const openBraces = (template.match(/\{/g) || []).length;
    const closeBraces = (template.match(/\}/g) || []).length;

    if (openBraces !== closeBraces) {
      errors.push('Unbalanced braces in template');
    }

    // Check for empty variable names
    if (/\{\s*\}/.test(template)) {
      errors.push('Empty variable name found');
    }

    // Check for invalid variable names
    const invalidVars = template.match(/\{[^a-zA-Z_][^}]*\}/g);
    if (invalidVars) {
      errors.push(`Invalid variable names: ${invalidVars.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      variables,
      errors,
    };
  }
}

// =====================================================
// Singleton Instance
// =====================================================

let promptTemplateService: PromptTemplateService | null = null;

export function getPromptTemplateService(): PromptTemplateService {
  if (!promptTemplateService) {
    promptTemplateService = new PromptTemplateService();
  }
  return promptTemplateService;
}
