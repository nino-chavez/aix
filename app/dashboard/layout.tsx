/**
 * Dashboard Layout
 * Sidebar navigation with mobile-responsive design
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { BarChart3, Search } from 'lucide-react';
import { NavigationSidebar } from '@/components/navigation/NavigationSidebar';
import { MobileNav } from '@/components/navigation/MobileNav';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';
import { BrandProvider } from '@/lib/context/BrandContext';
import { ClientEngagementProvider } from '@/lib/context/ClientEngagementContext';
import { cn } from '@/lib/utils';

const COLLAPSED_KEY = 'sidebar-collapsed';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Load sidebar collapsed state
  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem(COLLAPSED_KEY);
    if (stored !== null) {
      setSidebarCollapsed(stored === 'true');
    }
  }, []);

  // Listen for localStorage changes to sync sidebar state
  useEffect(() => {
    const handleStorage = () => {
      const stored = localStorage.getItem(COLLAPSED_KEY);
      if (stored !== null) {
        setSidebarCollapsed(stored === 'true');
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  return (
    <ClientEngagementProvider>
      <BrandProvider>
        <div className="min-h-screen bg-black text-white relative overflow-x-hidden">
        {/* Vercel-style grid background */}
        <div className="fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />

        {/* Sidebar Navigation (Desktop) */}
        <div className="hidden md:block">
          <NavigationSidebar userRole="admin" />
        </div>

      {/* Main Content Area */}
      <div
        className={cn(
          'relative z-10 flex flex-col min-h-screen transition-all duration-300',
          mounted && 'md:ml-64',
          sidebarCollapsed && mounted && 'md:ml-16'
        )}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-black/80 backdrop-blur-lg">
          <div className="px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              {/* Left: Mobile Menu + Logo */}
              <div className="flex items-center gap-4">
                <MobileNav userRole="admin" />

                {/* Mobile Logo */}
                <Link href="/dashboard" className="flex items-center gap-3 md:hidden">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
                    <BarChart3 className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <h1 className="text-sm font-semibold text-white">AIQ</h1>
                  </div>
                </Link>

                {/* Global Search (Desktop) */}
                <Button
                  variant="outline"
                  className="hidden md:flex items-center gap-2 w-64 justify-start text-white/60 border-white/10 hover:bg-white/5 hover:text-white"
                >
                  <Search className="h-4 w-4" />
                  <span className="text-sm">Search...</span>
                  <kbd className="ml-auto pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border border-white/10 bg-white/5 px-1.5 font-mono text-[10px] font-medium text-white/60">
                    <span className="text-xs">⌘</span>K
                  </kbd>
                </Button>
              </div>

              {/* Right: Notifications + User Menu */}
              <div className="flex items-center gap-2">
                <NotificationBell />

                {/* User Menu */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-2 text-white/70 hover:text-white hover:bg-white/10"
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-semibold">
                        U
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 bg-black border-white/10">
                    <div className="px-3 py-2">
                      <p className="text-sm font-medium text-white">User Name</p>
                      <p className="text-xs text-white/60">user@example.com</p>
                    </div>
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard/settings/organization" className="text-white/90 hover:text-white cursor-pointer">
                        Account Settings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <a
                        href="/docs"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-white/90 hover:text-white cursor-pointer"
                      >
                        Documentation
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="bg-white/10" />
                    <DropdownMenuItem asChild>
                      <SignOutButton className="text-red-400 hover:text-red-300 cursor-pointer w-full">
                        Sign Out
                      </SignOutButton>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 overflow-y-auto">
          {children}
        </main>
      </div>

        {/* Onboarding Tour */}
        <OnboardingTour />
      </div>
      </BrandProvider>
    </ClientEngagementProvider>
  );
}
