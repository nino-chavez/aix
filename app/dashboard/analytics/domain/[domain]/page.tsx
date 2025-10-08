/**
 * Domain Detail Page
 * Shows comprehensive analytics for a specific domain
 */

// Force dynamic rendering (required for Supabase cookies)
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { getDomainDetail, getDomainCitations } from '@/app/actions/analytics';
import { DomainOverview } from '@/components/dashboard/analytics/DomainOverview';
import { CitationContextTable } from '@/components/dashboard/analytics/CitationContextTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface PageProps {
  params: Promise<{
    domain: string;
  }>;
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function DomainDetailPage({ params, searchParams }: PageProps) {
  const { domain } = await params;
  const { page: pageParam } = await searchParams;

  const decodedDomain = decodeURIComponent(domain);
  const currentPage = Number(pageParam) || 1;

  // Fetch domain details and citations in parallel
  const [detailResult, citationsResult] = await Promise.all([
    getDomainDetail(decodedDomain),
    getDomainCitations(decodedDomain, currentPage, 20),
  ]);

  if (!detailResult.success || !detailResult.data) {
    notFound();
  }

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
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            {decodedDomain}
            <a
              href={`https://${decodedDomain}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="h-5 w-5" />
            </a>
          </h1>
          <p className="text-muted-foreground mt-1">
            Detailed citation analytics and context
          </p>
        </div>
      </div>

      {/* Domain Overview */}
      <Suspense fallback={<DomainOverviewSkeleton />}>
        <DomainOverview data={detailResult.data} />
      </Suspense>

      {/* Citation Context Table */}
      <Card>
        <CardHeader>
          <CardTitle>Citation Contexts</CardTitle>
          <CardDescription>
            All queries that cited this domain, with provider and context information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<CitationTableSkeleton />}>
            <CitationContextTable
              data={citationsResult.data || []}
              total={citationsResult.total || 0}
              currentPage={currentPage}
              domain={decodedDomain}
            />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

function DomainOverviewSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardHeader className="pb-2">
            <div className="h-4 bg-muted rounded w-24 animate-pulse" />
          </CardHeader>
          <CardContent>
            <div className="h-8 bg-muted rounded w-16 animate-pulse" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function CitationTableSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-20 bg-muted rounded animate-pulse" />
      ))}
    </div>
  );
}
