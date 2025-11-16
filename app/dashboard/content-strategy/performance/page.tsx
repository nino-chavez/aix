export const dynamic = 'force-dynamic';

/**
 * Content Performance Dashboard
 *
 * Track citation performance for registered content assets.
 */

import { Suspense } from 'react';
import { ContentPerformanceTable } from '@/components/content-strategy/ContentPerformanceTable';
import { ContentPerformanceSummary } from '@/components/content-strategy/ContentPerformanceSummary';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { getUserOrgContext } from '@/lib/auth/get-user-org';

export default async function ContentPerformancePage() {
  const orgContext = await getUserOrgContext();
  const orgId = orgContext.orgId;

  return (
    <div className="space-y-6 py-6">
      {/* Breadcrumbs */}
      <Breadcrumbs
        items={[
          { label: 'Content Strategy', href: '/dashboard/content-strategy' },
          { label: 'Performance' },
        ]}
      />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Content Performance</h1>
        <p className="mt-2 text-sm text-white/70">
          Track how your content performs in AI citations
        </p>
      </div>

      {/* Summary Cards - Loaded with Suspense for progressive rendering */}
      <ContentPerformanceSummary orgId={orgId} />

      {/* Performance Table */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="px-6 py-4 border-b border-white/10">
          <h2 className="text-lg font-medium text-white">Content Performance</h2>
          <p className="mt-1 text-sm text-white/70">
            Citation metrics for your registered content
          </p>
        </div>
        <div className="p-6">
          <ContentPerformanceTable orgId={orgId} limit={50} />
        </div>
      </div>
    </div>
  );
}
