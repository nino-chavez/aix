/**
 * Server actions for exporting analytics dashboard data
 * P1-009: Export from Analytics Dashboard
 */

'use server';

import { requireAuth } from '@/lib/auth/server-auth';
import {
  getDashboardSummary,
  getTopDomains,
  getProviderMetrics,
  getCitationTrends,
} from './analytics';
import type {
  DashboardSummary,
  DomainChartData,
  ProviderMetrics,
  CitationTrendData,
} from './analytics';
import {
  resolveAnalyticsPeriod,
  ANALYTICS_PERIOD_OPTIONS,
  type AnalyticsPeriodKey,
} from '@/lib/analytics/periods';

export interface AnalyticsExportData {
  summary: DashboardSummary;
  providerMetrics: Array<{
    provider: string;
    citationsPerQuery: number;
    costPerCitation: number;
    avgLatency: number;
    uniqueDomains: number;
    totalCitations: number;
    totalCost: number;
  }>;
  topDomains: Array<DomainChartData>;
  citationTrends: Array<CitationTrendData>;
  exportedAt: string;
  periodLabel: string;
  compare: boolean;
}

/**
 * Export analytics dashboard data
 */
export async function exportAnalyticsDashboard(
  format: 'csv' | 'json' = 'json',
  options?: {
    periodKey?: AnalyticsPeriodKey;
    compare?: boolean;
  }
): Promise<{
  success: boolean;
  data?: string | Uint8Array;
  filename?: string;
  error?: string;
}> {
  try {
    await requireAuth();

    const periodOption = resolveAnalyticsPeriod(options?.periodKey);
    const compare = options?.compare ?? true;
    const periodDays = ANALYTICS_PERIOD_OPTIONS[periodOption.key].days;

    // Fetch all dashboard data
    const [summaryResult, domainsResult, providersResult, trendsResult] = await Promise.all([
      getDashboardSummary({ periodKey: periodOption.key, compare }),
      getTopDomains({ limit: 100, periodKey: periodOption.key }),
      getProviderMetrics({ periodKey: periodOption.key }),
      getCitationTrends({ periodKey: periodOption.key, days: periodDays }),
    ]);

    if (!summaryResult.success || !summaryResult.data) {
      return {
        success: false,
        error: 'Failed to fetch dashboard summary',
      };
    }

    const exportData: AnalyticsExportData = {
      summary: summaryResult.data,
      providerMetrics:
        providersResult.success && providersResult.data
          ? providersResult.data.map((p) => ({
              provider: p.provider,
              citationsPerQuery: p.citationsPerQuery,
              costPerCitation: p.costPerCitation,
              avgLatency: p.avgLatency,
              uniqueDomains: p.uniqueDomains,
              totalCitations: p.totalCitations,
              totalCost: p.totalCost,
            }))
          : [],
      topDomains: domainsResult.success && domainsResult.data ? domainsResult.data : [],
      citationTrends: trendsResult.success && trendsResult.data ? trendsResult.data : [],
      exportedAt: new Date().toISOString(),
      periodLabel: periodOption.label,
      compare,
    };

    if (format === 'json') {
      const json = JSON.stringify(exportData, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      return {
        success: true,
        data: json,
        filename: `analytics-dashboard-${new Date().toISOString().split('T')[0]}.json`,
      };
    } else {
      // CSV format
      const csvRows: string[] = [];
      
      // Summary section
      const formatPercent = (value?: number | null) =>
        value !== undefined && value !== null ? `${value.toFixed(1)}%` : 'n/a';

      const formatNumber = (value: number, precision: number = 0) =>
        precision > 0 ? value.toFixed(precision) : value;

      csvRows.push('Summary');
      csvRows.push(`Period,${exportData.periodLabel}`);
      csvRows.push(`Comparison Enabled,${exportData.compare ? 'Yes' : 'No'}`);
      csvRows.push(`Total Citations (current),${exportData.summary.totalCitations.current}`);
      if (exportData.compare) {
        csvRows.push(
          `Total Citations (previous),${exportData.summary.totalCitations.previous ?? 0}`
        );
        csvRows.push(
          `Total Citations (% delta),${formatPercent(exportData.summary.totalCitations.deltaPercent)}`
        );
      }
      csvRows.push(`Total Queries (current),${exportData.summary.totalQueries.current}`);
      if (exportData.compare) {
        csvRows.push(
          `Total Queries (previous),${exportData.summary.totalQueries.previous ?? 0}`
        );
        csvRows.push(
          `Total Queries (% delta),${formatPercent(exportData.summary.totalQueries.deltaPercent)}`
        );
      }
      csvRows.push(
        `Avg Cost per Query (current),${formatNumber(exportData.summary.avgCostPerQuery.current, 4)}`
      );
      if (exportData.compare) {
        csvRows.push(
          `Avg Cost per Query (previous),${formatNumber(exportData.summary.avgCostPerQuery.previous ?? 0, 4)}`
        );
        csvRows.push(
          `Avg Cost per Query (% delta),${formatPercent(exportData.summary.avgCostPerQuery.deltaPercent)}`
        );
      }
      csvRows.push(`Active Providers (current),${exportData.summary.activeProviders.current}`);
      if (exportData.compare) {
        csvRows.push(
          `Active Providers (previous),${exportData.summary.activeProviders.previous ?? 0}`
        );
        csvRows.push(
          `Active Providers (% delta),${formatPercent(exportData.summary.activeProviders.deltaPercent)}`
        );
      }
      csvRows.push(`Top Domain,${exportData.summary.topDomain}`);
      csvRows.push(
        `Top Domain Citations (current),${exportData.summary.topDomainCitations.current}`
      );
      if (exportData.compare) {
        csvRows.push(
          `Top Domain Citations (previous),${exportData.summary.topDomainCitations.previous ?? 0}`
        );
        csvRows.push(
          `Top Domain Citations (% delta),${formatPercent(exportData.summary.topDomainCitations.deltaPercent)}`
        );
      }
      csvRows.push('');
      
      // Provider Metrics
      csvRows.push('Provider Metrics');
      csvRows.push('Provider,Citations per Query,Cost per Citation,Avg Latency (ms),Unique Domains,Total Citations,Total Cost');
      exportData.providerMetrics.forEach((p) => {
        csvRows.push(
          `${p.provider},${p.citationsPerQuery.toFixed(2)},${p.costPerCitation.toFixed(4)},${p.avgLatency},${p.uniqueDomains},${p.totalCitations},${p.totalCost.toFixed(4)}`
        );
      });
      csvRows.push('');
      
      // Top Domains
      csvRows.push('Top Domains');
      csvRows.push('Domain,Citation Count,Percentage,Providers');
      exportData.topDomains.forEach((d) => {
        csvRows.push(`${d.domain},${d.citationCount},${d.percentage.toFixed(2)}%,${d.providers.join(';')}`);
      });
      csvRows.push('');
      
      // Citation Trends
      csvRows.push(`Citation Trends (${exportData.periodLabel})`);
      csvRows.push('Date,Claude,Gemini,GPT-4,Perplexity');
      exportData.citationTrends.forEach((t) => {
        csvRows.push(`${t.date},${t.claude},${t.gemini},${t.gpt4},${t.perplexity}`);
      });
      
      const csv = csvRows.join('\n');
      return {
        success: true,
        data: csv,
        filename: `analytics-dashboard-${new Date().toISOString().split('T')[0]}.csv`,
      };
    }
  } catch (error) {
    console.error('Export analytics dashboard error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

