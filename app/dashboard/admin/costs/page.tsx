/**
 * Cost Dashboard Page
 * Real-time cost tracking and analytics for LLM API usage
 */

import { Suspense } from 'react';
import { getCostDashboard } from '@/app/actions/cost-management';
import { CostMetricCard } from '@/components/admin/costs/CostMetricCard';
import { CostBreakdownChart } from '@/components/admin/costs/CostBreakdownChart';
import { CostTrendChart } from '@/components/admin/costs/CostTrendChart';
import { CostDataTable } from '@/components/admin/costs/CostDataTable';
import { CostTabs } from '@/components/admin/costs/CostTabs';
import { ForecastTabContent } from '@/components/admin/costs/ForecastTabContent';
import { DateRangePicker } from '@/components/admin/costs/DateRangePicker';
import { ExportButton } from '@/components/admin/costs/ExportButton';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DollarSign,
  TrendingUp,
  MessageSquare,
  Zap,
} from 'lucide-react';

export const dynamic = 'force-dynamic';

interface SearchParams {
  start?: string;
  end?: string;
}

async function CostDashboardContent({
  startDate,
  endDate,
}: {
  startDate: Date;
  endDate: Date;
}) {
  const result = await getCostDashboard({ startDate, endDate });

  if (!result.success || !result.data) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-body-lg text-text-secondary">
            {result.error || 'Failed to load cost dashboard'}
          </p>
        </div>
      </div>
    );
  }

  const { summary, byProvider, timeSeries, recentCosts } = result.data;

  // Prepare historical data for forecast
  const historicalData = timeSeries.map((point) => ({
    date: point.date,
    cost: point.cost,
  }));

  // Dashboard Tab Content
  const dashboardContent = (
    <div className="space-y-6">
      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CostMetricCard
          label="Total Spend"
          value={`$${summary.totalCost.toFixed(2)}`}
          subtitle={`${summary.totalQueries} queries`}
          icon={DollarSign}
          trend={{
            value: summary.totalCost,
            direction: summary.totalCost > 0 ? 'up' : 'neutral',
          }}
          index={0}
        />
        <CostMetricCard
          label="Cost per Query"
          value={`$${summary.costPerQuery.toFixed(4)}`}
          subtitle="Average"
          icon={TrendingUp}
          index={1}
        />
        <CostMetricCard
          label="Cost per Citation"
          value={`$${summary.costPerCitation.toFixed(4)}`}
          subtitle={`${summary.totalCitations} citations`}
          icon={MessageSquare}
          index={2}
        />
        <CostMetricCard
          label="Avg Tokens/Query"
          value={Math.round(summary.avgTokensPerQuery).toLocaleString()}
          subtitle={`${summary.totalTokens.toLocaleString()} total`}
          icon={Zap}
          index={3}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CostBreakdownChart data={byProvider} />
        <CostTrendChart data={timeSeries} />
      </div>

      {/* Recent Costs Table */}
      <CostDataTable data={recentCosts} />
    </div>
  );

  // Forecast Tab Content
  const forecastContent = (
    <ForecastTabContent
      startDate={startDate}
      endDate={endDate}
      historicalData={historicalData}
    />
  );

  return (
    <CostTabs dashboardContent={dashboardContent} forecastContent={forecastContent} />
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      {/* Metric Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>

      {/* Charts Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Skeleton className="h-96" />
        <Skeleton className="h-96" />
      </div>

      {/* Table Skeleton */}
      <Skeleton className="h-96" />
    </div>
  );
}

export default async function CostDashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  // Default to last 30 days
  const endDate = params.end
    ? new Date(params.end)
    : new Date();

  const startDate = params.start
    ? new Date(params.start)
    : new Date(new Date().setDate(endDate.getDate() - 30));

  return (
    <div className="py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-heading-lg">Cost Management</h1>
          <p className="text-body-md text-text-secondary mt-1">
            Track costs, analyze trends, and forecast future spending
          </p>
        </div>

        <div className="flex items-center gap-3">
          <DateRangePicker defaultStart={startDate} defaultEnd={endDate} />
          <ExportButton startDate={startDate} endDate={endDate} />
        </div>
      </div>

      {/* Dashboard Content */}
      <Suspense fallback={<LoadingSkeleton />}>
        <CostDashboardContent startDate={startDate} endDate={endDate} />
      </Suspense>
    </div>
  );
}
