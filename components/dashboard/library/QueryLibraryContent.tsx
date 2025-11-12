/**
 * Query Library Content Component
 * Client component for managing search state and query set display
 */

'use client';

import { useState, useMemo } from 'react';
import { QueryLibrarySearch } from './QueryLibrarySearch';
import { QueryLibraryGrid } from './QueryLibraryGrid';
import { QueryLibraryFilters, type QuerySetFilters } from './QueryLibraryFilters';
import { SortAndViewOptions, type ViewLayout } from '@/components/dashboard/SortAndViewOptions';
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
  const [sortBy, setSortBy] = useState('created-desc');
  const [viewLayout, setViewLayout] = useState<ViewLayout>('grid');

  const baseQuerySets = searchResults !== null ? searchResults : initialQuerySets;
  const isSearching = searchResults !== null;

  const sortOptions = [
    { value: 'created-desc', label: 'Newest first' },
    { value: 'created-asc', label: 'Oldest first' },
    { value: 'name-asc', label: 'Name A-Z' },
    { value: 'name-desc', label: 'Name Z-A' },
    { value: 'queries-desc', label: 'Most queries' },
    { value: 'queries-asc', label: 'Fewest queries' },
  ];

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

  // Apply filters and sorting to query sets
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

    // Apply sorting
    const sorted = [...filtered];
    switch (sortBy) {
      case 'created-desc':
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'created-asc':
        sorted.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'queries-desc':
        sorted.sort((a, b) => b.totalQueries - a.totalQueries);
        break;
      case 'queries-asc':
        sorted.sort((a, b) => a.totalQueries - b.totalQueries);
        break;
    }

    return sorted;
  }, [baseQuerySets, filters, sortBy]);

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <QueryLibrarySearch onResultsChange={setSearchResults} />
      </div>

      {/* Sort and View Options */}
      <SortAndViewOptions
        sortOptions={sortOptions}
        currentSort={sortBy}
        onSortChange={setSortBy}
        viewLayout={viewLayout}
        onViewLayoutChange={setViewLayout}
        resultCount={(isSearching || Object.keys(filters).length > 0) ? querySets.length : undefined}
      />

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
