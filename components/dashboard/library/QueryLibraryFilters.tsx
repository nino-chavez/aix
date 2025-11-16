/**
 * Query Library Filters
 * Horizontal filter toolbar for query sets
 */

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { X, Filter, Tag as TagIcon } from 'lucide-react';

export interface QuerySetFilters {
  industry?: string;
  brandId?: string;
  tags?: string[];
  minQueries?: number;
  dateFrom?: string;
  dateTo?: string;
}

interface QueryLibraryFiltersProps {
  onFiltersChange: (filters: QuerySetFilters) => void;
  availableIndustries: string[];
  availableTags: string[];
  availableBrands: Array<{ id: string; name: string }>;
}

interface FilterChipsProps {
  filters: QuerySetFilters;
  onRemoveFilter: (key: keyof QuerySetFilters, value?: string) => void;
  availableIndustries: string[];
  availableTags: string[];
  availableBrands: Array<{ id: string; name: string }>;
}

export function FilterChips({
  filters,
  onRemoveFilter,
  availableIndustries,
  availableTags,
  availableBrands,
}: FilterChipsProps) {
  const chips: Array<{ key: keyof QuerySetFilters; label: string; value?: string }> = [];

  if (filters.industry) {
    chips.push({ key: 'industry', label: filters.industry });
  }

  if (filters.brandId) {
    const brand = availableBrands.find((b) => b.id === filters.brandId);
    chips.push({ key: 'brandId', label: brand?.name || filters.brandId });
  }

  if (filters.tags && filters.tags.length > 0) {
    filters.tags.forEach((tag) => {
      chips.push({ key: 'tags', label: tag, value: tag });
    });
  }

  if (filters.minQueries !== undefined) {
    chips.push({ key: 'minQueries', label: `Min ${filters.minQueries} queries` });
  }

  if (filters.dateFrom) {
    chips.push({ key: 'dateFrom', label: `From ${new Date(filters.dateFrom).toLocaleDateString()}` });
  }

  if (filters.dateTo) {
    chips.push({ key: 'dateTo', label: `To ${new Date(filters.dateTo).toLocaleDateString()}` });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {chips.map((chip, index) => (
        <Badge
          key={`${chip.key}-${chip.value || chip.label}-${index}`}
          variant="secondary"
          className="bg-white/10 text-white border-white/20 hover:bg-white/15 pr-1"
        >
          {chip.label}
          <button
            onClick={() => onRemoveFilter(chip.key, chip.value)}
            className="ml-1.5 hover:bg-white/20 rounded-full p-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}
    </div>
  );
}

export function QueryLibraryFilters({
  onFiltersChange,
  availableIndustries,
  availableTags,
  availableBrands,
}: QueryLibraryFiltersProps) {
  const [filters, setFilters] = useState<QuerySetFilters>({});
  const [tagsPopoverOpen, setTagsPopoverOpen] = useState(false);

  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  const toggleTag = (tag: string) => {
    setFilters((prev) => {
      const currentTags = prev.tags || [];
      const newTags = currentTags.includes(tag)
        ? currentTags.filter((t) => t !== tag)
        : [...currentTags, tag];
      return { ...prev, tags: newTags.length > 0 ? newTags : undefined };
    });
  };

  const handleRemoveFilter = (key: keyof QuerySetFilters, value?: string) => {
    setFilters((prev) => {
      if (key === 'tags' && value) {
        const newTags = prev.tags?.filter((t) => t !== value);
        return { ...prev, tags: newTags && newTags.length > 0 ? newTags : undefined };
      }
      return { ...prev, [key]: undefined };
    });
  };

  const selectedTagsCount = filters.tags?.length || 0;

  return (
    <div className="space-y-4">
      {/* Horizontal Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3 p-4 bg-white/[0.03] border border-white/10 rounded-lg">
        {/* Brand Filter */}
        {availableBrands.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-white/70 whitespace-nowrap">Brand:</label>
            <Select
              value={filters.brandId || 'all'}
              onValueChange={(value) =>
                setFilters((prev) => ({ ...prev, brandId: value === 'all' ? undefined : value }))
              }
            >
              <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white text-sm">
                <SelectValue placeholder="All brands" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All brands</SelectItem>
                {availableBrands.map((brand) => (
                  <SelectItem key={brand.id} value={brand.id}>
                    {brand.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Industry Filter */}
        {availableIndustries.length > 0 && (
          <div className="flex items-center gap-2">
            <label className="text-sm text-white/70 whitespace-nowrap">Industry:</label>
            <Select
              value={filters.industry || 'all'}
              onValueChange={(value) =>
                setFilters((prev) => ({ ...prev, industry: value === 'all' ? undefined : value }))
              }
            >
              <SelectTrigger className="w-[180px] bg-white/5 border-white/10 text-white text-sm">
                <SelectValue placeholder="All industries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All industries</SelectItem>
                {availableIndustries.map((industry) => (
                  <SelectItem key={industry} value={industry}>
                    {industry}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Tags Filter */}
        {availableTags.length > 0 && (
          <Popover open={tagsPopoverOpen} onOpenChange={setTagsPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="bg-white/5 border-white/10 text-white hover:bg-white/10"
              >
                <TagIcon className="h-4 w-4 mr-2" />
                Tags
                {selectedTagsCount > 0 && (
                  <Badge variant="secondary" className="ml-2 bg-brand-500/20 text-brand-400">
                    {selectedTagsCount}
                  </Badge>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-64 bg-black border-white/10">
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {availableTags.map((tag) => (
                  <div key={tag} className="flex items-center space-x-2">
                    <Checkbox
                      id={`tag-${tag}`}
                      checked={filters.tags?.includes(tag)}
                      onCheckedChange={() => toggleTag(tag)}
                      className="border-white/20"
                    />
                    <label
                      htmlFor={`tag-${tag}`}
                      className="text-sm text-white/80 cursor-pointer flex-1"
                    >
                      {tag}
                    </label>
                  </div>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        )}

        {/* Min Queries Filter */}
        <div className="flex items-center gap-2">
          <label className="text-sm text-white/70 whitespace-nowrap">Min Queries:</label>
          <Input
            type="number"
            min="0"
            placeholder="0"
            value={filters.minQueries || ''}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                minQueries: e.target.value ? parseInt(e.target.value) : undefined,
              }))
            }
            className="w-24 bg-white/5 border-white/10 text-white text-sm"
          />
        </div>

        {/* Date Range Filter */}
        <div className="flex items-center gap-2">
          <label className="text-sm text-white/70 whitespace-nowrap">From:</label>
          <Input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, dateFrom: e.target.value || undefined }))
            }
            className="w-40 bg-white/5 border-white/10 text-white text-sm"
          />
          <label className="text-sm text-white/70 whitespace-nowrap">To:</label>
          <Input
            type="date"
            value={filters.dateTo || ''}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, dateTo: e.target.value || undefined }))
            }
            className="w-40 bg-white/5 border-white/10 text-white text-sm"
          />
        </div>
      </div>

      {/* Filter Chips */}
      <FilterChips
        filters={filters}
        onRemoveFilter={handleRemoveFilter}
        availableIndustries={availableIndustries}
        availableTags={availableTags}
        availableBrands={availableBrands}
      />
    </div>
  );
}
