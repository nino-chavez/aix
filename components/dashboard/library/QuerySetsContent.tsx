/**
 * Query Sets Content
 * Server component that loads query sets data
 * Used with Suspense boundary for progressive loading
 */

import { Suspense } from 'react';
import { getQuerySets } from '@/app/actions/query-library';
import { QueryLibraryContent } from './QueryLibraryContent';
import { Library, Play } from 'lucide-react';

async function QuerySetsData() {
  const querySetsResult = await getQuerySets();

  if (!querySetsResult.success || !querySetsResult.data) {
    if (querySetsResult.error) {
      return (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-8 backdrop-blur-sm">
          <h3 className="text-lg font-semibold text-red-400 mb-2">Error Loading Library</h3>
          <p className="text-sm text-red-200">{querySetsResult.error}</p>
        </div>
      );
    }
    return null;
  }

  const querySets = querySetsResult.data;

  return (
    <>
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Library className="h-5 w-5 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Total Query Sets</h3>
          </div>
          <div className="text-3xl font-bold text-white">{querySets.length}</div>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Play className="h-5 w-5 text-blue-400" />
            <h3 className="text-sm font-semibold text-white">Total Queries</h3>
          </div>
          <div className="text-3xl font-bold text-white">
            {querySets.reduce((sum, qs) => sum + qs.totalQueries, 0)}
          </div>
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <h3 className="text-sm font-semibold text-white mb-3">Industries Covered</h3>
          <div className="text-3xl font-bold text-white">
            {new Set(querySets.map((qs) => qs.industry)).size}
          </div>
        </div>
      </div>

      {/* Query Sets Content */}
      <QueryLibraryContent initialQuerySets={querySets} />
    </>
  );
}

function QuerySetsSkeleton() {
  return (
    <>
      {/* Stats Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm animate-pulse"
          >
            <div className="flex items-center gap-2 mb-3">
              <div className="h-5 w-5 bg-white/10 rounded" />
              <div className="h-4 w-32 bg-white/10 rounded" />
            </div>
            <div className="h-8 w-16 bg-white/10 rounded" />
          </div>
        ))}
      </div>

      {/* Content Skeleton */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm animate-pulse">
        <div className="h-10 w-64 bg-white/10 rounded mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 bg-white/10 rounded" />
          ))}
        </div>
      </div>
    </>
  );
}

export function QuerySetsContent() {
  return (
    <Suspense fallback={<QuerySetsSkeleton />}>
      <QuerySetsData />
    </Suspense>
  );
}

