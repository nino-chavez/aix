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

interface CostTrendChartProps {
  data: TimeSeriesDataPoint[];
}

export function CostTrendChart({ data }: CostTrendChartProps) {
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

  // Format dates for display
  const chartData = data.map((item) => ({
    ...item,
    dateFormatted: new Date(item.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
  }));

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
                const data = payload[0].payload;
                return (
                  <div className="bg-background-primary border border-border-primary rounded-lg p-3 shadow-lg">
                    <p className="text-body-sm font-medium text-text-primary mb-1">
                      {new Date(data.date).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      Total: ${data.cost.toFixed(2)}
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      Queries: {data.queryCount}
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      Avg: ${data.avgCost.toFixed(4)}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="cost"
            stroke="#5B7CFF"
            strokeWidth={2}
            fill="url(#costGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>

      {/* Summary Stats */}
      <div className="mt-6 grid grid-cols-3 gap-4">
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
      </div>
    </div>
  );
}
