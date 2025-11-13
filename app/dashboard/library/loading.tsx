/**
 * Loading state for Query Library Page
 * Shown while fetching query sets
 */

import { Skeleton } from '@/components/ui/skeleton';
import { Library, Sparkles } from 'lucide-react';

export default function Loading() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-white">Query Library</h1>
          <p className="text-white/70">
            Browse, manage, and execute saved query sets
          </p>
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-48" />
        </div>
      </div>

      {/* Quick Stats Skeletons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Library className="h-5 w-5 text-blue-400" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-10 w-16 mb-1" />
          <Skeleton className="h-3 w-32" />
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-5 w-5 text-green-400" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-10 w-20 mb-1" />
          <Skeleton className="h-3 w-28" />
        </div>

        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-3">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-10 w-12 mb-1" />
          <Skeleton className="h-3 w-36" />
        </div>
      </div>

      {/* Search and Filters Skeleton */}
      <div className="flex gap-4">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-10 w-32" />
      </div>

      {/* Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="bg-white/[0.03] border border-white/10 rounded-xl p-6 space-y-4">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <div className="flex gap-2 pt-2">
              <Skeleton className="h-6 w-20" />
              <Skeleton className="h-6 w-16" />
            </div>
            <div className="flex gap-2 pt-4">
              <Skeleton className="h-9 flex-1" />
              <Skeleton className="h-9 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
