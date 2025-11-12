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
}: NavItemProps) {
  const paddingLeft = {
    0: 'pl-3',
    1: 'pl-6',
    2: 'pl-12',
  }[depth];

  const content = (
    <div
      className={cn(
        'group flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all relative',
        paddingLeft,
        isActive
          ? 'bg-white/10 text-white'
          : 'text-white/70 hover:bg-white/5 hover:text-white',
        collapsed && depth === 0 && 'justify-center px-2'
      )}
    >
      {/* Active indicator */}
      {isActive && (
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-500 rounded-r-full" />
      )}

      {/* Icon */}
      {Icon && (
        <Icon
          className={cn(
            'flex-shrink-0 transition-colors',
            isActive ? 'text-blue-400' : 'text-white/60 group-hover:text-white/80',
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
        <span className="flex-shrink-0 px-2 py-0.5 text-xs font-semibold bg-blue-500/20 text-blue-400 rounded-full">
          {badge}
        </span>
      )}

      {/* Expand arrow for items with subitems */}
      {!collapsed && hasSubitems && (
        <ChevronRight
          className={cn(
            'h-4 w-4 flex-shrink-0 text-white/40 transition-transform',
            isExpanded && 'rotate-90'
          )}
        />
      )}
    </div>
  );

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
