/**
 * Trending Queries Component
 *
 * Display queries with high velocity and recent activity.
 */

import { getTrendingQueries } from '@/app/actions/query-volumes';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, Activity } from 'lucide-react';

interface TrendingQuery {
  query_id: string;
  query_text: string;
  query_category?: string;
  internal_frequency: number;
  estimated_monthly_volume?: number;
  trends_relative_volume?: number;
  trend_velocity?: number;
  trend_direction?: string;
  related_queries_count: number;
  days_active: number;
  last_seen_at: string;
}

function getCategoryColor(category?: string): string {
  switch (category) {
    case 'product_comparison':
      return 'bg-blue-100 text-blue-700';
    case 'how_to':
      return 'bg-green-100 text-green-700';
    case 'best_of':
      return 'bg-purple-100 text-purple-700';
    case 'review':
      return 'bg-yellow-100 text-yellow-700';
    case 'alternatives':
      return 'bg-orange-100 text-orange-700';
    case 'pricing':
      return 'bg-pink-100 text-pink-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function formatCategory(category?: string): string {
  if (!category) return 'General';
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getTrendIcon(direction?: string) {
  switch (direction) {
    case 'rising':
      return <TrendingUp className="h-4 w-4 text-green-600" />;
    case 'falling':
      return <TrendingDown className="h-4 w-4 text-red-600" />;
    default:
      return <Minus className="h-4 w-4 text-gray-600" />;
  }
}

function formatVolume(volume?: number): string {
  if (!volume) return 'N/A';
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
  return volume.toString();
}

export async function TrendingQueries({ limit = 10 }: { limit?: number }) {
  const result = await getTrendingQueries(limit, 7);

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trending Queries</CardTitle>
          <CardDescription>
            High-velocity queries from the last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load trending queries'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const queries = result.data;

  if (queries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trending Queries</CardTitle>
          <CardDescription>
            High-velocity queries from the last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Activity className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No trending queries yet. Run some queries to see trends.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trending Queries</CardTitle>
        <CardDescription>
          High-velocity queries from the last 7 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {queries.map((query: TrendingQuery) => (
            <div
              key={query.query_id}
              className="border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {query.query_category && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${getCategoryColor(query.query_category)}`}
                      >
                        {formatCategory(query.query_category)}
                      </Badge>
                    )}
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {getTrendIcon(query.trend_direction)}
                      <span className="capitalize">{query.trend_direction || 'stable'}</span>
                    </div>
                  </div>
                  <p className="text-sm font-medium mb-1">{query.query_text}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{query.internal_frequency} observations</span>
                    {query.estimated_monthly_volume && (
                      <span>~{formatVolume(query.estimated_monthly_volume)}/mo</span>
                    )}
                    {query.trend_velocity && (
                      <span>Velocity: {query.trend_velocity.toFixed(1)}/day</span>
                    )}
                    <span>{query.related_queries_count} variations</span>
                  </div>
                </div>
                {query.estimated_monthly_volume && (
                  <div className="text-right">
                    <div className="text-lg font-bold text-primary">
                      {formatVolume(query.estimated_monthly_volume)}
                    </div>
                    <div className="text-xs text-muted-foreground">est. vol/mo</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
