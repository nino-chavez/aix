/**
 * Top Brands List Component
 *
 * Display brands ranked by visibility score.
 */

import { getTopBrands } from '@/app/actions/brands';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Trophy, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TopBrand {
  brand_id: string;
  brand_name: string;
  is_your_brand: boolean;
  is_competitor: boolean;
  visibility_data: {
    score: number;
    mention_count: number;
    citation_count: number;
    citation_rate: number;
    avg_sentiment: number;
    grade: string;
  };
}

function getGradeColor(grade: string): string {
  if (grade.startsWith('A')) return 'text-green-600';
  if (grade.startsWith('B')) return 'text-blue-600';
  if (grade.startsWith('C')) return 'text-yellow-600';
  if (grade.startsWith('D')) return 'text-orange-600';
  return 'text-red-600';
}

function getSentimentIcon(avgSentiment: number) {
  if (avgSentiment > 0.3) return <TrendingUp className="h-4 w-4 text-green-600" />;
  if (avgSentiment < -0.3) return <TrendingDown className="h-4 w-4 text-red-600" />;
  return <Minus className="h-4 w-4 text-gray-600" />;
}

export async function TopBrandsList() {
  const result = await getTopBrands(10);

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Brands by Visibility</CardTitle>
          <CardDescription>
            Ranked by mention frequency, citations, and sentiment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load top brands'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const brands = result.data;

  if (brands.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top Brands by Visibility</CardTitle>
          <CardDescription>
            Ranked by mention frequency, citations, and sentiment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Trophy className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No brand mentions yet. Add brands to your watchlist and run some
              queries to see visibility scores.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top Brands by Visibility</CardTitle>
        <CardDescription>
          Ranked by mention frequency, citations, and sentiment
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {brands.map((brand: TopBrand, index: number) => {
            const visibilityData = brand.visibility_data;
            const score = visibilityData.score;
            const grade = visibilityData.grade;
            const mentionCount = visibilityData.mention_count;
            const citationRate = visibilityData.citation_rate;
            const avgSentiment = visibilityData.avg_sentiment;

            return (
              <div
                key={brand.brand_id}
                className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
              >
                <div className="flex items-center gap-4">
                  {/* Rank */}
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted font-semibold">
                    {index + 1}
                  </div>

                  {/* Brand Info */}
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{brand.brand_name}</h3>
                      {brand.is_your_brand && (
                        <Badge variant="default" className="text-xs">
                          Your Brand
                        </Badge>
                      )}
                      {brand.is_competitor && (
                        <Badge variant="secondary" className="text-xs">
                          Competitor
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>{mentionCount} mentions</span>
                      <span>{citationRate}% cited</span>
                      <span className="flex items-center gap-1">
                        {getSentimentIcon(avgSentiment)}
                        Sentiment: {avgSentiment.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Score */}
                <div className="text-right">
                  <div className={`text-2xl font-bold ${getGradeColor(grade)}`}>
                    {grade}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {score.toFixed(1)}/100
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
