/**
 * Saved Views Settings Page
 *
 * Manage all saved dashboard views
 * - View all saved views
 * - Edit, delete, clone views
 * - Manage sharing and permissions
 * - Set defaults and pins
 *
 * Part of Phase 22 Sprint 2: Saved Views & Filters
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { BookmarkIcon } from 'lucide-react';
import { requireAuth } from '@/lib/auth/server-auth';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { ViewsManager } from '@/components/saved-views/ViewsManager';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default async function SavedViewsPage() {
  const user = await requireAuth();
  const { orgId } = await getUserOrgContext();

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <BookmarkIcon className="h-6 w-6 text-brand-500" />
          <h1 className="text-3xl font-bold">Saved Views</h1>
        </div>
        <p className="text-muted-foreground">
          Manage your saved dashboard configurations for quick access to filtered and sorted data.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Suspense fallback={<StatsCardSkeleton />}>
          <StatsCards organizationId={orgId} userId={user.id} />
        </Suspense>
      </div>

      {/* Views List */}
      <Card>
        <CardHeader>
          <CardTitle>All Saved Views</CardTitle>
          <CardDescription>
            Views you&apos;ve created and views shared with you
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<ViewsListSkeleton />}>
            <ViewsManager organizationId={orgId} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function StatsCardSkeleton() {
  return (
    <>
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardHeader className="pb-2">
            <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
          </CardHeader>
          <CardContent>
            <div className="h-8 bg-muted animate-pulse rounded w-1/3" />
          </CardContent>
        </Card>
      ))}
    </>
  );
}

function ViewsListSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="border rounded-lg p-4">
          <div className="h-6 bg-muted animate-pulse rounded w-1/3 mb-2" />
          <div className="h-4 bg-muted animate-pulse rounded w-2/3" />
        </div>
      ))}
    </div>
  );
}

async function StatsCards({
  organizationId,
}: {
  organizationId: string;
  userId: string;
}) {
  const { getUserSavedViews, getSharedViewsCount } = await import(
    '@/app/actions/saved-views'
  );

  // Get user's views
  const viewsResult = await getUserSavedViews({
    organizationId,
    includeShared: false,
  });

  // Get shared count
  const sharedResult = await getSharedViewsCount();

  const myViewsCount = viewsResult.success ? viewsResult.data.length : 0;
  const sharedCount = sharedResult.success ? sharedResult.data : 0;
  const pinnedCount = viewsResult.success
    ? viewsResult.data.filter((v) => v.is_pinned).length
    : 0;

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <CardDescription>My Views</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{myViewsCount}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardDescription>Shared with Me</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{sharedCount}</div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardDescription>Pinned Views</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{pinnedCount}</div>
        </CardContent>
      </Card>
    </>
  );
}
