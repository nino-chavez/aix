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
  try {
    const [dashboardResult, apiKeysResult, metricsResult] = await Promise.allSettled([
      getDashboardSummary({ periodKey: '30d', compare: false }),
      validateApiKeys(),
      getCustomMetricsWithValues(),
    ]);

    const dashboard = dashboardResult.status === 'fulfilled' ? dashboardResult.value : { success: false, data: null };
    const apiKeys = apiKeysResult.status === 'fulfilled' ? apiKeysResult.value : { success: false, data: null };
    const metrics = metricsResult.status === 'fulfilled' ? metricsResult.value : { success: false, data: [], availableVariables: [] };

    const hasQueries =
      dashboard.success &&
      dashboard.data &&
      dashboard.data.totalQueries?.current > 0;
    const hasProviders =
      apiKeys.success && apiKeys.data && (apiKeys.data.configured?.length ?? 0) > 0;
    const hasMetrics =
      metrics.success && metrics.data && (metrics.data.length ?? 0) > 0;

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
  } catch (error) {
    console.error('Error checking onboarding state:', error);
    // Return null to prevent breaking the page
    return null;
  }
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

