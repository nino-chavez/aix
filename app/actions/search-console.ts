/**
 * Server actions for Google Search Console integration
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { revalidatePath } from 'next/cache';
import {
  getSearchConsoleData,
  listProperties,
  verifyPropertyAccess,
  isSearchConsoleConfigured,
} from '@/lib/services/search-console-service';
import type { SearchConsoleData, SearchConsoleProperty } from '@/types/search-console';

/**
 * Get Search Console configuration for current organization
 */
export async function getSearchConsoleConfig(): Promise<{
  success: boolean;
  config?: {
    id: string;
    property_url: string;
    is_active: boolean;
    last_synced_at: string | null;
    sync_error: string | null;
  };
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('search_console_configurations')
      .select('id, property_url, is_active, last_synced_at, sync_error')
      .eq('organization_id', orgId)
      .maybeSingle();

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    if (!data) {
      return {
        success: true,
        config: undefined,
      };
    }

    return {
      success: true,
      config: {
        id: data.id,
        property_url: data.property_url,
        is_active: data.is_active,
        last_synced_at: data.last_synced_at,
        sync_error: data.sync_error,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Update Search Console property URL
 */
export async function updatePropertyUrl(
  propertyUrl: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Only admins can update
    if (role !== 'admin' && role !== 'owner') {
      return {
        success: false,
        error: 'Only administrators can update Search Console configuration',
      };
    }

    const supabase = await createClient();

    // Verify property access
    const hasAccess = await verifyPropertyAccess(propertyUrl, orgId);
    if (!hasAccess) {
      return {
        success: false,
        error: 'You do not have access to this Search Console property',
      };
    }

    // Update property URL
    const { error } = await supabase
      .from('search_console_configurations')
      .update({
        property_url: propertyUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('organization_id', orgId);

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    revalidatePath('/dashboard/settings');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Disconnect Search Console
 */
export async function disconnectSearchConsole(): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, role } = await getUserOrgContext();

    // Only admins can disconnect
    if (role !== 'admin' && role !== 'owner') {
      return {
        success: false,
        error: 'Only administrators can disconnect Search Console',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('search_console_configurations')
      .delete()
      .eq('organization_id', orgId);

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    revalidatePath('/dashboard/settings');
    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fetch Search Console data
 */
export async function fetchSearchConsoleData(
  startDate?: string,
  endDate?: string
): Promise<{
  success: boolean;
  data?: SearchConsoleData;
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();

    const data = await getSearchConsoleData('', orgId, startDate, endDate);

    if (!data) {
      return {
        success: false,
        error: 'Search Console not configured',
      };
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * List available Search Console properties
 */
export async function getAvailableProperties(): Promise<{
  success: boolean;
  properties?: SearchConsoleProperty[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();

    const properties = await listProperties(orgId);

    return {
      success: true,
      properties,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Test Search Console connection
 */
export async function testSearchConsoleConnection(): Promise<{
  success: boolean;
  error?: string;
  propertyName?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();

    const isConfigured = await isSearchConsoleConfigured(orgId);
    if (!isConfigured) {
      return {
        success: false,
        error: 'Search Console not configured',
      };
    }

    // Try to list properties as a connection test
    const properties = await listProperties(orgId);

    if (properties.length === 0) {
      return {
        success: false,
        error: 'No Search Console properties found',
      };
    }

    return {
      success: true,
      propertyName: properties[0].siteUrl,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

