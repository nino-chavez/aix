/**
 * NavItem Component
 * Individual navigation item with support for icons, badges, and active states
 */

'use client';

import Link from 'next/link';
import { type LucideIcon, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItemProps {
  label: string;
  href: string;
  icon?: LucideIcon;
  badge?: number | string;
  isActive: boolean;
  depth: 0 | 1 | 2;
  collapsed?: boolean;
  hasSubitems?: boolean;
  isExpanded?: boolean;
  onToggle?: () => void;
  external?: boolean;
  isParentActive?: boolean;
}

export function NavItem({
  label,
  href,
  icon: Icon,
  badge,
  isActive,
  depth,
  collapsed = false,
  hasSubitems = false,
  isExpanded = false,
  onToggle,
  external = false,
  isParentActive = false,
}: NavItemProps) {
  const paddingLeft = {
    0: 'pl-3',
    1: 'pl-6',
    2: 'pl-12',
  }[depth];

  // Determine active state styling
  const isChildActive = isActive && depth > 0;
  const isParentActiveState = isParentActive && depth === 0 && !isActive;
  const isInactive = !isActive && !isParentActiveState;

  const content = (
    <div
      className={cn(
        'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all relative',
        paddingLeft,
        // Active child: filled background
        isChildActive && 'bg-[#5B7CFF] text-[#FFFFFF] font-semibold rounded-r',
        // Active parent: left border, transparent bg
        isParentActiveState && 'border-l-[3px] border-[#5B7CFF] text-[#FFFFFF] font-semibold bg-transparent',
        // Inactive states
        isInactive && depth === 0 && 'text-[#6B7280] font-medium hover:bg-[#1F2937] hover:text-white',
        isInactive && depth > 0 && 'text-[#9CA3AF] font-normal hover:bg-[#1F2937] hover:text-white',
        // Hover for active items (no change)
        (isChildActive || isParentActiveState) && 'hover:bg-[#5B7CFF]',
        collapsed && depth === 0 && 'justify-center px-2'
      )}
    >
      {/* Icon */}
      {Icon && (
        <Icon
          className={cn(
            'flex-shrink-0 transition-colors',
            isChildActive && 'text-[#FFFFFF]',
            isParentActiveState && 'text-[#5B7CFF]',
            isInactive && depth === 0 && 'text-[#6B7280]',
            isInactive && depth > 0 && 'text-[#9CA3AF]',
            depth === 0 ? 'h-5 w-5' : 'h-4 w-4'
          )}
        />
      )}

      {/* Label */}
      {!collapsed && (
        <span className="flex-1 truncate">{label}</span>
      )}

      {/* Badge */}
      {!collapsed && badge && (
        <span className={cn(
          'flex-shrink-0 px-2 py-0.5 text-xs font-semibold rounded-full',
          isChildActive && 'bg-white/20 text-white',
          isParentActiveState && 'bg-[#5B7CFF]/20 text-[#5B7CFF]',
          isInactive && 'bg-blue-500/20 text-blue-400'
        )}>
          {badge}
        </span>
      )}

      {/* Expand arrow for items with subitems */}
      {!collapsed && hasSubitems && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggle?.();
          }}
          className="flex-shrink-0 p-1 -mr-1 rounded hover:bg-white/10 transition-colors"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse submenu' : 'Expand submenu'}
        >
          <ChevronRight
            className={cn(
              'h-4 w-4 text-white/40 transition-transform',
              isExpanded && 'rotate-90'
            )}
          />
        </button>
      )}
    </div>
  );

  // Dual-function: if item has subitems AND href, make main area clickable link, chevron toggles
  if (hasSubitems && onToggle && href) {
    return (
      <div className="relative">
        <Link href={href} className="block">
          {content}
        </Link>
      </div>
    );
  }

  // Legacy behavior: if item has subitems but no href, use button toggle
  if (hasSubitems && onToggle) {
    return (
      <button
        onClick={onToggle}
        className="w-full text-left"
        aria-expanded={isExpanded}
      >
        {content}
      </button>
    );
  }

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="block"
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className="block">
      {content}
    </Link>
  );
}
