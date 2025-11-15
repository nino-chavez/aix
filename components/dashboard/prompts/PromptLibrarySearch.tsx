/**
 * Prompt Library Search Component
 * Client-side search UI that queries the backend search function
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, X } from 'lucide-react';
import { searchPromptTemplates } from '@/app/actions/prompt-templates';
import { useDebounce } from '@/lib/hooks/useDebounce';
import type { PromptTemplate } from '@/lib/services/prompt-template-service';

interface PromptLibrarySearchProps {
  onResultsChange: (results: PromptTemplate[] | null) => void;
  category?: string;
  brandId?: string;
}

export function PromptLibrarySearch({
  onResultsChange,
  category,
  brandId,
}: PromptLibrarySearchProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const debouncedSearch = useDebounce(searchTerm, 300);

  const performSearch = useCallback(
    async (term: string) => {
      if (!term || term.trim().length < 2) {
        onResultsChange(null);
        return;
      }

      setIsSearching(true);
      try {
        const result = await searchPromptTemplates(term, category, 50, brandId);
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
    [category, brandId, onResultsChange]
  );

  useEffect(() => {
    performSearch(debouncedSearch);
  }, [debouncedSearch, performSearch]);

  const handleClear = () => {
    setSearchTerm('');
    onResultsChange(null);
  };

  return (
    <div className="relative w-full max-w-md">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
      <Input
        type="text"
        placeholder="Search templates..."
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
