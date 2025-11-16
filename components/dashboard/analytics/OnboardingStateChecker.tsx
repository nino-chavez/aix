/**
 * Onboarding State Checker
 * Server component that checks onboarding state and conditionally renders content
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { AnalyticsOnboardingChecklist } from './AnalyticsOnboardingChecklist';
import { getDashboardSummary } from '@/app/actions/analytics';
import { validateApiKeys } from '@/app/actions/queries';
import { getCustomMetricsWithValues } from '@/app/actions/custom-metrics';
import type { AnalyticsPeriodKey } from '@/lib/analytics/periods';

interface OnboardingStateCheckerProps {
  periodKey: AnalyticsPeriodKey;
}

async function OnboardingStateContent({ periodKey }: OnboardingStateCheckerProps) {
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

  if (!isOnboarding) {
    return null;
  }

  return (
    <AnalyticsOnboardingChecklist
      hasProviders={hasProviders}
      hasQueries={hasQueries}
      hasMetrics={hasMetrics}
    />
  );
}

function OnboardingStateSkeleton() {
  return (
    <div className="rounded-lg border bg-card p-6 space-y-4 animate-pulse">
      <div className="h-6 w-48 bg-muted/50 rounded" />
      <div className="space-y-3">
        <div className="h-4 w-full bg-muted/50 rounded" />
        <div className="h-4 w-3/4 bg-muted/50 rounded" />
        <div className="h-4 w-1/2 bg-muted/50 rounded" />
      </div>
    </div>
  );
}

export function OnboardingStateChecker({ periodKey }: OnboardingStateCheckerProps) {
  return (
    <Suspense fallback={<OnboardingStateSkeleton />}>
      <OnboardingStateContent periodKey={periodKey} />
    </Suspense>
  );
}

