/**
 * PerspectiveResultsPanel Component
 * Phase 4: Display multi-perspective testing results (Premium mode)
 *
 * Shows visibility across 5 testing perspectives with segment analysis,
 * insights, and actionable recommendations
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  CheckCircle2,
  XCircle,
  TrendingUp,
  Target,
  Lightbulb,
  AlertCircle,
  BarChart3,
  Users,
  Info,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { MultiPerspectiveResult, TestingPerspective } from '@/types/testing-perspective';

interface PerspectiveResultsPanelProps {
  results: MultiPerspectiveResult;
  showDetails?: boolean;
}

const PERSPECTIVE_LABELS: Record<TestingPerspective, string> = {
  standard: 'Standard',
  commercial: 'Commercial',
  technical: 'Technical',
  educational: 'Educational',
  competitive: 'Competitive',
};

const PERSPECTIVE_DESCRIPTIONS: Record<TestingPerspective, string> = {
  standard: 'General informational searches - broad audience seeking basic answers',
  commercial: 'Buying-intent searches - users researching products/services to purchase',
  technical: 'Developer/technical searches - engineers seeking documentation and code examples',
  educational: 'Learning-focused searches - students and skill-builders seeking tutorials',
  competitive: 'Comparison searches - users evaluating alternatives and market landscape',
};

const PERSPECTIVE_ICONS: Record<TestingPerspective, React.ElementType> = {
  standard: Users,
  commercial: Target,
  technical: BarChart3,
  educational: Lightbulb,
  competitive: TrendingUp,
};

function getVisibilityColor(percentage: number): string {
  if (percentage >= 80) return 'text-green-500';
  if (percentage >= 60) return 'text-blue-500';
  if (percentage >= 40) return 'text-yellow-500';
  if (percentage >= 20) return 'text-orange-500';
  return 'text-red-500';
}

function getVisibilityBgColor(percentage: number): string {
  if (percentage >= 80) return 'bg-green-500';
  if (percentage >= 60) return 'bg-blue-500';
  if (percentage >= 40) return 'bg-yellow-500';
  if (percentage >= 20) return 'bg-orange-500';
  return 'bg-red-500';
}

function getVisibilityLabel(percentage: number): string {
  if (percentage >= 80) return 'Excellent';
  if (percentage >= 60) return 'Good';
  if (percentage >= 40) return 'Moderate';
  if (percentage >= 20) return 'Weak';
  return 'Critical';
}

function getPriorityColor(priority: 'high' | 'medium' | 'low'): string {
  if (priority === 'high') return 'text-red-500';
  if (priority === 'medium') return 'text-yellow-500';
  return 'text-blue-500';
}

function getPriorityBadgeVariant(priority: 'high' | 'medium' | 'low'): 'destructive' | 'default' | 'secondary' {
  if (priority === 'high') return 'destructive';
  if (priority === 'medium') return 'default';
  return 'secondary';
}

export function PerspectiveResultsPanel({
  results,
  showDetails = true,
}: PerspectiveResultsPanelProps) {
  const { segmentAnalysis, perspectiveResults } = results;
  const overallVisibility = segmentAnalysis.visibilityRate;

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              Multi-Perspective Analysis
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-white/60" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-sm">
                      Your query was tested across 5 different AI search behavior personas to
                      identify visibility gaps and opportunities.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
            <CardDescription className="text-white/60">
              Visibility across {perspectiveResults.length} testing perspectives
            </CardDescription>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-bold ${getVisibilityColor(overallVisibility)}`}>
              {overallVisibility.toFixed(0)}%
            </div>
            <div className="text-xs text-white/60">Overall Visibility</div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Overall Status */}
        <div
          className={`flex items-center gap-3 p-4 rounded-lg ${
            overallVisibility >= 60
              ? 'bg-green-500/10 border border-green-500/20'
              : overallVisibility >= 40
              ? 'bg-yellow-500/10 border border-yellow-500/20'
              : 'bg-red-500/10 border border-red-500/20'
          }`}
        >
          {overallVisibility >= 60 ? (
            <CheckCircle2 className="h-6 w-6 text-green-500" />
          ) : overallVisibility >= 40 ? (
            <AlertCircle className="h-6 w-6 text-yellow-500" />
          ) : (
            <XCircle className="h-6 w-6 text-red-500" />
          )}
          <div className="flex-1">
            <div className="font-semibold text-white">
              {overallVisibility >= 60
                ? 'Strong Multi-Perspective Visibility'
                : overallVisibility >= 40
                ? 'Moderate Visibility with Gaps'
                : 'Critical Visibility Gaps Detected'}
            </div>
            <div className="text-sm text-white/70">
              Grade: {getVisibilityLabel(overallVisibility)} •{' '}
              {segmentAnalysis.visibleIn.length} of {perspectiveResults.length} perspectives
              showing your brand
            </div>
          </div>
          <Badge
            variant={
              overallVisibility >= 60
                ? 'default'
                : overallVisibility >= 40
                ? 'secondary'
                : 'destructive'
            }
            className="text-xs"
          >
            {getVisibilityLabel(overallVisibility).toUpperCase()}
          </Badge>
        </div>

        {/* Perspective Breakdown */}
        {showDetails && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Visibility by Perspective
            </h4>

            {perspectiveResults.map((result) => {
              const Icon = PERSPECTIVE_ICONS[result.perspective];
              const visibility = result.willCite ? 100 : 0;
              const label = PERSPECTIVE_LABELS[result.perspective];
              const description = PERSPECTIVE_DESCRIPTIONS[result.perspective];

              return (
                <div key={result.perspective} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-white/70" />
                      <span className="text-white/70 font-medium">{label}</span>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <Info className="h-3 w-3 text-white/40" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs max-w-xs">{description}</p>
                            <p className="text-xs text-white/60 mt-1">
                              Target: {result.config.targetAudience}
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <div className="flex items-center gap-2">
                      {result.willCite ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-green-500" />
                          <span className="font-medium text-green-500">Visible</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-red-500" />
                          <span className="font-medium text-red-500">Not Visible</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="relative">
                    <Progress value={visibility} className="h-2" />
                    <div
                      className={`absolute top-0 left-0 h-2 rounded-full ${getVisibilityBgColor(
                        visibility
                      )}`}
                      style={{ width: `${visibility}%` }}
                    />
                  </div>
                  {result.citationPredictions.length > 0 && (
                    <div className="text-xs text-white/60 ml-6">
                      {result.citationPredictions.length} citation
                      {result.citationPredictions.length !== 1 ? 's' : ''} predicted (
                      {result.confidence.toFixed(0)}% confidence)
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Insights */}
        {segmentAnalysis.insights.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-blue-500" />
              Key Insights ({segmentAnalysis.insights.length})
            </h4>
            <div className="space-y-2">
              {segmentAnalysis.insights.map((insight, idx) => {
                // Determine insight type from emoji prefix
                const isPositive = insight.startsWith('✅') || insight.startsWith('🎯');
                const isWarning = insight.startsWith('⚠️');
                const isCritical = insight.startsWith('🚨');

                return (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 p-3 rounded-lg ${
                      isPositive
                        ? 'bg-green-500/10 border border-green-500/20'
                        : isWarning
                        ? 'bg-yellow-500/10 border border-yellow-500/20'
                        : isCritical
                        ? 'bg-red-500/10 border border-red-500/20'
                        : 'bg-blue-500/10 border border-blue-500/20'
                    }`}
                  >
                    <Lightbulb
                      className={`h-4 w-4 mt-0.5 flex-shrink-0 ${
                        isPositive
                          ? 'text-green-500'
                          : isWarning
                          ? 'text-yellow-500'
                          : isCritical
                          ? 'text-red-500'
                          : 'text-blue-500'
                      }`}
                    />
                    <span className="text-sm text-white/80">{insight}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {segmentAnalysis.recommendations.length > 0 && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Target className="h-4 w-4 text-purple-500" />
              Actionable Recommendations ({segmentAnalysis.recommendations.length})
            </h4>
            <div className="space-y-3">
              {segmentAnalysis.recommendations.map((rec, idx) => {
                const Icon = PERSPECTIVE_ICONS[rec.perspective];
                const _priorityColor = getPriorityColor(rec.priority);

                return (
                  <div
                    key={idx}
                    className="p-4 rounded-lg bg-white/[0.02] border border-white/10"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-white/70" />
                        <span className="text-sm font-medium text-white">
                          {PERSPECTIVE_LABELS[rec.perspective]} Perspective
                        </span>
                      </div>
                      <Badge variant={getPriorityBadgeVariant(rec.priority)} className="text-xs">
                        {rec.priority.toUpperCase()} PRIORITY
                      </Badge>
                    </div>
                    <div className="ml-6 space-y-2">
                      <div className="text-sm text-white/80">
                        <span className="font-semibold">Action:</span> {rec.action}
                      </div>
                      <div className="text-xs text-white/60">
                        <span className="font-semibold">Why:</span> {rec.reasoning}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Performance Metrics */}
        <div className="pt-4 border-t border-white/10">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-white/60">Perspectives Tested</div>
              <div className="text-lg font-semibold text-white">
                {perspectiveResults.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/60">Visible In</div>
              <div className="text-lg font-semibold text-green-500">
                {segmentAnalysis.visibleIn.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/60">Invisible In</div>
              <div className="text-lg font-semibold text-red-500">
                {segmentAnalysis.invisibleIn.length}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/60">Total Cost</div>
              <div className="text-lg font-semibold text-white">
                ${results.totalCost.toFixed(4)}
              </div>
            </div>
          </div>
        </div>

        {/* No Recommendations (Perfect Score) */}
        {segmentAnalysis.recommendations.length === 0 &&
          segmentAnalysis.visibleIn.length === perspectiveResults.length && (
            <div className="flex items-center gap-2 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <span className="text-sm text-white/80">
                Excellent visibility across all perspectives! Your brand is well-positioned for
                diverse AI search queries.
              </span>
            </div>
          )}
      </CardContent>
    </Card>
  );
}
