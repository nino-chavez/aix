/**
 * Brand Intelligence Dashboard
 *
 * Manage brand watchlist and view brand mentions, sentiment, and visibility scores.
 */

import { Metadata } from 'next';
import type { Suspense } from 'react';
import { BrandWatchlist } from '@/components/brands/BrandWatchlist';
import { BrandStats } from '@/components/brands/BrandStats';
import { TopBrandsList } from '@/components/brands/TopBrandsList';
import { NarrativeTrends } from '@/components/brands/NarrativeTrends';
import { BrandQueryInsights } from '@/components/brands/BrandQueryInsights';
import { NarrativeQueryCorrelation } from '@/components/brands/NarrativeQueryCorrelation';

export const metadata: Metadata = {
  title: 'Brand Intelligence | AEO/GEO Platform',
  description:
    'Track brand mentions, sentiment, and visibility in LLM responses',
};

export const dynamic = 'force-dynamic';

export default async function BrandsPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Brand Intelligence
        </h1>
        <p className="mt-2 text-muted-foreground">
          Track how your brand and competitors appear in AI-generated responses.
        </p>
      </div>

      {/* Stats Overview */}
      <Suspense
        fallback={
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        }
      >
        <BrandStats />
      </Suspense>

      {/* Top Brands by Visibility */}
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-lg bg-muted" />
        }
      >
        <TopBrandsList />
      </Suspense>

      {/* Trending Narratives */}
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-lg bg-muted" />
        }
      >
        <NarrativeTrends />
      </Suspense>

      {/* Integrated Insights Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Brand Query Insights */}
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-lg bg-muted" />
          }
        >
          <BrandQueryInsights />
        </Suspense>

        {/* Narrative Query Correlation */}
        <Suspense
          fallback={
            <div className="h-96 animate-pulse rounded-lg bg-muted" />
          }
        >
          <NarrativeQueryCorrelation />
        </Suspense>
      </div>

      {/* Brand Watchlist Management */}
      <Suspense
        fallback={
          <div className="h-96 animate-pulse rounded-lg bg-muted" />
        }
      >
        <BrandWatchlist />
      </Suspense>
    </div>
  );
}
