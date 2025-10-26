/**
 * Structured Data Audit Service
 * Phase 8: Source Intelligence - Week 2
 *
 * CRUD operations and analysis for structured data audits
 */

import { createClient } from '@/lib/supabase/server';
import { extractStructuredDataFromUrl, batchExtractStructuredData } from './json-ld-extraction-service';
import { validateSchema, calculateQualityScore, aggregateErrors } from './schema-validation-service';
import type {
  StructuredDataAudit,
  StructuredDataAuditRow,
  CreateAuditInput,
  UpdateAuditInput,
  AuditUrlsInput,
  AuditFilters,
  AggregateAuditResult,
  SchemaType,
} from '@/types/structured-data';
import { createStructuredDataError } from '@/types/structured-data';

// =====================================================
// Mapping Functions (camelCase ↔ snake_case)
// =====================================================

function mapRowToAudit(row: StructuredDataAuditRow): StructuredDataAudit {
  return {
    id: row.id,
    organizationId: row.organization_id,
    url: row.url,
    pageTitle: row.page_title,
    schemaType: row.schema_type as SchemaType | undefined,
    jsonLd: row.json_ld,
    markupFormat: row.markup_format as any,
    isValid: row.is_valid,
    validationErrors: row.validation_errors,
    validationWarnings: row.validation_warnings,
    qualityScore: row.quality_score,
    completenessScore: row.completeness_score,
    richnessScore: row.richness_score,
    auditDate: row.audit_date,
    lastChecked: row.last_checked,
    auditVersion: row.audit_version,
    metadata: row.metadata,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// =====================================================
// CRUD Functions
// =====================================================

/**
 * Create audit record
 */
export async function createAudit(input: CreateAuditInput): Promise<StructuredDataAudit> {
  const supabase = await createClient();

  console.log('[Structured Data Audit] Creating audit for URL:', input.url);

  const { data, error } = await supabase
    .from('structured_data_audits')
    .insert({
      organization_id: input.organizationId,
      url: input.url,
      page_title: input.pageTitle ?? null,
      schema_type: input.schemaType ?? null,
      json_ld: input.jsonLd ?? null,
      markup_format: input.markupFormat ?? null,
      is_valid: input.isValid,
      validation_errors: input.validationErrors as any,
      validation_warnings: input.validationWarnings as any,
      quality_score: input.qualityScore ?? null,
      completeness_score: input.completenessScore ?? null,
      richness_score: input.richnessScore ?? null,
      metadata: input.metadata ?? {},
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw createStructuredDataError('DATABASE_ERROR', `Audit for URL "${input.url}" already exists`);
    }

    console.error('[Structured Data Audit] Create error:', error);
    throw createStructuredDataError('DATABASE_ERROR', `Failed to create audit: ${error.message}`);
  }

  console.log('[Structured Data Audit] Created:', data.id);

  return mapRowToAudit(data as StructuredDataAuditRow);
}

/**
 * Get audit by ID
 */
export async function getAudit(id: string, organizationId: string): Promise<StructuredDataAudit | null> {
  const supabase = await createClient();

  console.log('[Structured Data Audit] Getting audit:', id);

  const { data, error } = await supabase
    .from('structured_data_audits')
    .select('*')
    .eq('id', id)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }

    console.error('[Structured Data Audit] Get error:', error);
    throw createStructuredDataError('DATABASE_ERROR', `Failed to get audit: ${error.message}`);
  }

  return data ? mapRowToAudit(data as StructuredDataAuditRow) : null;
}

/**
 * Get audit by URL
 */
export async function getAuditByUrl(url: string, organizationId: string): Promise<StructuredDataAudit | null> {
  const supabase = await createClient();

  console.log('[Structured Data Audit] Getting audit by URL:', url);

  const { data, error } = await supabase
    .from('structured_data_audits')
    .select('*')
    .eq('url', url)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }

    console.error('[Structured Data Audit] Get by URL error:', error);
    throw createStructuredDataError('DATABASE_ERROR', `Failed to get audit: ${error.message}`);
  }

  return data ? mapRowToAudit(data as StructuredDataAuditRow) : null;
}

/**
 * List audits with filters
 */
export async function listAudits(filters: AuditFilters): Promise<StructuredDataAudit[]> {
  const supabase = await createClient();

  console.log('[Structured Data Audit] Listing audits:', filters);

  let query = supabase
    .from('structured_data_audits')
    .select('*')
    .eq('organization_id', filters.organizationId);

  // Apply filters
  if (filters.schemaType) {
    query = query.eq('schema_type', filters.schemaType);
  }

  if (filters.isValid !== undefined) {
    query = query.eq('is_valid', filters.isValid);
  }

  if (filters.minQualityScore !== undefined) {
    query = query.gte('quality_score', filters.minQualityScore);
  }

  // Order by quality score (highest first)
  query = query.order('quality_score', { ascending: false, nullsFirst: false });

  // Pagination
  if (filters.limit !== undefined) {
    query = query.limit(filters.limit);
  }

  if (filters.offset !== undefined) {
    query = query.range(filters.offset, filters.offset + (filters.limit ?? 50) - 1);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[Structured Data Audit] List error:', error);
    throw createStructuredDataError('DATABASE_ERROR', `Failed to list audits: ${error.message}`);
  }

  return data.map((row: StructuredDataAuditRow) => mapRowToAudit(row));
}

/**
 * Update audit
 */
export async function updateAudit(
  id: string,
  organizationId: string,
  input: UpdateAuditInput
): Promise<StructuredDataAudit> {
  const supabase = await createClient();

  console.log('[Structured Data Audit] Updating audit:', id);

  const { data, error} = await supabase
    .from('structured_data_audits')
    .update({
      page_title: input.pageTitle,
      schema_type: input.schemaType,
      json_ld: input.jsonLd,
      is_valid: input.isValid,
      validation_errors: input.validationErrors as any,
      validation_warnings: input.validationWarnings as any,
      quality_score: input.qualityScore,
      completeness_score: input.completenessScore,
      richness_score: input.richnessScore,
      last_checked: input.lastChecked ?? new Date().toISOString(),
      metadata: input.metadata,
    })
    .eq('id', id)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw createStructuredDataError('AUDIT_NOT_FOUND', `Audit with ID "${id}" not found`);
    }

    console.error('[Structured Data Audit] Update error:', error);
    throw createStructuredDataError('DATABASE_ERROR', `Failed to update audit: ${error.message}`);
  }

  console.log('[Structured Data Audit] Updated:', id);

  return mapRowToAudit(data as StructuredDataAuditRow);
}

/**
 * Delete audit
 */
export async function deleteAudit(id: string, organizationId: string): Promise<void> {
  const supabase = await createClient();

  console.log('[Structured Data Audit] Deleting audit:', id);

  const { error } = await supabase
    .from('structured_data_audits')
    .delete()
    .eq('id', id)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('[Structured Data Audit] Delete error:', error);
    throw createStructuredDataError('DATABASE_ERROR', `Failed to delete audit: ${error.message}`);
  }

  console.log('[Structured Data Audit] Deleted:', id);
}

// =====================================================
// Audit Workflow Functions
// =====================================================

/**
 * Audit single URL (extract + validate + save)
 */
export async function auditUrl(
  url: string,
  organizationId: string,
  options: { timeout?: number; validateSchema?: boolean } = {}
): Promise<StructuredDataAudit> {
  const { timeout = 10000, validateSchema: shouldValidate = true } = options;

  console.log('[Structured Data Audit] Auditing URL:', url);

  // Extract structured data
  const extracted = await extractStructuredDataFromUrl(url, { timeout, extractAll: false });

  // If no structured data found, create empty audit
  if (extracted.items.length === 0) {
    return await createAudit({
      organizationId,
      url,
      pageTitle: extracted.pageTitle,
      isValid: false,
      validationErrors: [
        {
          field: '@type',
          message: 'No structured data found on page',
          severity: 'error',
        },
      ],
      validationWarnings: [],
      qualityScore: 0,
    });
  }

  // Take first item
  const item = extracted.items[0];

  // Validate if enabled
  let validation;
  if (shouldValidate) {
    validation = validateSchema(item.data, item.schemaType);
  } else {
    validation = {
      isValid: true,
      schemaType: item.schemaType,
      errors: [],
      warnings: [],
      requiredFieldsPresent: [],
      requiredFieldsMissing: [],
      optionalFieldsPresent: [],
      completenessScore: 100,
      richnessScore: 100,
    };
  }

  // Calculate quality score
  const qualityScore = calculateQualityScore(validation);

  // Check if audit already exists
  const existing = await getAuditByUrl(url, organizationId);

  if (existing) {
    // Update existing audit
    return await updateAudit(existing.id, organizationId, {
      pageTitle: extracted.pageTitle,
      schemaType: item.schemaType,
      jsonLd: item.data,
      isValid: validation.isValid,
      validationErrors: validation.errors,
      validationWarnings: validation.warnings,
      qualityScore,
      completenessScore: validation.completenessScore,
      richnessScore: validation.richnessScore,
      lastChecked: new Date().toISOString(),
    });
  }

  // Create new audit
  return await createAudit({
    organizationId,
    url,
    pageTitle: extracted.pageTitle,
    schemaType: item.schemaType,
    jsonLd: item.data,
    markupFormat: item.format,
    isValid: validation.isValid,
    validationErrors: validation.errors,
    validationWarnings: validation.warnings,
    qualityScore,
    completenessScore: validation.completenessScore,
    richnessScore: validation.richnessScore,
  });
}

/**
 * Audit multiple URLs (batch)
 */
export async function auditUrls(input: AuditUrlsInput): Promise<StructuredDataAudit[]> {
  const { organizationId, urls, options = {} } = input;
  const { timeout = 10000, validateSchema: shouldValidate = true } = options;

  console.log('[Structured Data Audit] Batch auditing', urls.length, 'URLs');

  const results: StructuredDataAudit[] = [];

  // Extract all URLs in batch
  const extracted = await batchExtractStructuredData(urls, { timeout, extractAll: false, concurrency: 5 });

  // Process each extracted result
  for (let i = 0; i < extracted.length; i++) {
    const item = extracted[i];
    const url = urls[i];

    try {
      // If no structured data found
      if (item.items.length === 0) {
        const audit = await createAudit({
          organizationId,
          url,
          pageTitle: item.pageTitle,
          isValid: false,
          validationErrors: [
            {
              field: '@type',
              message: 'No structured data found on page',
              severity: 'error',
            },
          ],
          validationWarnings: [],
          qualityScore: 0,
        });

        results.push(audit);
        continue;
      }

      // Take first item
      const firstItem = item.items[0];

      // Validate if enabled
      let validation;
      if (shouldValidate) {
        validation = validateSchema(firstItem.data, firstItem.schemaType);
      } else {
        validation = {
          isValid: true,
          schemaType: firstItem.schemaType,
          errors: [],
          warnings: [],
          requiredFieldsPresent: [],
          requiredFieldsMissing: [],
          optionalFieldsPresent: [],
          completenessScore: 100,
          richnessScore: 100,
        };
      }

      // Calculate quality score
      const qualityScore = calculateQualityScore(validation);

      // Create or update audit
      const existing = await getAuditByUrl(url, organizationId);

      if (existing) {
        const audit = await updateAudit(existing.id, organizationId, {
          pageTitle: item.pageTitle,
          schemaType: firstItem.schemaType,
          jsonLd: firstItem.data,
          isValid: validation.isValid,
          validationErrors: validation.errors,
          validationWarnings: validation.warnings,
          qualityScore,
          completenessScore: validation.completenessScore,
          richnessScore: validation.richnessScore,
          lastChecked: new Date().toISOString(),
        });

        results.push(audit);
      } else {
        const audit = await createAudit({
          organizationId,
          url,
          pageTitle: item.pageTitle,
          schemaType: firstItem.schemaType,
          jsonLd: firstItem.data,
          markupFormat: firstItem.format,
          isValid: validation.isValid,
          validationErrors: validation.errors,
          validationWarnings: validation.warnings,
          qualityScore,
          completenessScore: validation.completenessScore,
          richnessScore: validation.richnessScore,
        });

        results.push(audit);
      }
    } catch (error) {
      console.error('[Structured Data Audit] Error auditing URL:', url, error);
      // Continue with next URL
    }
  }

  console.log('[Structured Data Audit] Batch complete:', results.length, 'audits');

  return results;
}

// =====================================================
// Analysis Functions
// =====================================================

/**
 * Analyze aggregate audit results
 */
export async function analyzeAggregateResults(organizationId: string): Promise<AggregateAuditResult> {
  console.log('[Structured Data Audit] Analyzing aggregate results for:', organizationId);

  const allAudits = await listAudits({ organizationId });

  const totalPages = allAudits.length;
  const pagesWithStructuredData = allAudits.filter((a) => a.jsonLd !== undefined && a.jsonLd !== null).length;
  const pagesWithoutStructuredData = totalPages - pagesWithStructuredData;
  const coveragePercentage = totalPages > 0 ? Math.round((pagesWithStructuredData / totalPages) * 100) : 0;

  const validPages = allAudits.filter((a) => a.isValid).length;
  const invalidPages = totalPages - validPages;
  const validationRate = totalPages > 0 ? Math.round((validPages / totalPages) * 100) : 0;

  // Calculate average scores
  const auditsWithScores = allAudits.filter((a) => a.qualityScore !== undefined && a.qualityScore !== null);
  const averageQualityScore = auditsWithScores.length > 0
    ? Math.round(auditsWithScores.reduce((sum, a) => sum + a.qualityScore!, 0) / auditsWithScores.length)
    : 0;

  const averageCompletenessScore = auditsWithScores.length > 0
    ? Math.round(auditsWithScores.reduce((sum, a) => sum + (a.completenessScore ?? 0), 0) / auditsWithScores.length)
    : 0;

  const averageRichnessScore = auditsWithScores.length > 0
    ? Math.round(auditsWithScores.reduce((sum, a) => sum + (a.richnessScore ?? 0), 0) / auditsWithScores.length)
    : 0;

  // Schema type distribution
  const schemaTypeCounts = new Map<SchemaType, number>();
  for (const audit of allAudits) {
    if (audit.schemaType) {
      schemaTypeCounts.set(audit.schemaType, (schemaTypeCounts.get(audit.schemaType) || 0) + 1);
    }
  }

  const schemaTypeDistribution = Array.from(schemaTypeCounts.entries())
    .map(([schemaType, count]) => ({
      schemaType,
      count,
      percentage: Math.round((count / totalPages) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  // Common errors
  const allValidations = allAudits.map((a) => ({
    isValid: a.isValid,
    schemaType: a.schemaType!,
    errors: a.validationErrors,
    warnings: a.validationWarnings,
    requiredFieldsPresent: [],
    requiredFieldsMissing: [],
    optionalFieldsPresent: [],
    completenessScore: a.completenessScore ?? 0,
    richnessScore: a.richnessScore ?? 0,
  }));

  const commonErrors = aggregateErrors(allValidations).slice(0, 10);

  // Generate recommendations
  const recommendations = generateRecommendations({
    coveragePercentage,
    validationRate,
    averageQualityScore,
    averageCompletenessScore,
    averageRichnessScore,
    commonErrors,
  });

  return {
    organizationId,
    totalPages,
    pagesWithStructuredData,
    pagesWithoutStructuredData,
    coveragePercentage,
    validPages,
    invalidPages,
    validationRate,
    averageQualityScore,
    averageCompletenessScore,
    averageRichnessScore,
    schemaTypeDistribution,
    commonErrors,
    recommendations,
  };
}

/**
 * Generate recommendations based on aggregate analysis
 */
function generateRecommendations(metrics: {
  coveragePercentage: number;
  validationRate: number;
  averageQualityScore: number;
  averageCompletenessScore: number;
  averageRichnessScore: number;
  commonErrors: Array<{ field: string; message: string; count: number }>;
}): string[] {
  const recommendations: string[] = [];

  // Coverage recommendations
  if (metrics.coveragePercentage < 50) {
    recommendations.push(
      `Low structured data coverage (${metrics.coveragePercentage}%). Add Schema.org markup to ${100 - metrics.coveragePercentage}% of pages.`
    );
  } else if (metrics.coveragePercentage < 80) {
    recommendations.push(
      `Moderate structured data coverage (${metrics.coveragePercentage}%). Aim for 80%+ coverage for optimal AI visibility.`
    );
  }

  // Validation recommendations
  if (metrics.validationRate < 70) {
    recommendations.push(
      `Low validation rate (${metrics.validationRate}%). Fix validation errors to improve AI visibility.`
    );
  }

  // Quality score recommendations
  if (metrics.averageQualityScore < 60) {
    recommendations.push(
      `Low average quality score (${metrics.averageQualityScore}). Focus on adding required and recommended fields.`
    );
  }

  // Completeness recommendations
  if (metrics.averageCompletenessScore < 80) {
    recommendations.push(
      `Low completeness score (${metrics.averageCompletenessScore}%). Add missing required fields to improve Schema.org compliance.`
    );
  }

  // Richness recommendations
  if (metrics.averageRichnessScore < 50) {
    recommendations.push(
      `Low richness score (${metrics.averageRichnessScore}%). Add recommended optional fields for richer structured data.`
    );
  }

  // Common error recommendations
  if (metrics.commonErrors.length > 0) {
    const topError = metrics.commonErrors[0];
    recommendations.push(
      `Most common error: "${topError.message}" (${topError.count} occurrences). Fix this error across all pages.`
    );
  }

  return recommendations.slice(0, 5);
}
