/**
 * Report Data Aggregator Service
 * Aggregates analytics data for report generation
 */

import { createClient } from '@/lib/supabase/server';
import type {
  ReportDateRangeType,
  GeneratedReportData,
  SummaryStatsData,
  TrendChartData,
  TopPerformersData,
  CompetitiveSummaryData,
  RecommendationsData,
} from '@/lib/types/scheduled-reports';

// =====================================================
// Date Range Utilities
// =====================================================

export function calculateDateRange(type: ReportDateRangeType, customRange?: { start_date: string; end_date: string }) {
  const now = new Date();
  let start_date: Date;
  let end_date: Date = now;
  let label: string;

  switch (type) {
    case 'last_7_days':
      start_date = new Date(now);
      start_date.setDate(start_date.getDate() - 7);
      label = 'Last 7 Days';
      break;

    case 'last_30_days':
      start_date = new Date(now);
      start_date.setDate(start_date.getDate() - 30);
      label = 'Last 30 Days';
      break;

    case 'last_week':
      // Monday to Sunday of last week
      const lastWeekEnd = new Date(now);
      lastWeekEnd.setDate(lastWeekEnd.getDate() - lastWeekEnd.getDay());
      end_date = lastWeekEnd;
      start_date = new Date(lastWeekEnd);
      start_date.setDate(start_date.getDate() - 7);
      label = 'Last Week';
      break;

    case 'last_month':
      start_date = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end_date = new Date(now.getFullYear(), now.getMonth(), 0);
      label = 'Last Month';
      break;

    case 'month_to_date':
      start_date = new Date(now.getFullYear(), now.getMonth(), 1);
      label = 'Month to Date';
      break;

    case 'quarter_to_date':
      const quarter = Math.floor(now.getMonth() / 3);
      start_date = new Date(now.getFullYear(), quarter * 3, 1);
      label = 'Quarter to Date';
      break;

    case 'year_to_date':
      start_date = new Date(now.getFullYear(), 0, 1);
      label = 'Year to Date';
      break;

    case 'custom':
      if (!customRange) {
        throw new Error('Custom date range required for "custom" type');
      }
      start_date = new Date(customRange.start_date);
      end_date = new Date(customRange.end_date);
      label = `${start_date.toLocaleDateString()} - ${end_date.toLocaleDateString()}`;
      break;

    default:
      throw new Error(`Unknown date range type: ${type}`);
  }

  return {
    start_date: start_date.toISOString(),
    end_date: end_date.toISOString(),
    label,
  };
}

// =====================================================
// Data Aggregation Functions
// =====================================================

export class ReportDataAggregator {
  constructor(
    private orgId: string,
    private dateRange: { start_date: string; end_date: string; label?: string }
  ) {}

  /**
   * Get summary statistics
   */
  async getSummaryStats(): Promise<SummaryStatsData> {
    const supabase = await createClient();

    // Get query count
    const { count: queryCount } = await supabase
      .from('llm_queries')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', this.dateRange.start_date)
      .lte('created_at', this.dateRange.end_date);

    // Get citation count
    const { count: citationCount } = await supabase
      .from('citations')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', this.dateRange.start_date)
      .lte('created_at', this.dateRange.end_date);

    // Get cost data
    const { data: costData } = await supabase
      .from('cost_tracking')
      .select('cost_usd')
      .gte('created_at', this.dateRange.start_date)
      .lte('created_at', this.dateRange.end_date);

    const totalCost = costData?.reduce((sum, row) => sum + (row.cost_usd || 0), 0) || 0;
    const avgCitationRate = queryCount && queryCount > 0 ? ((citationCount || 0) / queryCount) * 100 : 0;
    const costPerCitation = citationCount && citationCount > 0 ? totalCost / citationCount : 0;

    return {
      metrics: [
        {
          label: 'Total Queries',
          value: queryCount || 0,
          format: 'number',
        },
        {
          label: 'Total Citations',
          value: citationCount || 0,
          format: 'number',
        },
        {
          label: 'Avg Citation Rate',
          value: avgCitationRate.toFixed(1),
          format: 'percentage',
        },
        {
          label: 'Cost per Citation',
          value: costPerCitation.toFixed(3),
          format: 'currency',
        },
      ],
    };
  }

  /**
   * Get trend chart data
   */
  async getTrendChart(period: string = '30_days'): Promise<TrendChartData> {
    const supabase = await createClient();

    // Get daily citation counts
    const { data } = await supabase
      .from('citations')
      .select('created_at')
      .gte('created_at', this.dateRange.start_date)
      .lte('created_at', this.dateRange.end_date)
      .order('created_at');

    // Group by day
    const dailyCounts: Record<string, number> = {};
    data?.forEach((row) => {
      const date = new Date(row.created_at).toISOString().split('T')[0];
      dailyCounts[date] = (dailyCounts[date] || 0) + 1;
    });

    const labels = Object.keys(dailyCounts).sort();
    const dataPoints = labels.map((label) => dailyCounts[label]);

    return {
      chart: {
        labels,
        datasets: [
          {
            label: 'Citations',
            data: dataPoints,
            color: '#3b82f6',
          },
        ],
      },
      period,
    };
  }

  /**
   * Get top performing queries
   */
  async getTopPerformers(limit: number = 10): Promise<TopPerformersData> {
    const supabase = await createClient();

    const { data } = await supabase
      .from('llm_queries')
      .select(
        `
        id,
        query_text,
        citations:citations(count)
      `
      )
      .gte('created_at', this.dateRange.start_date)
      .lte('created_at', this.dateRange.end_date)
      .order('citations(count)', { ascending: false })
      .limit(limit);

    const items =
      data?.map((row, index) => ({
        query: row.query_text,
        citations: Array.isArray(row.citations) ? (row.citations[0]?.count || 0) : 0,
        change: 0, // TODO: Calculate change from previous period
        rank: index + 1,
      })) || [];

    return { items };
  }

  /**
   * Get competitive summary
   */
  async getCompetitiveSummary(): Promise<CompetitiveSummaryData> {
    const supabase = await createClient();

    // This would need to aggregate from domain_tracking table
    // Simplified version for now
    const { data: domains } = await supabase
      .from('domain_tracking')
      .select('domain, citation_count')
      .order('citation_count', { ascending: false })
      .limit(5);

    const totalCitations = domains?.reduce((sum, d) => sum + (d.citation_count || 0), 0) || 0;
    const yourDomain = domains?.[0]; // Assuming first is yours
    const yourShare = totalCitations > 0 ? ((yourDomain?.citation_count || 0) / totalCitations) * 100 : 0;

    return {
      your_market_share: yourShare,
      top_competitors:
        domains?.slice(1, 4).map((d) => ({
          domain: d.domain,
          market_share: totalCitations > 0 ? ((d.citation_count || 0) / totalCitations) * 100 : 0,
          citations: d.citation_count || 0,
        })) || [],
      citation_opportunities: 0, // TODO: Calculate from content_gaps
    };
  }

  /**
   * Get AI-generated recommendations
   */
  async getRecommendations(limit: number = 5): Promise<RecommendationsData> {
    const supabase = await createClient();

    const { data } = await supabase
      .from('query_recommendations')
      .select('*')
      .eq('org_id', this.orgId)
      .eq('status', 'active')
      .order('priority_score', { ascending: false })
      .limit(limit);

    const recommendations =
      data?.map((rec) => ({
        title: rec.recommended_query || 'Untitled Recommendation',
        description: rec.reasoning || '',
        impact: (rec.estimated_impact || 'medium') as 'high' | 'medium' | 'low',
        effort: 'medium' as 'low' | 'medium' | 'high',
        priority: rec.priority_score || 50,
      })) || [];

    return { recommendations };
  }

  /**
   * Generate complete report data
   */
  async generateReportData(sections: string[]): Promise<GeneratedReportData> {
    // Get organization info
    const supabase = await createClient();
    const { data: org } = await supabase.from('organizations').select('id, name').eq('id', this.orgId).single();

    // Generate all sections
    const sectionData = await Promise.all(
      sections.map(async (type) => {
        let data: unknown;

        switch (type) {
          case 'summary_stats':
            data = await this.getSummaryStats();
            break;
          case 'trend_chart':
            data = await this.getTrendChart();
            break;
          case 'top_performers':
            data = await this.getTopPerformers();
            break;
          case 'competitive_summary':
            data = await this.getCompetitiveSummary();
            break;
          case 'recommendations':
            data = await this.getRecommendations();
            break;
          default:
            data = {};
        }

        return {
          type,
          title: this.getSectionTitle(type),
          data,
        };
      })
    );

    // Get summary metrics
    const summaryStats = await this.getSummaryStats();

    return {
      generated_at: new Date().toISOString(),
      date_range: {
        start_date: this.dateRange.start_date,
        end_date: this.dateRange.end_date,
        label: this.dateRange.label || 'Custom Range',
      },
      organization: {
        id: org?.id || this.orgId,
        name: org?.name || 'Unknown Organization',
      },
      sections: sectionData as GeneratedReportData['sections'],
      summary: {
        total_queries: Number(summaryStats.metrics[0]?.value || 0),
        total_citations: Number(summaryStats.metrics[1]?.value || 0),
        avg_citation_rate: parseFloat(String(summaryStats.metrics[2]?.value || 0)),
        cost_total: 0, // TODO: Sum from cost_tracking
      },
    };
  }

  private getSectionTitle(type: string): string {
    const titles: Record<string, string> = {
      summary_stats: 'Key Metrics',
      trend_chart: 'Citation Trends',
      top_performers: 'Top Performing Queries',
      competitive_summary: 'Competitive Position',
      recommendations: 'AI Recommendations',
      provider_comparison: 'Provider Performance',
      citation_breakdown: 'Citation Analysis',
      query_performance: 'Query Performance',
      domain_rankings: 'Domain Rankings',
      trend_analysis: 'Trend Analysis',
    };

    return titles[type] || type;
  }
}
