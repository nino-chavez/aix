'use client';

import { TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react';
import type { ForecastMetrics } from '@/lib/utils/cost-forecaster';

interface AccuracyMetricsProps {
  metrics: ForecastMetrics;
  method: 'linear' | 'exponential' | 'moving_average';
}

export function AccuracyMetrics({ metrics, method }: AccuracyMetricsProps) {
  const getTrendIcon = () => {
    switch (metrics.trend) {
      case 'up':
        return <TrendingUp className="w-5 h-5 text-red-500" />;
      case 'down':
        return <TrendingDown className="w-5 h-5 text-green-500" />;
      case 'stable':
        return <Minus className="w-5 h-5 text-text-secondary" />;
      default:
        return null;
    }
  };

  const getTrendColor = () => {
    switch (metrics.trend) {
      case 'up':
        return 'text-red-600 bg-red-50';
      case 'down':
        return 'text-green-600 bg-green-50';
      case 'stable':
        return 'text-text-secondary bg-background-secondary';
      default:
        return 'text-text-secondary bg-background-secondary';
    }
  };

  const getAccuracyLevel = (mape: number): {
    label: string;
    color: string;
    description: string;
  } => {
    if (mape < 10) {
      return {
        label: 'Excellent',
        color: 'text-green-600 bg-green-50 border-green-200',
        description: 'Forecast is highly accurate',
      };
    } else if (mape < 20) {
      return {
        label: 'Good',
        color: 'text-blue-600 bg-blue-50 border-blue-200',
        description: 'Forecast is reliable',
      };
    } else if (mape < 30) {
      return {
        label: 'Fair',
        color: 'text-yellow-600 bg-yellow-50 border-yellow-200',
        description: 'Forecast has moderate accuracy',
      };
    } else {
      return {
        label: 'Poor',
        color: 'text-orange-600 bg-orange-50 border-orange-200',
        description: 'Forecast may be unreliable',
      };
    }
  };

  const accuracy = getAccuracyLevel(metrics.mape);

  const getRSquaredLevel = (r2: number) => {
    if (r2 > 0.8) return { label: 'Strong fit', color: 'text-green-600' };
    if (r2 > 0.5) return { label: 'Moderate fit', color: 'text-blue-600' };
    if (r2 > 0.2) return { label: 'Weak fit', color: 'text-yellow-600' };
    return { label: 'Poor fit', color: 'text-orange-600' };
  };

  const r2Level = getRSquaredLevel(metrics.rSquared);

  const getMethodName = () => {
    switch (method) {
      case 'linear':
        return 'Linear Regression';
      case 'exponential':
        return 'Exponential Smoothing';
      case 'moving_average':
        return 'Moving Average';
      default:
        return method;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-heading-sm font-semibold text-text-primary">
          Forecast Accuracy Metrics
        </h3>
        <p className="text-body-sm text-text-secondary mt-1">
          {getMethodName()} - Statistical accuracy indicators
        </p>
      </div>

      {/* Accuracy Level Banner */}
      <div className={`p-4 rounded-lg border ${accuracy.color}`}>
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5" />
          <div className="flex-1">
            <h4 className="text-body-md font-semibold">{accuracy.label} Accuracy</h4>
            <p className="text-body-sm mt-1">{accuracy.description}</p>
          </div>
          <div className="text-right">
            <div className="text-heading-lg font-bold">{metrics.mape.toFixed(1)}%</div>
            <div className="text-body-xs">MAPE</div>
          </div>
        </div>
      </div>

      {/* Detailed Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* MAPE */}
        <div className="p-4 rounded-lg border border-border-subtle bg-background-primary">
          <div className="text-body-xs text-text-secondary uppercase tracking-wide mb-2">
            Mean Absolute % Error
          </div>
          <div className="text-heading-lg font-bold text-text-primary">
            {metrics.mape.toFixed(2)}%
          </div>
          <p className="text-body-xs text-text-secondary mt-2">
            Average forecast error as percentage of actual values
          </p>
        </div>

        {/* R² Score */}
        <div className="p-4 rounded-lg border border-border-subtle bg-background-primary">
          <div className="text-body-xs text-text-secondary uppercase tracking-wide mb-2">
            R² Score (Goodness of Fit)
          </div>
          <div className="flex items-baseline gap-2">
            <div className="text-heading-lg font-bold text-text-primary">
              {metrics.rSquared.toFixed(3)}
            </div>
            <div className={`text-body-xs font-medium ${r2Level.color}`}>
              {r2Level.label}
            </div>
          </div>
          <p className="text-body-xs text-text-secondary mt-2">
            How well the model fits the data (0-1 scale)
          </p>
        </div>

        {/* RMSE */}
        <div className="p-4 rounded-lg border border-border-subtle bg-background-primary">
          <div className="text-body-xs text-text-secondary uppercase tracking-wide mb-2">
            Root Mean Square Error
          </div>
          <div className="text-heading-lg font-bold text-text-primary">
            $
            {metrics.rmse.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <p className="text-body-xs text-text-secondary mt-2">
            Average magnitude of forecast errors in USD
          </p>
        </div>
      </div>

      {/* Trend Analysis */}
      <div className="p-4 rounded-lg border border-border-subtle bg-background-primary">
        <div className="flex items-center gap-3">
          {getTrendIcon()}
          <div className="flex-1">
            <h4 className="text-body-md font-semibold text-text-primary">
              Cost Trend Analysis
            </h4>
            <p className="text-body-sm text-text-secondary mt-1">
              {metrics.trend === 'up' &&
                'Costs are trending upward. Consider optimization strategies.'}
              {metrics.trend === 'down' &&
                'Costs are trending downward. Current efficiency measures are working.'}
              {metrics.trend === 'stable' &&
                'Costs are stable with no significant trend detected.'}
            </p>
          </div>
          <div className={`px-3 py-1 rounded-full ${getTrendColor()} font-medium capitalize`}>
            {metrics.trend}
          </div>
        </div>
      </div>

      {/* Interpretation Guide */}
      <div className="p-4 rounded-lg bg-background-secondary border border-border-subtle">
        <h4 className="text-body-md font-semibold text-text-primary mb-3">
          How to interpret these metrics
        </h4>
        <ul className="space-y-2 text-body-sm text-text-secondary">
          <li className="flex items-start gap-2">
            <span className="text-primary-main mt-1">•</span>
            <span>
              <strong className="text-text-primary">MAPE:</strong> Lower is better. &lt;10% is
              excellent, &lt;20% is good
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-main mt-1">•</span>
            <span>
              <strong className="text-text-primary">R²:</strong> Closer to 1 is better. &gt;0.8
              indicates strong predictive power
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-primary-main mt-1">•</span>
            <span>
              <strong className="text-text-primary">RMSE:</strong> Lower values indicate more
              accurate predictions
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
