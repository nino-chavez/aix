/**
 * Trend Analysis Service
 * Phase 9: Advanced Analytics & Reporting - Week 1
 *
 * Analyze trends in citations, visibility, and performance metrics
 */

import { createClient } from '@/lib/supabase/server';
import type {
  TrendAnalysis,
  MultiMetricTrendAnalysis,
  TimeSeries,
  TrendAnalysisInput,
  MultiMetricTrendInput,
  CitationVolumeTrend,
  TimeGranularity,
  Anomaly,
  AnomalyDetectionResult,
  AnomalyDetectionInput,
  Forecast,
  ForecastDataPoint,
} from '@/types/trend-analysis';
import {
  calculatePercentageChange,
  determineTrendDirection,
  aggregateByGranularity,
  generateTimeSeriesLabels,
  calculateStandardDeviation,
  detectOutliers,
  createTrendAnalysisError,
} from '@/types/trend-analysis';

// =====================================================
// Data Extraction
// =====================================================

/**
 * Get citation counts over time
 */
async function getCitationTimeSeries(
  organizationId: string,
  startDate: Date,
  endDate: Date,
  granularity: TimeGranularity = 'daily'
): Promise<TimeSeries> {
  const supabase = await createClient();

  console.log('[Trend Analysis] Fetching citation time series for:', organizationId);

  const { data: results, error } = await supabase
    .from('query_results')
    .select('created_at, citations')
    .eq('organization_id', organizationId)
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString())
    .not('citations', 'is', null)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[Trend Analysis] Error fetching citations:', error);
    throw createTrendAnalysisError('DATABASE_ERROR', `Failed to fetch citations: ${error.message}`);
  }

  if (!results || results.length === 0) {
    throw createTrendAnalysisError('INSUFFICIENT_DATA', 'No citation data found for the specified date range');
  }

  // Extract citation counts per query
  const rawData: Array<{ timestamp: string; value: number }> = results.map((result) => ({
    timestamp: result.created_at,
    value: Array.isArray(result.citations) ? result.citations.length : 0,
  }));

  // Aggregate by granularity
  const aggregated = aggregateByGranularity(rawData, granularity);
  const labeled = generateTimeSeriesLabels(aggregated, granularity);

  // Calculate statistics
  const values = labeled.map((p) => p.value);
  const total = values.reduce((sum, val) => sum + val, 0);
  const average = Math.round(total / values.length);
  const min = Math.min(...values);
  const max = Math.max(...values);

  return {
    metric: 'citation_count',
    granularity,
    dataPoints: labeled,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    total,
    average,
    min,
    max,
  };
}

/**
 * Get query counts over time
 */
async function getQueryTimeSeries(
  organizationId: string,
  startDate: Date,
  endDate: Date,
  granularity: TimeGranularity = 'daily'
): Promise<TimeSeries> {
  const supabase = await createClient();

  const { data: results, error } = await supabase
    .from('query_results')
    .select('created_at')
    .eq('organization_id', organizationId)
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString())
    .order('created_at', { ascending: true });

  if (error) {
    throw createTrendAnalysisError('DATABASE_ERROR', `Failed to fetch queries: ${error.message}`);
  }

  if (!results || results.length === 0) {
    throw createTrendAnalysisError('INSUFFICIENT_DATA', 'No query data found for the specified date range');
  }

  const rawData = results.map((result) => ({
    timestamp: result.created_at,
    value: 1, // Count each query
  }));

  const aggregated = aggregateByGranularity(rawData, granularity);
  const labeled = generateTimeSeriesLabels(aggregated, granularity);

  const values = labeled.map((p) => p.value);
  const total = values.reduce((sum, val) => sum + val, 0);
  const average = Math.round(total / values.length);
  const min = Math.min(...values);
  const max = Math.max(...values);

  return {
    metric: 'query_count',
    granularity,
    dataPoints: labeled,
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString(),
    total,
    average,
    min,
    max,
  };
}

// =====================================================
// Trend Analysis
// =====================================================

/**
 * Analyze trend for a time series
 */
export function analyzeTrend(timeSeries: TimeSeries, threshold: number = 5): TrendAnalysis {
  const dataPoints = timeSeries.dataPoints;

  if (dataPoints.length < 2) {
    throw createTrendAnalysisError('INSUFFICIENT_DATA', 'At least 2 data points required for trend analysis');
  }

  const firstValue = dataPoints[0].value;
  const lastValue = dataPoints[dataPoints.length - 1].value;

  const absoluteChange = lastValue - firstValue;
  const percentageChange = calculatePercentageChange(firstValue, lastValue);
  const direction = determineTrendDirection(percentageChange, threshold);
  const isSignificant = Math.abs(percentageChange) >= threshold;

  // Calculate confidence based on consistency of trend
  const values = dataPoints.map((p) => p.value);
  const consistency = calculateTrendConsistency(values, direction);
  const confidence = Math.min(Math.round(consistency * 100), 100);

  return {
    metric: timeSeries.metric,
    direction,
    percentageChange,
    absoluteChange,
    isSignificant,
    confidence,
    timeSeries,
  };
}

/**
 * Calculate trend consistency (0-1)
 */
function calculateTrendConsistency(values: number[], expectedDirection: 'up' | 'down' | 'stable'): number {
  if (values.length < 2) return 0;

  let consistentChanges = 0;
  let totalChanges = 0;

  for (let i = 1; i < values.length; i++) {
    const change = values[i] - values[i - 1];
    totalChanges++;

    if (expectedDirection === 'up' && change > 0) consistentChanges++;
    else if (expectedDirection === 'down' && change < 0) consistentChanges++;
    else if (expectedDirection === 'stable' && Math.abs(change) < 2) consistentChanges++;
  }

  return totalChanges > 0 ? consistentChanges / totalChanges : 0;
}

/**
 * Analyze single metric trend
 */
export async function analyzeSingleMetricTrend(input: TrendAnalysisInput): Promise<TrendAnalysis> {
  const {
    organizationId,
    metric,
    startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    endDate = new Date().toISOString(),
    granularity = 'daily',
  } = input;

  console.log('[Trend Analysis] Analyzing trend for:', metric);

  const start = new Date(startDate);
  const end = new Date(endDate);

  let timeSeries: TimeSeries;

  switch (metric) {
    case 'citation_count':
      timeSeries = await getCitationTimeSeries(organizationId, start, end, granularity);
      break;
    case 'query_count':
      timeSeries = await getQueryTimeSeries(organizationId, start, end, granularity);
      break;
    default:
      throw createTrendAnalysisError('INVALID_METRIC', `Unknown metric: ${metric}`);
  }

  return analyzeTrend(timeSeries);
}

/**
 * Analyze multiple metrics
 */
export async function analyzeMultiMetricTrend(input: MultiMetricTrendInput): Promise<MultiMetricTrendAnalysis> {
  const {
    organizationId,
    metrics,
    startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    endDate = new Date().toISOString(),
    granularity = 'daily',
  } = input;

  console.log('[Trend Analysis] Analyzing multiple metrics for:', organizationId);

  const trends: TrendAnalysis[] = [];

  for (const metric of metrics) {
    try {
      const trend = await analyzeSingleMetricTrend({
        organizationId,
        metric,
        startDate,
        endDate,
        granularity,
      });
      trends.push(trend);
    } catch (error) {
      console.error('[Trend Analysis] Error analyzing metric:', metric, error);
      // Continue with other metrics
    }
  }

  // Calculate summary
  const improvingMetrics = trends.filter((t) => t.direction === 'up').length;
  const decliningMetrics = trends.filter((t) => t.direction === 'down').length;
  const stableMetrics = trends.filter((t) => t.direction === 'stable').length;

  // Generate insights
  const insights = generateMultiMetricInsights(trends);

  return {
    organizationId,
    dateRange: {
      start: startDate,
      end: endDate,
    },
    granularity,
    trends,
    summary: {
      improvingMetrics,
      decliningMetrics,
      stableMetrics,
    },
    insights,
  };
}

// =====================================================
// Citation Trend Analysis
// =====================================================

/**
 * Analyze citation volume trend
 */
export async function analyzeCitationVolumeTrend(
  organizationId: string,
  startDate?: string,
  endDate?: string,
  granularity: TimeGranularity = 'daily'
): Promise<CitationVolumeTrend> {
  console.log('[Trend Analysis] Analyzing citation volume trend');

  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(endDate) : new Date();

  // Get citation time series
  const citationsOverTime = await getCitationTimeSeries(organizationId, start, end, granularity);
  const trend = analyzeTrend(citationsOverTime);

  const supabase = await createClient();

  // Get citations by provider
  const { data: results } = await supabase
    .from('query_results')
    .select('provider, citations')
    .eq('organization_id', organizationId)
    .gte('created_at', start.toISOString())
    .lte('created_at', end.toISOString())
    .not('citations', 'is', null);

  const providerCounts = new Map<string, number>();
  const domainCounts = new Map<string, number>();

  for (const result of results || []) {
    // Count by provider
    const count = Array.isArray(result.citations) ? result.citations.length : 0;
    providerCounts.set(result.provider, (providerCounts.get(result.provider) || 0) + count);

    // Count by domain
    if (Array.isArray(result.citations)) {
      for (const citation of result.citations) {
        if (citation.url) {
          const domain = new URL(citation.url).hostname.replace(/^www\./, '');
          domainCounts.set(domain, (domainCounts.get(domain) || 0) + 1);
        }
      }
    }
  }

  const topProviders = Array.from(providerCounts.entries())
    .map(([provider, citationCount]) => ({
      provider,
      citationCount,
      percentageChange: 0, // Would need historical data to calculate
    }))
    .sort((a, b) => b.citationCount - a.citationCount)
    .slice(0, 5);

  const topDomains = Array.from(domainCounts.entries())
    .map(([domain, citationCount]) => ({
      domain,
      citationCount,
      percentageChange: 0,
    }))
    .sort((a, b) => b.citationCount - a.citationCount)
    .slice(0, 10);

  return {
    organizationId,
    totalCitations: citationsOverTime.total,
    citationsOverTime,
    trend,
    topProviders,
    topDomains,
  };
}

// =====================================================
// Anomaly Detection
// =====================================================

/**
 * Detect anomalies in time series
 */
export async function detectAnomalies(input: AnomalyDetectionInput): Promise<AnomalyDetectionResult> {
  const {
    organizationId,
    metric,
    startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    endDate = new Date().toISOString(),
    sensitivity = 5,
    minSeverity = 'low',
  } = input;

  console.log('[Trend Analysis] Detecting anomalies for:', metric);

  const start = new Date(startDate);
  const end = new Date(endDate);

  let timeSeries: TimeSeries;

  switch (metric) {
    case 'citation_count':
      timeSeries = await getCitationTimeSeries(organizationId, start, end, 'daily');
      break;
    case 'query_count':
      timeSeries = await getQueryTimeSeries(organizationId, start, end, 'daily');
      break;
    default:
      throw createTrendAnalysisError('INVALID_METRIC', `Unknown metric: ${metric}`);
  }

  const values = timeSeries.dataPoints.map((p) => p.value);
  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const stdDev = calculateStandardDeviation(values);

  // Adjust threshold based on sensitivity (1-10 scale)
  const threshold = 3 - (sensitivity - 5) * 0.2;
  const outlierIndices = detectOutliers(values, threshold);

  const anomalies: Anomaly[] = [];

  for (const index of outlierIndices) {
    const dataPoint = timeSeries.dataPoints[index];
    const deviation = Math.abs((dataPoint.value - mean) / stdDev);
    const isSpike = dataPoint.value > mean;

    // Determine severity
    let severity: 'critical' | 'high' | 'medium' | 'low';
    if (deviation > 5) severity = 'critical';
    else if (deviation > 4) severity = 'high';
    else if (deviation > 3) severity = 'medium';
    else severity = 'low';

    // Generate description and recommendations
    const description = isSpike
      ? `Unusual spike in ${metric}: ${dataPoint.value} (expected ~${Math.round(mean)})`
      : `Unusual drop in ${metric}: ${dataPoint.value} (expected ~${Math.round(mean)})`;

    const possibleCauses = isSpike
      ? ['Content went viral', 'Major media coverage', 'New feature launched', 'Seasonal event']
      : ['Technical issue', 'Content removed', 'Algorithm change', 'Competitor activity'];

    const recommendations = isSpike
      ? ['Analyze what drove the spike', 'Replicate successful content', 'Monitor for sustainability']
      : ['Investigate root cause', 'Check for technical issues', 'Review recent changes', 'Monitor recovery'];

    anomalies.push({
      id: `anomaly-${index}-${Date.now()}`,
      metric,
      type: isSpike ? 'spike' : 'drop',
      severity,
      timestamp: dataPoint.timestamp,
      expectedValue: Math.round(mean),
      actualValue: dataPoint.value,
      deviation: Math.round(deviation * 10) / 10,
      confidence: Math.min(Math.round(deviation * 25), 100),
      description,
      possibleCauses,
      recommendations,
    });
  }

  // Filter by minimum severity
  const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
  const minSeverityLevel = severityOrder[minSeverity];
  const filteredAnomalies = anomalies.filter((a) => severityOrder[a.severity] >= minSeverityLevel);

  const criticalCount = filteredAnomalies.filter((a) => a.severity === 'critical').length;
  const highCount = filteredAnomalies.filter((a) => a.severity === 'high').length;
  const mediumCount = filteredAnomalies.filter((a) => a.severity === 'medium').length;
  const lowCount = filteredAnomalies.filter((a) => a.severity === 'low').length;

  return {
    organizationId,
    dateRange: {
      start: startDate,
      end: endDate,
    },
    anomalies: filteredAnomalies,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
  };
}

// =====================================================
// Forecasting
// =====================================================

/**
 * Generate forecast using linear regression
 */
export async function generateForecast(
  organizationId: string,
  metric: string,
  forecastPeriods: number = 7,
  granularity: TimeGranularity = 'daily'
): Promise<Forecast> {
  console.log('[Trend Analysis] Generating forecast for:', metric);

  const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = new Date();

  let timeSeries: TimeSeries;

  switch (metric) {
    case 'citation_count':
      timeSeries = await getCitationTimeSeries(organizationId, startDate, endDate, granularity);
      break;
    case 'query_count':
      timeSeries = await getQueryTimeSeries(organizationId, startDate, endDate, granularity);
      break;
    default:
      throw createTrendAnalysisError('INVALID_METRIC', `Unknown metric: ${metric}`);
  }

  const values = timeSeries.dataPoints.map((p) => p.value);

  // Simple linear regression
  const n = values.length;
  const x = Array.from({ length: n }, (_, i) => i);
  const y = values;

  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = y.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Generate forecast
  const forecastData: ForecastDataPoint[] = [];
  const lastTimestamp = new Date(timeSeries.dataPoints[timeSeries.dataPoints.length - 1].timestamp);

  for (let i = 1; i <= forecastPeriods; i++) {
    const predictedValue = Math.max(0, Math.round(slope * (n + i - 1) + intercept));

    // Calculate confidence interval (simplified)
    const stdDev = calculateStandardDeviation(values);
    const confidenceInterval = {
      lower: Math.max(0, Math.round(predictedValue - 1.96 * stdDev)),
      upper: Math.round(predictedValue + 1.96 * stdDev),
    };

    const forecastTimestamp = new Date(lastTimestamp);
    switch (granularity) {
      case 'daily':
        forecastTimestamp.setDate(forecastTimestamp.getDate() + i);
        break;
      case 'weekly':
        forecastTimestamp.setDate(forecastTimestamp.getDate() + i * 7);
        break;
      case 'monthly':
        forecastTimestamp.setMonth(forecastTimestamp.getMonth() + i);
        break;
    }

    forecastData.push({
      timestamp: forecastTimestamp.toISOString(),
      predictedValue,
      confidenceInterval,
    });
  }

  // Calculate accuracy (R-squared on historical data)
  const predictions = x.map((xi) => slope * xi + intercept);
  const meanY = sumY / n;
  const ssTotal = y.reduce((sum, yi) => sum + Math.pow(yi - meanY, 2), 0);
  const ssResidual = y.reduce((sum, yi, i) => sum + Math.pow(yi - predictions[i], 2), 0);
  const rSquared = 1 - ssResidual / ssTotal;
  const accuracy = Math.max(0, Math.min(100, Math.round(rSquared * 100)));

  const insights: string[] = [];
  if (slope > 0) {
    insights.push(`Forecast shows ${slope > 0.5 ? 'strong' : 'moderate'} upward trend in ${metric}`);
  } else if (slope < 0) {
    insights.push(`Forecast shows ${slope < -0.5 ? 'strong' : 'moderate'} downward trend in ${metric}`);
  } else {
    insights.push(`Forecast shows stable ${metric} with minimal change`);
  }

  if (accuracy < 60) {
    insights.push('Low forecast accuracy - data shows high variability');
  } else if (accuracy > 80) {
    insights.push('High forecast accuracy - reliable predictions');
  }

  return {
    metric,
    method: 'linear',
    historicalData: timeSeries.dataPoints,
    forecastData,
    forecastPeriod: forecastPeriods,
    accuracy,
    insights,
  };
}

// =====================================================
// Insights Generation
// =====================================================

/**
 * Generate insights for multi-metric trends
 */
function generateMultiMetricInsights(trends: TrendAnalysis[]): string[] {
  const insights: string[] = [];

  const improving = trends.filter((t) => t.direction === 'up');
  const declining = trends.filter((t) => t.direction === 'down');

  if (improving.length > 0) {
    insights.push(`${improving.length} metrics showing positive trends: ${improving.map((t) => t.metric).join(', ')}`);
  }

  if (declining.length > 0) {
    insights.push(
      `${declining.length} metrics showing negative trends: ${declining.map((t) => t.metric).join(', ')} - requires attention`
    );
  }

  if (improving.length === 0 && declining.length === 0) {
    insights.push('All metrics showing stable performance');
  }

  // Highlight significant changes
  const significantChanges = trends.filter((t) => t.isSignificant && Math.abs(t.percentageChange) > 20);
  if (significantChanges.length > 0) {
    insights.push(
      `${significantChanges.length} metrics with significant changes (>20%): ${significantChanges.map((t) => `${t.metric} (${t.percentageChange > 0 ? '+' : ''}${t.percentageChange}%)`).join(', ')}`
    );
  }

  return insights.slice(0, 5);
}
