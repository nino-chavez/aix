/**
 * TopicClusterCard Component
 * Feature 4: Week 6-7 Implementation
 *
 * Displays a topic cluster with:
 * - Cluster name and priority
 * - Gap count and average coverage
 * - Competitor strength indicator
 * - Recommended content type
 * - Related queries list
 *
 * Design System: shadcn/ui + Tailwind, dark mode-first
 */

'use client';

import { motion } from 'framer-motion';
import {
  LayersIcon,
  FileTextIcon,
  AlertTriangleIcon,
  AlertCircleIcon,
  InfoIcon,
  MinusCircleIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { TopicCluster, GapPriority } from '@/types/content-gap';

export interface TopicClusterCardProps {
  cluster: TopicCluster;
  index?: number; // For staggered animations
  className?: string;
}

/**
 * Get priority styling and icon
 */
function getPriorityIcon(priority: GapPriority): React.ReactNode {
  switch (priority) {
    case 'critical':
      return <AlertTriangleIcon className="h-3 w-3" />;
    case 'high':
      return <AlertCircleIcon className="h-3 w-3" />;
    case 'medium':
      return <InfoIcon className="h-3 w-3" />;
    case 'low':
      return <MinusCircleIcon className="h-3 w-3" />;
  }
}

/**
 * Get priority badge variant
 */
function getPriorityVariant(
  priority: GapPriority
): 'default' | 'secondary' | 'destructive' | 'outline' {
  switch (priority) {
    case 'critical':
      return 'destructive';
    case 'high':
      return 'default';
    case 'medium':
      return 'secondary';
    case 'low':
      return 'outline';
  }
}

/**
 * Topic cluster card component
 */
export function TopicClusterCard({ cluster, index = 0, className }: TopicClusterCardProps) {
  // Calculate inverse coverage (gap opportunity score)
  const gapOpportunity = 100 - cluster.averageCoverageScore;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.1 }}
      className={cn(
        'group rounded-lg border border-border bg-bg-primary p-5 transition-all hover:border-brand-500/30 hover:bg-bg-secondary/50',
        className
      )}
    >
      {/* Header */}
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className="rounded-md bg-brand-500/10 p-2">
            <LayersIcon className="h-5 w-5 text-brand-400" />
          </div>

          {/* Title & Metadata */}
          <div>
            <h3 className="text-body-lg font-semibold text-foreground group-hover:text-brand-400">
              {cluster.name}
            </h3>
            <p className="mt-1 text-body-xs text-muted-foreground">
              {cluster.funnel} • {cluster.intent.replace('_', ' ')}
            </p>
          </div>
        </div>

        {/* Priority Badge */}
        <Badge variant={getPriorityVariant(cluster.priority)} className="flex items-center gap-1">
          {getPriorityIcon(cluster.priority)}
          {cluster.priority}
        </Badge>
      </div>

      {/* Metrics Grid */}
      <div className="mb-4 grid grid-cols-3 gap-4">
        {/* Gap Count */}
        <div className="rounded-md bg-bg-secondary p-3">
          <p className="text-body-xs text-muted-foreground">Gap Count</p>
          <p className="mt-1 text-heading-sm font-bold text-foreground">{cluster.gapCount}</p>
        </div>

        {/* Average Coverage */}
        <div className="rounded-md bg-bg-secondary p-3">
          <p className="text-body-xs text-muted-foreground">Avg Coverage</p>
          <p className="mt-1 text-heading-sm font-bold text-brand-400">
            {cluster.averageCoverageScore}%
          </p>
        </div>

        {/* Competitor Strength */}
        <div className="rounded-md bg-bg-secondary p-3">
          <p className="text-body-xs text-muted-foreground">Competitor Strength</p>
          <p className="mt-1 text-heading-sm font-bold text-semantic-warning">
            {cluster.competitorStrength}
          </p>
        </div>
      </div>

      {/* Gap Opportunity Indicator */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-body-xs text-muted-foreground">Gap Opportunity</span>
          <span className="text-body-xs font-medium text-foreground">{gapOpportunity}%</span>
        </div>
        <Progress
          value={gapOpportunity}
          className="h-2"
          indicatorClassName={cn(
            gapOpportunity >= 70
              ? 'bg-semantic-error'
              : gapOpportunity >= 50
                ? 'bg-semantic-warning'
                : 'bg-brand-500'
          )}
        />
      </div>

      {/* Recommended Content Type */}
      <div className="mb-4 flex items-start gap-2 rounded-md bg-brand-500/5 p-3">
        <FileTextIcon className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-400" />
        <div>
          <p className="text-body-xs font-medium text-muted-foreground">Recommended Content</p>
          <p className="mt-0.5 text-body-sm text-foreground">{cluster.recommendedContentType}</p>
        </div>
      </div>

      {/* Related Queries */}
      <div>
        <p className="mb-2 text-body-xs font-medium text-muted-foreground">
          Related Queries ({cluster.queries.length})
        </p>
        <div className="space-y-1.5">
          {cluster.queries.slice(0, 5).map((query, idx) => (
            <div
              key={idx}
              className="rounded-md border border-border bg-bg-secondary/50 px-3 py-2 text-body-sm text-foreground transition-colors hover:border-brand-500/30 hover:bg-bg-secondary"
            >
              {query}
            </div>
          ))}
          {cluster.queries.length > 5 && (
            <p className="px-3 py-2 text-body-xs text-muted-foreground">
              +{cluster.queries.length - 5} more queries
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
