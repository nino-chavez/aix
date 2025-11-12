/**
 * Server actions for exporting citation data
 */

'use server';

import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { getTopDomains, getProviderMetrics } from './analytics';

export interface ExportOptions {
  format: 'csv' | 'json';
  dataType: 'domains' | 'providers' | 'all';
  limit?: number;
}

/**
 * Export citation data in specified format
 */
export async function exportData(options: ExportOptions): Promise<{
  success: boolean;
  data?: string;
  filename?: string;
  error?: string;
}> {
  try {
    await getUserOrgContext();
    let exportData: unknown;
    let filename: string;

    // Fetch data based on type
    if (options.dataType === 'domains') {
      const result = await getTopDomains({ limit: options.limit || 100 });
      if (!result.success || !result.data) {
        throw new Error('Failed to fetch domain data');
      }
      exportData = result.data;
      filename = `citation-domains-${Date.now()}.${options.format}`;
    } else if (options.dataType === 'providers') {
      const result = await getProviderMetrics();
      if (!result.success || !result.data) {
        throw new Error('Failed to fetch provider data');
      }
      exportData = result.data;
      filename = `citation-providers-${Date.now()}.${options.format}`;
    } else {
      // Export all data
      const [domains, providers] = await Promise.all([
        getTopDomains({ limit: options.limit || 100 }),
        getProviderMetrics(),
      ]);

      if (!domains.success || !providers.success) {
        throw new Error('Failed to fetch export data');
      }

      exportData = {
        domains: domains.data,
        providers: providers.data,
        exportedAt: new Date().toISOString(),
      };
      filename = `citation-analytics-${Date.now()}.${options.format}`;
    }

    // Format data
    let formattedData: string;
    if (options.format === 'json') {
      formattedData = JSON.stringify(exportData, null, 2);
    } else {
      // CSV format
      formattedData = convertToCSV(exportData);
    }

    return {
      success: true,
      data: formattedData,
      filename,
    };
  } catch (error) {
    console.error('Export error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed',
    };
  }
}

/**
 * Escape CSV value to handle special characters
 */
function escapeCSVValue(value: unknown): string {
  if (value === null || value === undefined) return '';

  let stringValue = String(value);

  // If value contains comma, quote, or newline, wrap in quotes and escape internal quotes
  if (
    stringValue.includes(',') ||
    stringValue.includes('"') ||
    stringValue.includes('\n') ||
    stringValue.includes('\r')
  ) {
    // Escape quotes by doubling them (CSV standard)
    stringValue = stringValue.replace(/"/g, '""');
    return `"${stringValue}"`;
  }

  return stringValue;
}

/**
 * Convert data to CSV format
 */
function convertToCSV(data: unknown): string {
  if (!data || typeof data !== 'object') {
    return '';
  }

  if (Array.isArray(data)) {
    if (data.length === 0) return '';

    // Get headers from first object
    const headers = Object.keys(data[0]);
    const csvRows = [headers.map(escapeCSVValue).join(',')];

    // Add data rows
    for (const row of data) {
      const values = headers.map((header) => {
        const value = (row as Record<string, unknown>)[header];
        // Handle arrays (like providers)
        if (Array.isArray(value)) {
          return escapeCSVValue(value.join('; '));
        }
        return escapeCSVValue(value);
      });
      csvRows.push(values.join(','));
    }

    return csvRows.join('\n');
  }

  // Handle nested object (e.g., {domains: [...], providers: [...]})
  let csv = '';
  for (const [key, value] of Object.entries(data)) {
    if (Array.isArray(value)) {
      csv += `\n# ${key.toUpperCase()}\n`;
      csv += convertToCSV(value);
      csv += '\n';
    }
  }
  return csv;
}
