/**
 * Server Actions for Natural Language Query Parsing
 *
 * Provides client-accessible functions for parsing natural language queries.
 *
 * Part of Phase 22 Sprint 4: Natural Language Query Builder
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  getNLQueryParserService,
  type ParseResult,
  type QueryTemplate,
  type QueryHistory,
  type QuerySuggestion,
  type ParsedQuery,
  type TemplateCategory,
} from '@/lib/services/nl-query-parser-service';
import type { ServiceResult } from '@/lib/types/service-result';
import { ServiceResult as Result, ServiceErrorCodes } from '@/lib/types/service-result';

// ============================================================================
// PARSING
// ============================================================================

/**
 * Parse a natural language query into structured filters
 */
export async function parseNaturalLanguageQuery(params: {
  query: string;
  context?: {
    availableBrands?: string[];
    availableNarratives?: string[];
  };
}): Promise<ServiceResult<ParseResult>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();

    const service = getNLQueryParserService();
    const result = await service.parseQuery({
      query: params.query,
      organizationId: orgId,
      userId: user.id,
      context: params.context,
    });

    return Result.success(result);
  } catch (error) {
    console.error('[parseNaturalLanguageQuery] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.INTERNAL_ERROR,
      'Failed to parse natural language query'
    );
  }
}

// ============================================================================
// TEMPLATES
// ============================================================================

/**
 * Get query templates for the organization
 */
export async function getQueryTemplates(params?: {
  category?: TemplateCategory;
  limit?: number;
}): Promise<ServiceResult<QueryTemplate[]>> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const service = getNLQueryParserService();
    const templates = await service.getTemplates({
      organizationId: orgId,
      category: params?.category,
      limit: params?.limit,
    });

    return Result.success(templates);
  } catch (error) {
    console.error('[getQueryTemplates] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to get query templates'
    );
  }
}

/**
 * Create a custom query template
 */
export async function createQueryTemplate(params: {
  templateName: string;
  category: TemplateCategory;
  description?: string;
  exampleQueries: string[];
  filterConfig: ParsedQuery;
}): Promise<ServiceResult<QueryTemplate>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();

    const service = getNLQueryParserService();
    const template = await service.createTemplate({
      organizationId: orgId,
      createdBy: user.id,
      templateName: params.templateName,
      category: params.category,
      description: params.description,
      exampleQueries: params.exampleQueries,
      filterConfig: params.filterConfig,
    });

    return Result.success(template);
  } catch (error) {
    console.error('[createQueryTemplate] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to create query template'
    );
  }
}

/**
 * Use a template (increment usage count)
 */
export async function useQueryTemplate(
  templateId: string
): Promise<ServiceResult<void>> {
  try {
    await requireAuth();

    const service = getNLQueryParserService();
    await service.useTemplate(templateId);

    return Result.success(undefined);
  } catch (error) {
    console.error('[useQueryTemplate] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to use query template'
    );
  }
}

/**
 * Delete a custom template
 */
export async function deleteQueryTemplate(
  templateId: string
): Promise<ServiceResult<void>> {
  try {
    await requireAuth();

    const service = getNLQueryParserService();
    await service.deleteTemplate(templateId);

    return Result.success(undefined);
  } catch (error) {
    console.error('[deleteQueryTemplate] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to delete query template'
    );
  }
}

// ============================================================================
// HISTORY
// ============================================================================

/**
 * Get query parse history for the current user
 */
export async function getQueryHistory(params?: {
  limit?: number;
}): Promise<ServiceResult<QueryHistory[]>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();

    const service = getNLQueryParserService();
    const history = await service.getHistory({
      organizationId: orgId,
      userId: user.id,
      limit: params?.limit,
    });

    return Result.success(history);
  } catch (error) {
    console.error('[getQueryHistory] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to get query history'
    );
  }
}

/**
 * Search query history
 */
export async function searchQueryHistory(params: {
  searchTerm: string;
  limit?: number;
}): Promise<ServiceResult<QueryHistory[]>> {
  try {
    const user = await requireAuth();
    const { orgId } = await getUserOrgContext();

    const service = getNLQueryParserService();
    const history = await service.searchHistory({
      organizationId: orgId,
      userId: user.id,
      searchTerm: params.searchTerm,
      limit: params.limit,
    });

    return Result.success(history);
  } catch (error) {
    console.error('[searchQueryHistory] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to search query history'
    );
  }
}

/**
 * Update user feedback on parsed query
 */
export async function updateQueryFeedback(params: {
  historyId: string;
  accepted: boolean;
  modified?: boolean;
  finalFilters?: ParsedQuery;
}): Promise<ServiceResult<void>> {
  try {
    await requireAuth();

    const service = getNLQueryParserService();
    await service.updateFeedback({
      historyId: params.historyId,
      accepted: params.accepted,
      modified: params.modified,
      finalFilters: params.finalFilters,
    });

    return Result.success(undefined);
  } catch (error) {
    console.error('[updateQueryFeedback] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to update query feedback'
    );
  }
}

// ============================================================================
// SUGGESTIONS
// ============================================================================

/**
 * Get relevant query suggestions
 */
export async function getQuerySuggestions(params?: {
  category?: string;
  limit?: number;
}): Promise<ServiceResult<QuerySuggestion[]>> {
  try {
    await requireAuth();
    const { orgId } = await getUserOrgContext();

    const service = getNLQueryParserService();
    const suggestions = await service.getSuggestions({
      organizationId: orgId,
      category: params?.category,
      limit: params?.limit,
    });

    return Result.success(suggestions);
  } catch (error) {
    console.error('[getQuerySuggestions] Error:', error);
    return Result.fromError(
      error,
      ServiceErrorCodes.DATABASE_ERROR,
      'Failed to get query suggestions'
    );
  }
}
