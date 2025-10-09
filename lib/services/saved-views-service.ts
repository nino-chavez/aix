/**
 * SavedViewsService
 *
 * Manages user-defined dashboard view configurations including:
 * - CRUD operations for saved views
 * - Filter management
 * - View sharing and collaboration
 * - Access tracking and analytics
 * - Default view management
 *
 * Part of Phase 22 Sprint 2: Saved Views & Filters
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/database.types';

// ============================================================================
// TYPES
// ============================================================================

export type ViewType =
  | 'queries'
  | 'citations'
  | 'analytics'
  | 'brands'
  | 'prompts'
  | 'tests'
  | 'experiments'
  | 'recommendations'
  | 'costs'
  | 'team';

export type ViewVisibility = 'private' | 'team' | 'org';

export type FilterOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'nin'
  | 'contains'
  | 'between'
  | 'exists'
  | 'regex';

export interface ViewConfig {
  filters?: FilterDefinition[];
  columns?: string[];
  sorting?: {
    field: string;
    order: 'asc' | 'desc';
  };
  grouping?: string;
  dateRange?: {
    start?: string;
    end?: string;
    preset?: string; // 'last_7_days', 'last_30_days', 'this_month', etc.
  };
  pagination?: {
    page: number;
    pageSize: number;
  };
  search?: string;
  customSettings?: Record<string, unknown>;
}

export interface FilterDefinition {
  field_name: string;
  operator: FilterOperator;
  value: unknown;
  filter_order?: number;
  is_active?: boolean;
}

export interface SavedView {
  id: string;
  organization_id: string;
  created_by: string;
  view_name: string;
  description?: string;
  view_type: ViewType;
  config: ViewConfig;
  visibility: ViewVisibility;
  shared_with: string[];
  is_default: boolean;
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
  last_accessed_at?: string;
  access_count: number;
}

export interface ViewShare {
  id: string;
  view_id: string;
  shared_with_user_id: string;
  shared_by_user_id: string;
  can_edit: boolean;
  can_reshare: boolean;
  shared_at: string;
  last_accessed_at?: string;
}

export interface PopularView {
  view_id: string;
  view_name: string;
  view_type: ViewType;
  access_count: number;
  created_by: string;
  creator_name: string;
}

export interface ViewFilter {
  id: string;
  view_id: string;
  field_name: string;
  operator: FilterOperator;
  value: unknown;
  filter_order: number;
  is_active: boolean;
  created_at: string;
}

// ============================================================================
// SERVICE
// ============================================================================

export class SavedViewsService {
  private client: SupabaseClient<Database> | null = null;
  private initPromise: Promise<void> | null = null;

  /**
   * Initialize the service with Supabase client
   */
  private async initialize(): Promise<void> {
    if (this.client) return;

    if (!this.initPromise) {
      this.initPromise = (async () => {
        const { createServerClient } = await import('@/lib/supabase/server');
        this.client = await createServerClient();
      })();
    }

    await this.initPromise;
  }

  /**
   * Ensure client is initialized
   */
  private async getClient(): Promise<SupabaseClient<Database>> {
    await this.initialize();
    if (!this.client) {
      throw new Error('Supabase client not initialized');
    }
    return this.client;
  }

  // ==========================================================================
  // CRUD OPERATIONS
  // ==========================================================================

  /**
   * Create a new saved view
   */
  async createView(data: {
    organization_id: string;
    created_by: string;
    view_name: string;
    description?: string;
    view_type: ViewType;
    config: ViewConfig;
    visibility?: ViewVisibility;
    is_default?: boolean;
    is_pinned?: boolean;
  }): Promise<SavedView> {
    const client = await this.getClient();

    const { data: view, error } = await client
      .from('saved_views')
      .insert({
        organization_id: data.organization_id,
        created_by: data.created_by,
        view_name: data.view_name,
        description: data.description,
        view_type: data.view_type,
        config: data.config as any,
        visibility: data.visibility || 'private',
        is_default: data.is_default || false,
        is_pinned: data.is_pinned || false,
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create view: ${error.message}`);
    }

    return view as SavedView;
  }

  /**
   * Get a view by ID
   */
  async getView(viewId: string): Promise<SavedView | null> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('saved_views')
      .select('*')
      .eq('id', viewId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get view: ${error.message}`);
    }

    return data as SavedView;
  }

  /**
   * Get all views for a user
   */
  async getUserViews(params: {
    userId: string;
    organizationId: string;
    viewType?: ViewType;
    includeShared?: boolean;
  }): Promise<SavedView[]> {
    const client = await this.getClient();

    let query = client
      .from('saved_views')
      .select('*')
      .eq('organization_id', params.organizationId);

    if (params.viewType) {
      query = query.eq('view_type', params.viewType);
    }

    // Get own views and optionally shared/org views
    if (params.includeShared) {
      query = query.or(
        `created_by.eq.${params.userId},visibility.eq.org,id.in.(${await this.getSharedViewIds(params.userId)})`
      );
    } else {
      query = query.eq('created_by', params.userId);
    }

    query = query.order('is_pinned', { ascending: false });
    query = query.order('is_default', { ascending: false });
    query = query.order('created_at', { ascending: false });

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to get views: ${error.message}`);
    }

    return (data || []) as SavedView[];
  }

  /**
   * Get shared view IDs for a user
   */
  private async getSharedViewIds(userId: string): Promise<string> {
    const client = await this.getClient();

    const { data } = await client
      .from('view_shares')
      .select('view_id')
      .eq('shared_with_user_id', userId);

    return (data || []).map((s) => s.view_id).join(',') || 'none';
  }

  /**
   * Update a view
   */
  async updateView(
    viewId: string,
    updates: Partial<{
      view_name: string;
      description: string;
      config: ViewConfig;
      visibility: ViewVisibility;
      is_default: boolean;
      is_pinned: boolean;
    }>
  ): Promise<SavedView> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('saved_views')
      .update(updates as any)
      .eq('id', viewId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update view: ${error.message}`);
    }

    return data as SavedView;
  }

  /**
   * Delete a view
   */
  async deleteView(viewId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.from('saved_views').delete().eq('id', viewId);

    if (error) {
      throw new Error(`Failed to delete view: ${error.message}`);
    }
  }

  // ==========================================================================
  // FILTER MANAGEMENT
  // ==========================================================================

  /**
   * Add filters to a view
   */
  async addFilters(
    viewId: string,
    filters: FilterDefinition[]
  ): Promise<ViewFilter[]> {
    const client = await this.getClient();

    const filtersToInsert = filters.map((f, index) => ({
      view_id: viewId,
      field_name: f.field_name,
      operator: f.operator,
      value: f.value as any,
      filter_order: f.filter_order ?? index,
      is_active: f.is_active ?? true,
    }));

    const { data, error } = await client
      .from('view_filters')
      .insert(filtersToInsert)
      .select();

    if (error) {
      throw new Error(`Failed to add filters: ${error.message}`);
    }

    return (data || []) as ViewFilter[];
  }

  /**
   * Get filters for a view
   */
  async getViewFilters(viewId: string): Promise<ViewFilter[]> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('view_filters')
      .select('*')
      .eq('view_id', viewId)
      .order('filter_order');

    if (error) {
      throw new Error(`Failed to get filters: ${error.message}`);
    }

    return (data || []) as ViewFilter[];
  }

  /**
   * Update a filter
   */
  async updateFilter(
    filterId: string,
    updates: Partial<FilterDefinition>
  ): Promise<ViewFilter> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('view_filters')
      .update(updates as any)
      .eq('id', filterId)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to update filter: ${error.message}`);
    }

    return data as ViewFilter;
  }

  /**
   * Delete a filter
   */
  async deleteFilter(filterId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.from('view_filters').delete().eq('id', filterId);

    if (error) {
      throw new Error(`Failed to delete filter: ${error.message}`);
    }
  }

  /**
   * Delete all filters for a view
   */
  async deleteViewFilters(viewId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.from('view_filters').delete().eq('view_id', viewId);

    if (error) {
      throw new Error(`Failed to delete view filters: ${error.message}`);
    }
  }

  // ==========================================================================
  // SHARING
  // ==========================================================================

  /**
   * Share a view with users
   */
  async shareView(params: {
    viewId: string;
    sharedByUserId: string;
    sharedWithUserIds: string[];
    canEdit?: boolean;
    canReshare?: boolean;
  }): Promise<ViewShare[]> {
    const client = await this.getClient();

    const sharesToInsert = params.sharedWithUserIds.map((userId) => ({
      view_id: params.viewId,
      shared_with_user_id: userId,
      shared_by_user_id: params.sharedByUserId,
      can_edit: params.canEdit || false,
      can_reshare: params.canReshare || false,
    }));

    const { data, error } = await client
      .from('view_shares')
      .upsert(sharesToInsert, {
        onConflict: 'view_id,shared_with_user_id',
      })
      .select();

    if (error) {
      throw new Error(`Failed to share view: ${error.message}`);
    }

    return (data || []) as ViewShare[];
  }

  /**
   * Unshare a view with a user
   */
  async unshareView(viewId: string, userId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client
      .from('view_shares')
      .delete()
      .eq('view_id', viewId)
      .eq('shared_with_user_id', userId);

    if (error) {
      throw new Error(`Failed to unshare view: ${error.message}`);
    }
  }

  /**
   * Get shares for a view
   */
  async getViewShares(viewId: string): Promise<ViewShare[]> {
    const client = await this.getClient();

    const { data, error } = await client
      .from('view_shares')
      .select('*')
      .eq('view_id', viewId)
      .order('shared_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get view shares: ${error.message}`);
    }

    return (data || []) as ViewShare[];
  }

  // ==========================================================================
  // ACCESS TRACKING
  // ==========================================================================

  /**
   * Track view access
   */
  async trackViewAccess(viewId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client.rpc('update_view_access', {
      p_view_id: viewId,
    });

    if (error) {
      throw new Error(`Failed to track access: ${error.message}`);
    }
  }

  // ==========================================================================
  // ANALYTICS & HELPERS
  // ==========================================================================

  /**
   * Get popular views for an organization
   */
  async getPopularViews(params: {
    organizationId: string;
    viewType?: ViewType;
    limit?: number;
  }): Promise<PopularView[]> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_popular_views', {
      p_org_id: params.organizationId,
      p_view_type: params.viewType || null,
      p_limit: params.limit || 10,
    });

    if (error) {
      throw new Error(`Failed to get popular views: ${error.message}`);
    }

    return (data || []) as PopularView[];
  }

  /**
   * Get user's default view for a type
   */
  async getDefaultView(
    userId: string,
    viewType: ViewType
  ): Promise<SavedView | null> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_default_view', {
      p_user_id: userId,
      p_view_type: viewType,
    });

    if (error) {
      throw new Error(`Failed to get default view: ${error.message}`);
    }

    if (!data || data.length === 0) return null;

    const defaultView = data[0];

    return {
      id: defaultView.view_id,
      view_name: defaultView.view_name,
      config: defaultView.config,
      // Fill in other required fields with defaults
      organization_id: '',
      created_by: userId,
      view_type: viewType,
      description: undefined,
      visibility: 'private',
      shared_with: [],
      is_default: true,
      is_pinned: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      access_count: 0,
    };
  }

  /**
   * Clone a view
   */
  async cloneView(params: {
    sourceViewId: string;
    newOwnerId: string;
    newName: string;
  }): Promise<string> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('clone_view', {
      p_source_view_id: params.sourceViewId,
      p_new_owner_id: params.newOwnerId,
      p_new_name: params.newName,
    });

    if (error) {
      throw new Error(`Failed to clone view: ${error.message}`);
    }

    return data as string;
  }

  /**
   * Get shared views count for a user
   */
  async getSharedViewsCount(userId: string): Promise<number> {
    const client = await this.getClient();

    const { data, error } = await client.rpc('get_shared_views_count', {
      p_user_id: userId,
    });

    if (error) {
      throw new Error(`Failed to get shared views count: ${error.message}`);
    }

    return (data as number) || 0;
  }

  /**
   * Set view as default
   */
  async setDefaultView(viewId: string): Promise<void> {
    const client = await this.getClient();

    const { error } = await client
      .from('saved_views')
      .update({ is_default: true })
      .eq('id', viewId);

    if (error) {
      throw new Error(`Failed to set default view: ${error.message}`);
    }
  }

  /**
   * Toggle view pinned status
   */
  async togglePinned(viewId: string, isPinned: boolean): Promise<void> {
    const client = await this.getClient();

    const { error } = await client
      .from('saved_views')
      .update({ is_pinned: isPinned })
      .eq('id', viewId);

    if (error) {
      throw new Error(`Failed to toggle pin: ${error.message}`);
    }
  }
}

// Singleton instance
let serviceInstance: SavedViewsService | null = null;

/**
 * Get SavedViewsService singleton instance
 */
export function getSavedViewsService(): SavedViewsService {
  if (!serviceInstance) {
    serviceInstance = new SavedViewsService();
  }
  return serviceInstance;
}
