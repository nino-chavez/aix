/**
 * Query Explorer Page
 * Search and filter through all queries with detailed statistics
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import Link from 'next/link';
import { getQueries } from '@/app/actions/analytics';
import { QueryExplorerTable } from '@/components/dashboard/analytics/QueryExplorerTable';
import { QuerySearchBar } from '@/components/dashboard/analytics/QuerySearchBar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface PageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
  }>;
}

export default async function QueryExplorerPage({ searchParams }: PageProps) {
  const { search, page: pageParam } = await searchParams;
  const currentPage = Number(pageParam) || 1;

  const queriesResult = await getQueries({
    search: search || undefined,
    page: currentPage,
    limit: 20,
  });

  return (
    <div className="space-y-6 p-6">
      {/* Back Navigation */}
      <Link
        href="/dashboard/analytics"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Query Explorer
        </h1>
        <p className="text-muted-foreground mt-1">
          Search and analyze all queries with provider responses and citation statistics
        </p>
      </div>

      {/* Search Bar */}
      <QuerySearchBar initialSearch={search} />

      {/* Query Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Query Results
          </CardTitle>
          <CardDescription>
            {queriesResult.total
              ? `Found ${queriesResult.total.toLocaleString()} quer${
                  queriesResult.total === 1 ? 'y' : 'ies'
                }`
              : 'No queries found'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<TableSkeleton />}>
            {queriesResult.success && queriesResult.data ? (
              <QueryExplorerTable
                data={queriesResult.data}
                total={queriesResult.total || 0}
                currentPage={currentPage}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                {queriesResult.error || 'Failed to load queries'}
              </div>
            )}
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-20 bg-muted rounded animate-pulse" />
      ))}
    </div>
  );
}
