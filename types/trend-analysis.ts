/**
 * Trend Analysis Types
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * Type definitions for time-series analysis and trend detection
 */

// =====================================================
// Time Series Types
// =====================================================

/**
 * Time granularity for trend analysis
 */
export type TimeGranularity = 'daily' | 'weekly' | 'monthly';

/**
 * Time series data point
 */
export interface TimeSeriesDataPoint {
  timestamp: string; // ISO timestamp
  value: number;
  label?: string; // Optional label (e.g., "Week 1", "Jan 2025")
}

/**
 * Time series data
 */
export interface TimeSeries {
  metric: string; // Metric name (e.g., "citation_count", "visibility_score")
  granularity: TimeGranularity;
  dataPoints: TimeSeriesDataPoint[];
  startDate: string;
  endDate: string;
  total: number; // Sum of all values
  average: number; // Average value
  min: number;
  max: number;
}

// =====================================================
// Trend Types
// =====================================================

/**
 * Trend direction
 */
export type TrendDirection = 'up' | 'down' | 'stable';

/**
 * Trend analysis result
 */
export interface TrendAnalysis {
  metric: string;
  direction: TrendDirection;
  percentageChange: number; // % change from start to end
  absoluteChange: number; // Absolute change from start to end
  isSignificant: boolean; // True if change > threshold
  confidence: number; // 0-100, confidence in trend detection
  timeSeries: TimeSeries;
}

/**
 * Multi-metric trend analysis
 */
export interface MultiMetricTrendAnalysis {
  organizationId: string;
  dateRange: {
    start: string;
    end: string;
  };
  granularity: TimeGranularity;
  trends: TrendAnalysis[];
  summary: {
    improvingMetrics: number;
    decliningMetrics: number;
    stableMetrics: number;
  };
  insights: string[];
}

// =====================================================
// Anomaly Detection Types
// =====================================================

/**
 * Anomaly type
 */
export type AnomalyType = 'spike' | 'drop' | 'unusual-pattern';

/**
 * Anomaly severity
 */
export type AnomalySeverity = 'critical' | 'high' | 'medium' | 'low';

/**
 * Detected anomaly
 */
export interface Anomaly {
  id: string;
  metric: string;
  type: AnomalyType;
  severity: AnomalySeverity;
  timestamp: string; // When anomaly occurred
  expectedValue: number; // What was expected
  actualValue: number; // What was observed
  deviation: number; // How far from expected (std deviations)
  confidence: number; // 0-100
  description: string;
  possibleCauses: string[];
  recommendations: string[];
}

/**
 * Anomaly detection result
 */
export interface AnomalyDetectionResult {
  organizationId: string;
  dateRange: {
    start: string;
    end: string;
  };
  anomalies: Anomaly[];
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
}

// =====================================================
// Forecast Types
// =====================================================

/**
 * Forecast confidence interval
 */
export interface ForecastInterval {
  lower: number; // Lower bound (e.g., 5th percentile)
  upper: number; // Upper bound (e.g., 95th percentile)
}

/**
 * Forecast data point
 */
export interface ForecastDataPoint {
  timestamp: string;
  predictedValue: number;
  confidenceInterval?: ForecastInterval;
}

/**
 * Forecast result
 */
export interface Forecast {
  metric: string;
  method: 'linear' | 'moving-average' | 'exponential-smoothing';
  historicalData: TimeSeriesDataPoint[];
  forecastData: ForecastDataPoint[];
  forecastPeriod: number; // Number of periods ahead
  accuracy: number; // 0-100, based on historical validation
  insights: string[];
}

// =====================================================
// Citation Trend Types
// =====================================================

/**
 * Citation volume trend
 */
export interface CitationVolumeTrend {
  organizationId: string;
  totalCitations: number;
  citationsOverTime: TimeSeries;
  trend: TrendAnalysis;
  topProviders: Array<{
    provider: string;
    citationCount: number;
    percentageChange: number; // vs previous period
  }>;
  topDomains: Array<{
    domain: string;
    citationCount: number;
    percentageChange: number;
  }>;
}

/**
 * Visibility score trend
 */
export interface VisibilityScoreTrend {
  organizationId: string;
  currentScore: number;
  previousScore: number;
  percentageChange: number;
  scoreOverTime: TimeSeries;
  trend: TrendAnalysis;
  componentTrends: {
    citationFrequency: TrendAnalysis;
    sourceAuthority: TrendAnalysis;
    contentQuality: TrendAnalysis;
  };
}

/**
 * Query performance trend
 */
export interface QueryPerformanceTrend {
  organizationId: string;
  totalQueries: number;
  queriesWithCitations: number;
  citationRate: number; // % of queries with citations
  citationRateOverTime: TimeSeries;
  trend: TrendAnalysis;
  topPerformingQueries: Array<{
    query: string;
    citationCount: number;
    averagePosition: number;
    trend: 'improving' | 'declining' | 'stable';
  }>;
  bottomPerformingQueries: Array<{
    query: string;
    citationCount: number;
    trend: 'improving' | 'declining' | 'stable';
  }>;
}

// =====================================================
// Comparative Trend Types
// =====================================================

/**
 * Period-over-period comparison
 */
export interface PeriodComparison {
  metric: string;
  currentPeriod: {
    start: string;
    end: string;
    value: number;
  };
  previousPeriod: {
    start: string;
    end: string;
    value: number;
  };
  change: number; // Absolute change
  percentageChange: number;
  direction: TrendDirection;
  isSignificant: boolean;
}

/**
 * Multi-period comparison
 */
export interface MultiPeriodComparison {
  organizationId: string;
  comparisons: PeriodComparison[];
  summary: {
    improvingMetrics: number;
    decliningMetrics: number;
    stableMetrics: number;
  };
  insights: string[];
}

// =====================================================
// Input Types
// =====================================================

/**
 * Trend analysis input
 */
export interface TrendAnalysisInput {
  organizationId: string;
  metric: string; // Metric to analyze
  startDate?: string; // ISO date (default: 30 days ago)
  endDate?: string; // ISO date (default: now)
  granularity?: TimeGranularity; // Default: daily
  includeAnomaly?: boolean; // Default: false
  includeForecast?: boolean; // Default: false
  forecastPeriods?: number; // Default: 7
}

/**
 * Multi-metric trend input
 */
export interface MultiMetricTrendInput {
  organizationId: string;
  metrics: string[]; // Metrics to analyze
  startDate?: string;
  endDate?: string;
  granularity?: TimeGranularity;
}

/**
 * Anomaly detection input
 */
export interface AnomalyDetectionInput {
  organizationId: string;
  metric: string;
  startDate?: string;
  endDate?: string;
  sensitivity?: number; // 1-10, higher = more sensitive (default: 5)
  minSeverity?: AnomalySeverity; // Filter anomalies (default: 'low')
}

// =====================================================
// Error Types
// =====================================================

export type TrendAnalysisErrorCode =
  | 'INSUFFICIENT_DATA'
  | 'INVALID_DATE_RANGE'
  | 'INVALID_METRIC'
  | 'DATABASE_ERROR'
  | 'CALCULATION_ERROR';

export class TrendAnalysisError extends Error {
  constructor(
    public code: TrendAnalysisErrorCode,
    message: string
  ) {
    super(message);
    this.name = 'TrendAnalysisError';
  }
}

export function createTrendAnalysisError(code: TrendAnalysisErrorCode, message: string): TrendAnalysisError {
  return new TrendAnalysisError(code, message);
}

// =====================================================
// Helper Functions
// =====================================================

/**
 * Calculate percentage change
 */
export function calculatePercentageChange(oldValue: number, newValue: number): number {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return Math.round(((newValue - oldValue) / oldValue) * 100);
}

/**
 * Determine trend direction
 */
export function determineTrendDirection(percentageChange: number, threshold: number = 5): TrendDirection {
  if (percentageChange > threshold) return 'up';
  if (percentageChange < -threshold) return 'down';
  return 'stable';
}

/**
 * Calculate moving average
 */
export function calculateMovingAverage(values: number[], windowSize: number): number[] {
  const result: number[] = [];

  for (let i = 0; i < values.length; i++) {
    if (i < windowSize - 1) {
      result.push(values[i]); // Not enough data for window
    } else {
      const window = values.slice(i - windowSize + 1, i + 1);
      const avg = window.reduce((sum, val) => sum + val, 0) / windowSize;
      result.push(avg);
    }
  }

  return result;
}

/**
 * Calculate standard deviation
 */
export function calculateStandardDeviation(values: number[]): number {
  if (values.length === 0) return 0;

  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDiffs = values.map((val) => Math.pow(val - mean, 2));
  const variance = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;

  return Math.sqrt(variance);
}

/**
 * Detect outliers using z-score method
 */
export function detectOutliers(values: number[], threshold: number = 3): number[] {
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = calculateStandardDeviation(values);

  if (stdDev === 0) return [];

  const outliers: number[] = [];

  for (let i = 0; i < values.length; i++) {
    const zScore = Math.abs((values[i] - mean) / stdDev);
    if (zScore > threshold) {
      outliers.push(i);
    }
  }

  return outliers;
}

/**
 * Generate time series labels
 */
export function generateTimeSeriesLabels(
  dataPoints: TimeSeriesDataPoint[],
  granularity: TimeGranularity
): TimeSeriesDataPoint[] {
  return dataPoints.map((point) => {
    const date = new Date(point.timestamp);
    let label: string;

    switch (granularity) {
      case 'daily':
        label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        break;
      case 'weekly':
        label = `Week of ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
        break;
      case 'monthly':
        label = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        break;
    }

    return { ...point, label };
  });
}

/**
 * Aggregate data by granularity
 */
export function aggregateByGranularity(
  dataPoints: Array<{ timestamp: string; value: number }>,
  granularity: TimeGranularity
): TimeSeriesDataPoint[] {
  const buckets = new Map<string, number[]>();

  for (const point of dataPoints) {
    const date = new Date(point.timestamp);
    let bucketKey: string;

    switch (granularity) {
      case 'daily':
        bucketKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
        break;
      case 'weekly':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
        bucketKey = weekStart.toISOString().split('T')[0];
        break;
      case 'monthly':
        bucketKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; // YYYY-MM
        break;
    }

    if (!buckets.has(bucketKey)) {
      buckets.set(bucketKey, []);
    }
    buckets.get(bucketKey)!.push(point.value);
  }

  const aggregated: TimeSeriesDataPoint[] = [];

  for (const [bucketKey, values] of buckets.entries()) {
    const sum = values.reduce((acc, val) => acc + val, 0);
    const avg = sum / values.length;

    aggregated.push({
      timestamp: new Date(bucketKey).toISOString(),
      value: Math.round(avg),
    });
  }

  return aggregated.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}
