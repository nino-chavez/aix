/**
 * Sort and View Options Component
 * Toolbar for sorting and changing view layouts
 */

'use client';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LayoutGrid, List, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export type SortOption = {
  value: string;
  label: string;
};

export type ViewLayout = 'grid' | 'list';

interface SortAndViewOptionsProps {
  sortOptions: SortOption[];
  currentSort: string;
  onSortChange: (sort: string) => void;
  viewLayout: ViewLayout;
  onViewLayoutChange: (layout: ViewLayout) => void;
  resultCount?: number;
}

export function SortAndViewOptions({
  sortOptions,
  currentSort,
  onSortChange,
  viewLayout,
  onViewLayoutChange,
  resultCount,
}: SortAndViewOptionsProps) {
  return (
    <div className="flex items-center justify-between gap-4 px-1">
      {/* Result Count */}
      {resultCount !== undefined && (
        <div className="text-sm text-white/60">
          {resultCount} item{resultCount !== 1 ? 's' : ''}
        </div>
      )}

      <div className="flex items-center gap-2 ml-auto">
        {/* Sort Options */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-4 w-4 text-white/50" />
          <Select value={currentSort} onValueChange={onSortChange}>
            <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white text-sm">
              <SelectValue placeholder="Sort by..." />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* View Layout Toggle */}
        <div className="flex items-center gap-1 bg-white/5 rounded-lg p-1 border border-white/10">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewLayoutChange('grid')}
            className={cn(
              'h-7 w-7 p-0 hover:bg-white/10',
              viewLayout === 'grid' && 'bg-white/10 text-white',
              viewLayout !== 'grid' && 'text-white/50'
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onViewLayoutChange('list')}
            className={cn(
              'h-7 w-7 p-0 hover:bg-white/10',
              viewLayout === 'list' && 'bg-white/10 text-white',
              viewLayout !== 'list' && 'text-white/50'
            )}
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
