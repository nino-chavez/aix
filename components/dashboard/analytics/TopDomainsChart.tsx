/**
 * TopDomainsChart component
 * Horizontal bar chart showing top domains by citation count
 */

'use client';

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

// Color palette for bars
const COLORS = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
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
    <ResponsiveContainer width="100%" height={400}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
      >
        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
        <XAxis type="number" />
        <YAxis
          dataKey="domain"
          type="category"
          width={90}
          className="text-sm"
        />
        <Tooltip
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload as DomainChartData;
              return (
                <div className="rounded-lg border bg-background p-3 shadow-lg">
                  <Link
                    href={`/dashboard/analytics/domain/${encodeURIComponent(data.domain)}`}
                    className="font-semibold hover:underline"
                  >
                    {data.domain}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    Citations: {data.citationCount.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Percentage: {data.percentage.toFixed(1)}%
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Providers: {data.providers.join(', ')}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 italic">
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
          radius={[0, 4, 4, 0]}
          cursor="pointer"
        >
          {data.map((_, index) => (
            <Cell
              key={`cell-${index}`}
              fill={COLORS[index % COLORS.length]}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
