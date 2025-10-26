/**
 * Content Brief Skeleton - Loading State
 * Phase 5, Week 15-16: UI Components
 *
 * Displays skeleton placeholders while content briefs are loading.
 */

import { Skeleton } from '@/components/ui/skeleton';

export function ContentBriefSkeleton() {
  return (
    <div className="space-y-4" aria-label="Loading content briefs">
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}
