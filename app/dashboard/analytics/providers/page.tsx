/**
 * Provider Comparison Page
 * Detailed comparison of LLM provider performance metrics
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { getProviderMetrics } from '@/app/actions/analytics';
import { ProviderPerformanceMatrix } from '@/components/dashboard/analytics/ProviderPerformanceMatrix';
import { CostQualityScatterPlot } from '@/components/dashboard/analytics/CostQualityScatterPlot';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function ProviderComparisonPage() {
  const metricsResult = await getProviderMetrics();

  if (!metricsResult.success || !metricsResult.data) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          Failed to load provider metrics
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Back Navigation */}
      <Link
        href="/dashboard/analytics"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Provider Comparison
        </h1>
        <p className="text-muted-foreground mt-1">
          Detailed performance metrics and cost analysis across all LLM providers
        </p>
      </div>

      {/* Provider Performance Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Matrix</CardTitle>
          <CardDescription>
            Comprehensive metrics for each provider including citations, costs, latency, and domain diversity
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<MatrixSkeleton />}>
            <ProviderPerformanceMatrix data={metricsResult.data} />
          </Suspense>
        </CardContent>
      </Card>

      {/* Cost vs Quality Scatter Plot */}
      <Card>
        <CardHeader>
          <CardTitle>Cost vs. Quality Analysis</CardTitle>
          <CardDescription>
            Visual comparison of cost efficiency and citation quality. Larger bubbles indicate higher domain diversity.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-[400px]">
          <Suspense fallback={<ChartSkeleton />}>
            <CostQualityScatterPlot data={metricsResult.data} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function MatrixSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 bg-muted rounded animate-pulse" />
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return <div className="h-full bg-muted rounded animate-pulse" />;
}
