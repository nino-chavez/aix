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
  getQueryModeStats,
} from '@/app/actions/analytics';
import type { DashboardSummary } from '@/app/actions/analytics';
import { getCustomMetricsWithValues } from '@/app/actions/custom-metrics';
import { validateApiKeys } from '@/app/actions/queries';
import { MetricsCard } from '@/components/dashboard/analytics/MetricsCard';
import { AnalyticsHeader } from '@/components/dashboard/analytics/AnalyticsHeader';
import { AnalyticsPeriodControls } from '@/components/dashboard/analytics/AnalyticsPeriodControls';
import { AnalyticsOnboardingChecklist } from '@/components/dashboard/analytics/AnalyticsOnboardingChecklist';
import { TrendingQueries } from '@/components/queries/TrendingQueries';
import { TopQueriesByVolume } from '@/components/queries/TopQueriesByVolume';
import {
  BarChart3Icon,
  TrendingUpIcon,
  DollarSignIcon,
  ActivityIcon,
} from 'lucide-react';
import { AnalyticsExportButton } from '@/components/dashboard/analytics/AnalyticsExportButton';
import { CustomMetricsPanel } from '@/components/dashboard/analytics/CustomMetricsPanel';
import { CollapsibleSection } from '@/components/dashboard/analytics/CollapsibleSection';
import {
  ANALYTICS_PERIOD_OPTIONS,
  resolveAnalyticsPeriod,
  type AnalyticsPeriodKey,
} from '@/lib/analytics/periods';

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

// Phase 4: Query Mode Analytics
const QueryModeAnalytics = dynamicImport(
  () => import('@/components/dashboard/analytics/QueryModeAnalytics').then(mod => ({ default: mod.QueryModeAnalytics }))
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

function CustomMetricsSkeleton() {
  return (
    <div className="rounded-lg border bg-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-4 w-40 bg-muted/50 rounded animate-pulse" />
          <div className="h-3 w-64 bg-muted/50 rounded animate-pulse" />
        </div>
        <div className="h-9 w-32 bg-muted/50 rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {[...Array(3)].map((_, index) => (
          <div key={index} className="rounded-lg border border-white/10 bg-white/5 p-5 space-y-3">
            <div className="h-4 w-28 bg-muted/50 rounded animate-pulse" />
            <div className="h-8 w-32 bg-muted/50 rounded animate-pulse" />
            <div className="h-3 w-24 bg-muted/50 rounded animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

async function CustomMetricsSection() {
  const result = await getCustomMetricsWithValues();

  return (
    <CustomMetricsPanel
      metrics={result.success && result.data ? result.data : []}
      contexts={result.success && result.contexts ? result.contexts : undefined}
      availableVariables={result.availableVariables}
      error={result.error}
    />
  );
}

// Metrics Cards Section
async function MetricsCards({
  periodKey,
  compare,
}: {
  periodKey: AnalyticsPeriodKey;
  compare: boolean;
}) {
  const result = await getDashboardSummary({ periodKey, compare });

  if (!result.success || !result.data) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6">
        <p className="text-red-800">Failed to load dashboard metrics</p>
      </div>
    );
  }

  const { data } = result;

  const formatPrevious = (value?: number | null) =>
    value !== undefined && value !== null ? value.toLocaleString() : undefined;

  const getTrend = (metric: DashboardSummary['totalCitations']) =>
    compare && metric.deltaPercent !== undefined && metric.deltaPercent !== null
      ? metric.deltaPercent
      : undefined;

  const totalQueriesCurrent = data.totalQueries.current;
  const totalQueriesSubtitle = compare && data.totalQueries.previous !== undefined
    ? `from ${totalQueriesCurrent.toLocaleString()} queries (prev ${formatPrevious(data.totalQueries.previous) || '0'})`
    : `from ${totalQueriesCurrent.toLocaleString()} queries`;

  const avgCostValue = `$${data.avgCostPerQuery.current.toFixed(4)}`;
  const activeProvidersCurrent = data.activeProviders.current;
  const activeProvidersSubtitle = compare && data.activeProviders.previous !== undefined
    ? `prev ${data.activeProviders.previous}`
    : 'All systems operational';

  const topDomainSubtitle = compare && data.topDomainCitations.previous !== undefined
    ? `${data.topDomainCitations.current.toLocaleString()} citations (prev ${formatPrevious(data.topDomainCitations.previous) || '0'})`
    : `${data.topDomainCitations.current.toLocaleString()} citations`;

  return (
    <>
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <MetricsCard
          index={0}
          label="Total Citations"
          value={data.totalCitations.current}
          subtitle={totalQueriesSubtitle}
          trend={getTrend(data.totalCitations)}
          trendLabel={compare ? 'vs previous period' : undefined}
          icon={<BarChart3Icon className="h-5 w-5" />}
        />

        <MetricsCard
          index={1}
          label="Avg Cost per Query"
          value={avgCostValue}
          subtitle="across all providers"
          trend={getTrend(data.avgCostPerQuery)}
          trendLabel={compare ? 'vs previous period' : undefined}
          icon={<DollarSignIcon className="h-5 w-5" />}
        />

        <MetricsCard
          index={2}
          label="Top Domain"
          value={data.topDomain || 'N/A'}
          subtitle={data.topDomain ? topDomainSubtitle : 'No domain data available'}
          icon={<TrendingUpIcon className="h-5 w-5" />}
        />

        <MetricsCard
          index={3}
          label="Active Providers"
          value={`${activeProvidersCurrent}/4`}
          subtitle={activeProvidersSubtitle}
          trend={getTrend(data.activeProviders)}
          trendLabel={compare ? 'vs previous period' : undefined}
          icon={<ActivityIcon className="h-5 w-5" />}
        />
      </div>

      {data.lastQueryTime && (
        <p className="text-xs text-zinc-300 mt-2">
          Last query recorded {new Date(data.lastQueryTime).toLocaleString()}
        </p>
      )}
    </>
  );
}

// Top Domains Chart Section
async function TopDomainsSection({ periodKey }: { periodKey: AnalyticsPeriodKey }) {
  const result = await getTopDomains({ limit: 20, periodKey });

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
async function ProviderComparisonSection({ periodKey }: { periodKey: AnalyticsPeriodKey }) {
  const result = await getProviderMetrics({ periodKey });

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
      <p className="text-base text-zinc-300 mb-4 leading-relaxed">
        Normalized comparison across key metrics (0-100 scale)
      </p>
      <ProviderComparisonChart data={result.data} />
    </div>
  );
}

// Citation Trends Section
async function CitationTrendsSection({ periodKey }: { periodKey: AnalyticsPeriodKey }) {
  const periodInfo = ANALYTICS_PERIOD_OPTIONS[periodKey];
  const result = await getCitationTrends({ periodKey, days: periodInfo.days });

  if (!result.success || !result.data) {
    return (
      <div className="rounded-lg border bg-card p-6 md:col-span-2">
        <h3 className="text-lg font-semibold mb-4">Citation Trends ({periodInfo.label})</h3>
        <div className="flex items-center justify-center h-64 text-muted-foreground">
          Failed to load trend data
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border bg-card p-6 md:col-span-2">
      <h3 className="text-lg font-semibold mb-4">Citation Trends ({periodInfo.label})</h3>
      <CitationTrendsChart data={result.data} />
    </div>
  );
}

// Phase 4: Query Mode Analytics Section
async function QueryModeAnalyticsSection({ periodKey }: { periodKey: AnalyticsPeriodKey }) {
  const result = await getQueryModeStats({ periodKey });

  if (!result.success || !result.data) {
    return null; // Silently hide if no data or error (Phase 4 is optional)
  }

  // Only show if there are queries with mode data
  if (result.totalQueries === 0 || result.data.length === 0) {
    return null;
  }

  return <QueryModeAnalytics modeStats={result.data} totalQueries={result.totalQueries || 0} showDetails={true} />;
}

// Helper function to check onboarding state
async function checkOnboardingState() {
  const [dashboardResult, apiKeysResult, metricsResult] = await Promise.all([
    getDashboardSummary({ periodKey: '30d', compare: false }),
    validateApiKeys(),
    getCustomMetricsWithValues(),
  ]);

  const hasQueries =
    dashboardResult.success &&
    dashboardResult.data &&
    dashboardResult.data.totalQueries.current > 0;
  const hasProviders =
    apiKeysResult.success && apiKeysResult.data && apiKeysResult.data.configured.length > 0;
  const hasMetrics =
    metricsResult.success && metricsResult.data && metricsResult.data.length > 0;

  const isOnboarding = !hasQueries || !hasProviders;

  return { isOnboarding, hasQueries, hasProviders, hasMetrics };
}

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams?: Promise<{
    period?: string;
    compare?: string;
  }>;
}) {
  const params = await searchParams;
  const periodOption = resolveAnalyticsPeriod(params?.period || null);
  const periodKey = periodOption.key;
  const compareParam = params?.compare;
  const compare = compareParam ? compareParam === 'true' : true;

  const onboardingState = await checkOnboardingState();

  return (
    <div className="pt-[120px] py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* Page Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <AnalyticsHeader />
            <p className="text-base text-zinc-300 mt-2 leading-relaxed">
              Viewing {periodOption.label.toLowerCase()}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <AnalyticsPeriodControls periodKey={periodKey} compare={compare} />
            <AnalyticsExportButton periodKey={periodKey} compare={compare} />
          </div>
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
          <MetricsCards periodKey={periodKey} compare={compare} />
        </Suspense>

        {/* Onboarding Checklist - Show when in onboarding state */}
        {onboardingState.isOnboarding && (
          <AnalyticsOnboardingChecklist
            hasProviders={onboardingState.hasProviders}
            hasQueries={onboardingState.hasQueries}
            hasMetrics={onboardingState.hasMetrics}
          />
        )}

        <Suspense fallback={<CustomMetricsSkeleton />}>
          <CustomMetricsSection />
        </Suspense>

        {/* Phase 4: Query Mode Analytics */}
        {!onboardingState.isOnboarding && (
          <Suspense fallback={null}>
            <QueryModeAnalyticsSection periodKey={periodKey} />
          </Suspense>
        )}

        {/* Charts Section - Hide during onboarding */}
        {!onboardingState.isOnboarding && (
          <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            <Suspense fallback={<ChartSkeleton />}>
              <TopDomainsSection periodKey={periodKey} />
            </Suspense>

            <Suspense fallback={<ChartSkeleton />}>
              <ProviderComparisonSection periodKey={periodKey} />
            </Suspense>

            <Suspense fallback={<div className="lg:col-span-2"><ChartSkeleton /></div>}>
              <CitationTrendsSection periodKey={periodKey} />
            </Suspense>
          </div>
        )}

        {/* Query Volume Insights Section */}
        <CollapsibleSection
          title="Query Volume Insights"
          description="High-velocity queries and top queries by estimated search volume"
          defaultExpanded={false}
        >
          <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            <Suspense fallback={<ChartSkeleton />}>
              <TrendingQueries limit={10} />
            </Suspense>

            <Suspense fallback={<ChartSkeleton />}>
              <TopQueriesByVolume limit={15} />
            </Suspense>
          </div>
        </CollapsibleSection>

        {/* Deep Dive Analysis Section */}
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-foreground">Deep Dive Analysis</h3>
          <p className="text-base text-zinc-300 leading-relaxed">
            Track citation changes, analyze competitive positioning, and monitor query performance
          </p>
          <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
            <Link
              href="/dashboard/analytics/citations"
              className="group rounded-lg border bg-card p-6 hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="h-12 w-12 rounded-lg bg-blue-500/10 flex items-center justify-center text-2xl">
                    📊
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-base font-semibold mb-1 group-hover:text-primary transition-colors">
                    Citation Tracking
                  </h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Monitor citation changes, volatility, and search result positioning over time
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      ✅ Change detection
                    </span>
                    <span className="flex items-center gap-1">
                      📈 Volatility scoring
                    </span>
                    <span className="flex items-center gap-1">
                      🎯 Severity classification
                    </span>
                  </div>
                </div>
              </div>
            </Link>

            <Link
              href="/dashboard/analytics/competitive"
              className="group rounded-lg border bg-card p-6 hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center text-2xl">
                    🎯
                  </div>
                </div>
                <div className="flex-1">
                  <h4 className="text-base font-semibold mb-1 group-hover:text-primary transition-colors">
                    Competitive Intelligence
                  </h4>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Analyze market share, domain performance, and competitive positioning
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-400">
                    <span className="flex items-center gap-1">
                      📊 Market share analysis
                    </span>
                    <span className="flex items-center gap-1">
                      🎯 HHI concentration
                    </span>
                    <span className="flex items-center gap-1">
                      🏆 Domain rankings
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Help & Resources */}
        <CollapsibleSection
          title="Help & Resources"
          description="Quick actions and learning resources"
          defaultExpanded={false}
        >
          <div className="space-y-4">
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
        </CollapsibleSection>
      </div>
  );
}
