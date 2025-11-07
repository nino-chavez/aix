/**
 * Server actions for query versioning
 * P1-020: Query Versioning
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { requireAuth } from '@/lib/auth/server-auth';

export interface QueryVersion {
  id: string;
  queryText: string;
  version: number;
  isLatestVersion: boolean;
  versionNotes: string | null;
  createdAt: string;
  createdBy: string | null;
}

/**
 * Create a new version of a query
 */
export async function createQueryVersion(
  queryId: string,
  newQueryText: string,
  versionNotes?: string
): Promise<{
  success: boolean;
  data?: { versionId: string; version: number };
  error?: string;
}> {
  try {
    await requireAuth();
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify the query exists and user has access
    const { data: existingQuery, error: queryError } = await supabase
      .from('llm_queries')
      .select('id')
      .eq('id', queryId)
      .single();

    if (queryError || !existingQuery) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Call the database function to create a new version
    const { data, error } = await supabase.rpc('create_query_version', {
      p_parent_id: queryId,
      p_query_text: newQueryText,
      p_version_notes: versionNotes || null,
      p_created_by: userId,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    // Get the created version details
    const { data: versionData, error: versionError } = await supabase
      .from('llm_queries')
      .select('id, version')
      .eq('id', data)
      .single();

    if (versionError || !versionData) {
      return {
        success: false,
        error: 'Failed to fetch created version',
      };
    }

    return {
      success: true,
      data: {
        versionId: versionData.id,
        version: versionData.version,
      },
    };
  } catch (error) {
    console.error('Create query version error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get version history for a query
 */
export async function getQueryVersions(queryId: string): Promise<{
  success: boolean;
  data?: QueryVersion[];
  error?: string;
}> {
  try {
    await requireAuth();
    const supabase = await createClient();

    // Call the database function to get versions
    const { data, error } = await supabase.rpc('get_query_versions', {
      p_query_id: queryId,
    });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    const versions: QueryVersion[] = (data || []).map((v: any) => ({
      id: v.id,
      queryText: v.query_text,
      version: v.version,
      isLatestVersion: v.is_latest_version,
      versionNotes: v.version_notes,
      createdAt: v.created_at,
      createdBy: v.created_by,
    }));

    return {
      success: true,
      data: versions,
    };
  } catch (error) {
    console.error('Get query versions error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get a specific version of a query
 */
export async function getQueryVersion(queryId: string, version: number): Promise<{
  success: boolean;
  data?: QueryVersion;
  error?: string;
}> {
  try {
    await requireAuth();
    const { data: versions } = await getQueryVersions(queryId);

    if (!versions || versions.length === 0) {
      return {
        success: false,
        error: 'No versions found',
      };
    }

    const versionData = versions.find((v) => v.version === version);

    if (!versionData) {
      return {
        success: false,
        error: 'Version not found',
      };
    }

    return {
      success: true,
      data: versionData,
    };
  } catch (error) {
    console.error('Get query version error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

