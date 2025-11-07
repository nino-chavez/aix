/**
 * Cost Metric Card Component
 * Displays a single cost metric with optional trend indicator
 */

'use client';

import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface CostMetricCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: {
    value: number;
    direction: 'up' | 'down' | 'neutral';
  };
  index?: number;
}

export function CostMetricCard({
  label,
  value,
  subtitle,
  icon: Icon,
  trend,
  index = 0,
}: CostMetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        duration: 0.3,
        delay: index * 0.05,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="bg-background-secondary border border-border-primary rounded-lg p-6 hover:border-border-hover transition-colors duration-200"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-body-sm text-text-secondary mb-1">{label}</p>
          <p className="text-metric-lg text-text-primary font-medium mb-1">
            {value}
          </p>
          {subtitle && (
            <p className="text-body-sm text-text-tertiary">{subtitle}</p>
          )}
        </div>

        {Icon && (
          <div className="flex-shrink-0 ml-4">
            <div className="w-10 h-10 rounded-lg bg-brand-primary/10 flex items-center justify-center">
              <Icon className="w-5 h-5 text-brand-primary" />
            </div>
          </div>
        )}
      </div>

      {trend && (
        <div className="mt-4 pt-4 border-t border-border-primary">
          <div className="flex items-center gap-2">
            <div
              className={`text-body-sm font-medium ${
                trend.direction === 'up'
                  ? 'text-green-500'
                  : trend.direction === 'down'
                    ? 'text-red-500'
                    : 'text-text-tertiary'
              }`}
            >
              {trend.direction === 'up' && '↑'}
              {trend.direction === 'down' && '↓'}
              {trend.direction === 'neutral' && '→'}
            </div>
            <span className="text-body-sm font-medium text-text-primary">
              {trend.value > 0 ? '+' : ''}
              {trend.value.toFixed(1)}%
            </span>
            <span className="text-body-sm text-text-tertiary">vs. previous period</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
