/**
 * Cost Breakdown Chart Component
 * Displays cost distribution across LLM providers
 */

'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import type { LLMProvider } from '@/lib/api/llm-client-base';

interface ProviderBreakdown {
  provider: LLMProvider;
  queryCount: number;
  totalCost: number;
  avgCost: number;
  totalTokens: number;
  percentage: number;
}

interface CostBreakdownChartProps {
  data: ProviderBreakdown[];
}

const PROVIDER_COLORS: Record<LLMProvider, string> = {
  claude: '#5B7CFF',
  gemini: '#4285F4',
  gpt4: '#10A37F',
  perplexity: '#8B5CF6',
};

const PROVIDER_NAMES: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

export function CostBreakdownChart({ data }: CostBreakdownChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-background-secondary border border-border-primary rounded-lg p-6">
        <h3 className="text-heading-sm mb-6">Cost Breakdown by Provider</h3>
        <div className="flex items-center justify-center h-64">
          <p className="text-body-md text-text-tertiary">No cost data available</p>
        </div>
      </div>
    );
  }

  const chartData = data.map((item) => ({
    name: PROVIDER_NAMES[item.provider],
    value: item.totalCost,
    percentage: item.percentage,
    count: item.queryCount,
  }));

  return (
    <div className="bg-background-secondary border border-border-primary rounded-lg p-6">
      <h3 className="text-heading-sm mb-6">Cost Breakdown by Provider</h3>

      <ResponsiveContainer width="100%" height={300}>
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={(entry: any) => `${entry.percentage.toFixed(1)}%`}
            outerRadius={100}
            fill="#8884d8"
            dataKey="value"
          >
            {chartData.map((_, index) => {
              const provider = data[index].provider;
              return (
                <Cell key={`cell-${index}`} fill={PROVIDER_COLORS[provider]} />
              );
            })}
          </Pie>
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const data = payload[0].payload;
                return (
                  <div className="bg-background-primary border border-border-primary rounded-lg p-3 shadow-lg">
                    <p className="text-body-sm font-medium text-text-primary mb-1">
                      {data.name}
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      Cost: ${data.value.toFixed(2)}
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      Queries: {data.count}
                    </p>
                    <p className="text-body-sm text-text-secondary">
                      Share: {data.percentage.toFixed(1)}%
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value) => (
              <span className="text-body-sm text-text-primary">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Summary Table */}
      <div className="mt-6 space-y-2">
        {data.map((item) => (
          <div
            key={item.provider}
            className="flex items-center justify-between py-2 border-b border-border-primary last:border-0"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: PROVIDER_COLORS[item.provider] }}
              />
              <span className="text-body-sm text-text-primary">
                {PROVIDER_NAMES[item.provider]}
              </span>
            </div>
            <div className="text-right">
              <p className="text-body-sm font-medium text-text-primary">
                ${item.totalCost.toFixed(2)}
              </p>
              <p className="text-body-xs text-text-tertiary">
                {item.queryCount} queries
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
