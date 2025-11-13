import { Suspense } from 'react';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { getDeletedRecords } from '@/lib/database/soft-delete';
import { DeletedItemsList } from './deleted-items-list';
import { PageLoading } from '@/components/ui/page-loading';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Deleted Items | Admin',
  description: 'View and restore deleted items',
};

async function DeletedItemsContent() {
  const { orgId, role } = await getUserOrgContext();

  // Only admins can access deleted items
  if (role !== 'admin') {
    return (
      <div className="p-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950">
          <h3 className="text-sm font-medium text-red-800 dark:text-red-200">
            Access Denied
          </h3>
          <p className="mt-2 text-sm text-red-700 dark:text-red-300">
            Only administrators can view deleted items.
          </p>
        </div>
      </div>
    );
  }

  // Fetch deleted items for all supported tables
  const [deletedOrgs, deletedQuerySets, deletedApiKeys] = await Promise.all([
    getDeletedRecords('organizations', orgId),
    getDeletedRecords('query_sets', orgId),
    getDeletedRecords('api_keys', orgId),
  ]);

  return (
    <div className="space-y-6 p-8">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Deleted Items</h1>
        <p className="text-muted-foreground">
          View and restore soft-deleted items. Items remain recoverable until
          permanently purged (after 90 days by default).
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-card p-4">
          <div className="text-2xl font-bold">{deletedOrgs.length}</div>
          <p className="text-sm text-muted-foreground">
            Deleted Organizations
          </p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-2xl font-bold">{deletedQuerySets.length}</div>
          <p className="text-sm text-muted-foreground">Deleted Query Sets</p>
        </div>
        <div className="rounded-lg border bg-card p-4">
          <div className="text-2xl font-bold">{deletedApiKeys.length}</div>
          <p className="text-sm text-muted-foreground">Deleted API Keys</p>
        </div>
      </div>

      {/* Deleted Items Lists */}
      <DeletedItemsList
        organizations={deletedOrgs}
        querySets={deletedQuerySets}
        apiKeys={deletedApiKeys}
      />
    </div>
  );
}

export default function DeletedItemsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DeletedItemsContent />
    </Suspense>
  );
}
