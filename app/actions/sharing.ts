/**
 * Server actions for sharing query results
 * P0-006: Share Query Results via Link
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { randomBytes } from 'crypto';
import { hash, compare } from 'bcryptjs';

// Type definitions
export interface SharedQueryLink {
  id: string;
  query_id: string;
  token: string;
  password_hash: string | null;
  expires_at: string | null;
  access_count: number;
  last_accessed_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SharedQueryData {
  query: {
    id: string;
    query_text: string;
    created_at: string;
    status: string;
  };
  responses: Array<{
    id: string;
    provider: string;
    model: string;
    response_text: string;
    latency_ms: number;
    tokens_input: number;
    tokens_output: number;
    cost: number;
    created_at: string;
    citations: Array<{
      id: string;
      url: string;
      domain: string;
      title: string | null;
      snippet: string | null;
      position: number;
    }>;
  }>;
  link: {
    access_count: number;
    created_at: string;
    is_password_protected: boolean;
  };
}

interface CreateShareLinkOptions {
  queryId: string;
  password?: string;
  expiresAt?: string; // ISO date string
}

/**
 * Generate a secure random token for shareable links
 */
function generateShareToken(): string {
  // Generate 32 bytes of random data, base64url encoded
  return randomBytes(32)
    .toString('base64url')
    .replace(/[^a-zA-Z0-9]/g, '')
    .substring(0, 42); // URL-safe, 42 characters
}

/**
 * Create a shareable link for a query
 */
export async function createShareableLink(
  options: CreateShareLinkOptions
): Promise<{
  success: boolean;
  link?: {
    id: string;
    token: string;
    url: string;
    expiresAt: string | null;
    isPasswordProtected: boolean;
  };
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify user owns this query
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select('id, created_by')
      .eq('id', options.queryId)
      .single();

    if (queryError || !query) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    if (query.created_by !== userId) {
      return {
        success: false,
        error: 'Access denied: You do not own this query',
      };
    }

    // Generate token and hash password if provided
    const token = generateShareToken();
    let passwordHash: string | null = null;

    if (options.password) {
      passwordHash = await hash(options.password, 10); // bcrypt with 10 rounds
    }

    // Create share link
    const { data: shareLink, error: insertError } = await supabase
      .from('shared_query_links')
      .insert({
        query_id: options.queryId,
        created_by: userId,
        token,
        password_hash: passwordHash,
        expires_at: options.expiresAt || null,
        is_active: true,
      })
      .select()
      .single();

    if (insertError || !shareLink) {
      console.error('Error creating share link:', insertError);
      return {
        success: false,
        error: 'Failed to create share link',
      };
    }

    // Construct full URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const url = `${baseUrl}/query/${token}`;

    return {
      success: true,
      link: {
        id: shareLink.id,
        token: shareLink.token,
        url,
        expiresAt: shareLink.expires_at,
        isPasswordProtected: !!passwordHash,
      },
    };
  } catch (error) {
    console.error('Create share link error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create share link',
    };
  }
}

/**
 * Get all share links for a query
 */
export async function getQueryShareLinks(queryId: string): Promise<{
  success: boolean;
  links?: Array<{
    id: string;
    token: string;
    url: string;
    expiresAt: string | null;
    accessCount: number;
    lastAccessedAt: string | null;
    isActive: boolean;
    isPasswordProtected: boolean;
    createdAt: string;
  }>;
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify user owns this query
    const { data: query } = await supabase
      .from('llm_queries')
      .select('created_by')
      .eq('id', queryId)
      .single();

    if (!query || query.created_by !== userId) {
      return {
        success: false,
        error: 'Access denied',
      };
    }

    // Get all share links
    const { data: links, error } = await supabase
      .from('shared_query_links')
      .select('*')
      .eq('query_id', queryId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching share links:', error);
      return {
        success: false,
        error: 'Failed to fetch share links',
      };
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    return {
      success: true,
      links: (links || []).map((link) => ({
        id: link.id,
        token: link.token,
        url: `${baseUrl}/query/${link.token}`,
        expiresAt: link.expires_at,
        accessCount: link.access_count,
        lastAccessedAt: link.last_accessed_at,
        isActive: link.is_active,
        isPasswordProtected: !!link.password_hash,
        createdAt: link.created_at,
      })),
    };
  } catch (error) {
    console.error('Get share links error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch share links',
    };
  }
}

/**
 * Revoke a share link (deactivate without deleting)
 */
export async function revokeShareLink(linkId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify user owns this share link
    const { data: link } = await supabase
      .from('shared_query_links')
      .select('created_by')
      .eq('id', linkId)
      .single();

    if (!link || link.created_by !== userId) {
      return {
        success: false,
        error: 'Access denied',
      };
    }

    // Deactivate the link
    const { error } = await supabase
      .from('shared_query_links')
      .update({ is_active: false })
      .eq('id', linkId);

    if (error) {
      console.error('Error revoking share link:', error);
      return {
        success: false,
        error: 'Failed to revoke share link',
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Revoke share link error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to revoke share link',
    };
  }
}

/**
 * Delete a share link permanently
 */
export async function deleteShareLink(linkId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Verify user owns this share link
    const { data: link } = await supabase
      .from('shared_query_links')
      .select('created_by')
      .eq('id', linkId)
      .single();

    if (!link || link.created_by !== userId) {
      return {
        success: false,
        error: 'Access denied',
      };
    }

    // Delete the link
    const { error } = await supabase
      .from('shared_query_links')
      .delete()
      .eq('id', linkId);

    if (error) {
      console.error('Error deleting share link:', error);
      return {
        success: false,
        error: 'Failed to delete share link',
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Delete share link error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete share link',
    };
  }
}

/**
 * Validate a share token and return query data
 * This is a public function (no auth required)
 */
export async function getSharedQuery(
  token: string,
  password?: string
): Promise<{
  success: boolean;
  data?: SharedQueryData;
  requiresPassword?: boolean;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    // Get share link
    const { data: shareLink, error: linkError } = await supabase
      .from('shared_query_links')
      .select('*')
      .eq('token', token)
      .single();

    if (linkError || !shareLink) {
      return {
        success: false,
        error: 'Share link not found',
      };
    }

    // Check if link is active
    if (!shareLink.is_active) {
      return {
        success: false,
        error: 'This share link has been revoked',
      };
    }

    // Check if link has expired
    if (shareLink.expires_at) {
      const expiresAt = new Date(shareLink.expires_at);
      if (expiresAt < new Date()) {
        return {
          success: false,
          error: 'This share link has expired',
        };
      }
    }

    // Check password if required
    if (shareLink.password_hash) {
      if (!password) {
        return {
          success: false,
          requiresPassword: true,
          error: 'Password required',
        };
      }

      const isValidPassword = await compare(password, shareLink.password_hash);
      if (!isValidPassword) {
        return {
          success: false,
          requiresPassword: true,
          error: 'Invalid password',
        };
      }
    }

    // Increment access count
    await supabase.rpc('increment_share_access_count', { link_token: token });

    // Fetch query data
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select('id, query_text, created_at, status')
      .eq('id', shareLink.query_id)
      .single();

    if (queryError || !query) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Fetch responses with citations
    const { data: responses, error: responsesError } = await supabase
      .from('llm_responses')
      .select(
        `
        id,
        provider,
        model,
        response_text,
        latency_ms,
        tokens_input,
        tokens_output,
        cost,
        created_at,
        citations (
          id,
          url,
          domain,
          title,
          snippet,
          position
        )
      `
      )
      .eq('query_id', shareLink.query_id)
      .order('created_at', { ascending: true });

    if (responsesError) {
      console.error('Error fetching responses:', responsesError);
      return {
        success: false,
        error: 'Failed to fetch query responses',
      };
    }

    return {
      success: true,
      data: {
        query: {
          id: query.id,
          query_text: query.query_text,
          created_at: query.created_at,
          status: query.status,
        },
        responses: (responses || []).map((response: any) => ({
          id: response.id,
          provider: response.provider,
          model: response.model,
          response_text: response.response_text,
          latency_ms: response.latency_ms,
          tokens_input: response.tokens_input,
          tokens_output: response.tokens_output,
          cost: response.cost,
          created_at: response.created_at,
          citations: (response.citations || []).map((citation: any) => ({
            id: citation.id,
            url: citation.url,
            domain: citation.domain,
            title: citation.title,
            snippet: citation.snippet,
            position: citation.position,
          })),
        })),
        link: {
          access_count: shareLink.access_count,
          created_at: shareLink.created_at,
          is_password_protected: !!shareLink.password_hash,
        },
      },
    };
  } catch (error) {
    console.error('Get shared query error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch shared query',
    };
  }
}

/**
 * Validate a share token without fetching full data (for checking expiration/password requirements)
 */
export async function validateShareToken(token: string): Promise<{
  success: boolean;
  valid?: boolean;
  requiresPassword?: boolean;
  expired?: boolean;
  revoked?: boolean;
  error?: string;
}> {
  try {
    const supabase = await createClient();

    const { data: shareLink, error } = await supabase
      .from('shared_query_links')
      .select('is_active, expires_at, password_hash')
      .eq('token', token)
      .single();

    if (error || !shareLink) {
      return {
        success: false,
        valid: false,
        error: 'Share link not found',
      };
    }

    // Check if revoked
    if (!shareLink.is_active) {
      return {
        success: true,
        valid: false,
        revoked: true,
      };
    }

    // Check if expired
    if (shareLink.expires_at) {
      const expiresAt = new Date(shareLink.expires_at);
      if (expiresAt < new Date()) {
        return {
          success: true,
          valid: false,
          expired: true,
        };
      }
    }

    return {
      success: true,
      valid: true,
      requiresPassword: !!shareLink.password_hash,
    };
  } catch (error) {
    console.error('Validate share token error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to validate token',
    };
  }
}
