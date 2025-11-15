/**
 * QuerySelector component
 * Unified query selection with recent queries dropdown, search/ID input, and provider multi-select
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Clock, AlertCircle } from 'lucide-react';
import { getQueries } from '@/app/actions/analytics';
import type { QueryWithStats } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { ProviderMultiSelect } from './ProviderMultiSelect';
import { getAllProviders } from '@/lib/constants/provider-metadata';
import { formatDistanceToNow } from 'date-fns';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Info } from 'lucide-react';

interface QuerySelectorProps {
  selectedQueryId: string;
  selectedProviders: LLMProvider[];
  onQueryChange: (queryId: string) => void;
  onProvidersChange: (providers: LLMProvider[]) => void;
  className?: string;
}

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function QuerySelector({
  selectedQueryId,
  selectedProviders,
  onQueryChange,
  onProvidersChange,
  className = '',
}: QuerySelectorProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = useState('');
  const [recentQueries, setRecentQueries] = useState<QueryWithStats[]>([]);
  const [isLoadingQueries, setIsLoadingQueries] = useState(false);
  const [showRecentDropdown, setShowRecentDropdown] = useState(false);
  const [searchResults, setSearchResults] = useState<QueryWithStats[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Load recent queries
  useEffect(() => {
    const loadRecentQueries = async () => {
      setIsLoadingQueries(true);
      try {
        const result = await getQueries({ limit: 10 });
        if (result.success && result.data) {
          setRecentQueries(result.data);
        }
      } catch (error) {
        console.error('Failed to load recent queries:', error);
      } finally {
        setIsLoadingQueries(false);
      }
    };

    loadRecentQueries();
  }, []);

  // Search queries when search value changes
  useEffect(() => {
    const searchQueries = async () => {
      if (!searchValue.trim()) {
        setSearchResults([]);
        setShowRecentDropdown(false);
        return;
      }

      // Check if it's a UUID
      if (UUID_REGEX.test(searchValue.trim())) {
        setValidationError(null);
        onQueryChange(searchValue.trim());
        setShowRecentDropdown(false);
        return;
      }

      // Search by text
      setIsSearching(true);
      setValidationError(null);
      try {
        const result = await getQueries({ search: searchValue, limit: 10 });
        if (result.success && result.data) {
          setSearchResults(result.data);
          setShowRecentDropdown(true);
        }
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsSearching(false);
      }
    };

    const debounceTimer = setTimeout(searchQueries, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchValue, onQueryChange]);

  const handleQuerySelect = (query: QueryWithStats) => {
    setSearchValue(query.queryText);
    onQueryChange(query.id);
    setShowRecentDropdown(false);
    setValidationError(null);
  };

  const handleInputChange = (value: string) => {
    setSearchValue(value);
    if (value.trim() && !UUID_REGEX.test(value.trim()) && value.length > 2) {
      // Only show error if it's not a valid UUID and not empty
      if (value.length > 36) {
        setValidationError('Invalid Query ID format. Recent queries available in dropdown above.');
      }
    } else {
      setValidationError(null);
    }
  };

  const handleClear = () => {
    setSearchValue('');
    onQueryChange('');
    setShowRecentDropdown(false);
    setValidationError(null);
  };

  const displayQueries = searchValue.trim() ? searchResults : recentQueries;
  const hasQueries = displayQueries.length > 0;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Query Selection */}
      <div>
        <label
          htmlFor="querySelector"
          className="flex items-center gap-2 text-sm font-medium text-white mb-2"
        >
          Select Query
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-gray-400 hover:text-gray-300 cursor-help" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p>
                  Query IDs are generated when you execute a query. Format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.
                  Find your recent query IDs in the Execute history.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </label>

        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              id="querySelector"
              value={searchValue}
              onChange={(e) => handleInputChange(e.target.value)}
              onFocus={() => {
                if (hasQueries) setShowRecentDropdown(true);
              }}
              placeholder="Search by text or paste Query ID"
              className="w-full rounded-md border border-white/20 bg-white/5 px-10 py-2 text-sm text-white placeholder:text-white/40 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            {searchValue && (
              <button
                onClick={handleClear}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Recent Queries Dropdown */}
          {showRecentDropdown && hasQueries && (
            <div className="absolute z-50 w-full mt-2 bg-[#1F2937] border border-white/20 rounded-lg shadow-lg max-h-64 overflow-y-auto">
              <div className="p-2">
                <div className="text-xs text-gray-400 px-3 py-2 font-medium">
                  {searchValue.trim() ? 'Search Results' : 'Recent Queries'}
                </div>
                {isSearching ? (
                  <div className="px-3 py-4 text-sm text-gray-400 text-center">
                    Searching...
                  </div>
                ) : (
                  displayQueries.map((query) => (
                    <button
                      key={query.id}
                      onClick={() => handleQuerySelect(query)}
                      className="w-full text-left px-3 py-2 rounded hover:bg-white/10 transition-colors"
                    >
                      <div className="flex items-start gap-2">
                        <Clock className="h-4 w-4 text-gray-400 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-white truncate">
                            {query.queryText}
                          </div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            {formatDistanceToNow(new Date(query.createdAt), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Validation Error */}
          {validationError && (
            <div className="mt-2 flex items-center gap-2 text-xs text-red-400">
              <AlertCircle className="h-4 w-4" />
              <span>{validationError}</span>
              <button
                onClick={() => setShowRecentDropdown(true)}
                className="text-[#5B7CFF] hover:text-[#4A6EE8] underline"
              >
                Browse recent queries
              </button>
            </div>
          )}

          {/* Helper Text */}
          <p className="mt-1 text-xs text-gray-400">
            Paste query UUID or select from recent queries above
          </p>
        </div>
      </div>

      {/* Provider Multi-Select */}
      <ProviderMultiSelect
        selectedProviders={selectedProviders}
        onSelectionChange={onProvidersChange}
      />

      {/* Load Analytics Button */}
      <button
        onClick={() => {
          if (selectedQueryId) {
            // Update URL with query and providers
            const params = new URLSearchParams();
            params.set('queryId', selectedQueryId);
            if (selectedProviders.length > 0) {
              params.set('providers', selectedProviders.join(','));
            }
            router.push(`?${params.toString()}`);
          }
        }}
        disabled={!selectedQueryId || selectedProviders.length === 0}
        className="w-full px-4 py-2 bg-[#5B7CFF] text-white text-sm font-medium rounded-md hover:bg-[#4A6EE8] focus:outline-none focus:ring-2 focus:ring-[#5B7CFF] disabled:bg-white/10 disabled:text-white/40 disabled:cursor-not-allowed transition-colors"
      >
        Load Analytics
      </button>
    </div>
  );
}

