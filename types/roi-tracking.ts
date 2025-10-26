/**
 * Type definitions for ROI Tracking & Attribution (Feature 8)
 *
 * GA4 integration, AI traffic attribution, and historical trend analysis
 */

/**
 * AI referral sources that can drive traffic
 */
export type AIReferralSource =
  | 'chatgpt'
  | 'claude'
  | 'gemini'
  | 'perplexity'
  | 'bing-chat'
  | 'bard'
  | 'you-chat'
  | 'other';

/**
 * GA4 traffic metrics
 */
export interface GA4TrafficMetrics {
  sessions: number; // Total sessions
  users: number; // Unique users
  pageviews: number; // Total pageviews
  avgSessionDuration: number; // Average session duration in seconds
  bounceRate: number; // Bounce rate (0-100)
  conversions: number; // Total conversions
  conversionRate: number; // Conversion rate (0-100)
  revenue: number; // Total revenue in USD
  revenuePerSession: number; // Revenue per session
  revenuePerUser: number; // Revenue per user
}

/**
 * AI-referred traffic breakdown
 */
export interface AIReferredTraffic {
  source: AIReferralSource;
  sourceName: string; // Display name (e.g., "ChatGPT")
  metrics: GA4TrafficMetrics;
  share: number; // % of total AI traffic (0-100)
  monthOverMonthChange: number; // % change from previous month
}

/**
 * GA4 integration configuration
 */
export interface GA4Config {
  propertyId: string; // GA4 property ID
  measurementId: string; // GA4 measurement ID (G-XXXXXXXXXX)
  credentialsJson?: string; // Service account credentials (encrypted)
  startDate: Date; // Start date for data collection
  timezone: string; // Property timezone (e.g., "America/New_York")
}

/**
 * GA4 integration input
 */
export interface GA4IntegrationInput {
  organizationId: string;
  ga4Config: GA4Config;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

/**
 * GA4 integration result
 */
export interface GA4IntegrationResult {
  organizationId: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  totalTraffic: GA4TrafficMetrics; // All traffic metrics
  aiTraffic: {
    total: GA4TrafficMetrics; // All AI-referred traffic combined
    bySource: AIReferredTraffic[]; // Breakdown by AI source
    share: number; // % of total traffic from AI (0-100)
  };
  organicTraffic: GA4TrafficMetrics; // Non-AI organic traffic
  directTraffic: GA4TrafficMetrics; // Direct traffic
  analyzedAt: Date;
}

/**
 * AEO score historical snapshot
 */
export interface AEOScoreSnapshot {
  id: string;
  organizationId: string;
  snapshotDate: Date;
  overall: number; // Overall AEO score (0-100)
  visibility: number; // Visibility dimension (0-100)
  contentReadiness: number; // Content readiness dimension (0-100)
  dataQuality: number; // Data quality dimension (0-100)
  aiOptimization: number; // AI optimization dimension (0-100)
  status: 'critical' | 'needs-improvement' | 'good' | 'excellent';
  metadata: {
    queryCount: number; // Number of queries analyzed
    citationCount: number; // Total citations found
    providerCount: number; // Number of LLM providers tested
    competitorCount: number; // Number of competitors benchmarked
  };
  createdAt: Date;
}

/**
 * Trend direction
 */
export type TrendDirection = 'up' | 'down' | 'stable';

/**
 * AEO score trend analysis
 */
export interface AEOScoreTrend {
  dimension: 'overall' | 'visibility' | 'contentReadiness' | 'dataQuality' | 'aiOptimization';
  current: number; // Current score (0-100)
  previous: number; // Previous period score (0-100)
  change: number; // Absolute change (points)
  changePercent: number; // Percentage change
  direction: TrendDirection;
  dataPoints: {
    date: Date;
    score: number;
  }[];
}

/**
 * Historical trend analysis input
 */
export interface HistoricalTrendInput {
  organizationId: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
  period?: 'day' | 'week' | 'month' | 'quarter' | 'year'; // Aggregation period
}

/**
 * Historical trend analysis result
 */
export interface HistoricalTrendResult {
  organizationId: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  snapshots: AEOScoreSnapshot[]; // All snapshots in date range
  trends: AEOScoreTrend[]; // Trends for each dimension
  forecast?: {
    dimension: 'overall' | 'visibility' | 'contentReadiness' | 'dataQuality' | 'aiOptimization';
    nextPeriod: number; // Forecasted score for next period
    confidence: number; // Confidence level (0-100)
    method: 'linear' | 'exponential' | 'moving-average';
  }[];
  summary: {
    overallTrend: TrendDirection;
    bestPerformingDimension: string;
    worstPerformingDimension: string;
    averageMonthlyGrowth: number; // Average monthly score change
    volatility: number; // Score volatility (standard deviation)
  };
  analyzedAt: Date;
}

/**
 * ROI calculation input
 */
export interface ROICalculationInput {
  organizationId: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  investment: {
    assessmentCost: number; // Cost of initial assessment
    strategyCost: number; // Cost of strategy development
    implementationCost: number; // Cost of implementation
    totalCost: number; // Total investment
  };
  baseline?: {
    // Optional baseline metrics (before optimization)
    aiTrafficSessions: number;
    aiTrafficRevenue: number;
    aeoScore: number;
  };
}

/**
 * ROI calculation result
 */
export interface ROICalculationResult {
  organizationId: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  investment: {
    assessmentCost: number;
    strategyCost: number;
    implementationCost: number;
    totalCost: number;
  };
  baseline: {
    aiTrafficSessions: number;
    aiTrafficRevenue: number;
    aeoScore: number;
  };
  current: {
    aiTrafficSessions: number;
    aiTrafficRevenue: number;
    aeoScore: number;
  };
  impact: {
    trafficGrowth: number; // % increase in AI traffic
    revenueGrowth: number; // $ increase in AI revenue
    scoreImprovement: number; // Points improvement in AEO score
  };
  roi: {
    returnOnInvestment: number; // ROI percentage
    paybackPeriod: number; // Months to break even
    netReturn: number; // Net return in USD
    revenueMultiple: number; // Revenue / Investment ratio
  };
  forecast: {
    projectedAnnualRevenue: number; // Projected annual AI revenue
    projectedMonthlyGrowth: number; // Expected monthly revenue growth
    confidenceLevel: number; // Forecast confidence (0-100)
  };
  calculatedAt: Date;
}

/**
 * Before/after comparison metrics
 */
export interface BeforeAfterComparison {
  organizationId: string;
  metric: string; // Metric name (e.g., "AI Traffic Sessions", "AEO Score")
  before: {
    value: number;
    date: Date;
    label: string; // Display label (e.g., "Before Optimization")
  };
  after: {
    value: number;
    date: Date;
    label: string; // Display label (e.g., "After 3 Months")
  };
  change: {
    absolute: number; // Absolute change
    percent: number; // Percentage change
    direction: 'increase' | 'decrease' | 'no-change';
  };
  visualization: 'line' | 'bar' | 'number'; // Recommended visualization type
}

/**
 * ROI dashboard summary
 */
export interface ROIDashboard {
  organizationId: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  ga4Integration: GA4IntegrationResult | null; // null if GA4 not connected
  historicalTrends: HistoricalTrendResult;
  roiCalculation: ROICalculationResult | null; // null if investment data not provided
  beforeAfterComparisons: BeforeAfterComparison[];
  recommendations: ROIRecommendation[];
  generatedAt: Date;
}

/**
 * ROI recommendation
 */
export interface ROIRecommendation {
  type:
    | 'connect_ga4' // Connect GA4 to track AI traffic
    | 'capture_baseline' // Capture baseline metrics before optimization
    | 'increase_tracking' // Increase tracking frequency
    | 'expand_queries' // Run more queries to improve visibility
    | 'fix_technical' // Address technical issues blocking AI crawlers
    | 'improve_content'; // Improve content readiness for AI
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  expectedImpact: string; // Expected business impact
  estimatedEffort: string; // Estimated time/cost
  implementationSteps: string[];
}
