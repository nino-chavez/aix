/**
 * Recommendation Statistics Component
 */

'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Eye, MousePointerClick, Play, ThumbsUp } from 'lucide-react';
import type { RecommendationStats as Stats } from '@/lib/services/query-recommendation-service';

interface RecommendationStatsProps {
  stats: Stats;
}

export function RecommendationStats({ stats }: RecommendationStatsProps) {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Recommendations</CardTitle>
          <Eye className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.total_recommendations}</div>
          <p className="text-xs text-muted-foreground">
            {stats.total_views} views
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Click-Through Rate</CardTitle>
          <MousePointerClick className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.click_through_rate.toFixed(1)}%</div>
          <p className="text-xs text-muted-foreground">
            {stats.total_clicks} clicks
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Execution Rate</CardTitle>
          <Play className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.execution_rate.toFixed(1)}%</div>
          <p className="text-xs text-muted-foreground">
            {stats.total_executions} executed
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Helpful Rate</CardTitle>
          <ThumbsUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.helpful_rate.toFixed(1)}%</div>
          <p className="text-xs text-muted-foreground">
            Avg confidence: {stats.avg_confidence_score.toFixed(0)}%
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
