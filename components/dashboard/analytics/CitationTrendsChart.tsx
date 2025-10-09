/**
 * CitationTrendsChart component
 * Line chart showing citation trends over time for each provider
 * Redesigned with dark mode-first styling and entrance animations
 */

'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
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
import { cn } from '@/lib/utils';

interface CitationTrendsChartProps {
  data: CitationTrendData[];
}

// Provider colors (dark mode optimized)
const PROVIDER_COLORS: Record<LLMProvider, string> = {
  claude: '#5B7CFF',
  gemini: '#10B981',
  gpt4: '#F59E0B',
  perplexity: '#8B5CF6',
};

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
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="space-y-4"
    >
      {/* Provider Toggle Buttons */}
      <div className="flex gap-2 flex-wrap">
        {LLM_PROVIDERS.map((provider) => (
          <button
            key={provider}
            onClick={() => toggleProvider(provider)}
            className={cn(
              'px-3 py-1.5 rounded-md text-body-sm font-medium transition-all',
              visibleProviders[provider]
                ? 'bg-brand-500/20 text-brand-500 border border-brand-500/50 hover:bg-brand-500/30'
                : 'bg-secondary text-muted-foreground border border-border hover:bg-secondary/80'
            )}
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
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="rgba(255, 255, 255, 0.05)"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => {
              const date = new Date(value);
              return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              });
            }}
            stroke="rgba(255, 255, 255, 0.1)"
            tick={{ fill: '#A3A3A3', fontSize: 12 }}
          />
          <YAxis
            stroke="rgba(255, 255, 255, 0.1)"
            tick={{ fill: '#A3A3A3', fontSize: 12 }}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length && label) {
                return (
                  <div className="rounded-lg border border-border bg-card p-3 shadow-2xl">
                    <p className="text-body-md font-semibold text-foreground mb-2">
                      {new Date(String(label)).toLocaleDateString('en-US', {
                        month: 'long',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                    <div className="space-y-1">
                      {payload.map((entry, index) => (
                        <p
                          key={index}
                          className="text-body-sm"
                          style={{ color: entry.color }}
                        >
                          <span className="font-medium">{entry.name}</span>:{' '}
                          {entry.value} citations
                        </p>
                      ))}
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Legend
            wrapperStyle={{
              paddingTop: '20px',
              fontSize: '12px',
            }}
            iconType="line"
          />
          {visibleProviders.claude && (
            <Line
              type="monotone"
              dataKey="claude"
              stroke={PROVIDER_COLORS.claude}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: PROVIDER_COLORS.claude }}
              activeDot={{ r: 5, strokeWidth: 0 }}
              name="Claude"
            />
          )}
          {visibleProviders.gemini && (
            <Line
              type="monotone"
              dataKey="gemini"
              stroke={PROVIDER_COLORS.gemini}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: PROVIDER_COLORS.gemini }}
              activeDot={{ r: 5, strokeWidth: 0 }}
              name="Gemini"
            />
          )}
          {visibleProviders.gpt4 && (
            <Line
              type="monotone"
              dataKey="gpt4"
              stroke={PROVIDER_COLORS.gpt4}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: PROVIDER_COLORS.gpt4 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
              name="GPT-4"
            />
          )}
          {visibleProviders.perplexity && (
            <Line
              type="monotone"
              dataKey="perplexity"
              stroke={PROVIDER_COLORS.perplexity}
              strokeWidth={2}
              dot={{ r: 3, strokeWidth: 2, fill: PROVIDER_COLORS.perplexity }}
              activeDot={{ r: 5, strokeWidth: 0 }}
              name="Perplexity"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
