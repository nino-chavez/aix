/**
 * Dashboard Layout
 * Mobile-first responsive layout with Sheet navigation
 */

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Play, Sparkles, Library, BookOpen, Menu, DollarSign, Building2 } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/dashboard/generate', label: 'Generate', icon: Sparkles },
  { href: '/dashboard/library', label: 'Library', icon: Library },
  { href: '/dashboard/execute', label: 'Execute', icon: Play },
  { href: '/dashboard/brands', label: 'Brands', icon: Building2 },
  { href: '/dashboard/admin/costs', label: 'Costs', icon: DollarSign },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === '/dashboard/analytics') {
      return pathname === href || pathname.startsWith('/dashboard/analytics/');
    }
    if (href === '/dashboard/library') {
      return pathname === href || pathname.startsWith('/dashboard/library/');
    }
    if (href === '/dashboard/brands') {
      return pathname === href || pathname.startsWith('/dashboard/brands/');
    }
    if (href === '/dashboard/admin/costs') {
      return pathname === href || pathname.startsWith('/dashboard/admin/costs');
    }
    return pathname === href;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-500">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-heading-sm font-display">Clear Cite</h1>
                <p className="text-body-xs text-muted-foreground">
                  Citation analysis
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
                      'flex items-center gap-2 px-4 py-2 rounded-md text-body-sm font-medium transition-all',
                      active
                        ? 'bg-brand-500/10 text-brand-500'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}

              {/* Docs Link */}
              <a
                href="https://clear-cite.signalx.studio/docs"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 ml-2 rounded-md text-body-sm font-medium border border-border text-muted-foreground hover:bg-accent hover:text-foreground transition-all"
              >
                <BookOpen className="h-4 w-4" />
                Docs
              </a>
            </nav>

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] sm:w-[320px]">
                <SheetHeader>
                  <SheetTitle>Navigation</SheetTitle>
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
                          'flex items-center gap-3 px-4 py-3 rounded-lg text-body-md font-medium transition-all',
                          active
                            ? 'bg-brand-500/10 text-brand-500'
                            : 'text-foreground hover:bg-accent'
                        )}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    );
                  })}

                  {/* Docs Link */}
                  <a
                    href="https://clear-cite.signalx.studio/docs"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 px-4 py-3 mt-2 rounded-lg text-body-md font-medium border border-border text-foreground hover:bg-accent transition-all"
                  >
                    <BookOpen className="h-5 w-5" />
                    Documentation
                  </a>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

