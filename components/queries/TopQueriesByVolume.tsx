/**
 * Top Queries by Volume Component
 *
 * Display queries ranked by estimated monthly search volume.
 */

import { getTopQuerysByVolume } from '@/app/actions/query-volumes';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search } from 'lucide-react';

interface QueryVolume {
  id: string;
  query_text: string;
  query_category?: string;
  estimated_monthly_volume?: number;
  internal_frequency: number;
  trends_relative_volume?: number;
  confidence_score?: number;
  is_trending: boolean;
  related_queries_count: number;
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

function formatVolume(volume?: number): string {
  if (!volume) return 'N/A';
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
  return volume.toString();
}

function getConfidenceColor(confidence?: number): string {
  if (!confidence) return 'text-gray-600';
  if (confidence >= 0.8) return 'text-green-600';
  if (confidence >= 0.6) return 'text-blue-600';
  if (confidence >= 0.4) return 'text-yellow-600';
  return 'text-orange-600';
}

export async function TopQueriesByVolume({
  category,
  limit = 15,
}: {
  category?: string;
  limit?: number;
}) {
  const result = await getTopQuerysByVolume(category, limit, 0.4);

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Queries by Volume</CardTitle>
          <CardDescription>
            Ranked by estimated monthly search volume
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load top queries'}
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
          <CardTitle>Top Queries by Volume</CardTitle>
          <CardDescription>
            Ranked by estimated monthly search volume
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Search className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No queries with volume estimates yet. Run some queries to build data.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Queries by Volume</CardTitle>
        <CardDescription>
          Ranked by estimated monthly search volume
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {queries.map((query: QueryVolume, index: number) => (
            <div
              key={query.id}
              className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-4 flex-1">
                {/* Rank */}
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted font-semibold text-sm">
                  {index + 1}
                </div>

                {/* Query Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-medium">{query.query_text}</p>
                    {query.is_trending && (
                      <Badge variant="default" className="text-xs">
                        Trending
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {query.query_category && (
                      <Badge
                        variant="outline"
                        className={`text-xs ${getCategoryColor(query.query_category)}`}
                      >
                        {formatCategory(query.query_category)}
                      </Badge>
                    )}
                    <span>{query.internal_frequency} obs</span>
                    <span>{query.related_queries_count} variations</span>
                    {query.confidence_score !== undefined && (
                      <span className={getConfidenceColor(query.confidence_score)}>
                        {(query.confidence_score * 100).toFixed(0)}% confidence
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Volume */}
              <div className="text-right">
                <div className="text-xl font-bold text-primary">
                  {formatVolume(query.estimated_monthly_volume)}
                </div>
                <div className="text-xs text-muted-foreground">searches/mo</div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
