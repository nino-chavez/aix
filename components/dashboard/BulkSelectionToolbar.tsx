/**
 * Bulk Selection Toolbar
 * Actions bar for bulk operations
 */

'use client';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { useBulkSelection } from '@/lib/context/BulkSelectionContext';
import { Download, Tag, Trash2, X, MoreVertical, FolderOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BulkSelectionToolbarProps {
  allItemIds: string[];
  onBulkDelete?: () => void;
  onBulkTag?: () => void;
  onBulkExport?: () => void;
  onBulkChangeBrand?: () => void;
  className?: string;
}

export function BulkSelectionToolbar({
  allItemIds,
  onBulkDelete,
  onBulkTag,
  onBulkExport,
  onBulkChangeBrand,
  className,
}: BulkSelectionToolbarProps) {
  const { selectedCount, hasSelection, selectAll, clearSelection, selectedIds } = useBulkSelection();

  const allSelected = selectedCount === allItemIds.length && allItemIds.length > 0;
  const someSelected = selectedCount > 0 && selectedCount < allItemIds.length;

  const handleSelectAll = () => {
    if (allSelected) {
      clearSelection();
    } else {
      selectAll(allItemIds);
    }
  };

  if (!hasSelection) {
    return null;
  }

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 p-4 rounded-lg bg-brand-500/10 border border-brand-500/20 backdrop-blur-sm',
        className
      )}
    >
      {/* Left: Selection info */}
      <div className="flex items-center gap-3">
        <Checkbox
          checked={allSelected}
          onCheckedChange={handleSelectAll}
          className="border-white/30"
          aria-label={allSelected ? 'Deselect all' : 'Select all'}
          ref={(el) => {
            if (el && someSelected) {
              const input = el.querySelector('input');
              if (input) {
                input.indeterminate = true;
              }
            }
          }}
        />
        <span className="text-sm font-medium text-white">
          {selectedCount} item{selectedCount !== 1 ? 's' : ''} selected
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={clearSelection}
          className="h-7 text-xs text-white/60 hover:text-white hover:bg-white/10"
        >
          <X className="h-3.5 w-3.5 mr-1" />
          Clear
        </Button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {onBulkDelete && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onBulkDelete}
            className="h-8 text-xs text-white/80 hover:text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1.5" />
            Delete
          </Button>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-8 border-white/20 text-white/80 hover:text-white hover:bg-white/10"
            >
              <MoreVertical className="h-3.5 w-3.5 mr-1.5" />
              More Actions
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            {onBulkTag && (
              <DropdownMenuItem onClick={onBulkTag}>
                <Tag className="h-4 w-4 mr-2" />
                Add Tags
              </DropdownMenuItem>
            )}
            {onBulkChangeBrand && (
              <DropdownMenuItem onClick={onBulkChangeBrand}>
                <FolderOpen className="h-4 w-4 mr-2" />
                Change Brand
              </DropdownMenuItem>
            )}
            {onBulkExport && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onBulkExport}>
                  <Download className="h-4 w-4 mr-2" />
                  Export Selected
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
