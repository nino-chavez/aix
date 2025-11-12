/**
 * Library Usage Trends Chart
 * Line chart showing usage trends over time
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { LibraryDailyMetrics } from '@/lib/services/library-analytics-service';

interface LibraryUsageTrendsChartProps {
  data: any[]; // LibraryDailyMetrics[] but formatted for charts
  loading?: boolean;
}

export function LibraryUsageTrendsChart({ data, loading }: LibraryUsageTrendsChartProps) {
  if (loading) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <div className="h-5 bg-white/10 rounded w-40 mb-2" />
          <div className="h-4 bg-white/10 rounded w-64" />
        </CardHeader>
        <CardContent>
          <div className="h-80 bg-white/5 rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className="bg-white/[0.03] border-white/10">
        <CardHeader>
          <CardTitle className="text-white">Usage Trends</CardTitle>
          <CardDescription>Execution trends over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex items-center justify-center text-white/40">
            No data available for the selected period
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Usage Trends</CardTitle>
        <CardDescription>Execution trends over time</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart
            data={data}
            margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.1)" />
            <XAxis
              dataKey="date"
              stroke="rgba(255, 255, 255, 0.4)"
              tick={{ fill: 'rgba(255, 255, 255, 0.6)', fontSize: 12 }}
            />
            <YAxis
              stroke="rgba(255, 255, 255, 0.4)"
              tick={{ fill: 'rgba(255, 255, 255, 0.6)', fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(0, 0, 0, 0.9)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                borderRadius: '8px',
                color: '#fff',
              }}
              labelStyle={{ color: 'rgba(255, 255, 255, 0.6)' }}
            />
            <Legend
              wrapperStyle={{ color: 'rgba(255, 255, 255, 0.6)' }}
            />
            <Line
              type="monotone"
              dataKey="executions"
              stroke="#5B7CFF"
              strokeWidth={2}
              dot={{ r: 4, fill: '#5B7CFF' }}
              activeDot={{ r: 6 }}
              name="Executions"
            />
            <Line
              type="monotone"
              dataKey="views"
              stroke="#10B981"
              strokeWidth={2}
              dot={{ r: 4, fill: '#10B981' }}
              activeDot={{ r: 6 }}
              name="Views"
            />
            <Line
              type="monotone"
              dataKey="exports"
              stroke="#F59E0B"
              strokeWidth={2}
              dot={{ r: 4, fill: '#F59E0B' }}
              activeDot={{ r: 6 }}
              name="Exports"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
