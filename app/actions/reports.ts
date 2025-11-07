/**
 * Server actions for report generation
 * P0-005: Client-Facing Report Generation
 */

'use server';

import { createClient } from '@/lib/supabase/server';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  generateQueryReport,
  generateQueryReportFilename,
  type QueryReportData,
  type QueryReportOptions,
} from '@/lib/services/query-report-service.tsx';

/**
 * Generate PDF report from query data
 */
export async function generateReportFromQuery(
  queryId: string,
  options: QueryReportOptions = {}
): Promise<{
  success: boolean;
  data?: string; // Base64 encoded PDF
  filename?: string;
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Fetch query data with responses and citations
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select(`
        id,
        query_text,
        created_at,
        created_by
      `)
      .eq('id', queryId)
      .single();

    if (queryError || !query) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Verify user owns this query
    if (query.created_by !== userId) {
      return {
        success: false,
        error: 'Access denied',
      };
    }

    // Fetch responses with citations
    const { data: responses, error: responsesError } = await supabase
      .from('llm_responses')
      .select(`
        id,
        provider,
        model,
        response_text,
        cost,
        latency_ms,
        tokens_input,
        tokens_output,
        created_at,
        citations (
          id,
          url,
          domain,
          title,
          snippet,
          position
        )
      `)
      .eq('query_id', queryId)
      .order('created_at', { ascending: true });

    if (responsesError) {
      console.error('Error fetching responses:', responsesError);
      return {
        success: false,
        error: 'Failed to fetch query responses',
      };
    }

    if (!responses || responses.length === 0) {
      return {
        success: false,
        error: 'No responses found for this query',
      };
    }

    // Calculate summary statistics
    const totalCost = responses.reduce((sum, r) => sum + (r.cost || 0), 0);
    const totalCitations = responses.reduce(
      (sum, r) => sum + (r.citations?.length || 0),
      0
    );
    const totalProviders = new Set(responses.map((r) => r.provider)).size;
    const avgLatency =
      responses.reduce((sum, r) => sum + (r.latency_ms || 0), 0) / responses.length;

    // Transform data to report format
    const reportData: QueryReportData = {
      query: {
        id: query.id,
        queryText: query.query_text,
        createdAt: query.created_at,
      },
      responses: responses.map((response: any) => ({
        provider: response.provider,
        model: response.model,
        responseText: response.response_text,
        cost: response.cost || 0,
        latencyMs: response.latency_ms || 0,
        tokensInput: response.tokens_input || 0,
        tokensOutput: response.tokens_output || 0,
        citations: (response.citations || []).map((citation: any) => ({
          url: citation.url,
          domain: citation.domain,
          title: citation.title,
          snippet: citation.snippet,
          position: citation.position,
        })),
      })),
      summary: {
        totalCost,
        totalCitations,
        totalProviders,
        avgLatency,
      },
    };

    // Generate PDF
    const pdfBlob = await generateQueryReport(reportData, options);

    // Convert blob to base64
    const arrayBuffer = await pdfBlob.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    // Generate filename
    const filename = generateQueryReportFilename(
      queryId,
      options.branding?.clientName
    );

    return {
      success: true,
      data: base64,
      filename,
    };
  } catch (error) {
    console.error('Generate report error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate report',
    };
  }
}

/**
 * Generate report preview data (without PDF generation)
 * Useful for showing what will be in the report before generating
 */
export async function getReportPreviewData(queryId: string): Promise<{
  success: boolean;
  data?: {
    queryText: string;
    totalProviders: number;
    totalCitations: number;
    totalCost: number;
    createdAt: string;
  };
  error?: string;
}> {
  try {
    const { userId } = await getUserOrgContext();
    const supabase = await createClient();

    // Fetch query
    const { data: query, error: queryError } = await supabase
      .from('llm_queries')
      .select('id, query_text, created_at, created_by')
      .eq('id', queryId)
      .single();

    if (queryError || !query || query.created_by !== userId) {
      return {
        success: false,
        error: 'Query not found',
      };
    }

    // Fetch response count and citation count
    const { data: responses } = await supabase
      .from('llm_responses')
      .select('provider, cost, citations(id)')
      .eq('query_id', queryId);

    if (!responses) {
      return {
        success: false,
        error: 'No data available',
      };
    }

    const totalProviders = new Set(responses.map((r) => r.provider)).size;
    const totalCitations = responses.reduce(
      (sum, r) => sum + ((r.citations as any)?.length || 0),
      0
    );
    const totalCost = responses.reduce((sum, r) => sum + (r.cost || 0), 0);

    return {
      success: true,
      data: {
        queryText: query.query_text,
        totalProviders,
        totalCitations,
        totalCost,
        createdAt: query.created_at,
      },
    };
  } catch (error) {
    console.error('Get report preview error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get report preview',
    };
  }
}

// =============================================================================
// Query Report Templates (P1-028)
// =============================================================================

export interface QueryReportTemplate {
  id: string;
  orgId: string;
  name: string;
  description: string | null;
  options: QueryReportOptions;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

function transformQueryReportTemplate(row: any): QueryReportTemplate {
  return {
    id: row.id,
    orgId: row.org_id,
    name: row.name,
    description: row.description,
    options: (row.options || {}) as QueryReportOptions,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Get saved report templates for the current organization.
 */
export async function getQueryReportTemplates(): Promise<{
  success: boolean;
  data?: QueryReportTemplate[];
  error?: string;
}> {
  try {
    const { orgId } = await getUserOrgContext();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_report_templates')
      .select('*')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return {
      success: true,
      data: (data || []).map(transformQueryReportTemplate),
    };
  } catch (error) {
    console.error('Get query report templates error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to load report templates',
    };
  }
}

interface SaveQueryReportTemplateParams {
  name: string;
  description?: string;
  options: QueryReportOptions;
}

/**
 * Save a new report template for the organization.
 */
export async function createQueryReportTemplate({
  name,
  description,
  options,
}: SaveQueryReportTemplateParams): Promise<{
  success: boolean;
  data?: QueryReportTemplate;
  error?: string;
}> {
  try {
    const { orgId, userId, role } = await getUserOrgContext();
    if (!['admin', 'editor'].includes(role)) {
      return {
        success: false,
        error: 'You do not have permission to create report templates',
      };
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from('query_report_templates')
      .insert({
        org_id: orgId,
        created_by: userId,
        name: name.trim(),
        description: description?.trim() || null,
        options,
      })
      .select()
      .single();

    if (error || !data) {
      return {
        success: false,
        error: error?.message || 'Failed to create report template',
      };
    }

    return {
      success: true,
      data: transformQueryReportTemplate(data),
    };
  } catch (error) {
    console.error('Create query report template error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create report template',
    };
  }
}

interface UpdateQueryReportTemplateParams {
  templateId: string;
  name?: string;
  description?: string | null;
  options?: QueryReportOptions;
}

/**
 * Update an existing report template.
 */
export async function updateQueryReportTemplate({
  templateId,
  name,
  description,
  options,
}: UpdateQueryReportTemplateParams): Promise<{
  success: boolean;
  data?: QueryReportTemplate;
  error?: string;
}> {
  try {
    const { orgId, role } = await getUserOrgContext();
    if (!['admin', 'editor'].includes(role)) {
      return {
        success: false,
        error: 'You do not have permission to update report templates',
      };
    }

    const supabase = await createClient();

    const updatePayload: Record<string, unknown> = {};
    if (name !== undefined) updatePayload.name = name.trim();
    if (description !== undefined) updatePayload.description = description?.trim() || null;
    if (options !== undefined) updatePayload.options = options;

    const { data, error } = await supabase
      .from('query_report_templates')
      .update(updatePayload)
      .eq('id', templateId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error || !data) {
      return {
        success: false,
        error: error?.message || 'Failed to update report template',
      };
    }

    return {
      success: true,
      data: transformQueryReportTemplate(data),
    };
  } catch (error) {
    console.error('Update query report template error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update report template',
    };
  }
}

/**
 * Delete a report template.
 */
export async function deleteQueryReportTemplate(
  templateId: string
): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const { orgId, role } = await getUserOrgContext();
    if (!['admin', 'editor'].includes(role)) {
      return {
        success: false,
        error: 'You do not have permission to delete report templates',
      };
    }

    const supabase = await createClient();

    const { error } = await supabase
      .from('query_report_templates')
      .delete()
      .eq('id', templateId)
      .eq('org_id', orgId);

    if (error) {
      return {
        success: false,
        error: error.message,
      };
    }

    return { success: true };
  } catch (error) {
    console.error('Delete query report template error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete report template',
    };
  }
}
