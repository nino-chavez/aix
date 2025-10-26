/**
 * Content Library Service
 * Phase 7: Content Intelligence - Week 1
 *
 * CRUD operations for content library with RLS enforcement
 */

import { createClient } from '@/lib/supabase/server';
import type {
  ContentItem,
  ContentLibraryRow,
  CreateContentItemInput,
  UpdateContentItemInput,
  ListContentItemsFilters,
  ContentLibraryErrorCode,
} from '@/types/content-library';

// =====================================================
// Helper Functions
// =====================================================

/**
 * Map database row (snake_case) to ContentItem (camelCase)
 */
function mapRowToContentItem(row: ContentLibraryRow): ContentItem {
  return {
    id: row.id,
    organizationId: row.organization_id,
    title: row.title,
    url: row.url,
    contentType: row.content_type,
    funnelStage: row.funnel_stage,
    primaryIntent: row.primary_intent,
    bodyText: row.body_text ?? undefined,
    excerpt: row.excerpt ?? undefined,
    wordCount: row.word_count ?? undefined,
    keyphrases: row.keyphrases ?? undefined,
    generatedQueries: row.generated_queries ?? undefined,
    metadata: row.metadata ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Create content library error
 */
function createContentLibraryError(
  code: ContentLibraryErrorCode,
  message: string,
  details?: Record<string, unknown>
): Error {
  const error = new Error(message) as Error & {
    code: string;
    details?: Record<string, unknown>;
  };
  error.code = code;
  error.details = details;
  return error;
}

// =====================================================
// CRUD Operations
// =====================================================

/**
 * Create content item
 */
export async function createContentItem(
  input: CreateContentItemInput
): Promise<ContentItem> {
  const supabase = await createClient();

  console.log('[Content Library] Creating content item:', {
    organizationId: input.organizationId,
    title: input.title,
    url: input.url,
  });

  // Calculate excerpt if not provided
  const excerpt =
    input.excerpt ?? input.bodyText?.slice(0, 500) ?? input.title.slice(0, 500);

  // Calculate word count if not provided
  const wordCount =
    input.wordCount ?? (input.bodyText ? input.bodyText.split(/\s+/).length : 0);

  const { data, error } = await supabase
    .from('content_library')
    .insert({
      organization_id: input.organizationId,
      title: input.title,
      url: input.url,
      content_type: input.contentType,
      funnel_stage: input.funnelStage,
      primary_intent: input.primaryIntent,
      body_text: input.bodyText ?? null,
      excerpt,
      word_count: wordCount,
      keyphrases: (input.keyphrases ?? []) as any,
      generated_queries: (input.generatedQueries ?? []) as any,
      metadata: input.metadata ?? {},
    })
    .select()
    .single();

  if (error) {
    console.error('[Content Library] Create error:', error);

    // Handle duplicate URL error
    if (error.code === '23505') {
      // unique_violation
      throw createContentLibraryError(
        'DUPLICATE_URL',
        `Content with URL "${input.url}" already exists`,
        { url: input.url, organizationId: input.organizationId }
      );
    }

    throw createContentLibraryError('DATABASE_ERROR', `Failed to create content: ${error.message}`, {
      error,
    });
  }

  if (!data) {
    throw createContentLibraryError('DATABASE_ERROR', 'No data returned after insert');
  }

  console.log('[Content Library] Content item created:', data.id);

  return mapRowToContentItem(data as ContentLibraryRow);
}

/**
 * Get content item by ID
 */
export async function getContentItem(
  id: string,
  organizationId: string
): Promise<ContentItem> {
  const supabase = await createClient();

  console.log('[Content Library] Getting content item:', { id, organizationId });

  const { data, error } = await supabase
    .from('content_library')
    .select('*')
    .eq('id', id)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('[Content Library] Get error:', error);

    if (error.code === 'PGRST116') {
      // not found
      throw createContentLibraryError('CONTENT_NOT_FOUND', `Content with ID "${id}" not found`, {
        id,
        organizationId,
      });
    }

    throw createContentLibraryError('DATABASE_ERROR', `Failed to get content: ${error.message}`, {
      error,
    });
  }

  if (!data) {
    throw createContentLibraryError('CONTENT_NOT_FOUND', `Content with ID "${id}" not found`, {
      id,
      organizationId,
    });
  }

  return mapRowToContentItem(data as ContentLibraryRow);
}

/**
 * List content items with optional filters
 */
export async function listContentItems(
  organizationId: string,
  filters?: ListContentItemsFilters
): Promise<ContentItem[]> {
  const supabase = await createClient();

  console.log('[Content Library] Listing content items:', {
    organizationId,
    filters,
  });

  let query = supabase
    .from('content_library')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  // Apply filters
  if (filters?.funnelStage) {
    query = query.eq('funnel_stage', filters.funnelStage);
  }

  if (filters?.contentType) {
    query = query.eq('content_type', filters.contentType);
  }

  if (filters?.primaryIntent) {
    query = query.eq('primary_intent', filters.primaryIntent);
  }

  if (filters?.search) {
    query = query.or(`title.ilike.%${filters.search}%,url.ilike.%${filters.search}%`);
  }

  // Apply pagination
  if (filters?.limit) {
    query = query.limit(filters.limit);
  }

  if (filters?.offset) {
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 50) - 1);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Content Library] List error:', error);
    throw createContentLibraryError('DATABASE_ERROR', `Failed to list content: ${error.message}`, {
      error,
    });
  }

  console.log('[Content Library] Found content items:', data?.length ?? 0);

  return (data as ContentLibraryRow[])?.map(mapRowToContentItem) ?? [];
}

/**
 * Update content item
 */
export async function updateContentItem(
  id: string,
  organizationId: string,
  updates: UpdateContentItemInput
): Promise<ContentItem> {
  const supabase = await createClient();

  console.log('[Content Library] Updating content item:', {
    id,
    organizationId,
    updates: Object.keys(updates),
  });

  // Build update object with snake_case
  const updateData: any = {};

  if (updates.title !== undefined) updateData.title = updates.title;
  if (updates.url !== undefined) updateData.url = updates.url;
  if (updates.contentType !== undefined) updateData.content_type = updates.contentType;
  if (updates.funnelStage !== undefined) updateData.funnel_stage = updates.funnelStage;
  if (updates.primaryIntent !== undefined) updateData.primary_intent = updates.primaryIntent;
  if (updates.bodyText !== undefined) updateData.body_text = updates.bodyText;
  if (updates.excerpt !== undefined) updateData.excerpt = updates.excerpt;
  if (updates.wordCount !== undefined) updateData.word_count = updates.wordCount;
  if (updates.keyphrases !== undefined) updateData.keyphrases = updates.keyphrases;
  if (updates.generatedQueries !== undefined)
    updateData.generated_queries = updates.generatedQueries;
  if (updates.metadata !== undefined) updateData.metadata = updates.metadata;

  // Recalculate excerpt if body text changed
  if (updates.bodyText !== undefined && updates.excerpt === undefined) {
    updateData.excerpt = updates.bodyText.slice(0, 500);
  }

  // Recalculate word count if body text changed
  if (updates.bodyText !== undefined && updates.wordCount === undefined) {
    updateData.word_count = updates.bodyText.split(/\s+/).length;
  }

  const { data, error } = await supabase
    .from('content_library')
    .update(updateData)
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('[Content Library] Update error:', error);

    if (error.code === 'PGRST116') {
      // not found
      throw createContentLibraryError('CONTENT_NOT_FOUND', `Content with ID "${id}" not found`, {
        id,
        organizationId,
      });
    }

    // Handle duplicate URL error
    if (error.code === '23505') {
      throw createContentLibraryError(
        'DUPLICATE_URL',
        `Content with URL "${updates.url}" already exists`,
        { url: updates.url, organizationId }
      );
    }

    throw createContentLibraryError('DATABASE_ERROR', `Failed to update content: ${error.message}`, {
      error,
    });
  }

  if (!data) {
    throw createContentLibraryError('CONTENT_NOT_FOUND', `Content with ID "${id}" not found`, {
      id,
      organizationId,
    });
  }

  console.log('[Content Library] Content item updated:', id);

  return mapRowToContentItem(data as ContentLibraryRow);
}

/**
 * Delete content item
 */
export async function deleteContentItem(
  id: string,
  organizationId: string
): Promise<void> {
  const supabase = await createClient();

  console.log('[Content Library] Deleting content item:', { id, organizationId });

  const { error } = await supabase
    .from('content_library')
    .delete()
    .eq('id', id)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('[Content Library] Delete error:', error);
    throw createContentLibraryError('DATABASE_ERROR', `Failed to delete content: ${error.message}`, {
      error,
    });
  }

  console.log('[Content Library] Content item deleted:', id);
}

/**
 * Get content count by funnel stage
 */
export async function getContentCountByStage(
  organizationId: string
): Promise<{
  awareness: number;
  consideration: number;
  decision: number;
  total: number;
}> {
  const supabase = await createClient();

  const [awarenessResult, considerationResult, decisionResult] = await Promise.all([
    supabase
      .from('content_library')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .eq('funnel_stage', 'awareness'),
    supabase
      .from('content_library')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .eq('funnel_stage', 'consideration'),
    supabase
      .from('content_library')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .eq('funnel_stage', 'decision'),
  ]);

  const awareness = awarenessResult.count ?? 0;
  const consideration = considerationResult.count ?? 0;
  const decision = decisionResult.count ?? 0;

  return {
    awareness,
    consideration,
    decision,
    total: awareness + consideration + decision,
  };
}
