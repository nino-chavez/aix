/**
 * Query Comparison Page
 * Side-by-side comparison of multiple queries
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { QueryComparisonView } from '@/components/dashboard/analytics/QueryComparisonView';
import { getQueryDetails } from '@/app/actions/analytics';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Compare Queries | AIQ',
  description: 'Compare query responses side-by-side',
};

interface PageProps {
  searchParams: Promise<{ q1?: string; q2?: string; q3?: string; q4?: string; q5?: string }>;
}

async function ComparisonContent({ queryIds }: { queryIds: string[] }) {
  // Fetch all query details
  const queryDetails = await Promise.all(
    queryIds.map((id) => getQueryDetails(id))
  );

  // Check for errors
  const errors = queryDetails.filter((q) => !q.success);
  if (errors.length > 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-destructive mb-4">
            Failed to load {errors.length} quer{errors.length === 1 ? 'y' : 'ies'}
          </p>
          <Link href="/dashboard/analytics/queries">
            <Button variant="outline">Back to Queries</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const queries = queryDetails
    .filter((q) => q.success && q.data)
    .map((q) => q.data!);

  if (queries.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground mb-4">No valid queries found</p>
          <Link href="/dashboard/analytics/queries">
            <Button variant="outline">Back to Queries</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return <QueryComparisonView queries={queries} />;
}

export default async function CompareQueriesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  
  // Extract query IDs from URL params (q1, q2, q3, q4, q5)
  const queryIds = [
    params.q1,
    params.q2,
    params.q3,
    params.q4,
    params.q5,
  ].filter((id): id is string => Boolean(id));

  if (queryIds.length < 2) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/analytics/queries">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Queries
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">Compare Queries</h1>
          </div>
        </div>
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground mb-4">
              Please select 2-5 queries to compare
            </p>
            <Link href="/dashboard/analytics/queries">
              <Button variant="outline">Go to Query Explorer</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (queryIds.length > 5) {
    return (
      <div className="space-y-6 p-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/analytics/queries">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Queries
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">Compare Queries</h1>
          </div>
        </div>
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-destructive mb-4">
              Cannot compare more than 5 queries at once
            </p>
            <Link href="/dashboard/analytics/queries">
              <Button variant="outline">Go to Query Explorer</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/analytics/queries">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Queries
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">Compare Queries</h1>
          <p className="text-sm text-white/70 mt-1">
            Comparing {queryIds.length} quer{queryIds.length === 1 ? 'y' : 'ies'}
          </p>
        </div>
      </div>

      {/* Comparison Content */}
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading queries...</p>
            </CardContent>
          </Card>
        }
      >
        <ComparisonContent queryIds={queryIds} />
      </Suspense>
    </div>
  );
}

