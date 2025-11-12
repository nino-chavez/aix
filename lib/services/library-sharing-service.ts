/**
 * Library Sharing Service
 * Manages public link sharing with permissions and audit logging
 */

import { createClient } from '@/lib/supabase/server';

type ItemType = 'query_set' | 'prompt_template';
type PermissionLevel = 'view' | 'execute' | 'copy';
type ShareAction = 'view' | 'execute' | 'copy' | 'download';

interface LibraryShareLink {
  id: string;
  organization_id: string;
  item_type: ItemType;
  item_id: string;
  share_token: string;
  created_by: string;
  title?: string;
  description?: string;
  permission_level: PermissionLevel;
  is_active: boolean;
  expires_at?: string;
  access_count: number;
  max_access_count?: number;
  last_accessed_at?: string;
  created_at: string;
  updated_at: string;
}

interface LibraryShareAccessLog {
  id: string;
  share_link_id: string;
  accessed_by?: string;
  access_email?: string;
  action: ShareAction;
  ip_address?: string;
  user_agent?: string;
  referrer?: string;
  country_code?: string;
  accessed_at: string;
  success: boolean;
  error_message?: string;
  metadata?: Record<string, any>;
}

// ============================================================================
// Share Link Creation
// ============================================================================

interface CreateShareLinkParams {
  itemType: ItemType;
  itemId: string;
  createdBy: string;
  permissionLevel?: PermissionLevel;
  expiresDays?: number;
  title?: string;
  description?: string;
  allowDownloads?: boolean;
  requireAuth?: boolean;
  allowedDomains?: string[];
  password?: string;
  maxAccessCount?: number;
}

export interface ShareLinkResult {
  id: string;
  shareToken: string;
  publicUrl: string;
  permissionLevel: string;
  expiresAt: string | null;
}

/**
 * Create a new share link
 */
export async function createShareLink(
  organizationId: string,
  params: CreateShareLinkParams
): Promise<{ success: boolean; data?: ShareLinkResult; error?: string }> {
  try {
    const supabase = await createClient();

    // Create share link using database function
    const { data: shareLinkId, error: createError } = await supabase.rpc(
      'create_library_share_link',
      {
        p_organization_id: organizationId,
        p_item_type: params.itemType,
        p_item_id: params.itemId,
        p_created_by: params.createdBy,
        p_permission_level: params.permissionLevel || 'view',
        p_expires_days: params.expiresDays || null,
        p_title: params.title || null,
        p_description: params.description || null,
      }
    );

    if (createError) {
      console.error('Failed to create share link:', createError);
      return { success: false, error: createError.message };
    }

    // Get the created share link with token
    const { data: shareLink, error: fetchError } = await supabase
      .from('library_share_links')
      .select('*')
      .eq('id', shareLinkId)
      .single();

    if (fetchError || !shareLink) {
      console.error('Failed to fetch created share link:', fetchError);
      return { success: false, error: fetchError?.message || 'Share link not found' };
    }

    // Update optional fields if provided
    const updates: any = {};
    if (params.allowDownloads !== undefined) updates.allow_downloads = params.allowDownloads;
    if (params.requireAuth !== undefined) updates.require_auth = params.requireAuth;
    if (params.allowedDomains) updates.allowed_domains = params.allowedDomains;
    if (params.maxAccessCount) updates.max_access_count = params.maxAccessCount;
    if (params.password) {
      // TODO: Hash password before storing
      updates.password_hash = params.password; // In production, use bcrypt or similar
    }

    if (Object.keys(updates).length > 0) {
      await supabase
        .from('library_share_links')
        .update(updates)
        .eq('id', shareLinkId);
    }

    // Generate public URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3300';
    const publicUrl = `${baseUrl}/share/${shareLink.share_token}`;

    const result: ShareLinkResult = {
      id: shareLink.id,
      shareToken: shareLink.share_token,
      publicUrl,
      permissionLevel: shareLink.permission_level,
      expiresAt: shareLink.expires_at,
    };

    return { success: true, data: result };
  } catch (error) {
    console.error('Error creating share link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Share Link Retrieval
// ============================================================================

/**
 * Get share links for an item
 */
export async function getShareLinksForItem(
  itemType: ItemType,
  itemId: string
): Promise<{ success: boolean; data?: LibraryShareLink[]; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('library_share_links')
      .select('*')
      .eq('item_type', itemType)
      .eq('item_id', itemId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to get share links:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error getting share links:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get a share link by token
 */
export async function getShareLinkByToken(
  shareToken: string
): Promise<{ success: boolean; data?: LibraryShareLink; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('library_share_links')
      .select('*')
      .eq('share_token', shareToken)
      .single();

    if (error) {
      console.error('Failed to get share link:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error getting share link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Access Validation
// ============================================================================

export interface ValidateAccessResult {
  isValid: boolean;
  shareLinkId: string | null;
  itemType: string | null;
  itemId: string | null;
  errorMessage: string | null;
}

/**
 * Validate share access
 */
export async function validateShareAccess(
  shareToken: string,
  action: ShareAction = 'view',
  email?: string
): Promise<{ success: boolean; data?: ValidateAccessResult; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('validate_share_access', {
      p_share_token: shareToken,
      p_action: action,
      p_email: email || null,
    });

    if (error) {
      console.error('Failed to validate share access:', error);
      return { success: false, error: error.message };
    }

    // The RPC returns a single row
    const result = Array.isArray(data) ? data[0] : data;

    const validationResult: ValidateAccessResult = {
      isValid: result.is_valid,
      shareLinkId: result.share_link_id,
      itemType: result.item_type,
      itemId: result.item_id,
      errorMessage: result.error_message,
    };

    return { success: true, data: validationResult };
  } catch (error) {
    console.error('Error validating share access:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Access Logging
// ============================================================================

interface LogAccessParams {
  shareLinkId: string;
  action: ShareAction;
  accessedBy?: string;
  accessEmail?: string;
  ipAddress?: string;
  userAgent?: string;
  success?: boolean;
  errorMessage?: string;
}

/**
 * Log share access
 */
export async function logShareAccess(
  params: LogAccessParams
): Promise<{ success: boolean; logId?: string; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase.rpc('log_share_access', {
      p_share_link_id: params.shareLinkId,
      p_action: params.action,
      p_accessed_by: params.accessedBy || null,
      p_access_email: params.accessEmail || null,
      p_ip_address: params.ipAddress || null,
      p_user_agent: params.userAgent || null,
      p_success: params.success ?? true,
      p_error_message: params.errorMessage || null,
    });

    if (error) {
      console.error('Failed to log share access:', error);
      return { success: false, error: error.message };
    }

    return { success: true, logId: data };
  } catch (error) {
    console.error('Error logging share access:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get access logs for a share link
 */
export async function getShareAccessLogs(
  shareLinkId: string,
  limit: number = 100
): Promise<{ success: boolean; data?: LibraryShareAccessLog[]; error?: string }> {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('library_share_access_log')
      .select('*')
      .eq('share_link_id', shareLinkId)
      .order('accessed_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Failed to get access logs:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Error getting access logs:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Share Link Management
// ============================================================================

/**
 * Update share link
 */
export async function updateShareLink(
  shareLinkId: string,
  updates: Partial<{
    isActive: boolean;
    expiresAt: string | null;
    maxAccessCount: number | null;
    title: string;
    description: string;
    permissionLevel: PermissionLevel;
  }>
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const dbUpdates: any = {};
    if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
    if (updates.expiresAt !== undefined) dbUpdates.expires_at = updates.expiresAt;
    if (updates.maxAccessCount !== undefined) dbUpdates.max_access_count = updates.maxAccessCount;
    if (updates.title !== undefined) dbUpdates.title = updates.title;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.permissionLevel !== undefined) dbUpdates.permission_level = updates.permissionLevel;

    const { error } = await supabase
      .from('library_share_links')
      .update({ ...dbUpdates, updated_at: new Date().toISOString() })
      .eq('id', shareLinkId);

    if (error) {
      console.error('Failed to update share link:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error updating share link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Delete share link
 */
export async function deleteShareLink(
  shareLinkId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = await createClient();

    const { error } = await supabase
      .from('library_share_links')
      .delete()
      .eq('id', shareLinkId);

    if (error) {
      console.error('Failed to delete share link:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Error deleting share link:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Deactivate share link (soft delete)
 */
export async function deactivateShareLink(
  shareLinkId: string
): Promise<{ success: boolean; error?: string }> {
  return updateShareLink(shareLinkId, { isActive: false });
}

// ============================================================================
// Share Statistics
// ============================================================================

export interface ShareStatistics {
  totalLinks: number;
  activeLinks: number;
  totalAccesses: number;
  uniqueVisitors: number;
  recentAccesses: LibraryShareAccessLog[];
}

/**
 * Get share statistics for an item
 */
export async function getShareStatistics(
  itemType: ItemType,
  itemId: string
): Promise<{ success: boolean; data?: ShareStatistics; error?: string }> {
  try {
    const supabase = await createClient();

    // Get share links
    const { data: links, error: linksError } = await supabase
      .from('library_share_links')
      .select('id, is_active, current_access_count')
      .eq('item_type', itemType)
      .eq('item_id', itemId);

    if (linksError) {
      console.error('Failed to get share links:', linksError);
      return { success: false, error: linksError.message };
    }

    const linkIds = (links || []).map((l) => l.id);
    const activeLinks = (links || []).filter((l) => l.is_active);
    const totalAccesses = (links || []).reduce((sum, l) => sum + (l.current_access_count || 0), 0);

    // Get recent access logs
    let recentAccesses: LibraryShareAccessLog[] = [];
    if (linkIds.length > 0) {
      const { data: logs } = await supabase
        .from('library_share_access_log')
        .select('*')
        .in('share_link_id', linkIds)
        .order('accessed_at', { ascending: false })
        .limit(10);

      recentAccesses = logs || [];
    }

    // Count unique visitors (by IP or email)
    const uniqueIps = new Set(recentAccesses.map((log) => log.ip_address).filter(Boolean));
    const uniqueEmails = new Set(recentAccesses.map((log) => log.access_email).filter(Boolean));
    const uniqueVisitors = Math.max(uniqueIps.size, uniqueEmails.size);

    const statistics: ShareStatistics = {
      totalLinks: (links || []).length,
      activeLinks: activeLinks.length,
      totalAccesses,
      uniqueVisitors,
      recentAccesses,
    };

    return { success: true, data: statistics };
  } catch (error) {
    console.error('Error getting share statistics:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}
