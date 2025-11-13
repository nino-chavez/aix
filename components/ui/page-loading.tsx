/**
 * Reusable Page Loading Component
 * Generic loading skeleton for dashboard pages
 */

import { Skeleton } from '@/components/ui/skeleton';

interface PageLoadingProps {
  title?: string;
  subtitle?: string;
  showStats?: boolean;
  statsCount?: number;
  showFilters?: boolean;
  gridColumns?: 1 | 2 | 3 | 4;
  cardCount?: number;
}

export function PageLoading({
  title,
  subtitle,
  showStats = false,
  statsCount = 3,
  showFilters = false,
  gridColumns = 3,
  cardCount = 6,
}: PageLoadingProps) {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          {title ? (
            <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
          ) : (
            <Skeleton className="h-10 w-64" />
          )}
          {subtitle ? (
            <p className="text-white/70">{subtitle}</p>
          ) : (
            <Skeleton className="h-5 w-96" />
          )}
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-40" />
        </div>
      </div>

      {/* Stats Cards */}
      {showStats && (
        <div className={`grid grid-cols-1 md:grid-cols-${statsCount} gap-4`}>
          {Array.from({ length: statsCount }).map((_, i) => (
            <div key={i} className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-3">
                <Skeleton className="h-5 w-5 rounded" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-10 w-16 mb-1" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))}
        </div>
      )}

      {/* Search and Filters */}
      {showFilters && (
        <div className="flex gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-24" />
        </div>
      )}

      {/* Content Grid */}
      <div className={`grid grid-cols-1 ${gridColumns === 2 ? 'md:grid-cols-2' : gridColumns === 3 ? 'md:grid-cols-2 lg:grid-cols-3' : gridColumns === 4 ? 'md:grid-cols-2 lg:grid-cols-4' : ''} gap-6`}>
        {Array.from({ length: cardCount }).map((_, i) => (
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
