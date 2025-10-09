/**
 * ProviderComparisonChart component
 * Radar chart comparing provider metrics across multiple dimensions
 * Redesigned with dark mode-first styling and entrance animations
 */

'use client';

import { motion } from 'framer-motion';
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

// Provider colors (dark mode optimized)
const PROVIDER_COLORS = {
  claude: '#5B7CFF',    // Primary brand
  gemini: '#10B981',    // Success green
  gpt4: '#F59E0B',      // Warning orange
  perplexity: '#8B5CF6', // Purple
};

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
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <ResponsiveContainer width="100%" height={400}>
      <RadarChart data={radarData}>
        <PolarGrid
          stroke="rgba(255, 255, 255, 0.05)"
          strokeDasharray="3 3"
        />
        <PolarAngleAxis
          dataKey="metric"
          tick={{ fill: '#A3A3A3', fontSize: 12 }}
          stroke="rgba(255, 255, 255, 0.1)"
        />
        <PolarRadiusAxis
          angle={90}
          domain={[0, 100]}
          tick={{ fill: '#A3A3A3', fontSize: 10 }}
          stroke="rgba(255, 255, 255, 0.1)"
        />
        <Radar
          name="Claude"
          dataKey="claude"
          stroke={PROVIDER_COLORS.claude}
          fill={PROVIDER_COLORS.claude}
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Radar
          name="Gemini"
          dataKey="gemini"
          stroke={PROVIDER_COLORS.gemini}
          fill={PROVIDER_COLORS.gemini}
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Radar
          name="GPT-4"
          dataKey="gpt4"
          stroke={PROVIDER_COLORS.gpt4}
          fill={PROVIDER_COLORS.gpt4}
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Radar
          name="Perplexity"
          dataKey="perplexity"
          stroke={PROVIDER_COLORS.perplexity}
          fill={PROVIDER_COLORS.perplexity}
          fillOpacity={0.2}
          strokeWidth={2}
        />
        <Legend
          wrapperStyle={{
            paddingTop: '20px',
            fontSize: '12px',
          }}
          iconType="circle"
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#1A1A1A',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '8px',
            padding: '12px',
          }}
          labelStyle={{
            color: '#FFFFFF',
            fontWeight: 600,
            marginBottom: '8px',
          }}
          itemStyle={{
            color: '#A3A3A3',
            fontSize: '12px',
          }}
        />
      </RadarChart>
    </ResponsiveContainer>
    </motion.div>
  );
}
