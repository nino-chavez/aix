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
import { BulkSelectionProvider, useBulkSelection } from '@/lib/context/BulkSelectionContext';
import { BulkSelectionToolbar } from '@/components/dashboard/BulkSelectionToolbar';
import { BulkDeleteConfirmDialog } from '@/components/dashboard/BulkDeleteConfirmDialog';
import { BulkTagDialog } from '@/components/dashboard/BulkTagDialog';
import { BulkChangeBrandDialog } from '@/components/dashboard/BulkChangeBrandDialog';
import type { QuerySet } from '@/app/actions/query-library';
import { Library, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  bulkDeleteQuerySets,
  bulkTagQuerySets,
  bulkUpdateQuerySetBrand,
} from '@/app/actions/bulk-operations';

interface QueryLibraryContentProps {
  initialQuerySets: QuerySet[];
}

function QueryLibraryContentInner({ initialQuerySets }: QueryLibraryContentProps) {
  const router = useRouter();
  const { selectedIds, clearSelection } = useBulkSelection();
  const [searchResults, setSearchResults] = useState<QuerySet[] | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState<QuerySetFilters>({});
  const [sortBy, setSortBy] = useState('created-desc');
  const [viewLayout, setViewLayout] = useState<ViewLayout>('grid');

  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);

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

  // Check if filters or search are active
  const hasActiveFilters = useMemo(() => {
    return Object.keys(filters).some((key) => {
      const value = filters[key as keyof QuerySetFilters];
      return value !== undefined && value !== '' && (!Array.isArray(value) || value.length > 0);
    });
  }, [filters]);

  const isFiltered = isSearching || hasActiveFilters;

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

  const handleRemoveFilter = (key: keyof QuerySetFilters, value?: string) => {
    setFilters((prev) => {
      if (key === 'tags' && value) {
        const newTags = prev.tags?.filter((t) => t !== value);
        return { ...prev, tags: newTags && newTags.length > 0 ? newTags : undefined };
      }
      return { ...prev, [key]: undefined };
    });
  };

  const handleClearAllFilters = () => {
    setFilters({});
    setSearchResults(null);
    setSearchTerm('');
  };

  // Bulk action handlers
  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteDialogOpen(true);
  };

  const confirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    const result = await bulkDeleteQuerySets(ids);

    if (result.success) {
      toast.success(`Deleted ${result.successCount} query set${result.successCount > 1 ? 's' : ''}`);
      clearSelection();
      router.refresh();
    } else {
      toast.error(result.errors?.[0] || 'Failed to delete query sets');
    }
  };

  const handleBulkTag = () => {
    if (selectedIds.size === 0) return;
    setTagDialogOpen(true);
  };

  const confirmBulkTag = async (tags: string[]) => {
    const ids = Array.from(selectedIds);
    const result = await bulkTagQuerySets(ids, tags);

    if (result.success) {
      toast.success(`Tagged ${result.successCount} query set${result.successCount > 1 ? 's' : ''}`);
      clearSelection();
      router.refresh();
    } else {
      toast.error(result.errors?.[0] || 'Failed to tag query sets');
    }
  };

  const handleBulkChangeBrand = () => {
    if (selectedIds.size === 0) return;
    setBrandDialogOpen(true);
  };

  const confirmBulkChangeBrand = async (brandId: string | null) => {
    const ids = Array.from(selectedIds);
    const result = await bulkUpdateQuerySetBrand(ids, brandId);

    if (result.success) {
      toast.success(`Updated brand for ${result.successCount} query set${result.successCount > 1 ? 's' : ''}`);
      clearSelection();
      router.refresh();
    } else {
      toast.error(result.errors?.[0] || 'Failed to update brand');
    }
  };

  // Extract available filter options for FilterChips
  const { availableIndustries, availableTags, availableBrands } = useMemo(() => {
    const industries = new Set<string>();
    const tags = new Set<string>();
    const brandsMap = new Map<string, any>();

    initialQuerySets.forEach((qs) => {
      industries.add(qs.industry);
      qs.tags?.forEach((tag) => tags.add(tag));
      if (qs.brand) {
        brandsMap.set(qs.brand.id, {
          id: qs.brand.id,
          name: qs.brand.name,
          domain: qs.brand.domain,
        });
      }
    });

    return {
      availableIndustries: Array.from(industries).sort(),
      availableTags: Array.from(tags).sort(),
      availableBrands: Array.from(brandsMap.values())
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [initialQuerySets]);

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <QueryLibrarySearch 
          onResultsChange={setSearchResults}
          onSearchTermChange={setSearchTerm}
        />
      </div>

      {/* Horizontal Filters */}
      <QueryLibraryFilters
        onFiltersChange={setFilters}
        availableIndustries={availableIndustries}
        availableTags={availableTags}
        availableBrands={availableBrands}
      />

      {/* Sort and View Options */}
      <SortAndViewOptions
        sortOptions={sortOptions}
        currentSort={sortBy}
        onSortChange={setSortBy}
        viewLayout={viewLayout}
        onViewLayoutChange={setViewLayout}
        resultCount={undefined}
      />

      {/* Results Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <p className="text-sm text-white/70">
            {isFiltered ? (
              <>
                Found <span className="font-semibold text-white">{querySets.length}</span> of{' '}
                <span className="font-semibold text-white">{initialQuerySets.length}</span> query set
                {initialQuerySets.length !== 1 ? 's' : ''}
              </>
            ) : (
              <>
                Showing <span className="font-semibold text-white">{querySets.length}</span> query set
                {querySets.length !== 1 ? 's' : ''}
              </>
            )}
          </p>
          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAllFilters}
              className="h-7 text-xs text-white/60 hover:text-white"
            >
              <X className="h-3 w-3 mr-1" />
              Clear all
            </Button>
          )}
        </div>
      </div>

      {/* Active Search Term */}
      {searchTerm && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-white/70">Search:</span>
          <span className="text-sm font-medium text-white">"{searchTerm}"</span>
          <button
            onClick={() => {
              setSearchResults(null);
              setSearchTerm('');
            }}
            className="text-white/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bulk Selection Toolbar */}
      <BulkSelectionToolbar
        allItemIds={querySets.map(qs => qs.id)}
        onBulkDelete={handleBulkDelete}
        onBulkTag={handleBulkTag}
        onBulkChangeBrand={handleBulkChangeBrand}
      />

      {/* Query Sets Grid */}
      {querySets.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 backdrop-blur-sm text-center">
          <div className="mx-auto h-12 w-12 text-white/40 mb-4">
            <Library className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold mb-2 text-white">
            {isFiltered ? 'No query sets found' : 'No query sets yet'}
          </h3>
          <p className="text-sm text-white/60">
            {isFiltered
              ? 'Try adjusting your search terms'
              : 'Generate your first query set to get started'}
          </p>
        </div>
      ) : (
        <QueryLibraryGrid 
          querySets={querySets}
          onTagClick={(tag) => {
            setFilters((prev) => ({
              ...prev,
              tags: prev.tags?.includes(tag) ? prev.tags : [...(prev.tags || []), tag],
            }));
          }}
        />
      )}

      {/* Confirmation Dialogs */}
      <BulkDeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        itemCount={selectedIds.size}
        itemType="query set"
        onConfirm={confirmBulkDelete}
      />
      <BulkTagDialog
        open={tagDialogOpen}
        onOpenChange={setTagDialogOpen}
        itemCount={selectedIds.size}
        itemType="query set"
        onConfirm={confirmBulkTag}
      />
      <BulkChangeBrandDialog
        open={brandDialogOpen}
        onOpenChange={setBrandDialogOpen}
        itemCount={selectedIds.size}
        itemType="query set"
        availableBrands={availableBrands}
        onConfirm={confirmBulkChangeBrand}
      />
    </div>
  );
}

// Wrap with BulkSelectionProvider
export function QueryLibraryContent({ initialQuerySets }: QueryLibraryContentProps) {
  return (
    <BulkSelectionProvider>
      <QueryLibraryContentInner initialQuerySets={initialQuerySets} />
    </BulkSelectionProvider>
  );
}
