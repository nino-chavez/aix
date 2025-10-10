/**
 * Scheduled Reports Type Definitions
 */

// =====================================================
// Database Types
// =====================================================

export type ReportFrequency = 'daily' | 'weekly' | 'monthly';

export type ReportTemplateType =
  | 'executive_summary'
  | 'detailed_analytics'
  | 'competitive_intel'
  | 'content_performance'
  | 'cost_analysis'
  | 'custom';

export type ReportDateRangeType =
  | 'last_7_days'
  | 'last_30_days'
  | 'last_week'
  | 'last_month'
  | 'month_to_date'
  | 'quarter_to_date'
  | 'year_to_date'
  | 'custom';

export type ReportFormat = 'pdf' | 'html' | 'both';

export type ReportExecutionStatus =
  | 'pending'
  | 'generating'
  | 'sending'
  | 'success'
  | 'failed'
  | 'partial';

export type ReportTemplateCategory =
  | 'analytics'
  | 'competitive'
  | 'content'
  | 'cost'
  | 'executive';

// =====================================================
// Report Template Section Types
// =====================================================

export type ReportSectionType =
  | 'summary_stats'
  | 'trend_chart'
  | 'top_performers'
  | 'competitive_summary'
  | 'recommendations'
  | 'provider_comparison'
  | 'citation_breakdown'
  | 'query_performance'
  | 'domain_rankings'
  | 'trend_analysis'
  | 'market_share'
  | 'competitor_comparison'
  | 'citation_gaps'
  | 'competitive_trends'
  | 'win_loss_analysis'
  | 'content_overview'
  | 'top_content'
  | 'topic_performance'
  | 'content_recommendations'
  | 'cost_summary'
  | 'cost_trends'
  | 'provider_costs'
  | 'cost_per_metric'
  | 'cost_forecast'
  | 'optimization_recommendations';

export interface ReportSection {
  type: ReportSectionType;
  title: string;
  metrics?: string[];
  period?: string;
  limit?: number;
  include_competitor_details?: boolean;
  include_urls?: boolean;
  include_charts?: boolean;
  include_tables?: boolean;
  include_raw_data?: boolean;
  include_forecasts?: boolean;
  include_recommendations?: boolean;
}

// =====================================================
// Database Table Types
// =====================================================

export interface ScheduledReport {
  id: string;
  org_id: string;
  created_by: string;

  // Basic info
  name: string;
  description: string | null;

  // Schedule configuration
  frequency: ReportFrequency;
  day_of_week: number | null; // 0=Sunday, 6=Saturday
  day_of_month: number | null; // 1-31
  time_of_day: string; // HH:MM:SS
  timezone: string;

  // Report template and configuration
  template_id: string | null;
  template_type: ReportTemplateType;
  date_range_type: ReportDateRangeType;

  // Configuration
  config: Record<string, unknown>;

  // Recipients
  recipients: string[];
  cc_recipients: string[];

  // Delivery options
  format: ReportFormat;
  include_csv: boolean;

  // Status
  is_active: boolean;
  last_sent_at: string | null;
  next_scheduled_at: string | null;

  // Timestamps
  created_at: string;
  updated_at: string;
}

export interface ReportExecution {
  id: string;
  report_id: string;

  // Execution details
  executed_at: string;
  status: ReportExecutionStatus;

  // Generated report data
  report_data: Record<string, unknown> | null;
  pdf_url: string | null;
  csv_url: string | null;
  html_content: string | null;

  // Email delivery
  recipients_sent: string[];
  recipients_failed: string[];
  email_subject: string | null;

  // Error handling
  error_message: string | null;
  error_details: Record<string, unknown> | null;

  // Performance
  generation_time_ms: number | null;
  delivery_time_ms: number | null;
  total_time_ms: number | null;

  // Metadata
  metadata: Record<string, unknown>;

  created_at: string;
}

export interface ReportTemplate {
  id: string;

  // Template info
  name: string;
  description: string | null;
  category: ReportTemplateCategory;

  // Template definition
  sections: ReportSection[];
  default_config: Record<string, unknown>;

  // Preview/thumbnail
  preview_url: string | null;
  thumbnail_url: string | null;

  // Access control
  is_system: boolean;
  is_public: boolean;
  created_by: string | null;
  org_id: string | null;

  // Timestamps
  created_at: string;
  updated_at: string;
}

// =====================================================
// Report Data Types
// =====================================================

export interface ReportMetricValue {
  value: number | string;
  label: string;
  change?: number; // percentage change from previous period
  trend?: 'up' | 'down' | 'stable';
  format?: 'number' | 'currency' | 'percentage' | 'duration';
}

export interface ReportChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    color?: string;
  }[];
}

export interface ReportTableData {
  headers: string[];
  rows: (string | number | null)[][];
}

export interface SummaryStatsData {
  metrics: ReportMetricValue[];
}

export interface TrendChartData {
  chart: ReportChartData;
  period: string;
}

export interface TopPerformersData {
  items: {
    query: string;
    citations: number;
    change: number;
    rank: number;
  }[];
}

export interface CompetitiveSummaryData {
  your_market_share: number;
  top_competitors: {
    domain: string;
    market_share: number;
    citations: number;
  }[];
  citation_opportunities: number;
}

export interface RecommendationsData {
  recommendations: {
    title: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
    effort: 'low' | 'medium' | 'high';
    priority: number;
  }[];
}

// =====================================================
// Report Generation Types
// =====================================================

export interface ReportGenerationOptions {
  org_id: string;
  template_type: ReportTemplateType;
  date_range_type: ReportDateRangeType;
  custom_date_range?: {
    start_date: string;
    end_date: string;
  };
  config?: Record<string, unknown>;
  format: ReportFormat;
  include_csv?: boolean;
}

export interface GeneratedReportData {
  // Report metadata
  generated_at: string;
  date_range: {
    start_date: string;
    end_date: string;
    label: string;
  };
  organization: {
    id: string;
    name: string;
  };

  // Report sections
  sections: {
    type: ReportSectionType;
    title: string;
    data:
      | SummaryStatsData
      | TrendChartData
      | TopPerformersData
      | CompetitiveSummaryData
      | RecommendationsData
      | Record<string, unknown>;
  }[];

  // Summary
  summary: {
    total_queries: number;
    total_citations: number;
    avg_citation_rate: number;
    cost_total: number;
  };
}

export interface GeneratedReport {
  data: GeneratedReportData;
  html?: string;
  pdf_url?: string;
  csv_url?: string;
}

// =====================================================
// API/Action Types
// =====================================================

export interface CreateScheduledReportInput {
  name: string;
  description?: string;
  frequency: ReportFrequency;
  day_of_week?: number;
  day_of_month?: number;
  time_of_day: string;
  timezone: string;
  template_id?: string;
  template_type: ReportTemplateType;
  date_range_type: ReportDateRangeType;
  config?: Record<string, unknown>;
  recipients: string[];
  cc_recipients?: string[];
  format: ReportFormat;
  include_csv?: boolean;
}

export interface UpdateScheduledReportInput extends Partial<CreateScheduledReportInput> {
  is_active?: boolean;
}

export interface GenerateReportInput {
  report_id?: string; // if generating from scheduled report
  template_type: ReportTemplateType;
  date_range_type: ReportDateRangeType;
  custom_date_range?: {
    start_date: string;
    end_date: string;
  };
  config?: Record<string, unknown>;
  format: ReportFormat;
  send_email?: boolean;
  recipients?: string[];
}

export interface ScheduleReportResult {
  success: boolean;
  data?: ScheduledReport;
  error?: string;
}

export interface ExecuteReportResult {
  success: boolean;
  data?: ReportExecution;
  error?: string;
}

export interface GenerateReportResult {
  success: boolean;
  data?: GeneratedReport;
  error?: string;
}

// =====================================================
// Email Types
// =====================================================

export interface ReportEmailOptions {
  to: string[];
  cc?: string[];
  subject: string;
  html_content: string;
  pdf_attachment?: {
    filename: string;
    url: string;
  };
  csv_attachment?: {
    filename: string;
    url: string;
  };
}

export interface EmailDeliveryResult {
  success: boolean;
  sent_to: string[];
  failed_to: string[];
  error?: string;
}
