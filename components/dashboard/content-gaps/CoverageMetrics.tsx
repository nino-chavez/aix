/**
 * CoverageMetrics Component
 * Feature 4: Week 6-7 Implementation
 *
 * Displays coverage breakdown metrics:
 * - Total queries analyzed
 * - Covered queries (good coverage)
 * - Partial coverage queries
 * - Missing coverage queries
 * - Competitor-only queries
 *
 * Design System: shadcn/ui + Tailwind, dark mode-first
 */

'use client';

import { motion } from 'framer-motion';
import {
  CheckCircle2Icon,
  AlertCircleIcon,
  XCircleIcon,
  TrendingDownIcon,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { ContentGapAnalysisResult } from '@/types/content-gap';

export interface CoverageMetricsProps {
  summary: ContentGapAnalysisResult['summary'];
  className?: string;
}

/**
 * Coverage category component
 */
interface CoverageCategory {
  label: string;
  count: number;
  percentage: number;
  icon: React.ReactNode;
  colorClass: string;
  bgClass: string;
}

/**
 * Coverage metrics visualization
 */
export function CoverageMetrics({ summary, className }: CoverageMetricsProps) {
  const {
    totalQueries,
    coveredQueries,
    partialQueries,
    missingQueries,
    competitorOnlyQueries,
  } = summary;

  // Calculate percentages
  const coveredPct = Math.round((coveredQueries / totalQueries) * 100);
  const partialPct = Math.round((partialQueries / totalQueries) * 100);
  const missingPct = Math.round((missingQueries / totalQueries) * 100);
  const competitorOnlyPct = Math.round((competitorOnlyQueries / totalQueries) * 100);

  const categories: CoverageCategory[] = [
    {
      label: 'Covered',
      count: coveredQueries,
      percentage: coveredPct,
      icon: <CheckCircle2Icon className="h-5 w-5" />,
      colorClass: 'text-semantic-success',
      bgClass: 'bg-semantic-success/10',
    },
    {
      label: 'Partial Coverage',
      count: partialQueries,
      percentage: partialPct,
      icon: <AlertCircleIcon className="h-5 w-5" />,
      colorClass: 'text-brand-400',
      bgClass: 'bg-brand-500/10',
    },
    {
      label: 'Missing',
      count: missingQueries,
      percentage: missingPct,
      icon: <XCircleIcon className="h-5 w-5" />,
      colorClass: 'text-semantic-warning',
      bgClass: 'bg-semantic-warning/10',
    },
    {
      label: 'Competitor Only',
      count: competitorOnlyQueries,
      percentage: competitorOnlyPct,
      icon: <TrendingDownIcon className="h-5 w-5" />,
      colorClass: 'text-semantic-error',
      bgClass: 'bg-semantic-error/10',
    },
  ];

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-heading-lg">Coverage Breakdown</CardTitle>
        <CardDescription>
          Query coverage status across {totalQueries} analyzed queries
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Overall Progress Bar */}
        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-body-sm text-muted-foreground">Overall Coverage Health</span>
            <span className="text-body-sm font-medium text-foreground">{coveredPct}%</span>
          </div>
          <Progress
            value={coveredPct}
            className="h-3"
            indicatorClassName={
              coveredPct >= 60
                ? 'bg-semantic-success'
                : coveredPct >= 30
                  ? 'bg-brand-500'
                  : 'bg-semantic-warning'
            }
          />
        </div>

        {/* Coverage Categories Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category, index) => (
            <motion.div
              key={category.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
              className={`rounded-lg border border-border p-4 transition-all hover:border-brand-500/30 ${category.bgClass}`}
            >
              {/* Icon */}
              <div className={`mb-3 ${category.colorClass}`}>{category.icon}</div>

              {/* Label */}
              <p className="mb-1 text-body-xs text-muted-foreground">{category.label}</p>

              {/* Count */}
              <div className="flex items-baseline gap-2">
                <p className={`text-heading-sm font-bold ${category.colorClass}`}>
                  {category.count}
                </p>
                <p className="text-body-xs text-muted-foreground">({category.percentage}%)</p>
              </div>

              {/* Mini Progress */}
              <Progress
                value={category.percentage}
                className="mt-3 h-1.5"
                indicatorClassName={category.colorClass.replace('text-', 'bg-')}
              />
            </motion.div>
          ))}
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-3 gap-4 rounded-lg border border-border bg-bg-secondary/30 p-4">
          <div className="text-center">
            <p className="text-body-xs text-muted-foreground">Total Queries</p>
            <p className="mt-1 text-heading-sm font-bold text-foreground">{totalQueries}</p>
          </div>
          <div className="text-center">
            <p className="text-body-xs text-muted-foreground">Total Gaps</p>
            <p className="mt-1 text-heading-sm font-bold text-semantic-warning">
              {partialQueries + missingQueries + competitorOnlyQueries}
            </p>
          </div>
          <div className="text-center">
            <p className="text-body-xs text-muted-foreground">Coverage Rate</p>
            <p className="mt-1 text-heading-sm font-bold text-brand-400">{coveredPct}%</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
