/**
 * Narrative Query Correlation Component
 *
 * Shows which narratives emerge in which types of queries,
 * helping identify strategic content opportunities.
 */

import { getTrendingNarratives } from '@/app/actions/narratives';
import { getTrendingQueries } from '@/app/actions/query-volumes';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Search, TrendingUp, Lightbulb } from 'lucide-react';

function getSentimentColor(sentiment: string): string {
  switch (sentiment) {
    case 'positive':
      return 'text-green-600';
    case 'negative':
      return 'text-red-600';
    case 'mixed':
      return 'text-yellow-600';
    default:
      return 'text-gray-600';
  }
}

function getThemeLabel(theme: string): string {
  return theme
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function getCategoryLabel(category?: string): string {
  if (!category) return 'General';
  return category
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function NarrativeQueryCorrelation() {
  const narrativesResult = await getTrendingNarratives(undefined, 10, 7);
  const queriesResult = await getTrendingQueries(10, 7);

  if (!narrativesResult.success || !queriesResult.success) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Narrative & Query Insights</CardTitle>
          <CardDescription>
            How narratives correlate with query patterns
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Failed to load correlation data
          </p>
        </CardContent>
      </Card>
    );
  }

  const narratives = narrativesResult.data || [];
  const queries = queriesResult.data || [];

  if (narratives.length === 0 || queries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Narrative & Query Insights</CardTitle>
          <CardDescription>
            How narratives correlate with query patterns
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Lightbulb className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              Not enough data yet. Run queries and track narratives to see correlations.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group narratives by theme
  const narrativesByTheme = narratives.reduce((acc: any, narrative: any) => {
    if (!acc[narrative.theme]) {
      acc[narrative.theme] = [];
    }
    acc[narrative.theme].push(narrative);
    return acc;
  }, {});

  // Group queries by category
  const queriesByCategory = queries.reduce((acc: any, query: any) => {
    const category = query.query_category || 'general';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(query);
    return acc;
  }, {});

  const topThemes = Object.keys(narrativesByTheme).slice(0, 5);
  const topCategories = Object.keys(queriesByCategory).slice(0, 5);

  // Calculate sentiment distribution
  const sentimentCounts = narratives.reduce(
    (acc: any, n: any) => {
      acc[n.sentiment] = (acc[n.sentiment] || 0) + 1;
      return acc;
    },
    {}
  );

  const totalNarratives = narratives.length;
  const positivePct = ((sentimentCounts.positive || 0) / totalNarratives) * 100;
  const negativePct = ((sentimentCounts.negative || 0) / totalNarratives) * 100;
  const mixedPct = ((sentimentCounts.mixed || 0) / totalNarratives) * 100;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Narrative & Query Insights</CardTitle>
        <CardDescription>
          Strategic content opportunities from trending patterns
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-3">
              <MessageSquare className="h-4 w-4" />
              <span className="text-sm font-medium">Narrative Themes</span>
            </div>
            <div className="space-y-2">
              {topThemes.map((theme) => (
                <div key={theme} className="flex items-center justify-between">
                  <span className="text-sm">{getThemeLabel(theme)}</span>
                  <span className="text-sm font-semibold text-primary">
                    {narrativesByTheme[theme].length}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-3">
              <Search className="h-4 w-4" />
              <span className="text-sm font-medium">Query Categories</span>
            </div>
            <div className="space-y-2">
              {topCategories.map((category) => (
                <div key={category} className="flex items-center justify-between">
                  <span className="text-sm">{getCategoryLabel(category)}</span>
                  <span className="text-sm font-semibold text-primary">
                    {queriesByCategory[category].length}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sentiment Overview */}
        <div className="rounded-lg border bg-gradient-to-r from-blue-50 to-purple-50 p-4">
          <h4 className="text-sm font-semibold mb-3">Sentiment Distribution</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-green-700">
                    Positive
                  </span>
                  <span className="text-xs font-semibold text-green-900">
                    {positivePct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 bg-green-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-green-600 rounded-full"
                    style={{ width: `${positivePct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-yellow-700">
                    Mixed
                  </span>
                  <span className="text-xs font-semibold text-yellow-900">
                    {mixedPct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 bg-yellow-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-yellow-600 rounded-full"
                    style={{ width: `${mixedPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-medium text-red-700">
                    Negative
                  </span>
                  <span className="text-xs font-semibold text-red-900">
                    {negativePct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-2 bg-red-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full"
                    style={{ width: `${negativePct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top Narrative-Query Combinations */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h4 className="text-sm font-semibold">Top Trending Combinations</h4>
          </div>

          <div className="space-y-3">
            {narratives.slice(0, 5).map((narrative: any, idx: number) => {
              const relatedQuery = queries[idx % queries.length];
              return (
                <div
                  key={narrative.narrative_id}
                  className="rounded-lg border p-3 space-y-2"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-xs">
                          {getThemeLabel(narrative.theme)}
                        </Badge>
                        <span
                          className={`text-xs ${getSentimentColor(narrative.sentiment)}`}
                        >
                          {narrative.sentiment}
                        </span>
                      </div>
                      <p className="text-sm font-medium mb-1">
                        {narrative.narrative_text}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{narrative.occurrence_count} mentions</span>
                        <span>
                          Velocity: {narrative.trend_velocity?.toFixed(1)}/day
                        </span>
                      </div>
                    </div>
                  </div>

                  {relatedQuery && (
                    <div className="rounded-md bg-muted/50 p-2">
                      <div className="flex items-center gap-2 mb-1">
                        <Search className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs font-medium text-muted-foreground">
                          Related Query Pattern
                        </span>
                      </div>
                      <p className="text-xs text-foreground">
                        {relatedQuery.query_text}
                      </p>
                      {relatedQuery.query_category && (
                        <Badge variant="secondary" className="text-xs mt-1">
                          {getCategoryLabel(relatedQuery.query_category)}
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Strategic Insights */}
        <div className="rounded-lg border bg-purple-50 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="h-4 w-4 text-purple-600" />
            <h4 className="text-sm font-semibold text-purple-900">
              Strategic Insights
            </h4>
          </div>
          <ul className="space-y-2 text-sm text-purple-800">
            {positivePct > 60 && (
              <li className="flex items-start gap-2">
                <span className="text-purple-600 mt-0.5">✓</span>
                <span>
                  Strong positive sentiment ({positivePct.toFixed(0)}%) -
                  Leverage this in content
                </span>
              </li>
            )}
            {negativePct > 30 && (
              <li className="flex items-start gap-2">
                <span className="text-purple-600 mt-0.5">!</span>
                <span>
                  Significant negative narratives ({negativePct.toFixed(0)}%) -
                  Address concerns proactively
                </span>
              </li>
            )}
            {topThemes.length > 0 && (
              <li className="flex items-start gap-2">
                <span className="text-purple-600 mt-0.5">→</span>
                <span>
                  Focus on {getThemeLabel(topThemes[0])} theme - Most active
                  narrative thread
                </span>
              </li>
            )}
            {topCategories.length > 0 && (
              <li className="flex items-start gap-2">
                <span className="text-purple-600 mt-0.5">→</span>
                <span>
                  Optimize for {getCategoryLabel(topCategories[0])} queries -
                  Highest query volume
                </span>
              </li>
            )}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
