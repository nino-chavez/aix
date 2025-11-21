/**
 * NavigationSidebar Component
 * Main sidebar navigation with collapsible sections and responsive behavior
 */

'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { NavSection } from './NavSection';
import { BrandSelector } from './BrandSelector';
import { ClientEngagementSwitcher } from './ClientEngagementSwitcher';
import { cn } from '@/lib/utils';
import { navigationConfig, filterNavigationByRole, type UserRole } from '@/lib/navigation/nav-config';

interface NavigationSidebarProps {
  userRole?: UserRole;
  className?: string;
}

const COLLAPSED_KEY = 'sidebar-collapsed';

export function NavigationSidebar({ userRole = 'admin', className }: NavigationSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load collapsed state from localStorage
  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem(COLLAPSED_KEY);
    if (stored !== null) {
      setCollapsed(stored === 'true');
    }
  }, []);

  // Save collapsed state to localStorage
  const toggleCollapsed = () => {
    const newCollapsed = !collapsed;
    setCollapsed(newCollapsed);
    localStorage.setItem(COLLAPSED_KEY, String(newCollapsed));
  };

  // Filter navigation based on role
  const sections = filterNavigationByRole(navigationConfig, userRole);

  // Separate primary and secondary navigation
  const primarySections = sections.filter(
    (s) => s.id !== 'settings' && s.id !== 'admin'
  );
  const secondarySections = sections.filter(
    (s) => s.id === 'settings' || s.id === 'admin'
  );

  // Don't render until mounted to avoid hydration mismatch
  if (!mounted) {
    return (
      <div className={cn('bg-[#0A0A0A] border-r border-white/10', className)}>
        <div className="w-64" />
      </div>
    );
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-0 bottom-0 z-40 bg-[#0A0A0A] border-r border-white/10 transition-all duration-300 ease-in-out flex flex-col',
        collapsed ? 'w-16' : 'w-64',
        className
      )}
    >
      {/* Sidebar Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">AIQ</h1>
              <p className="text-xs text-white/50">Answer Intelligence</p>
            </div>
          </div>
        )}
        <button
          onClick={toggleCollapsed}
          className={cn(
            'flex items-center justify-center h-8 w-8 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors',
            collapsed && 'mx-auto'
          )}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Client Engagement Switcher */}
      <div className="border-b border-white/10 px-3 py-3">
        <ClientEngagementSwitcher collapsed={collapsed} />
      </div>

      {/* Brand Selector */}
      <div className="border-b border-white/10 px-3 py-3">
        <BrandSelector collapsed={collapsed} />
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 space-y-6">
        {primarySections.map((section) => (
          <NavSection
            key={section.id}
            section={section}
            collapsed={collapsed}
            defaultExpanded={!section.collapsible}
          />
        ))}
      </nav>

      {/* Secondary Navigation (Settings, Admin) */}
      {secondarySections.length > 0 && (
        <div className="border-t border-white/10 px-3 py-4 space-y-2">
          {secondarySections.map((section) => (
            <NavSection
              key={section.id}
              section={section}
              collapsed={collapsed}
              defaultExpanded={false}
            />
          ))}
        </div>
      )}

      {/* Sidebar Footer */}
      {!collapsed && (
        <div className="border-t border-white/10 px-4 py-3">
          <div className="text-xs text-white/40">
            <div>Version 1.0.0</div>
            <div className="mt-1">
              <a
                href="/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 transition-colors"
              >
                Documentation
              </a>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
