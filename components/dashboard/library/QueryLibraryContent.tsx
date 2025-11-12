/**
 * Query Library Content Component
 * Client component for managing search state and query set display
 */

'use client';

import { useState } from 'react';
import { QueryLibrarySearch } from './QueryLibrarySearch';
import { QueryLibraryGrid } from './QueryLibraryGrid';
import type { QuerySet } from '@/app/actions/query-library';
import { Library } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';

interface QueryLibraryContentProps {
  initialQuerySets: QuerySet[];
}

export function QueryLibraryContent({ initialQuerySets }: QueryLibraryContentProps) {
  const [searchResults, setSearchResults] = useState<QuerySet[] | null>(null);

  const querySets = searchResults !== null ? searchResults : initialQuerySets;
  const isSearching = searchResults !== null;

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <QueryLibrarySearch onResultsChange={setSearchResults} />
        {isSearching && (
          <span className="text-sm text-white/60">
            {querySets.length} result{querySets.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Query Sets Grid */}
      {querySets.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 backdrop-blur-sm text-center">
          <Library className="h-12 w-12 mx-auto text-white/40 mb-4" />
          <h3 className="text-lg font-semibold mb-2 text-white">
            {isSearching ? 'No query sets found' : 'No Query Sets Yet'}
          </h3>
          <p className="text-sm text-white/60 mb-6">
            {isSearching
              ? 'Try adjusting your search terms'
              : 'Generate your first query set to get started'}
          </p>
          {!isSearching && (
            <Link href="/dashboard/generate">
              <Button className="bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white">
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Queries
              </Button>
            </Link>
          )}
        </div>
      ) : (
        <QueryLibraryGrid querySets={querySets} />
      )}
    </div>
  );
}
