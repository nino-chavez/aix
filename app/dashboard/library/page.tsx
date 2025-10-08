/**
 * Query Library Page
 * Browse, manage, and execute saved query sets
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getQuerySets } from '@/app/actions/query-library';
import { QueryLibraryGrid } from '@/components/dashboard/library/QueryLibraryGrid';
import { Library, Sparkles, Play } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Query Library | AEO GEO Analytics',
  description: 'Browse and manage saved query sets',
};

export default async function QueryLibraryPage() {
  const querySetsResult = await getQuerySets();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Query Library</h1>
          <p className="text-muted-foreground mt-2">
            Browse, manage, and execute saved query sets
          </p>
        </div>
        <Link href="/dashboard/generate">
          <Button>
            <Sparkles className="h-4 w-4 mr-2" />
            Generate New Queries
          </Button>
        </Link>
      </div>

      {/* Quick Stats */}
      {querySetsResult.success && querySetsResult.data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Library className="h-4 w-4" />
                Total Query Sets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{querySetsResult.data.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Play className="h-4 w-4" />
                Total Queries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {querySetsResult.data.reduce((sum, qs) => sum + qs.totalQueries, 0)}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Industries Covered</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {new Set(querySetsResult.data.map((qs) => qs.industry)).size}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Query Sets Grid */}
      {querySetsResult.success && querySetsResult.data ? (
        <QueryLibraryGrid querySets={querySetsResult.data} />
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <Library className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Query Sets Yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Generate your first query set to get started
            </p>
            <Link href="/dashboard/generate">
              <Button>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Queries
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {querySetsResult.error && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Error Loading Library</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{querySetsResult.error}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
