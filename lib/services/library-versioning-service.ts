/**
 * Library Versioning Service
 * Manages version history for query sets and prompt templates
 */

import { createClient } from '@/lib/supabase/server';

type ItemType = 'query_set' | 'prompt_template';
type ChangeType = 'create' | 'update' | 'restore' | 'auto_save';

interface LibraryItemVersion {
  id: string;
  organization_id: string;
  item_type: ItemType;
  item_id: string;
  version_number: number;
  name: string;
  description?: string;
  content: Record<string, any>;
  tags?: string[];
  metadata?: Record<string, any>;
  change_summary?: string;
  changed_by?: string;
  change_type: ChangeType;
  is_current: boolean;
  parent_version_id?: string;
  created_at: string;
}

// ============================================================================
// Version Creation
// ============================================================================

interface CreateVersionParams {
  itemType: ItemType;
  itemId: string;
  name: string;
  description?: string;
  content: Record<string, any>; // Content snapshot (queries, template, etc.)
  tags?: string[];
  metadata?: Record<string, any>;
  changeSummary?: string;
  changedBy?: string;
  changeType?: ChangeType;
}

/**
 * Create a new version of a library item
 */
export async function createLibraryItemVersion(
  organizationId: string,
  params: CreateVersionParams
): Promise<{ success: boolean; versionId?: string; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('create_library_item_version', {
      p_item_type: params.itemType,
      p_item_id: params.itemId,
      p_organization_id: organizationId,
      p_name: params.name,
      p_description: params.description || null,
      p_content: params.content,
      p_tags: params.tags || [],
      p_metadata: params.metadata || {},
      p_change_summary: params.changeSummary || 'Version created',
      p_changed_by: params.changedBy || null,
      p_change_type: params.changeType || 'update',
    });

    if (error) {
      console.error('Failed to create version:', error);
      return { success: false, error: error.message };
    }

    return { success: true, versionId: data };
  } catch (error) {
    console.error('Error creating version:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Version Retrieval
// ============================================================================

interface GetVersionHistoryParams {
  itemType: ItemType;
  itemId: string;
  limit?: number;
}

export interface VersionHistoryItem {
  versionId: string;
  versionNumber: number;
  isCurrent: boolean;
  name: string;
  changeSummary: string | null;
  changedBy: string | null;
  changeType: string | null;
  createdAt: string;
}

/**
 * Get version history for a library item
 */
export async function getLibraryItemVersionHistory(
  params: GetVersionHistoryParams
): Promise<{ success: boolean; data?: VersionHistoryItem[]; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('get_library_item_version_history', {
      p_item_type: params.itemType,
      p_item_id: params.itemId,
      p_limit: params.limit || 50,
    });

    if (error) {
      console.error('Failed to get version history:', error);
      // If function doesn't exist or RLS blocks access, return empty array instead of error
      // This allows the UI to work even if versioning isn't fully set up
      if (error.code === '42883' || error.message?.includes('does not exist')) {
        console.warn('Version history function not available, returning empty array');
        return { success: true, data: [] };
      }
      return { success: false, error: error.message };
    }

    // Handle null or undefined data gracefully
    if (!data) {
      return { success: true, data: [] };
    }

    const versions: VersionHistoryItem[] = (Array.isArray(data) ? data : []).map((v: any) => ({
      versionId: v.version_id,
      versionNumber: v.version_number,
      isCurrent: v.is_current,
      name: v.name,
      changeSummary: v.change_summary,
      changedBy: v.changed_by,
      changeType: v.change_type,
      createdAt: v.created_at,
    }));

    return { success: true, data: versions };
  } catch (error) {
    console.error('Error getting version history:', error);
    // Return empty array on unexpected errors to prevent UI breakage
    return {
      success: true,
      data: [],
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get a specific version by ID
 */
export async function getLibraryItemVersion(
  versionId: string
): Promise<{ success: boolean; data?: LibraryItemVersion; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('library_item_versions')
      .select('*')
      .eq('id', versionId)
      .single();

    if (error) {
      console.error('Failed to get version:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error getting version:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get current version for an item
 */
export async function getCurrentVersion(
  itemType: ItemType,
  itemId: string
): Promise<{ success: boolean; data?: LibraryItemVersion; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('library_item_versions')
      .select('*')
      .eq('item_type', itemType)
      .eq('item_id', itemId)
      .eq('is_current', true)
      .single();

    if (error) {
      console.error('Failed to get current version:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error getting current version:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Version Restore
// ============================================================================

/**
 * Restore a previous version
 */
export async function restoreLibraryItemVersion(
  versionId: string,
  restoredBy: string
): Promise<{ success: boolean; newVersionId?: string; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('restore_library_item_version', {
      p_version_id: versionId,
      p_restored_by: restoredBy,
    });

    if (error) {
      console.error('Failed to restore version:', error);
      return { success: false, error: error.message };
    }

    return { success: true, newVersionId: data };
  } catch (error) {
    console.error('Error restoring version:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Version Comparison
// ============================================================================

export interface VersionDiff {
  field: string;
  diffType: 'added' | 'removed' | 'modified';
  oldValue: any;
  newValue: any;
}

/**
 * Compare two versions and generate a diff
 */
export async function compareVersions(
  fromVersionId: string,
  toVersionId: string
): Promise<{ success: boolean; diffs?: VersionDiff[]; error?: string }> {
  try {
    // Get both versions
    const [fromResult, toResult] = await Promise.all([
      getLibraryItemVersion(fromVersionId),
      getLibraryItemVersion(toVersionId),
    ]);

    if (!fromResult.success || !toResult.success) {
      return {
        success: false,
        error: fromResult.error || toResult.error || 'Failed to load versions',
      };
    }

    const fromVersion = fromResult.data!;
    const toVersion = toResult.data!;

    const diffs: VersionDiff[] = [];

    // Compare name
    if (fromVersion.name !== toVersion.name) {
      diffs.push({
        field: 'name',
        diffType: 'modified',
        oldValue: fromVersion.name,
        newValue: toVersion.name,
      });
    }

    // Compare description
    if (fromVersion.description !== toVersion.description) {
      diffs.push({
        field: 'description',
        diffType: 'modified',
        oldValue: fromVersion.description,
        newValue: toVersion.description,
      });
    }

    // Compare tags
    const fromTags = new Set(fromVersion.tags || []);
    const toTags = new Set(toVersion.tags || []);

    const addedTags = Array.from(toTags).filter((tag) => !fromTags.has(tag));
    const removedTags = Array.from(fromTags).filter((tag) => !toTags.has(tag));

    if (addedTags.length > 0) {
      diffs.push({
        field: 'tags',
        diffType: 'added',
        oldValue: null,
        newValue: addedTags,
      });
    }

    if (removedTags.length > 0) {
      diffs.push({
        field: 'tags',
        diffType: 'removed',
        oldValue: removedTags,
        newValue: null,
      });
    }

    // Compare content (deep comparison)
    const fromContent = fromVersion.content as Record<string, any>;
    const toContent = toVersion.content as Record<string, any>;

    const contentDiffs = compareObjects(fromContent, toContent, 'content');
    diffs.push(...contentDiffs);

    return { success: true, diffs };
  } catch (error) {
    console.error('Error comparing versions:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Deep comparison of two objects
 */
function compareObjects(
  oldObj: Record<string, any>,
  newObj: Record<string, any>,
  prefix: string = ''
): VersionDiff[] {
  const diffs: VersionDiff[] = [];
  const allKeys = new Set([...Object.keys(oldObj), ...Object.keys(newObj)]);

  for (const key of allKeys) {
    const fieldPath = prefix ? `${prefix}.${key}` : key;
    const oldValue = oldObj[key];
    const newValue = newObj[key];

    if (!(key in oldObj)) {
      // Field added
      diffs.push({
        field: fieldPath,
        diffType: 'added',
        oldValue: null,
        newValue,
      });
    } else if (!(key in newObj)) {
      // Field removed
      diffs.push({
        field: fieldPath,
        diffType: 'removed',
        oldValue,
        newValue: null,
      });
    } else if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      // Field modified
      if (typeof oldValue === 'object' && typeof newValue === 'object' && !Array.isArray(oldValue)) {
        // Recursively compare nested objects
        const nestedDiffs = compareObjects(oldValue, newValue, fieldPath);
        diffs.push(...nestedDiffs);
      } else {
        diffs.push({
          field: fieldPath,
          diffType: 'modified',
          oldValue,
          newValue,
        });
      }
    }
  }

  return diffs;
}

// ============================================================================
// Version Deletion
// ============================================================================

/**
 * Delete a specific version (except current)
 */
export async function deleteLibraryItemVersion(
  versionId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    // Check if it's the current version
    const { data: version } = await supabase
      .from('library_item_versions')
      .select('is_current')
      .eq('id', versionId)
      .single();

    if (version?.is_current) {
      return { success: false, error: 'Cannot delete the current version' };
    }

    const { error } = await supabase
      .from('library_item_versions')
      .delete()
      .eq('id', versionId);

    if (error) {
      console.error('Failed to delete version:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error deleting version:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get version statistics
 */
export async function getVersionStatistics(
  itemType: ItemType,
  itemId: string
): Promise<{
  success: boolean;
  data?: {
    totalVersions: number;
    currentVersion: number;
    oldestVersion: string;
    newestVersion: string;
    contributors: string[];
  };
  error?: string;
}> {
  try {
    const supabase = await createClient();

    const { data: versions, error } = await supabase
      .from('library_item_versions')
      .select('version_number, created_at, changed_by')
      .eq('item_type', itemType)
      .eq('item_id', itemId)
      .order('version_number', { ascending: false });

    if (error) {
      console.error('Failed to get version statistics:', error);
      return { success: false, error: error.message };
    }

    if (!versions || versions.length === 0) {
      return {
        success: true,
        data: {
          totalVersions: 0,
          currentVersion: 0,
          oldestVersion: '',
          newestVersion: '',
          contributors: [],
        },
      };
    }

    const contributors = Array.from(
      new Set(versions.map((v) => v.changed_by).filter(Boolean))
    );

    return {
      success: true,
      data: {
        totalVersions: versions.length,
        currentVersion: Math.max(...versions.map((v) => v.version_number)),
        oldestVersion: versions[versions.length - 1].created_at,
        newestVersion: versions[0].created_at,
        contributors,
      },
    };
  } catch (error) {
    console.error('Error getting version statistics:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
