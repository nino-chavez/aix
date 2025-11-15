/**
 * MetricsCard component
 * Displays a single metric with value, label, and optional trend indicator
 * Redesigned with Framer Motion animations and dark mode-first design
 */

'use client';

import { motion } from 'framer-motion';
import { TrendingUpIcon, TrendingDownIcon, MinusIcon, InfoIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MetricsCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  trend?: number;
  trendLabel?: string;
  icon?: React.ReactNode;
  index?: number; // For staggered animations
}

// Helper function to detect zero states
function isZeroState(value: string | number, label: string): boolean {
  if (typeof value === 'number') {
    return value === 0;
  }
  
  const strValue = String(value);
  
  // Check for "N/A" or null-like values
  if (strValue === 'N/A' || strValue === 'null' || strValue === 'undefined' || !strValue) {
    return true;
  }
  
  // Check for "$0.0000" or similar cost values
  if (strValue.startsWith('$0') || strValue === '$0.0000') {
    return true;
  }
  
  // Check for "0/4" pattern (active providers)
  const providerMatch = strValue.match(/^(\d+)\/4$/);
  if (providerMatch && parseInt(providerMatch[1]) === 0) {
    return false; // Don't mute this - it's actionable
  }
  
  // Check for plain "0"
  if (strValue === '0') {
    return true;
  }
  
  return false;
}

// Helper function to detect actionable metrics (like 0/4 providers)
function isActionableMetric(value: string | number, label: string): boolean {
  if (typeof value === 'string') {
    const providerMatch = value.match(/^(\d+)\/4$/);
    if (providerMatch && parseInt(providerMatch[1]) === 0) {
      return true;
    }
  }
  return false;
}

// Helper function to format value for display
function formatValue(value: string | number): string {
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  
  // Replace "N/A" with em dash
  if (value === 'N/A' || value === 'null' || value === 'undefined' || !value) {
    return '—';
  }
  
  return value;
}

export function MetricsCard({
  label,
  value,
  subtitle,
  trend,
  trendLabel,
  icon,
  index = 0,
}: MetricsCardProps) {
  const isZero = isZeroState(value, label);
  const isActionable = isActionableMetric(value, label);
  const displayValue = formatValue(value);
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: 0.3,
        delay: index * 0.05,
        ease: [0.4, 0, 0.2, 1]
      }}
      whileHover={{
        y: -4,
        transition: { duration: 0.2 }
      }}
      className="group relative overflow-hidden rounded-xl border border-border bg-card p-6 transition-all hover:border-brand-500/50 hover:shadow-2xl hover:shadow-brand-500/10"
    >
      {/* Background gradient (appears on hover) */}
      <div className="absolute inset-0 bg-gradient-to-br from-brand-500/5 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

      {/* Content (relative to background) */}
      <div className="relative">
        {/* Icon */}
        {icon && (
          <div className="mb-4 inline-flex rounded-lg bg-brand-500/10 p-3 transition-colors group-hover:bg-brand-500/20">
            <div className="text-brand-500">{icon}</div>
          </div>
        )}

        {/* Label */}
        <p className="text-body-sm font-medium text-muted-foreground">
          {label}
        </p>

        {/* Metric Value */}
        <div className="mt-2 flex items-baseline gap-2">
          <p className={cn(
            'font-display tracking-tight tabular-nums',
            isZero && !isActionable ? 'text-3xl text-zinc-500' : 'text-3xl',
            isActionable && 'text-amber-400'
          )}>
            {displayValue}
            {isZero && !isActionable && label === 'Top Domain' && (
              <span className="ml-2 inline-flex items-center">
                <InfoIcon className="h-4 w-4 text-zinc-500" />
              </span>
            )}
          </p>

          {/* Trend Indicator */}
          {trend !== undefined && (
            <div
              className={cn(
                'flex items-center gap-1 rounded-md px-2 py-1 text-body-sm font-semibold transition-colors',
                trend > 0 && 'bg-semantic-success/10 text-semantic-success',
                trend < 0 && 'bg-semantic-error/10 text-semantic-error',
                trend === 0 && 'bg-muted text-muted-foreground'
              )}
            >
              {trend > 0 ? (
                <TrendingUpIcon className="h-3 w-3" />
              ) : trend < 0 ? (
                <TrendingDownIcon className="h-3 w-3" />
              ) : (
                <MinusIcon className="h-3 w-3" />
              )}
              <span>
                {trend > 0 && '+'}
                {trend.toFixed(1)}%
              </span>
            </div>
          )}
        </div>

        {/* Subtitle */}
        {subtitle && (
          <p className="mt-1 text-body-sm text-muted-foreground">
            {subtitle}
          </p>
        )}

        {/* Trend Label */}
        {trendLabel && trend !== undefined && (
          <p className="mt-2 text-body-xs text-muted-foreground">
            {trendLabel}
          </p>
        )}
      </div>
    </motion.div>
  );
}
