/**
 * Brand Stats Component
 *
 * Display key metrics about brands and mentions.
 */

import { getBrandStats } from '@/app/actions/brands';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, MessageSquare, ThumbsUp, ThumbsDown } from 'lucide-react';

export async function BrandStats() {
  const result = await getBrandStats();

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-10">
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load brand stats'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const stats = result.data;

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {/* Total Brands */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Brands</CardTitle>
          <Building2 className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.total_brands}</div>
          <p className="text-xs text-muted-foreground">
            {stats.your_brands} your brands, {stats.competitors} competitors
          </p>
        </CardContent>
      </Card>

      {/* Total Mentions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Mentions</CardTitle>
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.total_mentions}</div>
          <p className="text-xs text-muted-foreground">
            Across all tracked responses
          </p>
        </CardContent>
      </Card>

      {/* Positive Mentions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Positive Mentions
          </CardTitle>
          <ThumbsUp className="h-4 w-4 text-green-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {stats.sentiment_breakdown.positive}
          </div>
          <p className="text-xs text-muted-foreground">
            {stats.total_mentions > 0
              ? Math.round(
                  (stats.sentiment_breakdown.positive / stats.total_mentions) *
                    100
                )
              : 0}
            % of all mentions
          </p>
        </CardContent>
      </Card>

      {/* Negative Mentions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Negative Mentions
          </CardTitle>
          <ThumbsDown className="h-4 w-4 text-red-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {stats.sentiment_breakdown.negative}
          </div>
          <p className="text-xs text-muted-foreground">
            {stats.total_mentions > 0
              ? Math.round(
                  (stats.sentiment_breakdown.negative / stats.total_mentions) *
                    100
                )
              : 0}
            % of all mentions
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
