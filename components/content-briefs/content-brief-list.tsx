/**
 * Content Brief List
 * Phase 5, Week 15-16: UI Components
 *
 * Displays a responsive grid of content brief cards with loading, empty, and error states.
 */

'use client';

import { ContentBriefCard } from './content-brief-card';
import { ContentBriefSkeleton } from './content-brief-skeleton';
import { ContentBriefsErrorAlert } from './content-briefs-error-alert';
import type { ContentBrief } from '@/types/content-brief';

interface ContentBriefListProps {
  briefs: ContentBrief[];
  isLoading: boolean;
  error: string | null;
  onGenerateContent: (briefId: string) => void;
  onRetry: () => void;
  onGenerateBriefs: () => void;
  generatingBriefId?: string;
}

export function ContentBriefList({
  briefs,
  isLoading,
  error,
  onGenerateContent,
  onRetry,
  onGenerateBriefs,
  generatingBriefId,
}: ContentBriefListProps) {
  // Loading state
  if (isLoading) {
    return (
      <div aria-live="polite" aria-busy="true">
        <ContentBriefSkeleton />
      </div>
    );
  }

  // Error state
  if (error) {
    return <ContentBriefsErrorAlert error={error} onRetry={onRetry} />;
  }

  // Empty state
  if (briefs.length === 0) {
    return (
      <div className="rounded-xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent px-6 py-10 text-center">
        <h2 className="mb-2 text-heading-md font-semibold">
          No Content Briefs Yet
        </h2>
        <p className="mx-auto mb-6 max-w-xl text-body-md text-muted-foreground">
          Generate your first brief above to identify high-value content opportunities. Your briefs
          will appear here once they’ve been created.
        </p>
        <button
          type="button"
          onClick={onGenerateBriefs}
          className="text-body-sm font-medium text-brand-400 underline-offset-4 hover:text-brand-300 hover:underline"
        >
          Scroll to Generate Briefs
        </button>
      </div>
    );
  }

  // Success state - Responsive grid
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      aria-live="polite"
      aria-busy="false"
    >
      {briefs.map((brief) => (
        <ContentBriefCard
          key={brief.id}
          brief={brief}
          onGenerateContent={onGenerateContent}
          isGenerating={generatingBriefId === brief.id}
        />
      ))}
    </div>
  );
}
