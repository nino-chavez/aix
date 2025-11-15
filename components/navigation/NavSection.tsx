/**
 * NavSection Component
 * Collapsible navigation section with items and subitems
 */

'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { NavItem } from './NavItem';
import { cn } from '@/lib/utils';
import type { NavSection as NavSectionType, NavItem as NavItemType } from '@/lib/navigation/nav-config';
import { isPathActive } from '@/lib/navigation/nav-config';

interface NavSectionProps {
  section: NavSectionType;
  collapsed?: boolean;
  defaultExpanded?: boolean;
}

export function NavSection({ section, collapsed = false, defaultExpanded = false }: NavSectionProps) {
  const pathname = usePathname();
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());

  // Auto-expand if current path is within this section
  useEffect(() => {
    if (section.href && isPathActive(pathname, section.href)) {
      setIsExpanded(true);
    }

    if (section.items) {
      const newExpandedItems = new Set<string>();
      section.items.forEach((item, index) => {
        if (item.subitems) {
          const hasActiveSubitem = item.subitems.some((subitem) =>
            isPathActive(pathname, subitem.href)
          );
          if (hasActiveSubitem || isPathActive(pathname, item.href)) {
            newExpandedItems.add(`${section.id}-${index}`);
            setIsExpanded(true);
          }
        } else if (isPathActive(pathname, item.href)) {
          setIsExpanded(true);
        }
      });
      setExpandedItems(newExpandedItems);
    }
  }, [pathname, section]);

  const toggleItem = (itemIndex: number) => {
    const itemKey = `${section.id}-${itemIndex}`;
    setExpandedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemKey)) {
        next.delete(itemKey);
      } else {
        next.add(itemKey);
      }
      return next;
    });
  };

  // Section without items (direct link)
  if (!section.items && section.href) {
    const isActive = isPathActive(pathname, section.href);
    return (
      <NavItem
        label={section.label}
        href={section.href}
        icon={section.icon}
        badge={section.badge}
        isActive={isActive}
        depth={0}
        collapsed={collapsed}
      />
    );
  }

  // Section with items
  return (
    <div className="space-y-1">
      {/* Section Header */}
      {!collapsed && section.collapsible && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-white/40 uppercase tracking-wider hover:text-white/60 transition-colors"
          aria-expanded={isExpanded}
        >
          <span>{section.label}</span>
          <svg
            className={cn(
              'h-3 w-3 transition-transform',
              isExpanded && 'rotate-180'
            )}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      )}

      {/* Section Items */}
      {section.items && (
        <div
          className={cn(
            'space-y-0.5 overflow-hidden transition-all duration-200',
            collapsed || isExpanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
          )}
        >
          {section.items.map((item: NavItemType, index: number) => {
            const itemKey = `${section.id}-${index}`;
            const isItemExpanded = expandedItems.has(itemKey);
            const hasSubitems = Boolean(item.subitems && item.subitems.length > 0);

            // Check if item or any subitem is active
            let isActive = isPathActive(pathname, item.href);
            const hasActiveSubitem = item.subitems?.some((subitem) =>
              isPathActive(pathname, subitem.href)
            );

            if (hasActiveSubitem) {
              isActive = false; // Don't highlight parent if subitem is active
            }

            return (
              <div key={itemKey}>
                {/* Item */}
                <NavItem
                  label={item.label}
                  href={item.href}
                  icon={item.icon}
                  badge={item.badge}
                  isActive={isActive}
                  depth={0}
                  collapsed={collapsed}
                  hasSubitems={hasSubitems}
                  isExpanded={isItemExpanded}
                  onToggle={hasSubitems ? () => toggleItem(index) : undefined}
                  external={item.external}
                  isParentActive={hasActiveSubitem}
                />

                {/* Subitems */}
                {hasSubitems && item.subitems && (
                  <div
                    className={cn(
                      'overflow-hidden transition-all duration-200',
                      isItemExpanded && !collapsed ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'
                    )}
                  >
                    <div className="space-y-0.5 mt-0.5">
                      {item.subitems.map((subitem) => {
                        const isSubitemActive = isPathActive(pathname, subitem.href);
                        return (
                          <NavItem
                            key={subitem.href}
                            label={subitem.label}
                            href={subitem.href}
                            badge={subitem.badge}
                            isActive={isSubitemActive}
                            depth={1}
                            collapsed={collapsed}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
