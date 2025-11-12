/**
 * MobileNav Component
 * Sheet-based mobile navigation menu
 */

'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavSection } from './NavSection';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { navigationConfig, filterNavigationByRole, type UserRole } from '@/lib/navigation/nav-config';

interface MobileNavProps {
  userRole?: UserRole;
}

export function MobileNav({ userRole = 'admin' }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  // Filter navigation based on role
  const sections = filterNavigationByRole(navigationConfig, userRole);

  // Separate primary and secondary navigation
  const primarySections = sections.filter(
    (s) => s.id !== 'settings' && s.id !== 'admin'
  );
  const secondarySections = sections.filter(
    (s) => s.id === 'settings' || s.id === 'admin'
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="text-white hover:bg-white/10 md:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Toggle navigation menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[280px] sm:w-[320px] bg-[#0A0A0A] border-white/10 p-0">
        <SheetHeader className="border-b border-white/10 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
                <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              </div>
              <SheetTitle className="text-white">AIQ</SheetTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setOpen(false)}
              className="h-8 w-8 text-white/60 hover:text-white hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </SheetHeader>

        {/* Primary Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {primarySections.map((section) => (
            <NavSection
              key={section.id}
              section={section}
              collapsed={false}
              defaultExpanded={!section.collapsible}
            />
          ))}
        </nav>

        {/* Secondary Navigation */}
        {secondarySections.length > 0 && (
          <div className="border-t border-white/10 px-3 py-4 space-y-2">
            {secondarySections.map((section) => (
              <NavSection
                key={section.id}
                section={section}
                collapsed={false}
                defaultExpanded={false}
              />
            ))}
          </div>
        )}

        {/* Mobile Footer */}
        <div className="border-t border-white/10 px-6 py-4">
          <div className="text-xs text-white/40">
            <div>Version 1.0.0</div>
            <div className="mt-1">
              <a
                href="https://docs.aiq.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 transition-colors"
              >
                Documentation
              </a>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
