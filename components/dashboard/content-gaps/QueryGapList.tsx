/**
 * QueryGapList Component
 * Feature 4: Week 6-7 Implementation
 *
 * Displays a list of query gaps with:
 * - Query text
 * - Coverage status (missing/partial/competitor_only)
 * - Priority (critical/high/medium/low)
 * - Organization vs competitor mentions
 * - Recommended action
 *
 * Design System: shadcn/ui + Tailwind, dark mode-first
 */

'use client';

import { motion } from 'framer-motion';
import {
  AlertTriangleIcon,
  AlertCircleIcon,
  InfoIcon,
  MinusCircleIcon,
  TrendingUpIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { QueryGap, GapPriority, CoverageStatus } from '@/types/content-gap';

export interface QueryGapListProps {
  gaps: QueryGap[];
  className?: string;
}

/**
 * Get priority styling and icon
 */
function getPriorityConfig(priority: GapPriority): {
  label: string;
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
  icon: React.ReactNode;
  colorClass: string;
} {
  switch (priority) {
    case 'critical':
      return {
        label: 'Critical',
        variant: 'destructive',
        icon: <AlertTriangleIcon className="h-3 w-3" />,
        colorClass: 'text-semantic-error',
      };
    case 'high':
      return {
        label: 'High',
        variant: 'default',
        icon: <AlertCircleIcon className="h-3 w-3" />,
        colorClass: 'text-semantic-warning',
      };
    case 'medium':
      return {
        label: 'Medium',
        variant: 'secondary',
        icon: <InfoIcon className="h-3 w-3" />,
        colorClass: 'text-brand-400',
      };
    case 'low':
      return {
        label: 'Low',
        variant: 'outline',
        icon: <MinusCircleIcon className="h-3 w-3" />,
        colorClass: 'text-muted-foreground',
      };
  }
}

/**
 * Get coverage status styling and label
 */
function getCoverageStatusConfig(status: CoverageStatus): {
  label: string;
  bgClass: string;
  textClass: string;
} {
  switch (status) {
    case 'competitor_only':
      return {
        label: 'Competitor Only',
        bgClass: 'bg-semantic-error/10',
        textClass: 'text-semantic-error',
      };
    case 'missing':
      return {
        label: 'Missing',
        bgClass: 'bg-semantic-warning/10',
        textClass: 'text-semantic-warning',
      };
    case 'partial':
      return {
        label: 'Partial',
        bgClass: 'bg-brand-500/10',
        textClass: 'text-brand-400',
      };
    case 'covered':
      return {
        label: 'Covered',
        bgClass: 'bg-semantic-success/10',
        textClass: 'text-semantic-success',
      };
  }
}

/**
 * Single query gap item component
 */
interface QueryGapItemProps {
  gap: QueryGap;
  index: number;
}

function QueryGapItem({ gap, index }: QueryGapItemProps) {
  const priorityConfig = getPriorityConfig(gap.priority);
  const statusConfig = getCoverageStatusConfig(gap.coverage.status);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="group rounded-lg border border-border bg-bg-primary p-4 transition-all hover:border-brand-500/30 hover:bg-bg-secondary/50"
    >
      {/* Header: Query + Priority */}
      <div className="mb-3 flex items-start justify-between gap-4">
        <div className="flex-1">
          <p className="text-body-base font-medium text-foreground group-hover:text-brand-400">
            {gap.query}
          </p>
          <p className="mt-1 text-body-xs text-muted-foreground">
            {gap.taxonomy.funnel} • {gap.taxonomy.intent.replace('_', ' ')}
          </p>
        </div>
        <Badge variant={priorityConfig.variant} className="flex items-center gap-1">
          {priorityConfig.icon}
          {priorityConfig.label}
        </Badge>
      </div>

      {/* Coverage Metrics */}
      <div className="mb-3 flex items-center gap-4">
        {/* Coverage Status */}
        <div
          className={cn(
            'rounded-md px-3 py-1.5 text-body-xs font-medium',
            statusConfig.bgClass,
            statusConfig.textClass
          )}
        >
          {statusConfig.label}
        </div>

        {/* Coverage Score */}
        <div className="flex items-center gap-2">
          <span className="text-body-xs text-muted-foreground">Coverage:</span>
          <span className="text-body-sm font-semibold text-foreground">
            {gap.coverage.coverageScore}%
          </span>
        </div>

        {/* Mentions */}
        <div className="flex items-center gap-2 text-body-xs text-muted-foreground">
          <span>
            Org: <span className="font-medium text-foreground">{gap.coverage.organizationMentions}</span>
          </span>
          <span>•</span>
          <span>
            Comp: <span className="font-medium text-foreground">{gap.coverage.competitorMentions}</span>
          </span>
        </div>
      </div>

      {/* Competitors */}
      {gap.competitors.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-body-xs text-muted-foreground">Top competitors:</span>
          {gap.competitors.slice(0, 3).map((competitor, idx) => (
            <div
              key={idx}
              className="rounded-md bg-bg-secondary px-2 py-1 text-body-xs text-foreground"
            >
              {competitor.domain}{' '}
              <span className="text-muted-foreground">({competitor.mentions})</span>
            </div>
          ))}
          {gap.competitors.length > 3 && (
            <span className="text-body-xs text-muted-foreground">
              +{gap.competitors.length - 3} more
            </span>
          )}
        </div>
      )}

      {/* Recommended Action */}
      <div className="flex items-start gap-2 rounded-md bg-brand-500/5 p-3">
        <TrendingUpIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-400" />
        <p className="text-body-sm text-foreground">{gap.recommendedAction}</p>
      </div>
    </motion.div>
  );
}

/**
 * Query gap list with sorting and filtering
 */
export function QueryGapList({ gaps, className }: QueryGapListProps) {
  if (gaps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-bg-secondary/30 py-12">
        <TrendingUpIcon className="mb-4 h-12 w-12 text-muted-foreground" />
        <p className="text-body-base font-medium text-foreground">No Content Gaps Found</p>
        <p className="mt-1 text-body-sm text-muted-foreground">
          Your coverage is strong across all analyzed queries
        </p>
      </div>
    );
  }

  // Sort by priority (critical > high > medium > low)
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sortedGaps = [...gaps].sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  return (
    <div className={cn('space-y-4', className)}>
      {sortedGaps.map((gap, index) => (
        <QueryGapItem key={`${gap.query}-${index}`} gap={gap} index={index} />
      ))}
    </div>
  );
}
