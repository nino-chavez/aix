/**
 * Query Library Filters
 * Filter sidebar for query sets
 */

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { X, Filter } from 'lucide-react';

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

export function QueryLibraryFilters({
  onFiltersChange,
  availableIndustries,
  availableTags,
  availableBrands,
}: QueryLibraryFiltersProps) {
  const [filters, setFilters] = useState<QuerySetFilters>({});
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  const hasActiveFilters = Object.keys(filters).some((key) => {
    const value = filters[key as keyof QuerySetFilters];
    return value !== undefined && value !== '' && (!Array.isArray(value) || value.length > 0);
  });

  const clearFilters = () => {
    setFilters({});
  };

  const toggleTag = (tag: string) => {
    setFilters((prev) => {
      const currentTags = prev.tags || [];
      const newTags = currentTags.includes(tag)
        ? currentTags.filter((t) => t !== tag)
        : [...currentTags, tag];
      return { ...prev, tags: newTags.length > 0 ? newTags : undefined };
    });
  };

  return (
    <Card className="p-4 bg-white/[0.03] border-white/10">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-white/70" />
          <h3 className="font-semibold text-white">Filters</h3>
          {hasActiveFilters && (
            <span className="text-xs bg-brand-500/20 text-brand-400 px-2 py-0.5 rounded-full">
              Active
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="h-7 text-xs text-white/60 hover:text-white"
            >
              <X className="h-3 w-3 mr-1" />
              Clear
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(!isOpen)}
            className="h-7 text-white/60 hover:text-white"
          >
            {isOpen ? 'Hide' : 'Show'}
          </Button>
        </div>
      </div>

      {isOpen && (
        <div className="space-y-4">
          {/* Brand Filter */}
          {availableBrands.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm text-white/70">Brand</Label>
              <Select
                value={filters.brandId || 'all'}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, brandId: value === 'all' ? undefined : value }))
                }
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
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
            <div className="space-y-2">
              <Label className="text-sm text-white/70">Industry</Label>
              <Select
                value={filters.industry || 'all'}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, industry: value === 'all' ? undefined : value }))
                }
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white">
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
            <div className="space-y-2">
              <Label className="text-sm text-white/70">Tags</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {availableTags.slice(0, 10).map((tag) => (
                  <div key={tag} className="flex items-center space-x-2">
                    <Checkbox
                      id={`tag-${tag}`}
                      checked={filters.tags?.includes(tag)}
                      onCheckedChange={() => toggleTag(tag)}
                      className="border-white/20"
                    />
                    <label
                      htmlFor={`tag-${tag}`}
                      className="text-sm text-white/80 cursor-pointer"
                    >
                      {tag}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Query Count Filter */}
          <div className="space-y-2">
            <Label className="text-sm text-white/70">Min Queries</Label>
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
              className="bg-white/5 border-white/10 text-white"
            />
          </div>

          {/* Date Range Filter */}
          <div className="space-y-2">
            <Label className="text-sm text-white/70">Date Range</Label>
            <div className="space-y-2">
              <Input
                type="date"
                placeholder="From"
                value={filters.dateFrom || ''}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, dateFrom: e.target.value || undefined }))
                }
                className="bg-white/5 border-white/10 text-white"
              />
              <Input
                type="date"
                placeholder="To"
                value={filters.dateTo || ''}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, dateTo: e.target.value || undefined }))
                }
                className="bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
