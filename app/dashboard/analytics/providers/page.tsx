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

export default async function ProviderComparisonPage() {
  const metricsResult = await getProviderMetrics();

  if (!metricsResult.success || !metricsResult.data) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center justify-center h-64 text-white/70">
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
        className="inline-flex items-center text-sm text-white/70 hover:text-white"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Provider Comparison
        </h1>
        <p className="text-white/70 mt-1">
          Detailed performance metrics and cost analysis across all LLM providers
        </p>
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
