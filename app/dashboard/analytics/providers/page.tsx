/**
 * Provider Comparison Page
 * Detailed comparison of LLM provider performance metrics
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'AIQ - Provider Comparison',
};

import { AnalyticsPeriodControls } from '@/components/dashboard/analytics/AnalyticsPeriodControls';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { ProviderMetricsContent } from '@/components/dashboard/analytics/providers/ProviderMetricsContent';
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

  return (
    <div className="space-y-6 p-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Analytics', href: '/dashboard/analytics' },
          { label: 'Providers' },
        ]}
      />

      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-white">Provider Comparison</h1>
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

      {/* Provider Metrics Content - Loaded with Suspense for progressive rendering */}
      <ProviderMetricsContent periodKey={periodKey} brandId={brandId} />
    </div>
  );
}
