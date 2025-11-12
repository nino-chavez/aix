/**
 * Query Explorer Page
 * Search and filter through all queries with detailed statistics
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'AIQ - Query Explorer',
};

import { Suspense } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import Link from 'next/link';
import { getQueries } from '@/app/actions/analytics';
import { QueryExplorerTable } from '@/components/dashboard/analytics/QueryExplorerTable';
import { QuerySearchBar } from '@/components/dashboard/analytics/QuerySearchBar';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';

interface PageProps {
  searchParams: Promise<{
    search?: string;
    page?: string;
    brand?: string;
  }>;
}

export default async function QueryExplorerPage({ searchParams }: PageProps) {
  const { search, page: pageParam, brand: brandId } = await searchParams;
  const currentPage = Number(pageParam) || 1;

  const queriesResult = await getQueries({
    search: search || undefined,
    page: currentPage,
    limit: 20,
    brandId: brandId || undefined,
  });

  return (
    <div className="space-y-6 p-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Back Navigation */}
      <Link
        href="/dashboard/analytics"
        className="inline-flex items-center text-sm text-white/70 hover:text-white"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          Query Explorer
        </h1>
        <p className="text-white/70 mt-1">
          Search and analyze all queries with provider responses and citation statistics
        </p>
      </div>

      {/* Search Bar */}
      <QuerySearchBar initialSearch={search} />

      {/* Query Table */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm">
        <div className="p-6 border-b border-white/10">
          <h2 className="text-xl font-semibold text-white flex items-center gap-2">
            <Search className="h-5 w-5" />
            Query Results
          </h2>
          <p className="text-white/60 text-sm mt-1">
            {queriesResult.total
              ? `Found ${queriesResult.total.toLocaleString()} quer${
                  queriesResult.total === 1 ? 'y' : 'ies'
                }`
              : 'No queries found'}
          </p>
        </div>
        <div className="p-6">
          <Suspense fallback={<TableSkeleton />}>
            {queriesResult.success && queriesResult.data ? (
              <QueryExplorerTable
                data={queriesResult.data}
                total={queriesResult.total || 0}
                currentPage={currentPage}
              />
            ) : (
              <div className="flex items-center justify-center h-64 text-white/70">
                {queriesResult.error || 'Failed to load queries'}
              </div>
            )}
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-20 bg-white/5 rounded animate-pulse" />
      ))}
    </div>
  );
}
