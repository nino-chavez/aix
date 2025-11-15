/**
 * Selectable Card Wrapper
 * HOC that adds selection checkbox to cards
 */

'use client';

import { ReactNode } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { useBulkSelection } from '@/lib/context/BulkSelectionContext';
import { cn } from '@/lib/utils';

interface SelectableCardProps {
  id: string;
  children: ReactNode;
  className?: string;
  onSelect?: (id: string, selected: boolean) => void;
}

export function SelectableCard({ id, children, className, onSelect }: SelectableCardProps) {
  const { isSelected, toggleItem, hasSelection } = useBulkSelection();
  const selected = isSelected(id);

  const handleCheckboxChange = (checked: boolean) => {
    toggleItem(id);
    onSelect?.(id, checked as boolean);
  };

  const handleClick = (e: React.MouseEvent) => {
    // Only toggle if clicking the card (not interactive elements)
    if (
      e.target instanceof HTMLElement &&
      !e.target.closest('a, button, input, [role="button"]')
    ) {
      if (hasSelection || e.metaKey || e.ctrlKey || e.shiftKey) {
        e.preventDefault();
        toggleItem(id);
        onSelect?.(id, !selected);
      }
    }
  };

  return (
    <div
      className={cn(
        'relative group',
        selected && 'ring-2 ring-brand-500 ring-offset-2 ring-offset-background',
        className
      )}
      onClick={handleClick}
    >
      {/* Selection Checkbox */}
      <div
        className={cn(
          'absolute top-3 left-3 z-10 transition-opacity',
          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox
          checked={selected}
          onCheckedChange={handleCheckboxChange}
          className="bg-background border-white/30 data-[state=checked]:bg-brand-500 data-[state=checked]:border-brand-500"
          aria-label={selected ? 'Deselect item' : 'Select item'}
        />
      </div>

      {/* Card Content */}
      <div className={cn(selected && 'opacity-95')}>{children}</div>
    </div>
  );
}
