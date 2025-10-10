/**
 * Report Generator Service
 * Generates HTML reports from aggregated data
 */

import { ReportDataAggregator, calculateDateRange } from './report-data-aggregator';
import type {
  ReportTemplateType,
  ReportDateRangeType,
  GeneratedReport,
  GeneratedReportData,
  ReportSection,
  SummaryStatsData,
  TrendChartData,
  TopPerformersData,
  CompetitiveSummaryData,
  RecommendationsData,
} from '@/lib/types/scheduled-reports';
import { createClient } from '@/lib/supabase/server';

// =====================================================
// HTML Template Utilities
// =====================================================

function generateHTMLHeader(organizationName: string, reportTitle: string, dateRange: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${reportTitle} - ${organizationName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      background: #f9fafb;
      padding: 40px 20px;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px;
      text-align: center;
    }
    .header h1 {
      font-size: 32px;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .header .subtitle {
      font-size: 18px;
      opacity: 0.9;
    }
    .header .date-range {
      font-size: 14px;
      margin-top: 12px;
      opacity: 0.8;
    }
    .content {
      padding: 40px;
    }
    .section {
      margin-bottom: 40px;
    }
    .section-title {
      font-size: 24px;
      font-weight: 600;
      color: #111827;
      margin-bottom: 20px;
      padding-bottom: 12px;
      border-bottom: 2px solid #e5e7eb;
    }
    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 20px;
    }
    .metric-card {
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 20px;
    }
    .metric-label {
      font-size: 14px;
      color: #6b7280;
      margin-bottom: 8px;
    }
    .metric-value {
      font-size: 32px;
      font-weight: 700;
      color: #111827;
    }
    .metric-value.currency::before {
      content: '$';
      font-size: 24px;
      color: #6b7280;
    }
    .metric-value.percentage::after {
      content: '%';
      font-size: 24px;
      color: #6b7280;
    }
    .table-container {
      overflow-x: auto;
      margin: 20px 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: white;
    }
    th {
      background: #f9fafb;
      padding: 12px;
      text-align: left;
      font-weight: 600;
      color: #374151;
      border-bottom: 2px solid #e5e7eb;
    }
    td {
      padding: 12px;
      border-bottom: 1px solid #e5e7eb;
    }
    tr:hover {
      background: #f9fafb;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 600;
    }
    .badge-high {
      background: #fee2e2;
      color: #991b1b;
    }
    .badge-medium {
      background: #fef3c7;
      color: #92400e;
    }
    .badge-low {
      background: #d1fae5;
      color: #065f46;
    }
    .recommendation {
      background: #f0f9ff;
      border-left: 4px solid #3b82f6;
      padding: 16px;
      margin-bottom: 12px;
      border-radius: 4px;
    }
    .recommendation-title {
      font-weight: 600;
      color: #1e40af;
      margin-bottom: 8px;
    }
    .recommendation-description {
      color: #374151;
      font-size: 14px;
    }
    .footer {
      background: #f9fafb;
      padding: 20px 40px;
      text-align: center;
      color: #6b7280;
      font-size: 14px;
      border-top: 1px solid #e5e7eb;
    }
    .chart-placeholder {
      background: #f9fafb;
      border: 2px dashed #d1d5db;
      border-radius: 8px;
      padding: 60px;
      text-align: center;
      color: #9ca3af;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${reportTitle}</h1>
      <div class="subtitle">${organizationName}</div>
      <div class="date-range">${dateRange}</div>
    </div>
    <div class="content">
`;
}

function generateHTMLFooter(): string {
  const now = new Date().toLocaleString();
  return `
    </div>
    <div class="footer">
      <p>Generated on ${now} by AEO/GEO Analytics Platform</p>
      <p style="margin-top: 8px; font-size: 12px;">This is an automated report. Please do not reply to this email.</p>
    </div>
  </div>
</body>
</html>
`;
}

// =====================================================
// Section Renderers
// =====================================================

function renderSummaryStats(data: SummaryStatsData): string {
  return `
<div class="section">
  <h2 class="section-title">Key Metrics</h2>
  <div class="metrics-grid">
    ${data.metrics
      .map(
        (metric) => `
      <div class="metric-card">
        <div class="metric-label">${metric.label}</div>
        <div class="metric-value ${metric.format || ''}">${metric.value}</div>
      </div>
    `
      )
      .join('')}
  </div>
</div>
`;
}

function renderTrendChart(data: TrendChartData): string {
  // For now, just show a placeholder
  // In production, you'd use a charting library or generate an image
  const maxValue = Math.max(...data.chart.datasets[0].data);
  const minValue = Math.min(...data.chart.datasets[0].data);

  return `
<div class="section">
  <h2 class="section-title">Citation Trends</h2>
  <div class="chart-placeholder">
    <p style="font-size: 18px; margin-bottom: 8px;">📈 Trend Chart</p>
    <p>Period: ${data.period}</p>
    <p>Data points: ${data.chart.labels.length}</p>
    <p>Range: ${minValue} - ${maxValue}</p>
  </div>
  <p style="color: #6b7280; font-size: 14px; margin-top: 8px;">
    Note: Interactive charts are available in the web dashboard
  </p>
</div>
`;
}

function renderTopPerformers(data: TopPerformersData): string {
  return `
<div class="section">
  <h2 class="section-title">Top Performing Queries</h2>
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th>Rank</th>
          <th>Query</th>
          <th>Citations</th>
          <th>Change</th>
        </tr>
      </thead>
      <tbody>
        ${data.items
          .map(
            (item) => `
          <tr>
            <td><strong>#${item.rank}</strong></td>
            <td>${item.query}</td>
            <td>${item.citations}</td>
            <td style="color: ${item.change >= 0 ? '#059669' : '#dc2626'}">
              ${item.change >= 0 ? '+' : ''}${item.change}%
            </td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  </div>
</div>
`;
}

function renderCompetitiveSummary(data: CompetitiveSummaryData): string {
  return `
<div class="section">
  <h2 class="section-title">Competitive Position</h2>
  <div class="metrics-grid">
    <div class="metric-card">
      <div class="metric-label">Your Market Share</div>
      <div class="metric-value percentage">${data.your_market_share.toFixed(1)}</div>
    </div>
    <div class="metric-card">
      <div class="metric-label">Citation Opportunities</div>
      <div class="metric-value">${data.citation_opportunities}</div>
    </div>
  </div>
  <h3 style="font-size: 18px; margin: 24px 0 16px;">Top Competitors</h3>
  <div class="table-container">
    <table>
      <thead>
        <tr>
          <th>Domain</th>
          <th>Citations</th>
          <th>Market Share</th>
        </tr>
      </thead>
      <tbody>
        ${data.top_competitors
          .map(
            (comp) => `
          <tr>
            <td>${comp.domain}</td>
            <td>${comp.citations}</td>
            <td>${comp.market_share.toFixed(1)}%</td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  </div>
</div>
`;
}

function renderRecommendations(data: RecommendationsData): string {
  const impactBadge = (impact: string) => {
    const badgeClass = impact === 'high' ? 'badge-high' : impact === 'medium' ? 'badge-medium' : 'badge-low';
    return `<span class="badge ${badgeClass}">${impact.toUpperCase()} IMPACT</span>`;
  };

  return `
<div class="section">
  <h2 class="section-title">AI Recommendations</h2>
  ${data.recommendations
    .map(
      (rec) => `
    <div class="recommendation">
      <div class="recommendation-title">
        ${rec.title} ${impactBadge(rec.impact)}
      </div>
      <div class="recommendation-description">${rec.description}</div>
    </div>
  `
    )
    .join('')}
</div>
`;
}

// =====================================================
// Main Report Generator
// =====================================================

export class ReportGenerator {
  constructor(private orgId: string) {}

  /**
   * Generate a complete HTML report
   */
  async generateReport(
    templateType: ReportTemplateType,
    dateRangeType: ReportDateRangeType,
    customDateRange?: { start_date: string; end_date: string }
  ): Promise<GeneratedReport> {
    // Calculate date range
    const dateRange = calculateDateRange(dateRangeType, customDateRange);

    // Get template
    const supabase = await createClient();
    const { data: templates } = await supabase
      .from('report_templates')
      .select('*')
      .eq('category', this.getTemplateCategory(templateType))
      .eq('is_system', true)
      .limit(1);

    const template = templates?.[0];
    if (!template) {
      throw new Error(`Template not found for type: ${templateType}`);
    }

    // Aggregate data
    const aggregator = new ReportDataAggregator(this.orgId, dateRange);
    const sections = template.sections as ReportSection[];
    const sectionTypes = sections.map((s) => s.type);

    const reportData = await aggregator.generateReportData(sectionTypes);

    // Generate HTML
    const html = this.generateHTML(reportData, template.name);

    return {
      data: reportData,
      html,
    };
  }

  /**
   * Generate HTML from report data
   */
  private generateHTML(data: GeneratedReportData, reportTitle: string): string {
    let html = generateHTMLHeader(data.organization.name, reportTitle, data.date_range.label);

    // Render each section
    for (const section of data.sections) {
      switch (section.type) {
        case 'summary_stats':
          html += renderSummaryStats(section.data as SummaryStatsData);
          break;
        case 'trend_chart':
          html += renderTrendChart(section.data as TrendChartData);
          break;
        case 'top_performers':
          html += renderTopPerformers(section.data as TopPerformersData);
          break;
        case 'competitive_summary':
          html += renderCompetitiveSummary(section.data as CompetitiveSummaryData);
          break;
        case 'recommendations':
          html += renderRecommendations(section.data as RecommendationsData);
          break;
        default:
          // Skip unknown section types
          break;
      }
    }

    html += generateHTMLFooter();

    return html;
  }

  /**
   * Get template category from template type
   */
  private getTemplateCategory(type: ReportTemplateType): string {
    const mapping: Record<ReportTemplateType, string> = {
      executive_summary: 'executive',
      detailed_analytics: 'analytics',
      competitive_intel: 'competitive',
      content_performance: 'content',
      cost_analysis: 'cost',
      custom: 'analytics', // default to analytics
    };

    return mapping[type];
  }
}
