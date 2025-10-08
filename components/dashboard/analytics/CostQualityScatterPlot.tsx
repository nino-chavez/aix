/**
 * CostQualityScatterPlot component
 * Scatter plot showing cost vs citations per query, with domain diversity as bubble size
 */

'use client';

import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from 'recharts';
import type { ProviderMetrics } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';

interface CostQualityScatterPlotProps {
  data: ProviderMetrics[];
}

const providerColors: Record<LLMProvider, string> = {
  claude: '#3b82f6',
  gemini: '#22c55e',
  gpt4: '#a855f7',
  perplexity: '#f97316',
};

const providerNames: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

export function CostQualityScatterPlot({ data }: CostQualityScatterPlotProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground">
        No data available for scatter plot
      </div>
    );
  }

  // Transform data for scatter chart
  const scatterData = data.map((metric) => ({
    provider: metric.provider,
    name: providerNames[metric.provider],
    x: metric.costPerCitation * 1000, // Convert to per-1000-citations for better scale
    y: metric.citationsPerQuery,
    z: metric.uniqueDomains,
    totalCitations: metric.totalCitations,
    totalCost: metric.totalCost,
    avgLatency: metric.avgLatency,
  }));

  interface TooltipPayload {
    payload: {
      name: string;
      x: number;
      y: number;
      z: number;
      totalCitations: number;
      avgLatency: number;
    };
  }

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: TooltipPayload[] }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border rounded-lg p-3 shadow-lg">
          <p className="font-semibold mb-2">{data.name}</p>
          <div className="space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">Cost/Citation:</span>{' '}
              <span className="font-mono">${(data.x / 1000).toFixed(4)}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Citations/Query:</span>{' '}
              <span className="font-semibold">{data.y.toFixed(2)}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Unique Domains:</span>{' '}
              <span className="font-semibold">{data.z}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Total Citations:</span>{' '}
              <span className="font-semibold">{data.totalCitations}</span>
            </p>
            <p>
              <span className="text-muted-foreground">Avg Latency:</span>{' '}
              <span className="font-mono">{data.avgLatency}ms</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <ResponsiveContainer width="100%" height="100%">
      <ScatterChart margin={{ top: 20, right: 20, bottom: 60, left: 60 }}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
        <XAxis
          type="number"
          dataKey="x"
          name="Cost per Citation"
          unit="¢"
          label={{
            value: 'Cost per Citation (cents per 1000)',
            position: 'bottom',
            offset: 40,
          }}
        />
        <YAxis
          type="number"
          dataKey="y"
          name="Citations per Query"
          label={{
            value: 'Citations per Query',
            angle: -90,
            position: 'left',
            offset: 40,
          }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          verticalAlign="top"
          height={36}
          iconType="circle"
          formatter={(value) => providerNames[value as LLMProvider]}
        />
        {data.map((metric) => (
          <Scatter
            key={metric.provider}
            name={metric.provider}
            data={[scatterData.find(d => d.provider === metric.provider)]}
            fill={providerColors[metric.provider]}
          >
            {scatterData
              .filter(d => d.provider === metric.provider)
              .map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={providerColors[entry.provider]}
                  opacity={0.7}
                />
              ))}
          </Scatter>
        ))}
      </ScatterChart>
    </ResponsiveContainer>
  );
}
