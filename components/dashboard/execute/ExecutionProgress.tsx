'use client';

/**
 * Execution Progress Component
 * Shows detailed progress feedback during query execution
 */

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Loader2, CheckCircle2, Clock, Zap, Server } from 'lucide-react';

export interface ExecutionStep {
  id: string;
  label: string;
  status: 'pending' | 'in_progress' | 'completed' | 'error';
  duration?: number;
  message?: string;
}

interface ExecutionProgressProps {
  steps: ExecutionStep[];
  currentStep: number;
  estimatedTime?: number;
  startTime?: number;
  totalQueries?: number;
  completedQueries?: number;
}

export function ExecutionProgress({
  steps,
  currentStep,
  estimatedTime,
  startTime,
  totalQueries,
  completedQueries,
}: ExecutionProgressProps) {
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (!startTime) return;

    const interval = setInterval(() => {
      setElapsedTime(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const progress = (currentStep / steps.length) * 100;
  const remainingTime = estimatedTime ? Math.max(0, estimatedTime - elapsedTime) : null;

  // Calculate query progress if batch execution
  const queryProgress = totalQueries && completedQueries
    ? (completedQueries / totalQueries) * 100
    : null;

  const formatTime = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`;
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  return (
    <Card className="border-blue-500/30 bg-gradient-to-br from-blue-500/10 to-purple-600/10">
      <CardContent className="pt-6 space-y-4">
        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
              <span className="font-medium text-white">
                Executing Queries...
              </span>
            </div>
            <span className="text-white/60">
              {Math.round(progress)}%
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Batch Progress (if applicable) */}
        {totalQueries && completedQueries !== undefined && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Server className="h-4 w-4 text-blue-400" />
                <span className="text-white/70">
                  Query Progress
                </span>
              </div>
              <span className="text-white/60">
                {completedQueries} / {totalQueries}
              </span>
            </div>
            <Progress value={queryProgress || 0} className="h-2" />
          </div>
        )}

        {/* Time Information */}
        <div className="flex items-center gap-4 text-xs text-white/60">
          <div className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            <span>Elapsed: {formatTime(elapsedTime)}</span>
          </div>
          {remainingTime !== null && (
            <div className="flex items-center gap-1">
              <Zap className="h-3 w-3" />
              <span>~{formatTime(remainingTime)} remaining</span>
            </div>
          )}
        </div>

        {/* Step-by-Step Progress */}
        <div className="space-y-2 pt-2">
          {steps.map((step, index) => {
            const isActive = index === currentStep;
            const isCompleted = step.status === 'completed';
            const isError = step.status === 'error';
            const isPending = step.status === 'pending';

            return (
              <div
                key={step.id}
                className={`
                  flex items-start gap-3 p-3 rounded-lg transition-all
                  ${isActive ? 'bg-white/10 border border-blue-500/30' : ''}
                  ${isCompleted ? 'opacity-75' : ''}
                  ${isPending ? 'opacity-50' : ''}
                `}
              >
                {/* Status Icon */}
                <div className="flex-shrink-0 mt-0.5">
                  {isCompleted && (
                    <CheckCircle2 className="h-4 w-4 text-green-400" />
                  )}
                  {isActive && (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                  )}
                  {isPending && (
                    <div className="h-4 w-4 rounded-full border-2 border-white/20" />
                  )}
                  {isError && (
                    <div className="h-4 w-4 rounded-full bg-red-500/20 border border-red-500" />
                  )}
                </div>

                {/* Step Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`
                        text-sm font-medium
                        ${isActive ? 'text-white' : 'text-white/70'}
                        ${isCompleted ? 'text-white/50' : ''}
                      `}
                    >
                      {step.label}
                    </span>
                    {step.duration && isCompleted && (
                      <span className="text-xs text-white/40">
                        {formatTime(step.duration)}
                      </span>
                    )}
                  </div>
                  {step.message && isActive && (
                    <p className="text-xs text-white/50 mt-1">
                      {step.message}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Helpful Tip */}
        <div className="pt-2 border-t border-white/10">
          <p className="text-xs text-white/40 italic">
            Executing across multiple LLM providers in parallel. Large batches may take several minutes.
            Results are saved automatically as they complete.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
