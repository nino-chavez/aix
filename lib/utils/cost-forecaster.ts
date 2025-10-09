/**
 * Cost Forecasting Algorithms
 * Statistical forecasting methods for predicting future LLM API costs
 */

import {
  mean,
  standardError,
  confidenceInterval,
  rSquared,
  mape,
  rmse,
  detectTrend,
  detectSeasonality,
} from './statistics';

export interface DataPoint {
  date: Date;
  cost: number;
}

export interface ForecastPoint {
  date: Date;
  cost: number;
  lower: number; // 95% confidence interval lower bound
  upper: number; // 95% confidence interval upper bound
}

export interface ForecastMetrics {
  r2: number;
  rSquared: number; // Alias for r2
  mape: number;
  rmse: number;
  trend: 'up' | 'down' | 'stable';
  seasonal?: boolean;
}

export interface ForecastResult {
  method: 'linear' | 'exponential' | 'moving_average';
  historical: DataPoint[];
  forecast: ForecastPoint[];
  metrics: ForecastMetrics;
  parameters?: Record<string, number>;
}

/**
 * Linear Regression Forecasting
 * Best for: Stable linear trends
 */
export function linearRegressionForecast(
  data: DataPoint[],
  horizon: number // days to forecast
): ForecastResult {
  if (data.length < 2) {
    throw new Error('Need at least 2 data points for forecasting');
  }

  // Sort by date
  const sorted = [...data].sort((a, b) => a.date.getTime() - b.date.getTime());

  // Convert dates to day indices (x values)
  const startDate = sorted[0].date.getTime();
  const x = sorted.map((d) => (d.date.getTime() - startDate) / (1000 * 60 * 60 * 24));
  const y = sorted.map((d) => d.cost);

  // Calculate linear regression: y = mx + b
  const n = x.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Calculate fitted values (for accuracy metrics)
  const fitted = x.map((xi) => slope * xi + intercept);

  // Calculate metrics
  const r2 = rSquared(y, fitted);
  const mapeValue = mape(y, fitted);
  const rmseValue = rmse(y, fitted);
  const stdError = standardError(y, fitted);
  const trend = detectTrend(y);

  // Generate forecast
  const lastX = x[x.length - 1];
  const forecastPoints: ForecastPoint[] = [];

  for (let i = 1; i <= horizon; i++) {
    const futureX = lastX + i;
    const predictedCost = slope * futureX + intercept;

    // Confidence interval widens with distance from training data
    const distanceFactor = Math.sqrt(1 + 1 / n + Math.pow(futureX - mean(x), 2) / sumX2);
    const adjustedStdError = stdError * distanceFactor;

    const ci = confidenceInterval(predictedCost, adjustedStdError, 0.95);

    const forecastDate = new Date(startDate + futureX * 24 * 60 * 60 * 1000);

    forecastPoints.push({
      date: forecastDate,
      cost: Math.max(0, predictedCost),
      lower: ci.lower,
      upper: ci.upper,
    });
  }

  return {
    method: 'linear',
    historical: sorted,
    forecast: forecastPoints,
    metrics: {
      r2,
      rSquared: r2, // Alias
      mape: mapeValue,
      rmse: rmseValue,
      trend,
    },
    parameters: {
      slope,
      intercept,
      r2,
    },
  };
}

/**
 * Exponential Smoothing Forecasting
 * Best for: Data with random fluctuations, no strong trend
 */
export function exponentialSmoothingForecast(
  data: DataPoint[],
  horizon: number,
  alpha?: number // smoothing parameter (0-1), auto-calculated if not provided
): ForecastResult {
  if (data.length < 2) {
    throw new Error('Need at least 2 data points for forecasting');
  }

  // Sort by date
  const sorted = [...data].sort((a, b) => a.date.getTime() - b.date.getTime());
  const y = sorted.map((d) => d.cost);

  // Auto-calculate optimal alpha if not provided
  if (!alpha) {
    alpha = optimizeAlpha(y);
  }

  // Calculate smoothed values
  const smoothed: number[] = [y[0]]; // S[0] = Y[0]

  for (let t = 1; t < y.length; t++) {
    // S[t] = α * Y[t] + (1-α) * S[t-1]
    smoothed[t] = alpha * y[t] + (1 - alpha) * smoothed[t - 1];
  }

  // Calculate metrics
  const mapeValue = mape(y.slice(1), smoothed.slice(1)); // Skip first point
  const rmseValue = rmse(y.slice(1), smoothed.slice(1));
  const stdError = standardError(y.slice(1), smoothed.slice(1));
  const trend = detectTrend(y);
  const seasonal = detectSeasonality(y);

  // Generate forecast
  const lastSmoothed = smoothed[smoothed.length - 1];
  const forecastPoints: ForecastPoint[] = [];

  const dayMs = 24 * 60 * 60 * 1000;
  const lastDate = sorted[sorted.length - 1].date.getTime();

  for (let i = 1; i <= horizon; i++) {
    // For single exponential smoothing, forecast is flat (last smoothed value)
    const predictedCost = lastSmoothed;

    // Confidence interval widens with forecast horizon
    const adjustedStdError = stdError * Math.sqrt(i);
    const ci = confidenceInterval(predictedCost, adjustedStdError, 0.95);

    const forecastDate = new Date(lastDate + i * dayMs);

    forecastPoints.push({
      date: forecastDate,
      cost: Math.max(0, predictedCost),
      lower: ci.lower,
      upper: ci.upper,
    });
  }

  // Calculate R² for the smoothed values
  const smoothedActual = smoothed.slice(1); // Skip first point
  const r2 = rSquared(y.slice(1), smoothedActual);

  return {
    method: 'exponential',
    historical: sorted,
    forecast: forecastPoints,
    metrics: {
      r2,
      rSquared: r2,
      mape: mapeValue,
      rmse: rmseValue,
      trend,
      seasonal,
    },
    parameters: {
      alpha,
    },
  };
}

/**
 * Optimize alpha parameter for exponential smoothing
 * Minimizes RMSE on historical data
 */
function optimizeAlpha(data: number[]): number {
  let bestAlpha = 0.5;
  let bestRmse = Infinity;

  // Try alpha values from 0.1 to 0.9
  for (let alpha = 0.1; alpha <= 0.9; alpha += 0.1) {
    const smoothed = [data[0]];

    for (let t = 1; t < data.length; t++) {
      smoothed[t] = alpha * data[t] + (1 - alpha) * smoothed[t - 1];
    }

    const error = rmse(data.slice(1), smoothed.slice(1));

    if (error < bestRmse) {
      bestRmse = error;
      bestAlpha = alpha;
    }
  }

  return bestAlpha;
}

/**
 * Moving Average Forecasting
 * Best for: Baseline comparison
 */
export function movingAverageForecast(
  data: DataPoint[],
  horizon: number,
  window: number = 7 // default: 7-day moving average
): ForecastResult {
  if (data.length < window) {
    throw new Error(`Need at least ${window} data points for ${window}-day moving average`);
  }

  // Sort by date
  const sorted = [...data].sort((a, b) => a.date.getTime() - b.date.getTime());
  const y = sorted.map((d) => d.cost);

  // Calculate moving averages
  const movingAvgs: number[] = [];

  for (let i = window - 1; i < y.length; i++) {
    const windowData = y.slice(i - window + 1, i + 1);
    movingAvgs.push(mean(windowData));
  }

  // Calculate metrics (only for period with moving average)
  const actual = y.slice(window - 1);
  const mapeValue = mape(actual, movingAvgs);
  const rmseValue = rmse(actual, movingAvgs);
  const stdError = standardError(actual, movingAvgs);
  const trend = detectTrend(y);

  // Generate forecast (use last moving average as constant forecast)
  const lastAvg = movingAvgs[movingAvgs.length - 1];
  const forecastPoints: ForecastPoint[] = [];

  const dayMs = 24 * 60 * 60 * 1000;
  const lastDate = sorted[sorted.length - 1].date.getTime();

  for (let i = 1; i <= horizon; i++) {
    const predictedCost = lastAvg;

    // Confidence interval widens with forecast horizon
    const adjustedStdError = stdError * Math.sqrt(i);
    const ci = confidenceInterval(predictedCost, adjustedStdError, 0.95);

    const forecastDate = new Date(lastDate + i * dayMs);

    forecastPoints.push({
      date: forecastDate,
      cost: Math.max(0, predictedCost),
      lower: ci.lower,
      upper: ci.upper,
    });
  }

  // Calculate R² using moving average as predictions
  const actualValues = y.slice(window - 1); // Skip first window-1 points
  const r2 = movingAvgs.length > 0 ? rSquared(actualValues, movingAvgs) : 0;

  return {
    method: 'moving_average',
    historical: sorted,
    forecast: forecastPoints,
    metrics: {
      r2,
      rSquared: r2,
      mape: mapeValue,
      rmse: rmseValue,
      trend,
    },
    parameters: {
      window,
      average: lastAvg,
    },
  };
}

/**
 * Recommend best forecasting method based on data characteristics
 */
export function recommendMethod(data: DataPoint[]): {
  recommended: 'linear' | 'exponential' | 'moving_average';
  reason: string;
  confidence: 'high' | 'medium' | 'low';
} {
  if (data.length < 7) {
    return {
      recommended: 'moving_average',
      reason: 'Insufficient data for complex forecasting',
      confidence: 'low',
    };
  }

  const y = data.map((d) => d.cost);
  const trend = detectTrend(y);
  const seasonal = detectSeasonality(y);

  // Try all methods and compare
  const linearResult = linearRegressionForecast(data, 7);
  const expResult = exponentialSmoothingForecast(data, 7);

  // Linear is best if strong trend and good fit
  if ((trend === 'up' || trend === 'down') && linearResult.metrics.r2! > 0.7) {
    return {
      recommended: 'linear',
      reason: `Strong ${trend}ward trend detected (R² = ${linearResult.metrics.r2!.toFixed(2)})`,
      confidence: 'high',
    };
  }

  // Exponential is best if no strong trend or seasonal
  if (trend === 'stable' || seasonal) {
    return {
      recommended: 'exponential',
      reason: seasonal
        ? 'Seasonal pattern detected'
        : 'Stable data with fluctuations',
      confidence: 'medium',
    };
  }

  // Default to whichever has lower MAPE
  if (linearResult.metrics.mape < expResult.metrics.mape) {
    return {
      recommended: 'linear',
      reason: 'Better accuracy on historical data',
      confidence: 'medium',
    };
  } else {
    return {
      recommended: 'exponential',
      reason: 'Better accuracy on historical data',
      confidence: 'medium',
    };
  }
}
