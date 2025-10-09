/**
 * Statistical Utility Functions
 * Helper functions for cost forecasting and analysis
 */

/**
 * Calculate mean (average) of an array
 */
export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, val) => sum + val, 0) / values.length;
}

/**
 * Calculate standard deviation
 */
export function standardDeviation(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const squareDiffs = values.map((value) => Math.pow(value - avg, 2));
  return Math.sqrt(mean(squareDiffs));
}

/**
 * Calculate variance
 */
export function variance(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  const squareDiffs = values.map((value) => Math.pow(value - avg, 2));
  return mean(squareDiffs);
}

/**
 * Calculate covariance between two arrays
 */
export function covariance(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length === 0) return 0;

  const meanX = mean(x);
  const meanY = mean(y);

  const products = x.map((xi, i) => (xi - meanX) * (y[i] - meanY));
  return mean(products);
}

/**
 * Calculate Pearson correlation coefficient (r)
 * Returns value between -1 and 1
 */
export function correlation(x: number[], y: number[]): number {
  if (x.length !== y.length || x.length === 0) return 0;

  const cov = covariance(x, y);
  const stdX = standardDeviation(x);
  const stdY = standardDeviation(y);

  if (stdX === 0 || stdY === 0) return 0;

  return cov / (stdX * stdY);
}

/**
 * Calculate coefficient of determination (R²)
 * Measures how well the regression line fits the data
 */
export function rSquared(actual: number[], predicted: number[]): number {
  if (actual.length !== predicted.length || actual.length === 0) return 0;

  const meanActual = mean(actual);

  // Total sum of squares
  const sst = actual.reduce((sum, val) => sum + Math.pow(val - meanActual, 2), 0);

  // Residual sum of squares
  const ssr = actual.reduce((sum, val, i) => sum + Math.pow(val - predicted[i], 2), 0);

  if (sst === 0) return 0;

  return 1 - (ssr / sst);
}

/**
 * Calculate Mean Absolute Percentage Error (MAPE)
 * Lower is better (0-100%)
 */
export function mape(actual: number[], predicted: number[]): number {
  if (actual.length !== predicted.length || actual.length === 0) return 0;

  let sum = 0;
  let count = 0;

  for (let i = 0; i < actual.length; i++) {
    if (actual[i] !== 0) {
      sum += Math.abs((actual[i] - predicted[i]) / actual[i]);
      count++;
    }
  }

  if (count === 0) return 0;

  return (sum / count) * 100;
}

/**
 * Calculate Root Mean Squared Error (RMSE)
 * Lower is better (same units as input)
 */
export function rmse(actual: number[], predicted: number[]): number {
  if (actual.length !== predicted.length || actual.length === 0) return 0;

  const squaredErrors = actual.map((val, i) => Math.pow(val - predicted[i], 2));
  const mse = mean(squaredErrors);

  return Math.sqrt(mse);
}

/**
 * Calculate standard error of regression
 * Used for confidence intervals
 */
export function standardError(actual: number[], predicted: number[]): number {
  if (actual.length !== predicted.length || actual.length === 0) return 0;

  const residuals = actual.map((val, i) => val - predicted[i]);
  const sumSquaredResiduals = residuals.reduce((sum, r) => sum + r * r, 0);

  // degrees of freedom = n - 2 for linear regression
  const degreesOfFreedom = Math.max(actual.length - 2, 1);

  return Math.sqrt(sumSquaredResiduals / degreesOfFreedom);
}

/**
 * Calculate confidence interval
 * @param value - predicted value
 * @param standardError - standard error of prediction
 * @param confidence - confidence level (default 0.95 for 95%)
 * @returns { lower, upper }
 */
export function confidenceInterval(
  value: number,
  standardError: number,
  confidence: number = 0.95
): { lower: number; upper: number } {
  // Z-score for confidence level
  // 95% = 1.96, 99% = 2.576, 90% = 1.645
  const zScore = confidence === 0.95 ? 1.96 : confidence === 0.99 ? 2.576 : 1.645;

  const margin = zScore * standardError;

  return {
    lower: Math.max(0, value - margin), // Cost can't be negative
    upper: value + margin,
  };
}

/**
 * Detect if data has an upward or downward trend
 * Returns 'up', 'down', or 'stable'
 */
export function detectTrend(values: number[]): 'up' | 'down' | 'stable' {
  if (values.length < 2) return 'stable';

  // Use linear regression slope
  const x = Array.from({ length: values.length }, (_, i) => i);
  const y = values;

  const n = values.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
  const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

  // Consider trend significant if slope is > 5% of mean
  const avgValue = mean(values);
  const threshold = avgValue * 0.05;

  if (slope > threshold) return 'up';
  if (slope < -threshold) return 'down';
  return 'stable';
}

/**
 * Detect seasonality in data (simple check)
 * Returns true if data shows weekly or monthly patterns
 */
export function detectSeasonality(values: number[], period: number = 7): boolean {
  if (values.length < period * 2) return false;

  // Calculate autocorrelation at lag = period
  const n = values.length;
  const meanValue = mean(values);

  let sum1 = 0;
  let sum2 = 0;

  for (let i = 0; i < n - period; i++) {
    sum1 += (values[i] - meanValue) * (values[i + period] - meanValue);
  }

  for (let i = 0; i < n; i++) {
    sum2 += Math.pow(values[i] - meanValue, 2);
  }

  if (sum2 === 0) return false;

  const autocorrelation = sum1 / sum2;

  // If autocorrelation > 0.5, consider it seasonal
  return autocorrelation > 0.5;
}
