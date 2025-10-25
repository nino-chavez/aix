/**
 * AEOScoreCard Component
 * Feature 1: Week 1-2 Implementation
 *
 * Displays AEO Readiness Score (0-100) with 4 sub-scores and competitive benchmark.
 * Design System: shadcn/ui + Tailwind, dark mode-first, Framer Motion animations.
 *
 * Score Ranges:
 * - 76-100: Excellent (green)
 * - 51-75:  Good (blue)
 * - 26-50:  Needs Improvement (yellow)
 * - 0-25:   Critical (red)
 */

'use client';

import { motion } from 'framer-motion';
import {
  EyeIcon,
  FileTextIcon,
  DatabaseIcon,
  SparklesIcon,
  TrophyIcon,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { AEOScoreBreakdown } from '@/types/aeo-score';

export interface AEOScoreCardProps {
  scoreBreakdown: AEOScoreBreakdown;
  index?: number; // For staggered animations
  className?: string;
}

/**
 * Get color classes based on score value
 */
function getScoreColorClass(score: number): {
  text: string;
  bg: string;
  border: string;
  label: string;
} {
  if (score >= 76) {
    return {
      text: 'text-semantic-success',
      bg: 'bg-semantic-success/10',
      border: 'border-semantic-success/30',
      label: 'Excellent',
    };
  }
  if (score >= 51) {
    return {
      text: 'text-brand-400',
      bg: 'bg-brand-500/10',
      border: 'border-brand-500/30',
      label: 'Good',
    };
  }
  if (score >= 26) {
    return {
      text: 'text-semantic-warning',
      bg: 'bg-semantic-warning/10',
      border: 'border-semantic-warning/30',
      label: 'Needs Improvement',
    };
  }
  return {
    text: 'text-semantic-error',
    bg: 'bg-semantic-error/10',
    border: 'border-semantic-error/30',
    label: 'Critical',
  };
}

/**
 * Sub-score component (Visibility, Content, Data Quality, AI Optimization)
 */
interface SubScoreProps {
  label: string;
  score: number;
  weight: number;
  icon: React.ReactNode;
  isStub?: boolean;
}

function SubScore({ label, score, weight, icon, isStub }: SubScoreProps) {
  const colors = getScoreColorClass(score);

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-bg-secondary/50 p-4 transition-all hover:border-brand-500/30 hover:bg-bg-secondary">
      {/* Icon */}
      <div className={cn('rounded-md p-2', colors.bg)}>
        <div className={cn('h-4 w-4', colors.text)}>{icon}</div>
      </div>

      {/* Content */}
      <div className="flex-1">
        <div className="flex items-center justify-between">
          <p className="text-body-sm font-medium text-foreground">{label}</p>
          <p className="text-body-xs text-muted-foreground">{weight}% weight</p>
        </div>

        <div className="mt-1 flex items-baseline gap-2">
          <p className={cn('font-display text-metric-lg tabular-nums', colors.text)}>
            {score.toFixed(0)}
          </p>
          <span className="text-body-xs text-muted-foreground">/100</span>
          {isStub && (
            <span className="rounded bg-muted px-1.5 py-0.5 text-body-xs text-muted-foreground">
              Coming Soon
            </span>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
            className={cn('h-full rounded-full', colors.bg.replace('/10', ''))}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Main AEO ScoreCard Component
 */
export function AEOScoreCard({ scoreBreakdown, index = 0, className }: AEOScoreCardProps) {
  const { score } = scoreBreakdown;
  const overallColors = getScoreColorClass(score.overall);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.1,
        ease: [0.4, 0, 0.2, 1],
      }}
      className={className}
    >
      <Card className="overflow-hidden border-2 transition-all hover:border-brand-500/50 hover:shadow-2xl hover:shadow-brand-500/10">
        {/* Header: Overall Score */}
        <CardHeader className="border-b border-border bg-gradient-to-br from-bg-secondary to-bg-primary pb-8">
          <CardTitle className="text-heading-lg">AEO Readiness Score</CardTitle>
          <CardDescription className="text-body-md">
            Overall score based on 4 weighted dimensions
          </CardDescription>

          {/* Overall Score Display */}
          <div className="mt-6 flex items-center justify-between">
            {/* Score Circle */}
            <div className="relative">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 0.3, type: 'spring', stiffness: 200 }}
                className={cn(
                  'flex h-32 w-32 items-center justify-center rounded-full border-4',
                  overallColors.border,
                  overallColors.bg
                )}
              >
                <div className="text-center">
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3, delay: 0.6 }}
                    className={cn('font-display text-metric-2xl tabular-nums', overallColors.text)}
                  >
                    {score.overall.toFixed(0)}
                  </motion.p>
                  <p className="text-body-xs text-muted-foreground">/100</p>
                </div>
              </motion.div>
            </div>

            {/* Score Status + Benchmark */}
            <div className="flex-1 pl-8">
              {/* Status Label */}
              <div
                className={cn(
                  'mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2',
                  overallColors.border,
                  overallColors.bg
                )}
              >
                <div className={cn('h-2 w-2 rounded-full', overallColors.text.replace('text-', 'bg-'))} />
                <span className={cn('text-body-md font-semibold', overallColors.text)}>
                  {overallColors.label}
                </span>
              </div>

              {/* Competitive Benchmark */}
              {/* Week 3+: Show competitive benchmark when available */}
              {score.metadata && score.metadata.queryCount > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-border bg-bg-primary/50 p-3">
                  <TrophyIcon className="h-4 w-4 text-brand-400 mt-0.5" />
                  <div>
                    <p className="text-body-sm font-medium text-foreground">Data Analyzed</p>
                    <p className="text-body-xs text-muted-foreground mt-0.5">
                      {score.metadata.queryCount} queries analyzed
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        {/* Content: Sub-Scores */}
        <CardContent className="space-y-3 pt-6">
          <h3 className="mb-4 text-heading-sm">Dimension Breakdown</h3>

          <SubScore
            label="Visibility"
            score={score.visibility}
            weight={30}
            icon={<EyeIcon className="h-full w-full" />}
          />

          <SubScore
            label="Content Readiness"
            score={score.contentReadiness}
            weight={25}
            icon={<FileTextIcon className="h-full w-full" />}
            isStub={score.contentReadiness === 50} // Stub detection
          />

          <SubScore
            label="Data Quality"
            score={score.dataQuality}
            weight={25}
            icon={<DatabaseIcon className="h-full w-full" />}
          />

          <SubScore
            label="AI Optimization"
            score={score.aiOptimization}
            weight={20}
            icon={<SparklesIcon className="h-full w-full" />}
            isStub={score.aiOptimization === 50} // Stub detection
          />

          {/* Metadata */}
          <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-body-xs text-muted-foreground">
            <p>
              Calculated:{' '}
              {new Date(score.timestamp).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
            {score.metadata && (
              <p>
                Queries analyzed:{' '}
                <span className="font-medium text-foreground">{score.metadata.queryCount}</span>
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
