/**
 * Historical Trend Analysis Service
 * Feature 8: ROI Tracking & Attribution
 *
 * Analyzes AEO score changes over time, calculates trends,
 * and generates forecasts.
 */

import { createClient } from '@supabase/supabase-js';
import type {
  HistoricalTrendInput,
  HistoricalTrendResult,
  AEOScoreSnapshot,
  AEOScoreTrend,
  TrendDirection,
} from '@/types/roi-tracking';

// Initialize Supabase client for server-side operations
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Calculate trend direction based on change percentage
 */
function calculateTrendDirection(current: number, previous: number, threshold: number = 2): TrendDirection {
  if (previous === 0) {
    return 'stable';
  }

  const changePercent = ((current - previous) / previous) * 100;

  if (changePercent > threshold) {
    return 'up';
  } else if (changePercent < -threshold) {
    return 'down';
  } else {
    return 'stable';
  }
}

/**
 * Calculate standard deviation for volatility measurement
 */
function calculateStandardDeviation(values: number[]): number {
  if (values.length === 0) return 0;

  const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
  const squaredDiffs = values.map((val) => Math.pow(val - mean, 2));
  const avgSquaredDiff = squaredDiffs.reduce((sum, val) => sum + val, 0) / values.length;
  return Math.sqrt(avgSquaredDiff);
}

/**
 * Linear regression forecast
 */
function linearRegressionForecast(dataPoints: { x: number; y: number }[]): {
  slope: number;
  intercept: number;
  nextValue: number;
  confidence: number;
} {
  if (dataPoints.length < 2) {
    return {
      slope: 0,
      intercept: dataPoints[0]?.y || 0,
      nextValue: dataPoints[0]?.y || 0,
      confidence: 0,
    };
  }

  const n = dataPoints.length;
  const sumX = dataPoints.reduce((sum, point) => sum + point.x, 0);
  const sumY = dataPoints.reduce((sum, point) => sum + point.y, 0);
  const sumXY = dataPoints.reduce((sum, point) => sum + point.x * point.y, 0);
  const sumX2 = dataPoints.reduce((sum, point) => sum + point.x * point.x, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Calculate R² (coefficient of determination) for confidence
  const yMean = sumY / n;
  const ssTotal = dataPoints.reduce((sum, point) => sum + Math.pow(point.y - yMean, 2), 0);
  const ssResidual = dataPoints.reduce((sum, point) => {
    const predicted = slope * point.x + intercept;
    return sum + Math.pow(point.y - predicted, 2);
  }, 0);
  const rSquared = 1 - ssResidual / ssTotal;

  // Forecast next value
  const nextX = n + 1;
  const nextValue = slope * nextX + intercept;

  // Confidence based on R² (0-100)
  const confidence = Math.max(0, Math.min(100, Math.round(rSquared * 100)));

  return {
    slope,
    intercept,
    nextValue: Math.round(nextValue),
    confidence,
  };
}

/**
 * Fetch AEO score snapshots from database
 */
async function fetchSnapshots(
  organizationId: string,
  startDate: Date,
  endDate: Date
): Promise<AEOScoreSnapshot[]> {
  const { data, error } = await supabase
    .from('aeo_score_snapshots')
    .select('*')
    .eq('organization_id', organizationId)
    .gte('snapshot_date', startDate.toISOString())
    .lte('snapshot_date', endDate.toISOString())
    .order('snapshot_date', { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch snapshots: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return [];
  }

  // Map database rows to TypeScript types
  return data.map((row) => ({
    id: row.id,
    organizationId: row.organization_id,
    snapshotDate: new Date(row.snapshot_date),
    overall: row.overall,
    visibility: row.visibility,
    contentReadiness: row.content_readiness,
    dataQuality: row.data_quality,
    aiOptimization: row.ai_optimization,
    status: row.status,
    metadata: row.metadata || {},
    createdAt: new Date(row.created_at),
  }));
}

/**
 * Build trend for a specific dimension
 */
function buildDimensionTrend(
  dimension: 'overall' | 'visibility' | 'contentReadiness' | 'dataQuality' | 'aiOptimization',
  snapshots: AEOScoreSnapshot[]
): AEOScoreTrend {
  if (snapshots.length === 0) {
    return {
      dimension,
      current: 0,
      previous: 0,
      change: 0,
      changePercent: 0,
      direction: 'stable',
      dataPoints: [],
    };
  }

  // Get dimension values
  const values = snapshots.map((s) => s[dimension]);
  const current = values[values.length - 1];
  const previous = values.length > 1 ? values[values.length - 2] : current;

  // Calculate change
  const change = current - previous;
  const changePercent = previous > 0 ? (change / previous) * 100 : 0;
  const direction = calculateTrendDirection(current, previous);

  // Build data points
  const dataPoints = snapshots.map((s) => ({
    date: s.snapshotDate,
    score: s[dimension],
  }));

  return {
    dimension,
    current,
    previous,
    change,
    changePercent: Math.round(changePercent * 100) / 100,
    direction,
    dataPoints,
  };
}

/**
 * Analyze historical trends
 *
 * @param input Historical trend input with organization and date range
 * @returns Historical trend result with trends and forecasts
 */
export async function analyzeHistoricalTrends(input: HistoricalTrendInput): Promise<HistoricalTrendResult> {
  const { organizationId, dateRange } = input;

  // Set default date range (last 90 days)
  const now = new Date();
  const defaultEnd = now;
  const defaultStart = new Date(now);
  defaultStart.setDate(defaultStart.getDate() - 90);

  const start = dateRange?.start || defaultStart;
  const end = dateRange?.end || defaultEnd;

  // Fetch snapshots
  const snapshots = await fetchSnapshots(organizationId, start, end);

  if (snapshots.length === 0) {
    throw new Error('No AEO score snapshots found for this date range. Please run an assessment first.');
  }

  // Build trends for each dimension
  const dimensions: Array<'overall' | 'visibility' | 'contentReadiness' | 'dataQuality' | 'aiOptimization'> = [
    'overall',
    'visibility',
    'contentReadiness',
    'dataQuality',
    'aiOptimization',
  ];

  const trends: AEOScoreTrend[] = dimensions.map((dim) => buildDimensionTrend(dim, snapshots));

  // Calculate forecasts using linear regression
  const forecasts = dimensions.map((dimension) => {
    const dataPoints = snapshots.map((s, index) => ({
      x: index + 1,
      y: s[dimension],
    }));

    const forecast = linearRegressionForecast(dataPoints);

    return {
      dimension,
      nextPeriod: Math.max(0, Math.min(100, forecast.nextValue)), // Clamp to 0-100
      confidence: forecast.confidence,
      method: 'linear' as const,
    };
  });

  // Calculate summary metrics
  const overallTrend = trends.find((t) => t.dimension === 'overall')!;
  const overallDirection = overallTrend.direction;

  // Find best and worst performing dimensions (by change)
  const sortedByChange = [...trends].sort((a, b) => b.change - a.change);
  const bestPerforming = sortedByChange[0];
  const worstPerforming = sortedByChange[sortedByChange.length - 1];

  // Calculate average monthly growth
  const overallScores = snapshots.map((s) => s.overall);
  const firstScore = overallScores[0];
  const lastScore = overallScores[overallScores.length - 1];
  const totalChange = lastScore - firstScore;
  const daysDiff = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  const monthsDiff = daysDiff / 30;
  const averageMonthlyGrowth = monthsDiff > 0 ? totalChange / monthsDiff : 0;

  // Calculate volatility (standard deviation of overall scores)
  const volatility = calculateStandardDeviation(overallScores);

  const result: HistoricalTrendResult = {
    organizationId,
    dateRange: {
      start,
      end,
    },
    snapshots,
    trends,
    forecast: forecasts,
    summary: {
      overallTrend: overallDirection,
      bestPerformingDimension: `${bestPerforming.dimension} (+${bestPerforming.change} points)`,
      worstPerformingDimension: `${worstPerforming.dimension} (${worstPerforming.change > 0 ? '+' : ''}${worstPerforming.change} points)`,
      averageMonthlyGrowth: Math.round(averageMonthlyGrowth * 100) / 100,
      volatility: Math.round(volatility * 100) / 100,
    },
    analyzedAt: new Date(),
  };

  return result;
}

/**
 * Create a new AEO score snapshot
 *
 * @param organizationId Organization ID
 * @param scores Score values for all dimensions
 * @returns Created snapshot
 */
export async function createAEOSnapshot(
  organizationId: string,
  scores: {
    overall: number;
    visibility: number;
    contentReadiness: number;
    dataQuality: number;
    aiOptimization: number;
  },
  metadata?: Record<string, unknown>
): Promise<AEOScoreSnapshot> {
  // Determine status based on overall score
  let status: 'critical' | 'needs-improvement' | 'good' | 'excellent';
  if (scores.overall >= 76) {
    status = 'excellent';
  } else if (scores.overall >= 51) {
    status = 'good';
  } else if (scores.overall >= 26) {
    status = 'needs-improvement';
  } else {
    status = 'critical';
  }

  const { data, error } = await supabase
    .from('aeo_score_snapshots')
    .insert({
      organization_id: organizationId,
      snapshot_date: new Date().toISOString(),
      overall: scores.overall,
      visibility: scores.visibility,
      content_readiness: scores.contentReadiness,
      data_quality: scores.dataQuality,
      ai_optimization: scores.aiOptimization,
      status,
      metadata: metadata || {},
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create snapshot: ${error.message}`);
  }

  return {
    id: data.id,
    organizationId: data.organization_id,
    snapshotDate: new Date(data.snapshot_date),
    overall: data.overall,
    visibility: data.visibility,
    contentReadiness: data.content_readiness,
    dataQuality: data.data_quality,
    aiOptimization: data.ai_optimization,
    status: data.status,
    metadata: data.metadata || {},
    createdAt: new Date(data.created_at),
  };
}

/**
 * Get latest AEO snapshot for organization
 *
 * @param organizationId Organization ID
 * @returns Latest snapshot or null if none exist
 */
export async function getLatestSnapshot(organizationId: string): Promise<AEOScoreSnapshot | null> {
  const { data, error } = await supabase
    .from('aeo_score_snapshots')
    .select('*')
    .eq('organization_id', organizationId)
    .order('snapshot_date', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    organizationId: data.organization_id,
    snapshotDate: new Date(data.snapshot_date),
    overall: data.overall,
    visibility: data.visibility,
    contentReadiness: data.content_readiness,
    dataQuality: data.data_quality,
    aiOptimization: data.ai_optimization,
    status: data.status,
    metadata: data.metadata || {},
    createdAt: new Date(data.created_at),
  };
}
