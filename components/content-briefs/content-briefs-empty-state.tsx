/**
 * Content Briefs Empty State
 * Phase 5, Week 15-16: UI Components
 *
 * Displays when no content briefs have been generated yet.
 */

import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ContentBriefsEmptyStateProps {
  onGenerateBriefs: () => void;
}

export function ContentBriefsEmptyState({ onGenerateBriefs }: ContentBriefsEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <FileQuestion className="h-12 w-12 text-muted-foreground mb-4" aria-hidden="true" />
      <h3 className="text-heading-lg font-semibold mb-2">
        No Content Briefs Yet
      </h3>
      <p className="text-body-md text-muted-foreground mb-6 max-w-md">
        Select a competitive benchmark and generate briefs to identify high-value content opportunities.
      </p>
      <Button size="lg" onClick={onGenerateBriefs}>
        Generate Briefs
      </Button>
    </div>
  );
}
