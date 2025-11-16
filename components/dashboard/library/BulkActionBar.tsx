'use client';

import { Button } from '@/components/ui/button';
import { formatCost } from '@/lib/utils/cost-calculator';
import { Play, Save, Download, X } from 'lucide-react';

interface BulkActionBarProps {
  selectedCount: number;
  estimatedCost?: number | null;
  onExecuteSelected?: () => void;
  onSaveSelected?: () => void;
  onExportSelected?: () => void;
  onClearSelection?: () => void;
}

export function BulkActionBar({
  selectedCount,
  estimatedCost,
  onExecuteSelected,
  onSaveSelected,
  onExportSelected,
  onClearSelection,
}: BulkActionBarProps) {
  if (selectedCount === 0) return null;

  const costLabel =
    typeof estimatedCost === 'number' ? formatCost(estimatedCost, 4) : undefined;

  return (
    <div className="sticky bottom-0 left-0 right-0 z-20 mt-4 border-t border-[#1F2937] bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 text-sm">
        <div className="space-y-0.5">
          <p className="font-medium text-foreground">
            {selectedCount} {selectedCount === 1 ? 'query selected' : 'queries selected'}
          </p>
          <p className="text-xs text-muted-foreground">
            {costLabel
              ? `Estimated cost: ${costLabel} for ${selectedCount} quer${
                  selectedCount === 1 ? 'y' : 'ies'
                } (Claude only)`
              : 'Cost estimate unavailable'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={onClearSelection}
            className="h-8 px-2 text-xs text-muted-foreground"
          >
            <X className="mr-1 h-3 w-3" />
            Deselect all
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onExportSelected}
            className="h-8 px-3 text-xs"
          >
            <Download className="mr-1.5 h-3 w-3" />
            Export
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onSaveSelected}
            className="h-8 px-3 text-xs"
          >
            <Save className="mr-1.5 h-3 w-3" />
            Save
          </Button>
          <Button
            size="sm"
            onClick={onExecuteSelected}
            className="h-8 px-3 text-xs"
          >
            <Play className="mr-1.5 h-3 w-3" />
            Execute selected
          </Button>
        </div>
      </div>
    </div>
  );
}


