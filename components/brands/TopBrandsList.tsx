/**
 * Top Brands List Component
 *
 * Display brands ranked by visibility score.
 */

import { getBrandPerformanceMetrics } from '@/app/actions/brands';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Trophy,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BellRing,
} from 'lucide-react';
import { cn } from '@/lib/utils';

function formatDelta(delta: number): { label: string; className: string; icon: React.ReactNode } {
  if (!Number.isFinite(delta) || Math.abs(delta) < 0.0001) {
    return { label: '0%', className: 'text-muted-foreground', icon: <Minus className="h-3 w-3 text-muted-foreground" /> };
  }

  if (delta > 0) {
    return {
      label: `+${delta.toFixed(1)}%`,
      className: 'text-green-500',
      icon: <ArrowUpRight className="h-3 w-3 text-green-500" />,
    };
  }

  return {
    label: `${delta.toFixed(1)}%`,
    className: 'text-red-500',
    icon: <ArrowDownRight className="h-3 w-3 text-red-500" />,
  };
}

function formatSentiment(score: number): string {
  if (score === 0) return 'Neutral';
  if (score > 0.25) return 'Positive';
  if (score < -0.25) return 'Negative';
  return score > 0 ? 'Slightly Positive' : 'Slightly Negative';
}

export async function TopBrandsList() {
  const result = await getBrandPerformanceMetrics(10);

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
        <CardTitle>Brand Performance</CardTitle>
        <CardDescription>
          Mentions, citations, share of voice, and alert status (last 7 days)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {brands.map((brand, index: number) => {
            const mentionDelta = formatDelta(brand.mentionDelta);
            const citationDelta = formatDelta(brand.citationDelta);
            const sentimentLabel = formatSentiment(brand.avgSentiment);

            return (
              <div
                key={brand.brandId}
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
                      <h3 className="font-semibold">{brand.brandName}</h3>
                      {brand.isYourBrand && (
                        <Badge variant="default" className="text-xs">
                          Your Brand
                        </Badge>
                      )}
                      {brand.isCompetitor && (
                        <Badge variant="secondary" className="text-xs">
                          Competitor
                        </Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1 font-medium text-foreground">
                        {brand.mentionCount} mentions
                        <span className={cn('flex items-center gap-1 text-xs', mentionDelta.className)}>
                          {mentionDelta.icon}
                          {mentionDelta.label}
                        </span>
                      </span>
                      <span className="flex items-center gap-1">
                        {brand.citationCount} citations
                        <span className={cn('flex items-center gap-1 text-xs', citationDelta.className)}>
                          {citationDelta.icon}
                          {citationDelta.label}
                        </span>
                      </span>
                      <span className="text-xs uppercase tracking-wide">
                        Avg Sentiment: {sentimentLabel} ({brand.avgSentiment.toFixed(2)})
                      </span>
                    </div>
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Share of Voice</span>
                        <span className="font-semibold text-foreground">{brand.shareOfVoice.toFixed(1)}%</span>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-muted">
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{ width: `${Math.min(brand.shareOfVoice, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Indicators */}
                <div className="text-right">
                  <div className="flex items-center justify-end gap-2 text-sm">
                    {brand.alertsOpen > 0 && (
                      <span className="flex items-center gap-1 text-amber-500 font-medium text-xs">
                        <BellRing className="h-3 w-3" />
                        {brand.alertsOpen} alert{brand.alertsOpen === 1 ? '' : 's'}
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground mt-2">
                    Previous mentions: {brand.mentionPrevious}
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
