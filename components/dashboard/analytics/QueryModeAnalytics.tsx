/**
 * QueryModeAnalytics Component
 * Phase 4: Display query generation mode analytics
 *
 * Shows mode distribution, average quality scores, cost analysis,
 * and performance metrics across different query generation modes
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Zap,
  CheckCircle2,
  Sparkles,
  Crown,
  TrendingUp,
  DollarSign,
  Clock,
  Target,
  BarChart3,
} from 'lucide-react';
import type { QueryGenerationMode } from '@/types/query-generation-modes';

interface ModeStats {
  mode: QueryGenerationMode;
  count: number;
  percentage: number;
  avgQualityScore?: number;
  avgCost: number;
  avgLatency: number;
  totalQueries: number;
}

interface QueryModeAnalyticsProps {
  modeStats: ModeStats[];
  totalQueries: number;
  showDetails?: boolean;
}

const MODE_CONFIG = {
  simple: {
    name: 'Simple',
    icon: Zap,
    color: 'text-gray-500',
    bgColor: 'bg-gray-500',
    borderColor: 'border-gray-200',
  },
  default: {
    name: 'Default',
    icon: CheckCircle2,
    color: 'text-blue-500',
    bgColor: 'bg-blue-500',
    borderColor: 'border-blue-200',
  },
  rich: {
    name: 'Rich',
    icon: Sparkles,
    color: 'text-purple-500',
    bgColor: 'bg-purple-500',
    borderColor: 'border-purple-200',
  },
  premium: {
    name: 'Premium',
    icon: Crown,
    color: 'text-amber-500',
    bgColor: 'bg-amber-500',
    borderColor: 'border-amber-200',
  },
} as const;

function getQualityScoreColor(score: number): string {
  if (score >= 80) return 'text-green-500';
  if (score >= 70) return 'text-blue-500';
  if (score >= 60) return 'text-yellow-500';
  if (score >= 50) return 'text-orange-500';
  return 'text-red-500';
}

export function QueryModeAnalytics({
  modeStats,
  totalQueries,
  showDetails = true,
}: QueryModeAnalyticsProps) {
  // Sort by count descending
  const sortedStats = [...modeStats].sort((a, b) => b.count - a.count);
  const mostUsedMode = sortedStats[0];

  return (
    <Card className="bg-white/[0.03] border-white/10">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Query Generation Mode Analytics
            </CardTitle>
            <CardDescription className="text-white/60">
              Distribution and performance across {modeStats.length} modes
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-white">{totalQueries}</div>
            <div className="text-xs text-white/60">Total Queries</div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Most Used Mode Highlight */}
        {mostUsedMode && (
          <div
            className={`flex items-center gap-3 p-4 rounded-lg bg-blue-500/10 border ${MODE_CONFIG[mostUsedMode.mode].borderColor}`}
          >
            {(() => {
              const Icon = MODE_CONFIG[mostUsedMode.mode].icon;
              return <Icon className={`h-6 w-6 ${MODE_CONFIG[mostUsedMode.mode].color}`} />;
            })()}
            <div className="flex-1">
              <div className="font-semibold text-white">
                Most Used: {MODE_CONFIG[mostUsedMode.mode].name} Mode
              </div>
              <div className="text-sm text-white/70">
                {mostUsedMode.count} queries ({mostUsedMode.percentage.toFixed(1)}% of total)
              </div>
            </div>
            <Badge variant="secondary" className="text-xs">
              POPULAR
            </Badge>
          </div>
        )}

        {/* Mode Distribution */}
        {showDetails && (
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Mode Distribution
            </h4>

            {sortedStats.map((stat) => {
              const Icon = MODE_CONFIG[stat.mode].icon;
              const config = MODE_CONFIG[stat.mode];

              return (
                <div key={stat.mode} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-4 w-4 ${config.color}`} />
                      <span className="text-white/70 font-medium">{config.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-white/60">
                        {stat.count} queries
                      </span>
                      <span className={`font-medium ${config.color}`}>
                        {stat.percentage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                  <div className="relative">
                    <Progress value={stat.percentage} className="h-2" />
                    <div
                      className={`absolute top-0 left-0 h-2 rounded-full ${config.bgColor}`}
                      style={{ width: `${stat.percentage}%` }}
                    />
                  </div>

                  {/* Mode-specific metrics */}
                  <div className="ml-6 grid grid-cols-3 gap-3 text-xs">
                    {stat.avgQualityScore !== undefined && (
                      <div>
                        <span className="text-white/60">Avg Quality:</span>{' '}
                        <span className={`font-medium ${getQualityScoreColor(stat.avgQualityScore)}`}>
                          {stat.avgQualityScore.toFixed(0)}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-white/60">Avg Cost:</span>{' '}
                      <span className="text-white/80 font-medium">
                        ${stat.avgCost.toFixed(4)}
                      </span>
                    </div>
                    <div>
                      <span className="text-white/60">Avg Time:</span>{' '}
                      <span className="text-white/80 font-medium">
                        {(stat.avgLatency / 1000).toFixed(1)}s
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Quality Score Insights (for Rich/Premium modes) */}
        {showDetails && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Target className="h-4 w-4 text-green-500" />
              Quality Insights
            </h4>

            {sortedStats
              .filter((stat) => stat.avgQualityScore !== undefined)
              .map((stat) => {
                const Icon = MODE_CONFIG[stat.mode].icon;
                const config = MODE_CONFIG[stat.mode];

                return (
                  <div
                    key={stat.mode}
                    className="flex items-center gap-3 p-3 rounded-lg bg-white/[0.02] border border-white/10"
                  >
                    <Icon className={`h-5 w-5 ${config.color}`} />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-white">
                        {config.name} Mode
                      </div>
                      <div className="text-xs text-white/60">
                        Average quality score across {stat.count} queries
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-2xl font-bold ${getQualityScoreColor(
                          stat.avgQualityScore!
                        )}`}
                      >
                        {stat.avgQualityScore!.toFixed(0)}
                      </div>
                      <div className="text-xs text-white/60">out of 100</div>
                    </div>
                  </div>
                );
              })}

            {sortedStats.filter((stat) => stat.avgQualityScore !== undefined).length === 0 && (
              <div className="text-sm text-white/60 text-center p-4">
                No quality scores available yet. Use Rich or Premium modes to track quality
                metrics.
              </div>
            )}
          </div>
        )}

        {/* Cost Analysis */}
        {showDetails && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-yellow-500" />
              Cost Analysis
            </h4>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {sortedStats.map((stat) => {
                const Icon = MODE_CONFIG[stat.mode].icon;
                const config = MODE_CONFIG[stat.mode];
                const totalCost = stat.avgCost * stat.count;

                return (
                  <div
                    key={stat.mode}
                    className="p-3 rounded-lg bg-white/[0.02] border border-white/10"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={`h-4 w-4 ${config.color}`} />
                      <span className="text-xs font-medium text-white/70">{config.name}</span>
                    </div>
                    <div className="text-lg font-bold text-white">
                      ${totalCost.toFixed(2)}
                    </div>
                    <div className="text-xs text-white/60">
                      ${stat.avgCost.toFixed(4)} avg
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total Cost */}
            <div className="pt-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-white/70">Total Cost (All Modes)</span>
                <span className="text-xl font-bold text-white">
                  $
                  {sortedStats
                    .reduce((sum, stat) => sum + stat.avgCost * stat.count, 0)
                    .toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Performance Metrics */}
        {showDetails && (
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-white flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-500" />
              Performance Metrics
            </h4>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {sortedStats.map((stat) => {
                const Icon = MODE_CONFIG[stat.mode].icon;
                const config = MODE_CONFIG[stat.mode];

                return (
                  <div
                    key={stat.mode}
                    className="p-3 rounded-lg bg-white/[0.02] border border-white/10"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={`h-4 w-4 ${config.color}`} />
                      <span className="text-xs font-medium text-white/70">{config.name}</span>
                    </div>
                    <div className="text-lg font-bold text-white">
                      {(stat.avgLatency / 1000).toFixed(1)}s
                    </div>
                    <div className="text-xs text-white/60">avg latency</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* No Data State */}
        {modeStats.length === 0 && (
          <div className="text-center p-8">
            <BarChart3 className="h-12 w-12 text-white/20 mx-auto mb-4" />
            <p className="text-sm text-white/60">
              No query mode analytics available yet. Execute queries with different modes to see
              analytics here.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
