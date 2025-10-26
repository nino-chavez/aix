/**
 * GapAnalysisDashboard Component
 * Feature 4: Week 6-7 Implementation
 *
 * Displays content gap analysis results with:
 * - Summary metrics (total gaps, critical/high priority counts, avg coverage)
 * - Query gaps list
 * - Topic clusters
 * - Prioritized recommendations
 *
 * Design System: shadcn/ui + Tailwind, dark mode-first
 */

'use client';

import { motion } from 'framer-motion';
import { AlertTriangleIcon, TrendingDownIcon, TrendingUpIcon, TargetIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { QueryGapList } from './QueryGapList';
import { TopicClusterCard } from './TopicClusterCard';
import { CoverageMetrics } from './CoverageMetrics';
import { RecommendationsPanel } from './RecommendationsPanel';
import type { ContentGapAnalysisResult } from '@/types/content-gap';

export interface GapAnalysisDashboardProps {
  analysis: ContentGapAnalysisResult;
  className?: string;
}

/**
 * Main dashboard for content gap analysis
 */
export function GapAnalysisDashboard({ analysis, className }: GapAnalysisDashboardProps) {
  const { gaps, topicClusters, summary, recommendations } = analysis;

  // Calculate opportunity metrics
  const totalGaps = gaps.length;
  const criticalGaps = summary.criticalGaps;
  const highPriorityGaps = summary.highPriorityGaps;
  const averageCoverage = summary.averageCoverageScore;

  return (
    <div className={className}>
      {/* Summary Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {/* Total Gaps */}
        <Card className="border-border bg-bg-secondary/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-muted-foreground">Total Gaps</p>
                <p className="mt-2 text-metric font-bold text-foreground">{totalGaps}</p>
                <p className="mt-1 text-body-xs text-muted-foreground">
                  of {summary.totalQueries} queries
                </p>
              </div>
              <div className="rounded-md bg-semantic-warning/10 p-3">
                <TrendingDownIcon className="h-6 w-6 text-semantic-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Critical Gaps */}
        <Card className="border-border bg-bg-secondary/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-muted-foreground">Critical Gaps</p>
                <p className="mt-2 text-metric font-bold text-semantic-error">{criticalGaps}</p>
                <p className="mt-1 text-body-xs text-muted-foreground">
                  Immediate action required
                </p>
              </div>
              <div className="rounded-md bg-semantic-error/10 p-3">
                <AlertTriangleIcon className="h-6 w-6 text-semantic-error" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* High Priority Gaps */}
        <Card className="border-border bg-bg-secondary/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-muted-foreground">High Priority</p>
                <p className="mt-2 text-metric font-bold text-semantic-warning">
                  {highPriorityGaps}
                </p>
                <p className="mt-1 text-body-xs text-muted-foreground">Next 30 days</p>
              </div>
              <div className="rounded-md bg-semantic-warning/10 p-3">
                <TargetIcon className="h-6 w-6 text-semantic-warning" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Average Coverage */}
        <Card className="border-border bg-bg-secondary/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-body-sm text-muted-foreground">Avg Coverage</p>
                <p className="mt-2 text-metric font-bold text-brand-400">{averageCoverage}%</p>
                <p className="mt-1 text-body-xs text-muted-foreground">Across all gaps</p>
              </div>
              <div className="rounded-md bg-brand-500/10 p-3">
                <TrendingUpIcon className="h-6 w-6 text-brand-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recommendations Panel */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="mb-8"
      >
        <RecommendationsPanel recommendations={recommendations} />
      </motion.div>

      {/* Coverage Metrics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="mb-8"
      >
        <CoverageMetrics summary={summary} />
      </motion.div>

      {/* Topic Clusters */}
      {topicClusters.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="mb-8"
        >
          <Card className="border-border bg-bg-secondary/50">
            <CardHeader>
              <CardTitle className="text-heading-lg">Topic Clusters</CardTitle>
              <CardDescription>
                Related queries grouped by semantic similarity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {topicClusters.map((cluster, index) => (
                <TopicClusterCard key={cluster.id} cluster={cluster} index={index} />
              ))}
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Query Gaps List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
      >
        <Card className="border-border bg-bg-secondary/50">
          <CardHeader>
            <CardTitle className="text-heading-lg">Query Gaps ({gaps.length})</CardTitle>
            <CardDescription>
              Queries where competitors have stronger presence than your organization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <QueryGapList gaps={gaps} />
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
