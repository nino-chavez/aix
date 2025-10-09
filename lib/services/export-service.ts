/**
 * Advanced Export Service
 *
 * Export data in multiple formats: CSV, Excel, JSON, PDF
 */

import { createClient } from '@/lib/supabase/server';

// ============================================================================
// Types
// ============================================================================

export type ExportFormat = 'csv' | 'excel' | 'json' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  includeHeaders?: boolean;
  dateFormat?: 'iso' | 'locale' | 'short';
  filename?: string;
}

export interface QueryExportData {
  query_text: string;
  created_at: string;
  status: string;
  total_responses: number;
  total_citations: number;
  avg_position?: number;
  providers: string[];
}

export interface CitationExportData {
  query_text: string;
  provider: string;
  url: string;
  title: string;
  position: number;
  cited_at: string;
  domain: string;
}

export interface AnalyticsExportData {
  metric: string;
  value: number | string;
  date?: string;
  category?: string;
}

// ============================================================================
// Export Service Class
// ============================================================================

export class ExportService {
  /**
   * Export queries to various formats
   */
  async exportQueries(
    orgId: string,
    options: ExportOptions
  ): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
    try {
      const supabase = await createClient();

      // Fetch queries
      const { data: queries, error } = await supabase
        .from('llm_queries')
        .select(`
          id,
          query_text,
          created_at,
          status,
          llm_responses (
            id,
            provider,
            status,
            citations (id)
          )
        `)
        .eq('org_id', orgId)
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error || !queries) {
        return { success: false, error: error?.message || 'Failed to fetch queries' };
      }

      // Transform to export format
      const exportData: QueryExportData[] = queries.map((q: any) => {
        const responses = q.llm_responses || [];
        const totalCitations = responses.reduce(
          (sum: number, r: any) => sum + (r.citations?.length || 0),
          0
        );
        const providerSet = new Set<string>(responses.map((r: any) => r.provider as string));
        const providers: string[] = [...providerSet];

        return {
          query_text: q.query_text,
          created_at: this.formatDate(q.created_at, options.dateFormat),
          status: q.status,
          total_responses: responses.length,
          total_citations: totalCitations,
          providers: providers,
        };
      });

      // Export based on format
      switch (options.format) {
        case 'csv':
          return this.exportToCSV(exportData, options);
        case 'json':
          return this.exportToJSON(exportData, options);
        case 'excel':
          return this.exportToExcel(exportData, options);
        case 'pdf':
          return this.exportToPDF(exportData, options);
        default:
          return { success: false, error: 'Unsupported format' };
      }
    } catch (err) {
      console.error('Error exporting queries:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Export citations to various formats
   */
  async exportCitations(
    orgId: string,
    options: ExportOptions & { domain?: string; dateRange?: { start: Date; end: Date } }
  ): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
    try {
      const supabase = await createClient();

      // Build query
      let query = supabase
        .from('citations')
        .select(`
          url,
          title,
          position,
          created_at,
          llm_responses!inner (
            provider,
            llm_queries!inner (
              query_text,
              org_id
            )
          )
        `)
        .eq('llm_responses.llm_queries.org_id', orgId)
        .order('created_at', { ascending: false })
        .limit(5000);

      if (options.domain) {
        query = query.ilike('url', `%${options.domain}%`);
      }

      if (options.dateRange) {
        query = query
          .gte('created_at', options.dateRange.start.toISOString())
          .lte('created_at', options.dateRange.end.toISOString());
      }

      const { data: citations, error } = await query;

      if (error || !citations) {
        return { success: false, error: error?.message || 'Failed to fetch citations' };
      }

      // Transform to export format
      const exportData: CitationExportData[] = citations.map((c: any) => ({
        query_text: c.llm_responses.llm_queries.query_text,
        provider: c.llm_responses.provider,
        url: c.url,
        title: c.title,
        position: c.position,
        cited_at: this.formatDate(c.created_at, options.dateFormat),
        domain: new URL(c.url).hostname,
      }));

      // Export based on format
      switch (options.format) {
        case 'csv':
          return this.exportToCSV(exportData, options);
        case 'json':
          return this.exportToJSON(exportData, options);
        case 'excel':
          return this.exportToExcel(exportData, options);
        case 'pdf':
          return this.exportToPDF(exportData, options);
        default:
          return { success: false, error: 'Unsupported format' };
      }
    } catch (err) {
      console.error('Error exporting citations:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  /**
   * Export analytics summary
   */
  async exportAnalyticsSummary(
    orgId: string,
    options: ExportOptions
  ): Promise<{ success: boolean; data?: string | Uint8Array; filename?: string; error?: string }> {
    try {
      const supabase = await createClient();

      // Get summary metrics
      const { data: queries } = await supabase
        .from('llm_queries')
        .select('id')
        .eq('org_id', orgId);

      const { data: responses } = await supabase
        .from('llm_responses')
        .select('id, llm_queries!inner(org_id)')
        .eq('llm_queries.org_id', orgId);

      const { data: citations } = await supabase
        .from('citations')
        .select('id, llm_responses!inner(llm_queries!inner(org_id))')
        .eq('llm_responses.llm_queries.org_id', orgId);

      const exportData: AnalyticsExportData[] = [
        { metric: 'Total Queries', value: queries?.length || 0 },
        { metric: 'Total Responses', value: responses?.length || 0 },
        { metric: 'Total Citations', value: citations?.length || 0 },
        { metric: 'Avg Citations per Query', value: queries?.length ? (citations?.length || 0) / queries.length : 0 },
        { metric: 'Export Date', value: new Date().toISOString() },
      ];

      // Export based on format
      switch (options.format) {
        case 'csv':
          return this.exportToCSV(exportData, options);
        case 'json':
          return this.exportToJSON(exportData, options);
        default:
          return { success: false, error: 'Format not supported for analytics summary' };
      }
    } catch (err) {
      console.error('Error exporting analytics:', err);
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Unknown error'
      };
    }
  }

  // ============================================================================
  // Format Converters
  // ============================================================================

  /**
   * Export to CSV format
   */
  private exportToCSV(
    data: any[],
    options: ExportOptions
  ): { success: boolean; data: string; filename: string } {
    if (data.length === 0) {
      return {
        success: true,
        data: '',
        filename: options.filename || 'export.csv'
      };
    }

    // Get headers from first row
    const headers = Object.keys(data[0]);

    // Build CSV
    const rows = [
      ...(options.includeHeaders !== false ? [headers.join(',')] : []),
      ...data.map((row) =>
        headers.map((header) => {
          const value = row[header];
          // Escape values containing commas, quotes, or newlines
          if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          if (Array.isArray(value)) {
            return `"${value.join('; ')}"`;
          }
          return value;
        }).join(',')
      ),
    ];

    return {
      success: true,
      data: rows.join('\n'),
      filename: options.filename || 'export.csv'
    };
  }

  /**
   * Export to JSON format
   */
  private exportToJSON(
    data: any[],
    options: ExportOptions
  ): { success: boolean; data: string; filename: string } {
    return {
      success: true,
      data: JSON.stringify(data, null, 2),
      filename: options.filename || 'export.json'
    };
  }

  /**
   * Export to Excel format (XLSX)
   * Note: Requires external library like xlsx or exceljs
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
  private exportToExcel(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _data: any[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _options: ExportOptions
  ): { success: boolean; error: string } {
    // TODO: Implement Excel export using xlsx library
    // For now, return CSV as fallback
    return {
      success: false,
      error: 'Excel export not yet implemented. Use CSV format instead.'
    };
  }

  /**
   * Export to PDF format
   * Note: Requires external library like pdfkit or jspdf
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-explicit-any
  private exportToPDF(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _data: any[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _options: ExportOptions
  ): { success: boolean; error: string } {
    // TODO: Implement PDF export using pdfkit or jspdf
    return {
      success: false,
      error: 'PDF export not yet implemented. Use CSV or JSON format instead.'
    };
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Format date based on options
   */
  private formatDate(dateString: string, format?: 'iso' | 'locale' | 'short'): string {
    const date = new Date(dateString);

    switch (format) {
      case 'locale':
        return date.toLocaleString();
      case 'short':
        return date.toLocaleDateString();
      case 'iso':
      default:
        return date.toISOString();
    }
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

export const exportService = new ExportService();
