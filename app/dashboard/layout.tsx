/**
 * Dashboard Layout
 * Mobile-first responsive layout with comprehensive navigation
 */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Play,
  Sparkles,
  Library,
  BookOpen,
  Menu,
  Building2,
  Home,
  Brain,
  Settings,
  Users,
  Key,
  TrendingUp,
  Activity,
  LogOut,
  Server,
  Calendar,
  Lightbulb,
} from 'lucide-react';
import { SignOutButton } from '@/components/auth/SignOutButton';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { NotificationBell } from '@/components/dashboard/NotificationBell';
import { OnboardingTour } from '@/components/onboarding/OnboardingTour';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: Home },
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/dashboard/generate', label: 'Generate', icon: Sparkles },
  { href: '/dashboard/execute', label: 'Execute', icon: Play },
  { href: '/dashboard/batches', label: 'Batches', icon: Server },
  { href: '/dashboard/schedules', label: 'Schedules', icon: Calendar },
  { href: '/dashboard/content-opportunities', label: 'Opportunities', icon: Lightbulb },
  { href: '/dashboard/recommendations', label: 'Recommendations', icon: Brain },
  { href: '/dashboard/brands', label: 'Brands', icon: Building2 },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/dashboard') {
      return pathname === '/dashboard';
    }
    if (href === '/dashboard/analytics') {
      return pathname === href || pathname.startsWith('/dashboard/analytics/');
    }
    if (href === '/dashboard/library') {
      return pathname === href || pathname.startsWith('/dashboard/library/');
    }
    if (href === '/dashboard/brands') {
      return pathname === href || pathname.startsWith('/dashboard/brands/');
    }
    if (href === '/dashboard/batches') {
      return pathname === href || pathname.startsWith('/dashboard/batches');
    }
    if (href === '/dashboard/schedules') {
      return pathname === href || pathname.startsWith('/dashboard/schedules');
    }
    if (href === '/dashboard/content-opportunities') {
      return pathname === href || pathname.startsWith('/dashboard/content-opportunities');
    }
    if (href === '/dashboard/recommendations') {
      return pathname === href || pathname.startsWith('/dashboard/recommendations');
    }
    return pathname === href;
  };

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden">
      {/* Vercel-style grid background */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:50px_50px] pointer-events-none z-0" />

      {/* Header with Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/80 backdrop-blur-lg">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-semibold text-white">AIQ</h1>
                <p className="text-xs text-white/50">
                  Answer Intelligence
                </p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all',
                      active
                        ? 'bg-white/10 text-white border border-white/20'
                        : 'text-white/70 hover:bg-white/5 hover:text-white'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}

              {/* Notification Bell */}
              <NotificationBell />

              {/* User Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="ml-2 text-white/70 hover:text-white hover:bg-white/10">
                    <Settings className="h-4 w-4 mr-2" />
                    More
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-black border-white/10">
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/library" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <Library className="h-4 w-4" />
                      Library
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/prompts" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <Sparkles className="h-4 w-4" />
                      Prompts
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/content-strategy/gaps" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <TrendingUp className="h-4 w-4" />
                      Content Strategy
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/realtime" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <Activity className="h-4 w-4" />
                      Realtime Monitor
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings/organization" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings/api-keys" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <Key className="h-4 w-4" />
                      API Keys
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/settings/team" className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer">
                      <Users className="h-4 w-4" />
                      Team
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild>
                    <a
                      href="https://aiq.signalx.studio/docs"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-white/90 hover:text-white cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4" />
                      Documentation
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-white/10" />
                  <DropdownMenuItem asChild>
                    <SignOutButton className="flex items-center gap-2 text-red-400 hover:text-red-300 cursor-pointer w-full">
                      Sign Out
                    </SignOutButton>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </nav>

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden text-white hover:bg-white/10">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[320px] bg-black border-white/10">
                <SheetHeader>
                  <SheetTitle className="text-white">Navigation</SheetTitle>
                </SheetHeader>
                <nav className="mt-6 flex flex-col gap-2">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={cn(
                          'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all',
                          active
                            ? 'bg-white/10 text-white border border-white/20'
                            : 'text-white/70 hover:bg-white/5 hover:text-white'
                        )}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    );
                  })}

                  <div className="my-2 border-t border-white/10" />

                  {/* Additional Links in Mobile */}
                  <Link
                    href="/dashboard/library"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <Library className="h-5 w-5" />
                    Library
                  </Link>

                  <Link
                    href="/dashboard/prompts"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <Sparkles className="h-5 w-5" />
                    Prompts
                  </Link>

                  <Link
                    href="/dashboard/content-strategy/gaps"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <TrendingUp className="h-5 w-5" />
                    Content Strategy
                  </Link>

                  <Link
                    href="/dashboard/realtime"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <Activity className="h-5 w-5" />
                    Realtime Monitor
                  </Link>

                  <div className="my-2 border-t border-white/10" />

                  <Link
                    href="/dashboard/settings/organization"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <Settings className="h-5 w-5" />
                    Settings
                  </Link>

                  <Link
                    href="/dashboard/settings/api-keys"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <Key className="h-5 w-5" />
                    API Keys
                  </Link>

                  <Link
                    href="/dashboard/settings/team"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <Users className="h-5 w-5" />
                    Team
                  </Link>

                  <div className="my-2 border-t border-white/10" />

                  {/* Docs Link */}
                  <a
                    href="https://aiq.signalx.studio/docs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
                  >
                    <BookOpen className="h-5 w-5" />
                    Documentation
                  </a>

                  <div className="my-2 border-t border-white/10" />

                  {/* Sign Out */}
                  <SignOutButton className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 w-full text-left">
                    Sign Out
                  </SignOutButton>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8">
        {children}
      </main>

      {/* Onboarding Tour */}
      <OnboardingTour />
    </div>
  );
}
