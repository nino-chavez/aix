'use client';

import { useMemo } from 'react';
import {
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  ComposedChart,
} from 'recharts';
import type { ForecastResult } from '@/lib/utils/cost-forecaster';

interface ForecastChartProps {
  historicalData: Array<{ date: string; cost: number }>;
  forecastData: ForecastResult;
  method: 'linear' | 'exponential' | 'moving_average';
}

export function ForecastChart({
  historicalData,
  forecastData,
  method,
}: ForecastChartProps) {
  const chartData = useMemo(() => {
    // Combine historical and forecast data
    const historical = historicalData.map((point) => ({
      date: point.date,
      actual: point.cost,
      forecast: null,
      upperBound: null,
      lowerBound: null,
      isForecast: false,
    }));

    const forecast = forecastData.forecast.map((point) => ({
      date: point.date.toISOString().split('T')[0],
      actual: null,
      forecast: point.cost,
      upperBound: point.upper,
      lowerBound: point.lower,
      isForecast: true,
    }));

    return [...historical, ...forecast];
  }, [historicalData, forecastData]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getMethodLabel = () => {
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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-heading-sm font-semibold text-text-primary">
            Cost Forecast - {getMethodLabel()}
          </h3>
          <p className="text-body-sm text-text-secondary mt-1">
            Historical actuals and forecasted costs with 95% confidence interval
          </p>
        </div>
        <div className="text-right">
          <div className="text-body-xs text-text-secondary">Accuracy (MAPE)</div>
          <div className="text-heading-sm font-semibold text-text-primary">
            {forecastData.metrics.mape.toFixed(2)}%
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={400}>
        <ComposedChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="date"
            tickFormatter={formatDate}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            tickFormatter={(value) => `$${value.toFixed(2)}`}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#1f2937',
              border: 'none',
              borderRadius: '8px',
              padding: '12px',
            }}
            labelStyle={{ color: '#f3f4f6', marginBottom: '8px' }}
            itemStyle={{ color: '#f3f4f6' }}
            formatter={(value: number) => formatCurrency(value)}
            labelFormatter={formatDate}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="line"
          />

          {/* Confidence band */}
          <Area
            type="monotone"
            dataKey="upperBound"
            stroke="none"
            fill="#3b82f6"
            fillOpacity={0.1}
            name="Confidence Band"
          />
          <Area
            type="monotone"
            dataKey="lowerBound"
            stroke="none"
            fill="#3b82f6"
            fillOpacity={0.1}
          />

          {/* Actual costs (historical) */}
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ r: 4, fill: '#10b981' }}
            name="Actual Cost"
            connectNulls={false}
          />

          {/* Forecasted costs */}
          <Line
            type="monotone"
            dataKey="forecast"
            stroke="#3b82f6"
            strokeWidth={2}
            strokeDasharray="5 5"
            dot={{ r: 4, fill: '#3b82f6' }}
            name="Forecast"
            connectNulls={false}
          />
        </ComposedChart>
      </ResponsiveContainer>

      {/* Metrics summary */}
      <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border-subtle">
        <div>
          <div className="text-body-xs text-text-secondary">R² Score</div>
          <div className="text-body-md font-semibold text-text-primary mt-1">
            {forecastData.metrics.rSquared.toFixed(3)}
          </div>
        </div>
        <div>
          <div className="text-body-xs text-text-secondary">RMSE</div>
          <div className="text-body-md font-semibold text-text-primary mt-1">
            {formatCurrency(forecastData.metrics.rmse)}
          </div>
        </div>
        <div>
          <div className="text-body-xs text-text-secondary">Trend</div>
          <div className="text-body-md font-semibold text-text-primary mt-1 capitalize">
            {forecastData.metrics.trend}
          </div>
        </div>
      </div>
    </div>
  );
}
