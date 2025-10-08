/**
 * ProviderComparisonChart component
 * Radar chart comparing provider metrics across multiple dimensions
 */

'use client';

import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { ProviderMetrics } from '@/app/actions/analytics';

interface ProviderComparisonChartProps {
  data: ProviderMetrics[];
}

export function ProviderComparisonChart({
  data,
}: ProviderComparisonChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No provider data available
      </div>
    );
  }

  // Transform data for radar chart
  // Normalize metrics to 0-100 scale for better visualization
  const maxCitations = Math.max(...data.map((d) => d.citationsPerQuery));
  const maxDomains = Math.max(...data.map((d) => d.uniqueDomains));
  const maxLatency = Math.max(...data.map((d) => d.avgLatency));

  const radarData = [
    {
      metric: 'Citations/Query',
      claude:
        (data.find((d) => d.provider === 'claude')?.citationsPerQuery || 0) /
        maxCitations *
        100,
      gemini:
        (data.find((d) => d.provider === 'gemini')?.citationsPerQuery || 0) /
        maxCitations *
        100,
      gpt4:
        (data.find((d) => d.provider === 'gpt4')?.citationsPerQuery || 0) /
        maxCitations *
        100,
      perplexity:
        (data.find((d) => d.provider === 'perplexity')?.citationsPerQuery ||
          0) /
        maxCitations *
        100,
    },
    {
      metric: 'Unique Domains',
      claude:
        (data.find((d) => d.provider === 'claude')?.uniqueDomains || 0) /
        maxDomains *
        100,
      gemini:
        (data.find((d) => d.provider === 'gemini')?.uniqueDomains || 0) /
        maxDomains *
        100,
      gpt4:
        (data.find((d) => d.provider === 'gpt4')?.uniqueDomains || 0) /
        maxDomains *
        100,
      perplexity:
        (data.find((d) => d.provider === 'perplexity')?.uniqueDomains || 0) /
        maxDomains *
        100,
    },
    {
      metric: 'Speed',
      // Invert latency so lower is better (higher on radar)
      claude:
        100 -
        ((data.find((d) => d.provider === 'claude')?.avgLatency || 0) /
          maxLatency) *
          100,
      gemini:
        100 -
        ((data.find((d) => d.provider === 'gemini')?.avgLatency || 0) /
          maxLatency) *
          100,
      gpt4:
        100 -
        ((data.find((d) => d.provider === 'gpt4')?.avgLatency || 0) /
          maxLatency) *
          100,
      perplexity:
        100 -
        ((data.find((d) => d.provider === 'perplexity')?.avgLatency || 0) /
          maxLatency) *
          100,
    },
  ];

  return (
    <ResponsiveContainer width="100%" height={400}>
      <RadarChart data={radarData}>
        <PolarGrid className="stroke-muted" />
        <PolarAngleAxis dataKey="metric" className="text-sm" />
        <PolarRadiusAxis angle={90} domain={[0, 100]} />
        <Radar
          name="Claude"
          dataKey="claude"
          stroke="hsl(var(--chart-1))"
          fill="hsl(var(--chart-1))"
          fillOpacity={0.6}
        />
        <Radar
          name="Gemini"
          dataKey="gemini"
          stroke="hsl(var(--chart-2))"
          fill="hsl(var(--chart-2))"
          fillOpacity={0.6}
        />
        <Radar
          name="GPT-4"
          dataKey="gpt4"
          stroke="hsl(var(--chart-3))"
          fill="hsl(var(--chart-3))"
          fillOpacity={0.6}
        />
        <Radar
          name="Perplexity"
          dataKey="perplexity"
          stroke="hsl(var(--chart-4))"
          fill="hsl(var(--chart-4))"
          fillOpacity={0.6}
        />
        <Legend />
        <Tooltip />
      </RadarChart>
    </ResponsiveContainer>
  );
}
