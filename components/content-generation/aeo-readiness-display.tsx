/**
 * AEO Readiness Display
 * Phase 5, Week 15-16: UI Components
 *
 * Displays AEO Readiness Score with dimension breakdown.
 */

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { AEOScore } from '@/types/aeo-score';

interface AEOReadinessDisplayProps {
  score: AEOScore | null;
  isLoading?: boolean;
}

export function AEOReadinessDisplay({ score, isLoading = false }: AEOReadinessDisplayProps) {
  if (isLoading) {
    return (
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle className="text-heading-lg">AEO Readiness Score</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-20 rounded-lg bg-muted/50 animate-pulse" />
            <div className="space-y-3">
              <div className="h-16 rounded-lg bg-muted/50 animate-pulse" />
              <div className="h-16 rounded-lg bg-muted/50 animate-pulse" />
              <div className="h-16 rounded-lg bg-muted/50 animate-pulse" />
              <div className="h-16 rounded-lg bg-muted/50 animate-pulse" />
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!score) {
    return (
      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle className="text-heading-lg">AEO Readiness Score</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-body-md text-muted-foreground">
            Generate content to see AEO readiness analysis.
          </p>
        </CardContent>
      </Card>
    );
  }

  const getScoreColor = (value: number) => {
    if (value >= 76) return 'text-semantic-success';
    if (value >= 51) return 'text-blue-600';
    if (value >= 26) return 'text-semantic-warning';
    return 'text-semantic-error';
  };

  const getScoreLabel = (value: number) => {
    if (value >= 76) return 'Excellent';
    if (value >= 51) return 'Good';
    if (value >= 26) return 'Needs Improvement';
    return 'Critical';
  };

  const dimensions = [
    { name: 'Visibility', score: score.visibility, weight: 30 },
    { name: 'Content Readiness', score: score.contentReadiness, weight: 25 },
    { name: 'Data Quality', score: score.dataQuality, weight: 25 },
    { name: 'AI Optimization', score: score.aiOptimization, weight: 20 },
  ];

  return (
    <Card className="rounded-xl">
      <CardHeader>
        <CardTitle className="text-heading-lg">AEO Readiness Score</CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Overall Score */}
        <div className="rounded-lg bg-muted/50 p-6 text-center">
          <div className="space-y-2">
            <div className={cn('text-metric-2xl font-bold', getScoreColor(score.overall))}>
              {score.overall}
            </div>
            <Badge
              className={cn(
                score.overall >= 76 && 'bg-semantic-success/10 text-semantic-success border-semantic-success/20',
                score.overall >= 51 && score.overall < 76 && 'bg-blue-500/10 text-blue-600 border-blue-500/20',
                score.overall >= 26 && score.overall < 51 && 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20',
                score.overall < 26 && 'bg-semantic-error/10 text-semantic-error border-semantic-error/20'
              )}
            >
              {getScoreLabel(score.overall)}
            </Badge>
          </div>
        </div>

        {/* Dimension Breakdown */}
        <div className="space-y-4">
          <h3 className="text-body-md font-semibold">Dimension Breakdown</h3>
          <div className="space-y-3">
            {dimensions.map((dimension) => (
              <div key={dimension.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-body-md font-medium">
                      {dimension.name}
                    </span>
                    <Badge variant="outline" className="text-body-sm">
                      {dimension.weight}%
                    </Badge>
                  </div>
                  <span className={cn('text-metric-md font-bold', getScoreColor(dimension.score))}>
                    {dimension.score}
                  </span>
                </div>
                <Progress
                  value={dimension.score}
                  className="h-2"
                  aria-label={`${dimension.name} score: ${dimension.score} out of 100`}
                />
              </div>
            ))}
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
