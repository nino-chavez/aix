/**
 * Query Library Search Component
 * Client-side search UI for query sets with query text search
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';
import { getQuerySets, type QuerySet } from '@/app/actions/query-library';
import { useDebounce } from '@/lib/hooks/useDebounce';

interface QueryLibrarySearchProps {
  onResultsChange: (results: QuerySet[] | null) => void;
  onSearchTermChange?: (term: string) => void;
  industry?: string;
  brandId?: string;
}

export function QueryLibrarySearch({
  onResultsChange,
  onSearchTermChange,
  industry,
  brandId,
}: QueryLibrarySearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const debouncedSearch = useDebounce(searchTerm, 300);

  useEffect(() => {
    onSearchTermChange?.(searchTerm);
  }, [searchTerm, onSearchTermChange]);

  const performSearch = useCallback(
    async (term: string) => {
      if (!term || term.trim().length < 2) {
        onResultsChange(null);
        onSearchTermChange?.('');
        return;
      }

      setIsSearching(true);
      try {
        const result = await getQuerySets({
          search: term,
          industry,
          brandId,
        });

        if (result.success && result.data) {
          onResultsChange(result.data);
        } else {
          onResultsChange([]);
        }
      } catch (error) {
        console.error('Search error:', error);
        onResultsChange([]);
      } finally {
        setIsSearching(false);
      }
    },
    [industry, brandId, onResultsChange, onSearchTermChange]
  );

  useEffect(() => {
    performSearch(debouncedSearch);
  }, [debouncedSearch, performSearch]);

  const handleClear = () => {
    setSearchTerm('');
    onResultsChange(null);
    onSearchTermChange?.('');
  };

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
      <Input
        type="text"
        placeholder="Search query sets and queries..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="pl-9 pr-9 bg-white/5 border-white/10 text-white placeholder:text-white/40"
      />
      {searchTerm && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0 text-white/50 hover:text-white hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      {isSearching && (
        <div className="absolute right-10 top-1/2 -translate-y-1/2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white/70" />
        </div>
      )}
    </div>
  );
}
