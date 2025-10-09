/**
 * Dashboard Layout
 * Provides navigation between Analytics and Execute pages
 */

import Link from 'next/link';
import { BarChart3, Play, Sparkles, Library, BookOpen } from 'lucide-react';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header with Navigation */}
      <header className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <Link href="/">
                <h1 className="text-2xl font-bold">AEO/GEO Analytics</h1>
              </Link>
              <p className="text-sm text-muted-foreground">
                Citation analysis and query execution
              </p>
            </div>

            {/* Navigation */}
            <nav className="flex gap-2">
              <Link
                href="/dashboard/analytics"
                className="flex items-center gap-2 px-4 py-2 rounded-md hover:bg-accent transition-colors"
              >
                <BarChart3 className="h-4 w-4" />
                Analytics
              </Link>
              <Link
                href="/dashboard/generate"
                className="flex items-center gap-2 px-4 py-2 rounded-md hover:bg-accent transition-colors"
              >
                <Sparkles className="h-4 w-4" />
                Generate
              </Link>
              <Link
                href="/dashboard/library"
                className="flex items-center gap-2 px-4 py-2 rounded-md hover:bg-accent transition-colors"
              >
                <Library className="h-4 w-4" />
                Library
              </Link>
              <Link
                href="/dashboard/execute"
                className="flex items-center gap-2 px-4 py-2 rounded-md hover:bg-accent transition-colors"
              >
                <Play className="h-4 w-4" />
                Execute
              </Link>
              <a
                href="https://aeo-geo-docs.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-md hover:bg-accent transition-colors border border-border"
              >
                <BookOpen className="h-4 w-4" />
                Docs
              </a>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto">{children}</main>
    </div>
  );
}
