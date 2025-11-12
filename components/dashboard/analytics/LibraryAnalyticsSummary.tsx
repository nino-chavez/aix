/**
 * Library Analytics Summary
 * Summary metrics cards for library usage and performance
 */

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, Activity, DollarSign, Users, CheckCircle } from 'lucide-react';
import type { LibrarySummaryStats } from '@/lib/services/library-analytics-service';
import { cn } from '@/lib/utils';

interface LibraryAnalyticsSummaryProps {
  stats: LibrarySummaryStats;
  loading?: boolean;
}

export function LibraryAnalyticsSummary({ stats, loading }: LibraryAnalyticsSummaryProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader className="pb-3">
              <div className="h-4 bg-white/10 rounded w-24" />
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-white/10 rounded w-32 mb-2" />
              <div className="h-3 bg-white/10 rounded w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const metrics = [
    {
      title: 'Total Executions',
      value: stats.totalExecutions.toLocaleString(),
      icon: Activity,
      trend: stats.trendData.executionTrend,
      trendLabel: 'vs previous period',
      iconColor: 'text-brand-500',
      iconBg: 'bg-brand-500/10',
    },
    {
      title: 'Success Rate',
      value: `${stats.avgSuccessRate.toFixed(1)}%`,
      icon: CheckCircle,
      trend: null,
      trendLabel: 'average success rate',
      iconColor: 'text-green-500',
      iconBg: 'bg-green-500/10',
    },
    {
      title: 'Total Cost',
      value: `$${stats.totalCost.toFixed(2)}`,
      icon: DollarSign,
      trend: stats.trendData.costTrend,
      trendLabel: 'vs previous period',
      iconColor: 'text-yellow-500',
      iconBg: 'bg-yellow-500/10',
    },
    {
      title: 'Active Users',
      value: stats.uniqueUsers.toLocaleString(),
      icon: Users,
      trend: stats.trendData.userGrowth,
      trendLabel: 'vs previous period',
      iconColor: 'text-purple-500',
      iconBg: 'bg-purple-500/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {metrics.map((metric) => (
        <Card key={metric.title} className="bg-white/[0.03] border-white/10 hover:border-white/20 transition-colors">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium text-white/60">
                {metric.title}
              </CardTitle>
              <div className={cn('p-2 rounded-lg', metric.iconBg)}>
                <metric.icon className={cn('h-4 w-4', metric.iconColor)} />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white mb-1">
              {metric.value}
            </div>
            {metric.trend !== null && (
              <div className="flex items-center gap-1 text-sm">
                {metric.trend > 0 ? (
                  <TrendingUp className="h-3 w-3 text-green-500" />
                ) : metric.trend < 0 ? (
                  <TrendingDown className="h-3 w-3 text-red-500" />
                ) : null}
                <span className={cn(
                  metric.trend > 0 ? 'text-green-500' : metric.trend < 0 ? 'text-red-500' : 'text-white/40'
                )}>
                  {metric.trend > 0 ? '+' : ''}{metric.trend.toFixed(1)}%
                </span>
                <span className="text-white/40 ml-1">{metric.trendLabel}</span>
              </div>
            )}
            {metric.trend === null && (
              <div className="text-xs text-white/40">
                {metric.trendLabel}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
