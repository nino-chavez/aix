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
      {/* Metadata Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Query Set Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Total Queries</p>
                <p className="text-lg font-semibold">{querySet.totalQueries}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-lg font-semibold">
                  {new Date(querySet.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Industry</p>
                <p className="text-lg font-semibold">{querySet.industry}</p>
              </div>
            </div>
          </div>

          {/* Tags */}
          {querySet.tags && querySet.tags.length > 0 && (
            <div>
              <p className="text-sm text-muted-foreground mb-2">Tags</p>
              <div className="flex flex-wrap gap-2">
                {querySet.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Focus Area */}
          {querySet.focus && (
            <div>
              <p className="text-sm text-muted-foreground mb-1">Focus Area</p>
              <p className="text-sm">{querySet.focus}</p>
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

