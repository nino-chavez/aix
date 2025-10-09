/**
 * Brand Query Insights Component
 *
 * Correlates brand mentions with query volumes to show which queries
 * drive brand visibility.
 */

import { getBrands } from '@/app/actions/brands';
import { getTopQuerysByVolume } from '@/app/actions/query-volumes';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Search, TrendingUp, Award } from 'lucide-react';

function formatVolume(volume: number): string {
  if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
  if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
  return volume.toString();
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

export async function BrandQueryInsights() {
  const brandsResult = await getBrands();
  const queriesResult = await getTopQuerysByVolume(undefined, 20, 0.4);

  if (!brandsResult.success || !queriesResult.success) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Brand Query Insights</CardTitle>
          <CardDescription>
            Which queries drive brand visibility
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Failed to load insights data
          </p>
        </CardContent>
      </Card>
    );
  }

  const brands = brandsResult.data || [];
  const queries = queriesResult.data || [];

  // Filter queries with high volume and categorize by opportunity
  const highOpportunityQueries = queries.filter(
    (q) =>
      q.estimated_monthly_volume &&
      q.estimated_monthly_volume > 1000 &&
      q.confidence_score &&
      q.confidence_score > 0.5
  );

  if (highOpportunityQueries.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Brand Query Insights</CardTitle>
          <CardDescription>
            Which queries drive brand visibility
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Search className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No high-opportunity queries yet. Run more queries to build insights.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Categorize queries by strategic value
  const comparisonQueries = highOpportunityQueries.filter(
    (q) => q.query_category === 'product_comparison'
  );
  const bestOfQueries = highOpportunityQueries.filter(
    (q) => q.query_category === 'best_of'
  );
  const alternativesQueries = highOpportunityQueries.filter(
    (q) => q.query_category === 'alternatives'
  );

  const yourBrands = brands.filter((b) => b.is_your_brand);
  const competitors = brands.filter((b) => b.is_competitor);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Brand Query Insights</CardTitle>
        <CardDescription>
          High-volume queries where brand positioning matters most
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-lg border bg-blue-50 p-4">
            <div className="flex items-center gap-2 text-blue-600 mb-2">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-medium">Comparison Queries</span>
            </div>
            <div className="text-2xl font-bold text-blue-900">
              {comparisonQueries.length}
            </div>
            <p className="text-xs text-blue-700 mt-1">
              Direct brand comparisons
            </p>
          </div>

          <div className="rounded-lg border bg-purple-50 p-4">
            <div className="flex items-center gap-2 text-purple-600 mb-2">
              <Award className="h-4 w-4" />
              <span className="text-sm font-medium">Best-Of Queries</span>
            </div>
            <div className="text-2xl font-bold text-purple-900">
              {bestOfQueries.length}
            </div>
            <p className="text-xs text-purple-700 mt-1">
              Ranking opportunities
            </p>
          </div>

          <div className="rounded-lg border bg-orange-50 p-4">
            <div className="flex items-center gap-2 text-orange-600 mb-2">
              <Search className="h-4 w-4" />
              <span className="text-sm font-medium">Alternatives Queries</span>
            </div>
            <div className="text-2xl font-bold text-orange-900">
              {alternativesQueries.length}
            </div>
            <p className="text-xs text-orange-700 mt-1">
              Replacement searches
            </p>
          </div>
        </div>

        {/* Strategic Recommendations */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold">High-Priority Queries</h4>
            <span className="text-xs text-muted-foreground">
              Top 10 by volume
            </span>
          </div>

          <div className="space-y-3">
            {highOpportunityQueries.slice(0, 10).map((query, index) => (
              <div
                key={query.id}
                className="flex items-start justify-between gap-4 rounded-lg border p-3 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary mt-0.5">
                    {index + 1}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">
                      {query.query_text}
                    </p>
                    <div className="flex items-center gap-2 flex-wrap">
                      {query.query_category && (
                        <Badge
                          variant="outline"
                          className={`text-xs ${getCategoryColor(query.query_category)}`}
                        >
                          {formatCategory(query.query_category)}
                        </Badge>
                      )}
                      {query.is_trending && (
                        <Badge variant="default" className="text-xs">
                          Trending
                        </Badge>
                      )}
                      {query.confidence_score && query.confidence_score >= 0.7 && (
                        <Badge variant="secondary" className="text-xs">
                          High Confidence
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold text-primary">
                    {formatVolume(query.estimated_monthly_volume || 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    searches/mo
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strategic Guidance */}
        {yourBrands.length > 0 && (
          <div className="rounded-lg border bg-blue-50 p-4">
            <h4 className="text-sm font-semibold text-blue-900 mb-2">
              Strategic Recommendations
            </h4>
            <ul className="space-y-2 text-sm text-blue-800">
              {comparisonQueries.length > 0 && (
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>
                    Focus on <strong>{comparisonQueries.length} comparison
                    queries</strong> to position {yourBrands[0].brand_name} against{' '}
                    {competitors.length > 0
                      ? `${competitors[0].brand_name}`
                      : 'competitors'}
                  </span>
                </li>
              )}
              {bestOfQueries.length > 0 && (
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>
                    Target <strong>{bestOfQueries.length} &ldquo;best-of&rdquo; queries</strong>{' '}
                    to improve ranking visibility
                  </span>
                </li>
              )}
              {alternativesQueries.length > 0 && (
                <li className="flex items-start gap-2">
                  <span className="text-blue-600 mt-0.5">•</span>
                  <span>
                    Monitor <strong>{alternativesQueries.length} alternative
                    searches</strong> where users are seeking replacements
                  </span>
                </li>
              )}
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>
                  Total opportunity: <strong>{formatVolume(
                    highOpportunityQueries.reduce(
                      (sum, q) => sum + (q.estimated_monthly_volume || 0),
                      0
                    )
                  )} monthly searches</strong> across these query types
                </span>
              </li>
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
