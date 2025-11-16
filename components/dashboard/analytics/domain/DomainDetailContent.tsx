/**
 * Domain Detail Content
 * Server component that loads domain detail data
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { getDomainDetail, getDomainCitations } from '@/app/actions/analytics';
import { DomainOverview } from '@/components/dashboard/analytics/DomainOverview';
import { CitationContextTable } from '@/components/dashboard/analytics/CitationContextTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { notFound } from 'next/navigation';

interface DomainDetailContentProps {
  domain: string;
  currentPage: number;
}

async function DomainDetailData({ domain, currentPage }: DomainDetailContentProps) {
  // Load domain detail and citations in parallel
  const [detailResult, citationsResult] = await Promise.all([
    getDomainDetail(domain),
    getDomainCitations(domain, currentPage, 20),
  ]);

  if (!detailResult.success || !detailResult.data) {
    notFound();
  }

  return (
    <>
      {/* Domain Overview */}
      <DomainOverview data={detailResult.data} />

      {/* Citation Context Table */}
      <Card>
        <CardHeader>
          <CardTitle>Citation Contexts</CardTitle>
          <CardDescription>
            All queries that cited this domain, with provider and context information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CitationContextTable
            data={citationsResult.data || []}
            total={citationsResult.total || 0}
            currentPage={currentPage}
            domain={domain}
          />
        </CardContent>
      </Card>
    </>
  );
}

function DomainDetailSkeleton() {
  return (
    <>
      {/* Overview Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 bg-muted/50 rounded-lg animate-pulse" />
        ))}
      </div>

      {/* Table Skeleton */}
      <Card>
        <CardHeader>
          <div className="h-6 w-48 bg-muted/50 rounded animate-pulse mb-2" />
          <div className="h-4 w-96 bg-muted/50 rounded animate-pulse" />
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-20 bg-muted/50 rounded animate-pulse" />
            ))}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

export function DomainDetailContent({ domain, currentPage }: DomainDetailContentProps) {
  return (
    <Suspense fallback={<DomainDetailSkeleton />}>
      <DomainDetailData domain={domain} currentPage={currentPage} />
    </Suspense>
  );
}

