/**
 * Query Set Quick Actions
 * Quick copy and execute actions for query sets
 */

'use client';

import { Button } from '@/components/ui/button';
// import { CopyButton } from '@/components/ui/copy-button';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';

interface QuerySetQuickActionsProps {
  querySetId: string;
  queryCount: number;
}

export function QuerySetQuickActions({ querySetId: _querySetId, queryCount }: QuerySetQuickActionsProps) {
  const handleCopyAllQueries = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Placeholder for copying all queries functionality
    toast.info(`Copy all ${queryCount} queries feature coming soon`);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleCopyAllQueries}
      className="gap-1.5 text-white/60 hover:text-white hover:bg-white/5"
    >
      <Copy className="h-3.5 w-3.5" />
      <span className="text-xs">Copy All Queries</span>
    </Button>
  );
}
