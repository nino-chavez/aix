/**
 * Query Library Page
 * Browse, manage, and execute saved query sets
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getQuerySets } from '@/app/actions/query-library';
import { QueryLibraryGrid } from '@/components/dashboard/library/QueryLibraryGrid';
import { QueryLibraryExportButton } from '@/components/dashboard/library/QueryLibraryExportButton';
import { Library, Sparkles, Play } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Query Library | AIQ',
  description: 'Browse and manage saved query sets',
};

export default async function QueryLibraryPage() {
  const querySetsResult = await getQuerySets();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Query Library</h1>
          <p className="text-white/70 mt-2">
            Browse, manage, and execute saved query sets
          </p>
        </div>
        <div className="flex gap-2">
          <QueryLibraryExportButton />
          <Link href="/dashboard/generate">
            <Button className="bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white">
              <Sparkles className="h-4 w-4 mr-2" />
              Generate New Queries
            </Button>
          </Link>
        </div>
      </div>

      {/* Quick Stats */}
      {querySetsResult.success && querySetsResult.data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Library className="h-5 w-5 text-blue-400" />
              <h3 className="text-sm font-semibold text-white">Total Query Sets</h3>
            </div>
            <div className="text-3xl font-bold text-white">{querySetsResult.data.length}</div>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-3">
              <Play className="h-5 w-5 text-green-400" />
              <h3 className="text-sm font-semibold text-white">Total Queries</h3>
            </div>
            <div className="text-3xl font-bold text-white">
              {querySetsResult.data.reduce((sum, qs) => sum + qs.totalQueries, 0)}
            </div>
          </div>

          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
            <h3 className="text-sm font-semibold text-white mb-3">Industries Covered</h3>
            <div className="text-3xl font-bold text-white">
              {new Set(querySetsResult.data.map((qs) => qs.industry)).size}
            </div>
          </div>
        </div>
      )}

      {/* Query Sets Grid */}
      {querySetsResult.success && querySetsResult.data ? (
        <QueryLibraryGrid querySets={querySetsResult.data} />
      ) : (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 backdrop-blur-sm text-center">
          <Library className="h-12 w-12 mx-auto text-white/40 mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-white">No Query Sets Yet</h3>
          <p className="text-sm text-white/60 mb-6">
            Generate your first query set to get started
          </p>
          <Link href="/dashboard/generate">
            <Button className="bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white">
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Queries
            </Button>
          </Link>
        </div>
      )}

      {querySetsResult.error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 backdrop-blur-sm">
          <h3 className="text-lg font-semibold text-red-400 mb-2">Error Loading Library</h3>
          <p className="text-sm text-red-200">{querySetsResult.error}</p>
        </div>
      )}
    </div>
  );
}
