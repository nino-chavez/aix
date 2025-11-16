/**
 * Provider Metrics Content
 * Server component that loads provider metrics data
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { getProviderMetrics } from '@/app/actions/analytics';
import { ProviderPerformanceMatrix } from '@/components/dashboard/analytics/ProviderPerformanceMatrix';
import { CostQualityScatterPlot } from '@/components/dashboard/analytics/CostQualityScatterPlot';
import type { AnalyticsPeriodKey } from '@/lib/analytics/periods';

interface ProviderMetricsContentProps {
  periodKey: AnalyticsPeriodKey;
  brandId?: string | null;
}

async function ProviderMetricsData({ periodKey, brandId }: ProviderMetricsContentProps) {
  const metricsResult = await getProviderMetrics({ periodKey, brandId: brandId || undefined });

  if (!metricsResult.success || !metricsResult.data) {
    return (
      <div className="flex items-center justify-center h-64 text-white/70">
        Failed to load provider metrics
      </div>
    );
  }

  return (
    <>
      {/* Provider Performance Matrix */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-semibold text-white">Performance Matrix</h2>
          <p className="text-white/60 text-sm mt-1">
            Comprehensive metrics for each provider including citations, costs, latency, and domain
            diversity
          </p>
        </div>
        <div className="p-6">
          <ProviderPerformanceMatrix data={metricsResult.data} />
        </div>
      </div>

      {/* Cost vs Quality Scatter Plot */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-semibold text-white">Cost vs. Quality Analysis</h2>
          <p className="text-white/60 text-sm mt-1">
            Visual comparison of cost efficiency and citation quality. Larger bubbles indicate
            higher domain diversity.
          </p>
        </div>
        <div className="p-6 h-[400px]">
          <CostQualityScatterPlot data={metricsResult.data} />
        </div>
      </div>
    </>
  );
}

function ProviderMetricsSkeleton() {
  return (
    <>
      {/* Matrix Skeleton */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <div className="h-6 w-48 bg-white/10 rounded animate-pulse mb-2" />
          <div className="h-4 w-96 bg-white/10 rounded animate-pulse" />
        </div>
        <div className="p-6">
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 bg-white/5 rounded animate-pulse" />
            ))}
          </div>
        </div>
      </div>

      {/* Chart Skeleton */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <div className="h-6 w-48 bg-white/10 rounded animate-pulse mb-2" />
          <div className="h-4 w-96 bg-white/10 rounded animate-pulse" />
        </div>
        <div className="p-6 h-[400px]">
          <div className="h-full bg-white/5 rounded animate-pulse" />
        </div>
      </div>
    </>
  );
}

export function ProviderMetricsContent({ periodKey, brandId }: ProviderMetricsContentProps) {
  return (
    <Suspense fallback={<ProviderMetricsSkeleton />}>
      <ProviderMetricsData periodKey={periodKey} brandId={brandId} />
    </Suspense>
  );
}

