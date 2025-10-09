/**
 * Saved Views Server Actions
 *
 * Server-side API for managing saved dashboard views including:
 * - CRUD operations
 * - Sharing and collaboration
 * - Access tracking
 * - Default view management
 *
 * Part of Phase 22 Sprint 2: Saved Views & Filters
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import {
  getSavedViewsService,
  type ViewConfig,
  type ViewType,
  type ViewVisibility,
  type FilterDefinition,
  type SavedView,
  type ViewShare,
  type PopularView,
} from '@/lib/services/saved-views-service';

// Re-export types for client use
export type {
  ViewConfig,
  ViewType,
  ViewVisibility,
  FilterDefinition,
  SavedView,
  ViewShare,
} from '@/lib/services/saved-views-service';

// ============================================================================
// RESULT TYPES
// ============================================================================

type Result<T> =
  | { success: true; data: T }
  | { success: false; error: string };

// ============================================================================
// CRUD OPERATIONS
// ============================================================================

/**
 * Create a new saved view
 */
export async function createSavedView(params: {
  organizationId: string;
  viewName: string;
  description?: string;
  viewType: ViewType;
  config: ViewConfig;
  visibility?: ViewVisibility;
  isDefault?: boolean;
  isPinned?: boolean;
}): Promise<Result<SavedView>> {
  try {
    const user = await requireAuth();
    const service = getSavedViewsService();

    const view = await service.createView({
      organization_id: params.organizationId,
      created_by: user.id,
      view_name: params.viewName,
      description: params.description,
      view_type: params.viewType,
      config: params.config,
      visibility: params.visibility,
      is_default: params.isDefault,
      is_pinned: params.isPinned,
    });

    return { success: true, data: view };
  } catch (error) {
    console.error('Error creating saved view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create view',
    };
  }
}

/**
 * Get a view by ID
 */
export async function getSavedView(
  viewId: string
): Promise<Result<SavedView | null>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    const view = await service.getView(viewId);
    return { success: true, data: view };
  } catch (error) {
    console.error('Error getting saved view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get view',
    };
  }
}

/**
 * Get all views for current user
 */
export async function getUserSavedViews(params: {
  organizationId: string;
  viewType?: ViewType;
  includeShared?: boolean;
}): Promise<Result<SavedView[]>> {
  try {
    const user = await requireAuth();
    const service = getSavedViewsService();

    const views = await service.getUserViews({
      userId: user.id,
      organizationId: params.organizationId,
      viewType: params.viewType,
      includeShared: params.includeShared,
    });

    return { success: true, data: views };
  } catch (error) {
    console.error('Error getting user views:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get views',
    };
  }
}

/**
 * Update a saved view
 */
export async function updateSavedView(
  viewId: string,
  updates: Partial<{
    viewName: string;
    description: string;
    config: ViewConfig;
    visibility: ViewVisibility;
    isDefault: boolean;
    isPinned: boolean;
  }>
): Promise<Result<SavedView>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    const view = await service.updateView(viewId, {
      view_name: updates.viewName,
      description: updates.description,
      config: updates.config,
      visibility: updates.visibility,
      is_default: updates.isDefault,
      is_pinned: updates.isPinned,
    });

    return { success: true, data: view };
  } catch (error) {
    console.error('Error updating saved view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update view',
    };
  }
}

/**
 * Delete a saved view
 */
export async function deleteSavedView(viewId: string): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.deleteView(viewId);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error deleting saved view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete view',
    };
  }
}

// ============================================================================
// FILTER MANAGEMENT
// ============================================================================

/**
 * Add filters to a view
 */
export async function addViewFilters(
  viewId: string,
  filters: FilterDefinition[]
): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.addFilters(viewId, filters);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error adding filters:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add filters',
    };
  }
}

/**
 * Delete all filters for a view
 */
export async function deleteViewFilters(viewId: string): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.deleteViewFilters(viewId);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error deleting filters:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete filters',
    };
  }
}

// ============================================================================
// SHARING
// ============================================================================

/**
 * Share a view with users
 */
export async function shareView(params: {
  viewId: string;
  userIds: string[];
  canEdit?: boolean;
  canReshare?: boolean;
}): Promise<Result<ViewShare[]>> {
  try {
    const user = await requireAuth();
    const service = getSavedViewsService();

    const shares = await service.shareView({
      viewId: params.viewId,
      sharedByUserId: user.id,
      sharedWithUserIds: params.userIds,
      canEdit: params.canEdit,
      canReshare: params.canReshare,
    });

    return { success: true, data: shares };
  } catch (error) {
    console.error('Error sharing view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to share view',
    };
  }
}

/**
 * Unshare a view with a user
 */
export async function unshareView(
  viewId: string,
  userId: string
): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.unshareView(viewId, userId);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error unsharing view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to unshare view',
    };
  }
}

/**
 * Get shares for a view
 */
export async function getViewShares(
  viewId: string
): Promise<Result<ViewShare[]>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    const shares = await service.getViewShares(viewId);
    return { success: true, data: shares };
  } catch (error) {
    console.error('Error getting view shares:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get shares',
    };
  }
}

// ============================================================================
// ACCESS TRACKING
// ============================================================================

/**
 * Track when a view is accessed
 */
export async function trackViewAccess(viewId: string): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.trackViewAccess(viewId);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error tracking view access:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to track access',
    };
  }
}

// ============================================================================
// ANALYTICS & HELPERS
// ============================================================================

/**
 * Get popular views for an organization
 */
export async function getPopularViews(params: {
  organizationId: string;
  viewType?: ViewType;
  limit?: number;
}): Promise<Result<PopularView[]>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    const views = await service.getPopularViews(params);
    return { success: true, data: views };
  } catch (error) {
    console.error('Error getting popular views:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get popular views',
    };
  }
}

/**
 * Get user's default view for a type
 */
export async function getDefaultView(
  viewType: ViewType
): Promise<Result<SavedView | null>> {
  try {
    const user = await requireAuth();
    const service = getSavedViewsService();

    const view = await service.getDefaultView(user.id, viewType);
    return { success: true, data: view };
  } catch (error) {
    console.error('Error getting default view:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to get default view',
    };
  }
}

/**
 * Clone a view
 */
export async function cloneView(params: {
  sourceViewId: string;
  newName: string;
}): Promise<Result<string>> {
  try {
    const user = await requireAuth();
    const service = getSavedViewsService();

    const newViewId = await service.cloneView({
      sourceViewId: params.sourceViewId,
      newOwnerId: user.id,
      newName: params.newName,
    });

    return { success: true, data: newViewId };
  } catch (error) {
    console.error('Error cloning view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clone view',
    };
  }
}

/**
 * Set view as default for its type
 */
export async function setDefaultView(viewId: string): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.setDefaultView(viewId);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error setting default view:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to set default view',
    };
  }
}

/**
 * Toggle view pinned status
 */
export async function toggleViewPinned(
  viewId: string,
  isPinned: boolean
): Promise<Result<void>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    await service.togglePinned(viewId, isPinned);
    return { success: true, data: undefined };
  } catch (error) {
    console.error('Error toggling pin:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to toggle pin',
    };
  }
}

/**
 * Get shared views count for current user
 */
export async function getSharedViewsCount(): Promise<Result<number>> {
  try {
    const user = await requireAuth();
    const service = getSavedViewsService();

    const count = await service.getSharedViewsCount(user.id);
    return { success: true, data: count };
  } catch (error) {
    console.error('Error getting shared views count:', error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Failed to get shared views count',
    };
  }
}

/**
 * Apply a saved view configuration
 * This is a helper that returns the config to be applied client-side
 */
export async function applySavedView(
  viewId: string
): Promise<Result<ViewConfig>> {
  try {
    await requireAuth();
    const service = getSavedViewsService();

    // Track access
    await service.trackViewAccess(viewId);

    // Get view
    const view = await service.getView(viewId);
    if (!view) {
      return { success: false, error: 'View not found' };
    }

    return { success: true, data: view.config };
  } catch (error) {
    console.error('Error applying saved view:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to apply view',
    };
  }
}
