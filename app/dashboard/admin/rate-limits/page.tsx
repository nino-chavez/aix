import { Suspense } from 'react';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import {
  getRateLimitStats,
  getRateLimitActivity,
  getTopRateLimitUsers,
  getRateLimitViolations,
} from '@/app/actions/rate-limit-analytics';
import { RateLimitDashboard } from './rate-limit-dashboard';
import { PageLoading } from '@/components/ui/page-loading';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Rate Limit Monitoring | Admin',
  description: 'Monitor rate limit usage across the platform',
};

async function RateLimitContent() {
  const { role } = await getUserOrgContext();

  // Only admins can access rate limit monitoring
  if (role !== 'admin') {
    return (
      <div className="p-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
            Access Denied
          </h3>
          <p className="mt-2 text-sm text-red-700 dark:text-red-300">
            Only administrators can view rate limit monitoring.
          </p>
        </div>
      </div>
    );
  }

  // Fetch all rate limit data
  const [statsResult, activityResult, topUsersResult, violationsResult] =
    await Promise.all([
      getRateLimitStats(),
      getRateLimitActivity(100),
      getTopRateLimitUsers(10, 24),
      getRateLimitViolations(24),
    ]);

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Rate Limit Monitoring</h1>
        <p className="text-muted-foreground">
          Track rate limit usage, identify violations, and monitor platform health.
        </p>
      </div>

      {/* Dashboard Component */}
      <RateLimitDashboard
        stats={statsResult.data || []}
        activity={activityResult.data || []}
        topUsers={topUsersResult.data || []}
        violations={violationsResult.data || []}
      />
    </div>
  );
}

export default function RateLimitMonitoringPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <RateLimitContent />
    </Suspense>
  );
}
