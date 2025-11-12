/**
 * Provider Comparison Page
 * Detailed comparison of LLM provider performance metrics
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'AIQ - Provider Comparison',
};

import { Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { getProviderMetrics } from '@/app/actions/analytics';
import { ProviderPerformanceMatrix } from '@/components/dashboard/analytics/ProviderPerformanceMatrix';
import { CostQualityScatterPlot } from '@/components/dashboard/analytics/CostQualityScatterPlot';
import { AnalyticsPeriodControls } from '@/components/dashboard/analytics/AnalyticsPeriodControls';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import { resolveAnalyticsPeriod } from '@/lib/analytics/periods';

export default async function ProviderComparisonPage({
  searchParams,
}: {
  searchParams: Promise<{
    period?: string;
    compare?: string;
    brand?: string;
  }>;
}) {
  const params = await searchParams;
  const periodOption = resolveAnalyticsPeriod(params?.period || null);
  const periodKey = periodOption.key;
  const compareParam = params?.compare;
  const compare = compareParam ? compareParam === 'true' : true;
  const brandId = params?.brand;

  const metricsResult = await getProviderMetrics({ periodKey, brandId: brandId || undefined });

  if (!metricsResult.success || !metricsResult.data) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-center h-64 text-white/70">
          Failed to load provider metrics
        </div>
      </div>
    );
  }

  const queryParams = new URLSearchParams();
  if (periodKey !== '30d') {
    queryParams.set('period', periodKey);
  }
  if (!compare) {
    queryParams.set('compare', 'false');
  }
  if (brandId) {
    queryParams.set('brand', brandId);
  }
  const preservedQuery = queryParams.toString();
  const backHref = preservedQuery
    ? `/dashboard/analytics?${preservedQuery}`
    : '/dashboard/analytics';

  return (
    <div className="space-y-6 p-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Back Navigation */}
      <Link
        href={backHref}
        className="inline-flex items-center text-sm text-white/70 hover:text-white"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Provider Comparison
        </h1>
        <div className="flex flex-col items-start gap-2 sm:items-end sm:text-right">
          <p className="text-white/70 mt-1">
            Detailed performance metrics and cost analysis across all LLM providers
          </p>
          <p className="text-xs uppercase tracking-wide text-white/50">
            Viewing {periodOption.label.toLowerCase()}
          </p>
          <AnalyticsPeriodControls periodKey={periodKey} compare={compare} />
        </div>
      </div>

      {/* Provider Performance Matrix */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-semibold text-white">Performance Matrix</h2>
          <p className="text-white/60 text-sm mt-1">
            Comprehensive metrics for each provider including citations, costs, latency, and domain diversity
          </p>
        </div>
        <div className="p-6">
          <Suspense fallback={<MatrixSkeleton />}>
            <ProviderPerformanceMatrix data={metricsResult.data} />
          </Suspense>
        </div>
      </div>

      {/* Cost vs Quality Scatter Plot */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-semibold text-white">Cost vs. Quality Analysis</h2>
          <p className="text-white/60 text-sm mt-1">
            Visual comparison of cost efficiency and citation quality. Larger bubbles indicate higher domain diversity.
          </p>
        </div>
        <div className="p-6 h-[400px]">
          <Suspense fallback={<ChartSkeleton />}>
            <CostQualityScatterPlot data={metricsResult.data} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function MatrixSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="h-16 bg-white/5 rounded animate-pulse" />
      ))}
    </div>
  );
}

function ChartSkeleton() {
  return <div className="h-full bg-white/5 rounded animate-pulse" />;
}
