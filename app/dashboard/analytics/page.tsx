/**
 * Analytics Dashboard - Main Page
 * Displays citation analytics, provider comparisons, and trends
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import {
  getDashboardSummary,
  getTopDomains,
  getProviderMetrics,
  getCitationTrends,
} from '@/app/actions/analytics';
import { MetricsCard } from '@/components/dashboard/analytics/MetricsCard';
import { TopDomainsChart } from '@/components/dashboard/analytics/TopDomainsChart';
import { ProviderComparisonChart } from '@/components/dashboard/analytics/ProviderComparisonChart';
import { CitationTrendsChart } from '@/components/dashboard/analytics/CitationTrendsChart';
import { AnalyticsHeader } from '@/components/dashboard/analytics/AnalyticsHeader';
import {
  BarChart3Icon,
  TrendingUpIcon,
  DollarSignIcon,
  ActivityIcon,
} from 'lucide-react';

// Loading skeleton components
function MetricsCardSkeleton() {
  return (
    <div className="rounded-lg border bg-card p-6 shadow-sm animate-pulse">
      <div className="h-4 w-24 bg-muted rounded" />
      <div className="mt-3 h-8 w-32 bg-muted rounded" />
      <div className="mt-3 h-4 w-20 bg-muted rounded" />
    </div>
  );
}

// Metrics Cards Section
async function MetricsCards() {
  const result = await getDashboardSummary();

  if (!result.success || !result.data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6">
        <p className="text-red-800">Failed to load dashboard metrics</p>
      </div>
    );
  }

  const { data } = result;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <MetricsCard
        label="Total Citations"
        value={data.totalCitations.toLocaleString()}
        subtitle={`from ${data.totalQueries} queries`}
        trend={data.citationGrowth}
        trendLabel="vs prev period"
        icon={<BarChart3Icon className="h-5 w-5" />}
      />

      <MetricsCard
        label="Avg Cost per Query"
        value={`$${data.avgCostPerQuery.toFixed(4)}`}
        subtitle="across all providers"
        trend={data.costTrend}
        trendLabel="vs prev period"
        icon={<DollarSignIcon className="h-5 w-5" />}
      />

      <MetricsCard
        label="Top Domain"
        value={data.topDomain}
        subtitle={`${data.topDomainCitations.toLocaleString()} citations`}
        icon={<TrendingUpIcon className="h-5 w-5" />}
      />

      <MetricsCard
        label="Active Providers"
        value={`${data.activeProviders}/4`}
        subtitle="All systems operational"
        icon={<ActivityIcon className="h-5 w-5" />}
      />
    </div>
  );
}

// Top Domains Chart Section
async function TopDomainsSection() {
  const result = await getTopDomains(20);

  if (!result.success || !result.data) {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h3 className="text-lg font-semibold mb-4">Top Domains</h3>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          Failed to load domain data
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card p-6">
      <h3 className="text-lg font-semibold mb-4">Top Domains</h3>
      <TopDomainsChart data={result.data} />
    </div>
  );
}

// Provider Comparison Section
async function ProviderComparisonSection() {
  const result = await getProviderMetrics();

  if (!result.success || !result.data) {
    return (
      <div className="rounded-lg border bg-card p-6">
        <h3 className="text-lg font-semibold mb-4">Provider Comparison</h3>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          Failed to load provider data
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card p-6">
      <h3 className="text-lg font-semibold mb-4">Provider Comparison</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Normalized comparison across key metrics (0-100 scale)
      </p>
      <ProviderComparisonChart data={result.data} />
    </div>
  );
}

// Citation Trends Section
async function CitationTrendsSection() {
  const result = await getCitationTrends(30);

  if (!result.success || !result.data) {
    return (
      <div className="rounded-lg border bg-card p-6 md:col-span-2">
        <h3 className="text-lg font-semibold mb-4">Citation Trends</h3>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          Failed to load trend data
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card p-6 md:col-span-2">
      <h3 className="text-lg font-semibold mb-4">Citation Trends (Last 30 Days)</h3>
      <CitationTrendsChart data={result.data} />
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Page Header */}
      <AnalyticsHeader />

      {/* Metrics Cards */}
      <Suspense
        fallback={
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <MetricsCardSkeleton />
            <MetricsCardSkeleton />
            <MetricsCardSkeleton />
            <MetricsCardSkeleton />
          </div>
        }
      >
        <MetricsCards />
      </Suspense>

      {/* Charts Section */}
      <div className="grid gap-6 md:grid-cols-2">
        <Suspense
          fallback={
            <div className="rounded-lg border bg-card p-6 animate-pulse">
              <div className="h-6 w-32 bg-muted rounded mb-4" />
              <div className="h-64 bg-muted rounded" />
            </div>
          }
        >
          <TopDomainsSection />
        </Suspense>

        <Suspense
          fallback={
            <div className="rounded-lg border bg-card p-6 animate-pulse">
              <div className="h-6 w-40 bg-muted rounded mb-4" />
              <div className="h-64 bg-muted rounded" />
            </div>
          }
        >
          <ProviderComparisonSection />
        </Suspense>

        <Suspense
          fallback={
            <div className="rounded-lg border bg-card p-6 md:col-span-2 animate-pulse">
              <div className="h-6 w-48 bg-muted rounded mb-4" />
              <div className="h-64 bg-muted rounded" />
            </div>
          }
        >
          <CitationTrendsSection />
        </Suspense>
      </div>
    </div>
  );
}
