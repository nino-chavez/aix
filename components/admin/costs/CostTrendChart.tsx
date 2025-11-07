/**
 * Cost Trend Chart Component
 * Displays cost trends over time
 */

'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface TimeSeriesDataPoint {
  date: string;
  cost: number;
  queryCount: number;
  avgCost: number;
}

interface ForecastDataPoint {
  date: string;
  cost: number;
}

interface CostTrendChartProps {
  data: TimeSeriesDataPoint[];
  forecastData?: ForecastDataPoint[];
}

export function CostTrendChart({ data, forecastData }: CostTrendChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-background-secondary border border-border-primary rounded-lg p-6">
        <h3 className="text-heading-sm mb-6">Cost Trends</h3>
        <div className="flex items-center justify-center h-64">
          <p className="text-body-md text-text-tertiary">No trend data available</p>
        </div>
      </div>
    );
  }

  const combined = [
    ...data.map((item) => ({
      date: item.date,
      actual: item.cost,
      forecast: null as number | null,
      queryCount: item.queryCount,
      avgCost: item.avgCost,
    })),
    ...(forecastData
      ? forecastData.map((item) => ({
          date: item.date,
          actual: null as number | null,
          forecast: item.cost,
          queryCount: 0,
          avgCost: 0,
        }))
      : []),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const chartData = combined.map((item) => ({
    ...item,
    dateFormatted: new Date(item.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
  }));

  const summaryGridClass = forecastData
    ? 'mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'
    : 'mt-6 grid grid-cols-2 md:grid-cols-3 gap-4';

  return (
    <div className="bg-background-secondary border border-border-primary rounded-lg p-6">
      <h3 className="text-heading-sm mb-6">Cost Trends</h3>

      <ResponsiveContainer width="100%" height={300}>
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#5B7CFF" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#5B7CFF" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#2D2D2D" />
          <XAxis
            dataKey="dateFormatted"
            stroke="#6B6B6B"
            style={{ fontSize: '12px' }}
            tickLine={false}
          />
          <YAxis
            stroke="#6B6B6B"
            style={{ fontSize: '12px' }}
            tickLine={false}
            tickFormatter={(value) => `$${value.toFixed(2)}`}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload as {
                  date: string;
                  actual: number | null;
                  forecast: number | null;
                  queryCount: number;
                  avgCost: number;
                };
                return (
                  <div className="bg-background-primary border border-border-primary rounded-lg p-3 shadow-lg">
                    <p className="text-body-sm font-medium text-text-primary mb-1">
                      {new Date(data.date).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                    {data.actual !== null ? (
                      <>
                        <p className="text-body-sm text-text-secondary">
                          Actual: ${data.actual.toFixed(2)}
                        </p>
                        <p className="text-body-sm text-text-secondary">
                          Queries: {data.queryCount}
                        </p>
                        <p className="text-body-sm text-text-secondary">
                          Avg: ${data.avgCost.toFixed(4)}
                        </p>
                      </>
                    ) : null}
                    {data.forecast !== null ? (
                      <p className="text-body-sm text-text-secondary">
                        Forecast: ${data.forecast.toFixed(2)}
                      </p>
                    ) : null}
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="actual"
            stroke="#5B7CFF"
            strokeWidth={2}
            fill="url(#costGradient)"
            connectNulls
          />
          {forecastData && (
            <Area
              type="monotone"
              dataKey="forecast"
              stroke="#F59E0B"
              strokeWidth={2}
              fill="url(#forecastGradient)"
              strokeDasharray="6 4"
              connectNulls
            />
          )}
        </AreaChart>
      </ResponsiveContainer>

      {/* Summary Stats */}
      <div className={summaryGridClass}>
        <div>
          <p className="text-body-xs text-text-tertiary mb-1">Total Cost</p>
          <p className="text-body-lg font-medium text-text-primary">
            ${data.reduce((sum, d) => sum + d.cost, 0).toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-body-xs text-text-tertiary mb-1">Total Queries</p>
          <p className="text-body-lg font-medium text-text-primary">
            {data.reduce((sum, d) => sum + d.queryCount, 0)}
          </p>
        </div>
        <div>
          <p className="text-body-xs text-text-tertiary mb-1">Avg/Day</p>
          <p className="text-body-lg font-medium text-text-primary">
            ${(data.reduce((sum, d) => sum + d.cost, 0) / data.length).toFixed(2)}
          </p>
        </div>
        {forecastData && (
          <div>
            <p className="text-body-xs text-text-tertiary mb-1">Forecast (30d)</p>
            <p className="text-body-lg font-medium text-text-primary">
              $
              {forecastData
                .slice(0, 30)
                .reduce((sum, d) => sum + d.cost, 0)
                .toFixed(2)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
