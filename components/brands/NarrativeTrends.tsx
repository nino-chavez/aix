/**
 * Narrative Trends Component
 *
 * Display trending narrative themes.
 */

import { getTrendingNarratives } from '@/app/actions/narratives';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, MessageSquare } from 'lucide-react';

interface TrendingNarrative {
  narrative_id: string;
  brand_id: string;
  brand_name: string;
  theme: string;
  narrative_text: string;
  sentiment: string;
  sentiment_score: number;
  strength_score: number;
  occurrence_count: number;
  first_seen_at: string;
  last_seen_at: string;
  trend_velocity: number;
}

function getSentimentColor(sentiment: string): string {
  switch (sentiment) {
    case 'positive':
      return 'bg-green-600';
    case 'negative':
      return 'bg-red-600';
    case 'mixed':
      return 'bg-yellow-600';
    default:
      return 'bg-gray-600';
  }
}

function getThemeLabel(theme: string): string {
  return theme
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function NarrativeTrends({ brandId }: { brandId?: string }) {
  const result = await getTrendingNarratives(brandId, 10, 7);

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trending Narratives</CardTitle>
          <CardDescription>
            Hot topics in the last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load trending narratives'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const narratives = result.data;

  if (narratives.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Trending Narratives</CardTitle>
          <CardDescription>
            Hot topics in the last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <TrendingUp className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No trending narratives yet. Run some queries to start tracking
              narrative themes.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Trending Narratives</CardTitle>
        <CardDescription>
          Hot topics in the last 7 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {narratives.map((narrative: TrendingNarrative) => (
            <div
              key={narrative.narrative_id}
              className="border-b pb-4 last:border-0 last:pb-0"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs">
                      {getThemeLabel(narrative.theme)}
                    </Badge>
                    <div
                      className={`h-2 w-2 rounded-full ${getSentimentColor(narrative.sentiment)}`}
                      title={`Sentiment: ${narrative.sentiment}`}
                    />
                    {!brandId && (
                      <span className="text-xs text-muted-foreground">
                        {narrative.brand_name}
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium mb-1">
                    {narrative.narrative_text}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      {narrative.occurrence_count} mentions
                    </span>
                    <span>
                      Velocity: {narrative.trend_velocity?.toFixed(1)}/day
                    </span>
                    <span>
                      Sentiment: {narrative.sentiment_score?.toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center gap-1 text-green-600">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-sm font-semibold">
                      {narrative.strength_score
                        ? `${(narrative.strength_score * 100).toFixed(0)}%`
                        : 'N/A'}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">strength</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
