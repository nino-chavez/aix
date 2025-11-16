/**
 * Query Library Page
 * Browse, manage, and execute saved query sets
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { QueryLibraryExportButton } from '@/components/dashboard/library/QueryLibraryExportButton';
import { QuerySetsContent } from '@/components/dashboard/library/QuerySetsContent';
import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Query Library | AIQ',
  description: 'Browse and manage saved query sets',
};

export default async function QueryLibraryPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Query Library</h1>
          <p className="text-white/70 mt-2">
            Execute and analyze queries across LLMs
          </p>
        </div>
        <div className="flex gap-2">
          <QueryLibraryExportButton />
          <Link href="/dashboard/generate">
            <Button className="bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white">
              <Sparkles className="h-4 w-4 mr-2" />
              Generate New Queries
            </Button>
          </Link>
        </div>
      </div>

      {/* Query Sets Content - Loaded with Suspense for progressive rendering */}
      <QuerySetsContent />
    </div>
  );
}
