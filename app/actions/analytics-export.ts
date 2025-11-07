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

export interface AnalyticsExportData {
  summary: {
    totalCitations: number;
    totalQueries: number;
    avgCostPerQuery: number;
    activeProviders: number;
    topDomain: string;
    topDomainCitations: number;
    citationGrowth: number;
    costTrend: number;
  };
  providerMetrics: Array<{
    provider: string;
    citationsPerQuery: number;
    costPerCitation: number;
    avgLatency: number;
    uniqueDomains: number;
    totalCitations: number;
    totalCost: number;
  }>;
  topDomains: Array<{
    domain: string;
    citationCount: number;
    percentage: number;
    providers: string[];
  }>;
  citationTrends: Array<{
    date: string;
    claude: number;
    gemini: number;
    gpt4: number;
    perplexity: number;
  }>;
  exportedAt: string;
}

/**
 * Export analytics dashboard data
 */
export async function exportAnalyticsDashboard(format: 'csv' | 'json' = 'json'): Promise<{
  success: boolean;
  data?: string | Uint8Array;
  filename?: string;
  error?: string;
}> {
  try {
    await requireAuth();

    // Fetch all dashboard data
    const [summaryResult, domainsResult, providersResult, trendsResult] = await Promise.all([
      getDashboardSummary(),
      getTopDomains(100),
      getProviderMetrics(),
      getCitationTrends(30),
    ]);

    if (!summaryResult.success || !summaryResult.data) {
      return {
        success: false,
        error: 'Failed to fetch dashboard summary',
      };
    }

    const exportData: AnalyticsExportData = {
      summary: summaryResult.data,
      providerMetrics: providersResult.success && providersResult.data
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
      topDomains: domainsResult.success && domainsResult.data
        ? domainsResult.data.map((d) => ({
            domain: d.domain,
            citationCount: d.citationCount,
            percentage: d.percentage,
            providers: d.providers,
          }))
        : [],
      citationTrends: trendsResult.success && trendsResult.data
        ? trendsResult.data
        : [],
      exportedAt: new Date().toISOString(),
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
      csvRows.push('Summary');
      csvRows.push(`Total Citations,${exportData.summary.totalCitations}`);
      csvRows.push(`Total Queries,${exportData.summary.totalQueries}`);
      csvRows.push(`Avg Cost per Query,${exportData.summary.avgCostPerQuery}`);
      csvRows.push(`Active Providers,${exportData.summary.activeProviders}`);
      csvRows.push(`Top Domain,${exportData.summary.topDomain}`);
      csvRows.push(`Top Domain Citations,${exportData.summary.topDomainCitations}`);
      csvRows.push(`Citation Growth %,${exportData.summary.citationGrowth.toFixed(2)}`);
      csvRows.push(`Cost Trend %,${exportData.summary.costTrend.toFixed(2)}`);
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
      csvRows.push('Citation Trends (Last 30 Days)');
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

