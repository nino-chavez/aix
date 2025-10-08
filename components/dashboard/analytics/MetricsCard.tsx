/**
 * MetricsCard component
 * Displays a single metric with value, label, and optional trend indicator
 */

import { ArrowUpIcon, ArrowDownIcon } from 'lucide-react';

interface MetricsCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  trend?: number; // Percentage change (positive = up, negative = down)
  trendLabel?: string;
  icon?: React.ReactNode;
}

export function MetricsCard({
  label,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
}: MetricsCardProps) {
  const isPositiveTrend = trend !== undefined && trend > 0;
  const isNegativeTrend = trend !== undefined && trend < 0;

  return (
    <div className="rounded-lg border bg-card p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon && <div className="text-muted-foreground">{icon}</div>}
      </div>

      <div className="mt-3">
        <p className="text-3xl font-bold">{value}</p>
        {subtitle && (
          <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {trend !== undefined && (
        <div className="mt-3 flex items-center gap-1">
          {isPositiveTrend && (
            <ArrowUpIcon className="h-4 w-4 text-green-600" />
          )}
          {isNegativeTrend && (
            <ArrowDownIcon className="h-4 w-4 text-red-600" />
          )}
          <span
            className={`text-sm font-medium ${
              isPositiveTrend
                ? 'text-green-600'
                : isNegativeTrend
                  ? 'text-red-600'
                  : 'text-muted-foreground'
            }`}
          >
            {trend > 0 ? '+' : ''}
            {trend.toFixed(1)}%
          </span>
          {trendLabel && (
            <span className="text-sm text-muted-foreground">{trendLabel}</span>
          )}
        </div>
      )}
    </div>
  );
}
