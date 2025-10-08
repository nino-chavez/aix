/**
 * CitationTrendsChart component
 * Line chart showing citation trends over time for each provider
 */

'use client';

import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import type { CitationTrendData } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { LLM_PROVIDERS } from '@/lib/constants';

interface CitationTrendsChartProps {
  data: CitationTrendData[];
}

export function CitationTrendsChart({ data }: CitationTrendsChartProps) {
  const [visibleProviders, setVisibleProviders] = useState<
    Record<LLMProvider, boolean>
  >({
    claude: true,
    gemini: true,
    gpt4: true,
    perplexity: true,
  });

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No trend data available
      </div>
    );
  }

  const toggleProvider = (provider: LLMProvider) => {
    setVisibleProviders((prev) => ({
      ...prev,
      [provider]: !prev[provider],
    }));
  };

  return (
    <div className="space-y-4">
      {/* Provider Toggle Buttons */}
      <div className="flex gap-2 flex-wrap">
        {LLM_PROVIDERS.map((provider) => (
          <button
            key={provider}
            onClick={() => toggleProvider(provider)}
            className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
              visibleProviders[provider]
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            {provider.charAt(0).toUpperCase() + provider.slice(1)}
          </button>
        ))}
      </div>

      {/* Line Chart */}
      <ResponsiveContainer width="100%" height={350}>
        <LineChart
          data={data}
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => {
              const date = new Date(value);
              return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              });
            }}
            className="text-sm"
          />
          <YAxis className="text-sm" />
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length && label) {
                return (
                  <div className="rounded-lg border bg-background p-3 shadow-lg">
                    <p className="font-semibold mb-2">
                      {new Date(String(label)).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                    {payload.map((entry, index) => (
                      <p
                        key={index}
                        className="text-sm"
                        style={{ color: entry.color }}
                      >
                        {entry.name}: {entry.value} citations
                      </p>
                    ))}
                  </div>
                );
              }
              return null;
            }}
          />
          <Legend />
          {visibleProviders.claude && (
            <Line
              type="monotone"
              dataKey="claude"
              stroke="hsl(var(--chart-1))"
              strokeWidth={2}
              dot={false}
              name="Claude"
            />
          )}
          {visibleProviders.gemini && (
            <Line
              type="monotone"
              dataKey="gemini"
              stroke="hsl(var(--chart-2))"
              strokeWidth={2}
              dot={false}
              name="Gemini"
            />
          )}
          {visibleProviders.gpt4 && (
            <Line
              type="monotone"
              dataKey="gpt4"
              stroke="hsl(var(--chart-3))"
              strokeWidth={2}
              dot={false}
              name="GPT-4"
            />
          )}
          {visibleProviders.perplexity && (
            <Line
              type="monotone"
              dataKey="perplexity"
              stroke="hsl(var(--chart-4))"
              strokeWidth={2}
              dot={false}
              name="Perplexity"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
