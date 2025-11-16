/**
 * Query Set Detail Page
 * View and manage individual queries within a query set
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { getQueriesFromSet } from '@/app/actions/query-library';
import { QuerySetDetailContent } from '@/components/dashboard/library/QuerySetDetailContent';
import { ArrowLeft, Play } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata = {
  title: 'Query Set Details | AIQ',
  description: 'View and manage queries in a saved query set',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

// Load query set name for header (lightweight query)
async function QuerySetHeader({ querySetId }: { querySetId: string }) {
  const result = await getQueriesFromSet(querySetId);

  if (!result.success || !result.data) {
    notFound();
  }

  const { querySet } = result.data;

  return (
    <div className="flex items-start justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Link href="/dashboard/library">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Library
            </Button>
          </Link>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{querySet.name}</h1>
        {querySet.description && (
          <p className="text-sm text-muted-foreground">{querySet.description}</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="rounded-full bg-[#020617]/80 px-3 py-1 text-[11px] font-medium text-[#E5E7EB]">
            {querySet.totalQueries} queries
          </span>
          <span className="text-[11px] text-[#9CA3AF]">
            Created {new Date(querySet.createdAt).toLocaleDateString()}
          </span>
          {querySet.industry && (
            <span className="text-[11px] text-[#6B7280]">Industry: {querySet.industry}</span>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Link href={`/dashboard/execute?setId=${querySet.id}`}>
          <Button>
            <Play className="h-4 w-4 mr-2" />
            Execute All Queries
          </Button>
        </Link>
      </div>
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="flex items-start justify-between">
      <div className="space-y-1">
        <div className="h-10 w-32 bg-muted/50 rounded animate-pulse" />
        <div className="h-9 w-64 bg-muted/50 rounded animate-pulse" />
        <div className="h-5 w-96 bg-muted/50 rounded animate-pulse" />
      </div>
      <div className="h-10 w-40 bg-muted/50 rounded animate-pulse" />
    </div>
  );
}

export default async function QuerySetDetailPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <div className="space-y-6 p-6">
      {/* Header - Loaded with Suspense for progressive rendering */}
      <Suspense fallback={<HeaderSkeleton />}>
        <QuerySetHeader querySetId={id} />
      </Suspense>

      {/* Query Set Detail Content - Loaded with Suspense */}
      <QuerySetDetailContent querySetId={id} />
    </div>
  );
}
