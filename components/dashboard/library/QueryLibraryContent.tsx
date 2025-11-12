/**
 * Query Library Content Component
 * Client component for managing search state and query set display
 */

'use client';

import { useState, useMemo } from 'react';
import { QueryLibrarySearch } from './QueryLibrarySearch';
import { QueryLibraryGrid } from './QueryLibraryGrid';
import { QueryLibraryFilters, type QuerySetFilters } from './QueryLibraryFilters';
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
  const [filters, setFilters] = useState<QuerySetFilters>({});

  const baseQuerySets = searchResults !== null ? searchResults : initialQuerySets;
  const isSearching = searchResults !== null;

  // Extract available filter options
  const { availableIndustries, availableTags, availableBrands } = useMemo(() => {
    const industries = new Set<string>();
    const tags = new Set<string>();
    const brands = new Map<string, string>();

    initialQuerySets.forEach((qs) => {
      industries.add(qs.industry);
      qs.tags?.forEach((tag) => tags.add(tag));
      if (qs.brand) {
        brands.set(qs.brand.id, qs.brand.name);
      }
    });

    return {
      availableIndustries: Array.from(industries).sort(),
      availableTags: Array.from(tags).sort(),
      availableBrands: Array.from(brands.entries())
        .map(([id, name]) => ({ id, name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [initialQuerySets]);

  // Apply filters to query sets
  const querySets = useMemo(() => {
    let filtered = baseQuerySets;

    // Brand filter
    if (filters.brandId) {
      filtered = filtered.filter((qs) => qs.brandId === filters.brandId);
    }

    // Industry filter
    if (filters.industry) {
      filtered = filtered.filter((qs) => qs.industry === filters.industry);
    }

    // Tags filter
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter((qs) =>
        filters.tags!.some((tag) => qs.tags?.includes(tag))
      );
    }

    // Min queries filter
    if (filters.minQueries !== undefined) {
      filtered = filtered.filter((qs) => qs.totalQueries >= filters.minQueries!);
    }

    // Date range filter
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filtered = filtered.filter((qs) => new Date(qs.createdAt) >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      filtered = filtered.filter((qs) => new Date(qs.createdAt) <= toDate);
    }

    return filtered;
  }, [baseQuerySets, filters]);

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <QueryLibrarySearch onResultsChange={setSearchResults} />
        {(isSearching || Object.keys(filters).length > 0) && (
          <span className="text-sm text-white/60">
            {querySets.length} result{querySets.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Content Grid with Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <QueryLibraryFilters
            onFiltersChange={setFilters}
            availableIndustries={availableIndustries}
            availableTags={availableTags}
            availableBrands={availableBrands}
          />
        </div>

        {/* Query Sets Grid */}
        <div className="lg:col-span-3">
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
      </div>
    </div>
  );
}
