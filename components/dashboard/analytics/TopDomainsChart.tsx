/**
 * TopDomainsChart component
 * Horizontal bar chart showing top domains by citation count
 * Redesigned with dark mode-first styling and entrance animations
 */

'use client';

import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import Link from 'next/link';
import type { DomainChartData } from '@/app/actions/analytics';

interface TopDomainsChartProps {
  data: DomainChartData[];
}

// Color palette for bars (dark mode optimized)
const COLORS = [
  '#5B7CFF', // Primary brand
  '#10B981', // Success
  '#F59E0B', // Warning
  '#EF4444', // Error
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
];

export function TopDomainsChart({ data }: TopDomainsChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No citation data available
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      <ResponsiveContainer width="100%" height={400}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="rgba(255, 255, 255, 0.05)"
          horizontal={true}
          vertical={false}
        />
        <XAxis
          type="number"
          stroke="rgba(255, 255, 255, 0.1)"
          tick={{ fill: '#A3A3A3', fontSize: 12 }}
        />
        <YAxis
          dataKey="domain"
          type="category"
          width={90}
          stroke="rgba(255, 255, 255, 0.1)"
          tick={{ fill: '#A3A3A3', fontSize: 12 }}
        />
        <Tooltip
          cursor={{ fill: 'rgba(91, 124, 255, 0.05)' }}
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload as DomainChartData;
              return (
                <div className="rounded-lg border border-border bg-card p-3 shadow-2xl">
                  <Link
                    href={`/dashboard/analytics/domain/${encodeURIComponent(data.domain)}`}
                    className="text-body-md font-semibold text-foreground hover:text-brand-500 transition-colors"
                  >
                    {data.domain}
                  </Link>
                  <div className="mt-2 space-y-1">
                    <p className="text-body-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {data.citationCount.toLocaleString()}
                      </span>{' '}
                      citations
                    </p>
                    <p className="text-body-sm text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {data.percentage.toFixed(1)}%
                      </span>{' '}
                      share
                    </p>
                    <p className="text-body-sm text-muted-foreground">
                      {data.providers.join(', ')}
                    </p>
                  </div>
                  <p className="text-body-xs text-muted-foreground mt-2 italic">
                    Click to view details
                  </p>
                </div>
              );
            }
            return null;
          }}
        />
        <Bar
          dataKey="citationCount"
          radius={[0, 8, 8, 0]}
          cursor="pointer"
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[index % COLORS.length]}
              opacity={0.9}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
    </motion.div>
  );
}
