/**
 * Query Set Detail Content
 * Server component that loads query set data and user context
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getQueriesFromSet } from '@/app/actions/query-library';
import { getUserOrgContext } from '@/lib/auth/get-user-org';
import { QuerySetDetailContainer } from './QuerySetDetailContainer';
import { Calendar, Tag, FileText } from 'lucide-react';
import { notFound } from 'next/navigation';

interface QuerySetDetailContentProps {
  querySetId: string;
}

async function QuerySetDetailData({ querySetId }: QuerySetDetailContentProps) {
  // Load query set and user context in parallel
  const [querySetResult, orgContext] = await Promise.all([
    getQueriesFromSet(querySetId),
    getUserOrgContext().catch(() => null),
  ]);

  if (!querySetResult.success || !querySetResult.data) {
    notFound();
  }

  if (!orgContext) {
    notFound();
  }

  const { querySet, queries } = querySetResult.data;

  return (
    <>
      {/* Compact Metadata */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#020617]/80 px-3 py-1 text-[11px] font-medium text-[#E5E7EB]">
              <FileText className="h-3 w-3" />
              <span>{querySet.totalQueries} queries</span>
            </div>
            <div className="inline-flex items-center gap-2 text-[11px] text-[#9CA3AF]">
              <Calendar className="h-3 w-3" />
              <span>
                Created {new Date(querySet.createdAt).toLocaleDateString()}
              </span>
            </div>
            {querySet.focus && (
              <div className="inline-flex items-center gap-2 text-[11px] text-[#9CA3AF]">
                <Tag className="h-3 w-3" />
                <span>{querySet.focus}</span>
              </div>
            )}
          </div>

          {querySet.tags && querySet.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 text-xs">
              {querySet.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="border-dashed border-[#374151] bg-[#020617]/60 px-2.5 py-1 text-[11px] text-[#D1D5DB]"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabbed Interface with Data Loading */}
      <QuerySetDetailContainer
        querySetId={querySet.id}
        queries={queries}
        organizationId={orgContext.orgId}
        userId={orgContext.userId}
        querySetName={querySet.name}
      />
    </>
  );
}

function QuerySetDetailSkeleton() {
  return (
    <>
      {/* Metadata Card Skeleton */}
      <Card>
        <CardHeader>
          <div className="h-6 w-48 bg-muted/50 rounded animate-pulse" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-2">
                <div className="h-4 w-4 bg-muted/50 rounded animate-pulse" />
                <div className="space-y-2">
                  <div className="h-4 w-24 bg-muted/50 rounded animate-pulse" />
                  <div className="h-6 w-16 bg-muted/50 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Content Skeleton */}
      <div className="h-96 bg-muted/50 rounded-lg animate-pulse" />
    </>
  );
}

export function QuerySetDetailContent({ querySetId }: QuerySetDetailContentProps) {
  return (
    <Suspense fallback={<QuerySetDetailSkeleton />}>
      <QuerySetDetailData querySetId={querySetId} />
    </Suspense>
  );
}

