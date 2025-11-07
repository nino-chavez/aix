/**
 * Analytics Dashboard - Main Page
 * Displays citation analytics, provider comparisons, and trends
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import dynamicImport from 'next/dynamic';
import Link from 'next/link';
import {
  getDashboardSummary,
  getTopDomains,
  getProviderMetrics,
  getCitationTrends,
} from '@/app/actions/analytics';
import { MetricsCard } from '@/components/dashboard/analytics/MetricsCard';
import { AnalyticsHeader } from '@/components/dashboard/analytics/AnalyticsHeader';
import { TrendingQueries } from '@/components/queries/TrendingQueries';
import { TopQueriesByVolume } from '@/components/queries/TopQueriesByVolume';
import { SubNav } from '@/components/navigation/SubNav';
import {
  BarChart3Icon,
  TrendingUpIcon,
  DollarSignIcon,
  ActivityIcon,
} from 'lucide-react';
import { AnalyticsExportButton } from '@/components/dashboard/analytics/AnalyticsExportButton';

const analyticsSubNav = [
  { href: '/dashboard/analytics', label: 'Overview' },
  { href: '/dashboard/analytics/providers', label: 'Providers' },
  { href: '/dashboard/analytics/queries', label: 'Queries' },
  { href: '/dashboard/analytics/citations', label: 'Citations' },
  { href: '/dashboard/analytics/competitive', label: 'Competitive' },
];

// Dynamic imports for chart components (Phase 1 Performance Optimization)
// Reduces initial bundle size by code-splitting chart components
const TopDomainsChart = dynamicImport(
  () => import('@/components/dashboard/analytics/TopDomainsChart').then(mod => ({ default: mod.TopDomainsChart }))
);

const ProviderComparisonChart = dynamicImport(
  () => import('@/components/dashboard/analytics/ProviderComparisonChart').then(mod => ({ default: mod.ProviderComparisonChart }))
);

const CitationTrendsChart = dynamicImport(
  () => import('@/components/dashboard/analytics/CitationTrendsChart').then(mod => ({ default: mod.CitationTrendsChart }))
);

// Loading skeleton components
function MetricsCardSkeleton() {
  return (
    <div className="shimmer rounded-xl border bg-card p-6">
      <div className="mb-4 h-10 w-10 rounded-lg bg-muted/50 animate-pulse" />
      <div className="h-3 w-24 bg-muted/50 rounded animate-pulse" />
      <div className="mt-3 h-8 w-32 bg-muted/50 rounded animate-pulse" />
      <div className="mt-2 h-3 w-20 bg-muted/50 rounded animate-pulse" />
    </div>
  );
}

function ChartSkeleton() {
  return (
    <div className="shimmer rounded-xl border bg-card p-6">
      <div className="h-6 w-32 bg-muted/50 rounded mb-4 animate-pulse" />
      <div className="h-64 bg-muted/50 rounded animate-pulse" />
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
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <MetricsCard
        index={0}
        label="Total Citations"
        value={data.totalCitations.toLocaleString()}
        subtitle={`from ${data.totalQueries} queries`}
        trend={data.citationGrowth}
        trendLabel="vs prev period"
        icon={<BarChart3Icon className="h-5 w-5" />}
      />

      <MetricsCard
        index={1}
        label="Avg Cost per Query"
        value={`$${data.avgCostPerQuery.toFixed(4)}`}
        subtitle="across all providers"
        trend={data.costTrend}
        trendLabel="vs prev period"
        icon={<DollarSignIcon className="h-5 w-5" />}
      />

      <MetricsCard
        index={2}
        label="Top Domain"
        value={data.topDomain}
        subtitle={`${data.topDomainCitations.toLocaleString()} citations`}
        icon={<TrendingUpIcon className="h-5 w-5" />}
      />

      <MetricsCard
        index={3}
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
    <>
      {/* Sub Navigation */}
      <SubNav items={analyticsSubNav} />

      <div className="py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Page Header */}
        <div className="flex items-start justify-between">
          <AnalyticsHeader />
          <AnalyticsExportButton />
        </div>

      {/* Metrics Cards */}
      <Suspense
        fallback={
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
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
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <Suspense fallback={<ChartSkeleton />}>
          <TopDomainsSection />
        </Suspense>

        <Suspense fallback={<ChartSkeleton />}>
          <ProviderComparisonSection />
        </Suspense>

        <Suspense fallback={<div className="lg:col-span-2"><ChartSkeleton /></div>}>
          <CitationTrendsSection />
        </Suspense>
      </div>

      {/* Query Volume Insights Section */}
      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <Suspense fallback={<ChartSkeleton />}>
          <TrendingQueries limit={10} />
        </Suspense>

        <Suspense fallback={<ChartSkeleton />}>
          <TopQueriesByVolume limit={15} />
        </Suspense>
      </div>

      {/* Quick Actions Card */}
      <div className="rounded-lg border bg-green-500/10 border-green-500/20 p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <svg
              className="h-6 w-6 text-green-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-2">
              View Your Query Results
            </h3>
            <p className="text-white/80 mb-4">
              See the actual LLM responses, citations, and analysis for all your executed queries. Perfect for verifying citations and understanding what the LLMs actually said.
            </p>
            <div className="flex gap-3">
              <Link
                href="/dashboard/analytics/queries"
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm font-medium"
              >
                View All Queries
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
              <Link
                href="/dashboard/batches"
                className="inline-flex items-center gap-2 px-4 py-2 border border-green-600 text-green-400 rounded-md hover:bg-green-500/10 transition-colors text-sm font-medium"
              >
                View Batch Executions
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Documentation Help Card */}
      <div className="rounded-lg border bg-blue-500/10 border-blue-500/20 p-6">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0">
            <svg
              className="h-6 w-6 text-blue-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-2">
              Need Help Understanding Your Analytics?
            </h3>
            <p className="text-white/80 mb-4">
              Learn how to interpret citation data, identify opportunities, and develop winning content strategies.
            </p>
            <div className="flex gap-3">
              <a
                href="https://aiq.signalx.studio/docs/user-guide/analytics"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors text-sm font-medium"
              >
                Analytics Guide
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
              <a
                href="https://aiq.signalx.studio/docs/workflows/competitive-analysis"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 border border-blue-600 text-blue-700 rounded-md hover:bg-blue-100 transition-colors text-sm font-medium"
              >
                Competitive Analysis Workflow
              </a>
            </div>
          </div>
        </div>
      </div>
      </div>
    </>
  );
}
