'use client';

/**
 * Query Set Table
 * Displays queries in a table format with filtering and actions
 */

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { SavedQuery } from '@/app/actions/query-library';
import { Search } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { QuerySetCard } from './QuerySetCard';
import { BulkActionBar } from './BulkActionBar';
import { estimateCost } from '@/lib/utils/cost-calculator';

interface QuerySetTableProps {
  queries: SavedQuery[];
}

export function QuerySetTable({ queries }: QuerySetTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPersona, setFilterPersona] = useState<string>('all');
  const [filterStage, setFilterStage] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleCount, setVisibleCount] = useState(10);

  // Get unique personas and stages
  const personas = useMemo(
    () => Array.from(new Set(queries.map((q) => q.persona).filter(Boolean))),
    [queries]
  );

  const stages = useMemo(
    () => Array.from(new Set(queries.map((q) => q.journeyStage).filter(Boolean))),
    [queries]
  );

  // Filter queries
  const normalizedSearch = searchTerm.trim().toLowerCase();

  const filteredQueries = useMemo(() => {
    return queries.filter((query) => {
      const matchesSearch =
        !normalizedSearch ||
        query.queryText.toLowerCase().includes(normalizedSearch) ||
        (query.intent && query.intent.toLowerCase().includes(normalizedSearch));
      const matchesPersona = filterPersona === 'all' || query.persona === filterPersona;
      const matchesStage = filterStage === 'all' || query.journeyStage === filterStage;

      return matchesSearch && matchesPersona && matchesStage;
    });
  }, [queries, normalizedSearch, filterPersona, filterStage]);

  const visibleQueries = useMemo(
    () => filteredQueries.slice(0, visibleCount),
    [filteredQueries, visibleCount]
  );

  const allVisibleSelected =
    visibleQueries.length > 0 &&
    visibleQueries.every((q) => selectedIds.has(q.id));

  const anySelected = selectedIds.size > 0;

  const estimatedCost = useMemo(() => {
    if (!anySelected) return null;

    const selectedQueries = filteredQueries.filter((q) =>
      selectedIds.has(q.id)
    );

    if (selectedQueries.length === 0) return null;

    return selectedQueries.reduce((total, query) => {
      const { estimatedCost } = estimateCost({
        provider: 'claude',
        queryText: query.queryText,
      });

      return total + estimatedCost;
    }, 0);
  }, [anySelected, filteredQueries, selectedIds]);

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);

      if (allVisibleSelected) {
        visibleQueries.forEach((q) => next.delete(q.id));
      } else {
        visibleQueries.forEach((q) => next.add(q.id));
      }

      return next;
    });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search
            className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            placeholder="Search queries..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-8"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full text-xs text-muted-foreground hover:bg-muted"
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        <Select value={filterPersona} onValueChange={setFilterPersona}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Personas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Personas</SelectItem>
            {personas.map((persona) => (
              <SelectItem key={persona} value={persona!}>
                {persona}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterStage} onValueChange={setFilterStage}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Stages" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Stages</SelectItem>
            {stages.map((stage) => (
              <SelectItem key={stage} value={stage!}>
                {stage}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Results Meta */}
      <div className="flex flex-col gap-2 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>
          Showing {visibleQueries.length} of {filteredQueries.length} filtered quer
          {filteredQueries.length === 1 ? 'y' : 'ies'}
          {queries.length !== filteredQueries.length && ` (out of ${queries.length} total)`}
          {normalizedSearch && (
            <span className="ml-2 text-xs text-[#9CA3AF]">
              Search for “{searchTerm}”
            </span>
          )}
        </div>
        {filteredQueries.length > 0 && (
          <button
            type="button"
            onClick={toggleSelectAllVisible}
            className="inline-flex items-center gap-2 text-xs font-medium text-brand-500 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <Checkbox
              checked={allVisibleSelected}
              aria-label={allVisibleSelected ? 'Deselect visible queries' : 'Select visible queries'}
              className="h-4 w-4"
            />
            {allVisibleSelected ? 'Deselect visible' : 'Select visible'}
          </button>
        )}
      </div>

      {/* Card List */}
      {filteredQueries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#1F2937] px-6 py-10 text-center text-sm text-muted-foreground">
          No queries match your current filters. Try adjusting the search term, persona, or stage.
        </div>
      ) : (
        <>
          <div className="space-y-6">
            {visibleQueries.map((query) => (
              <QuerySetCard
                key={query.id}
                query={query}
                selected={selectedIds.has(query.id)}
                onToggleSelected={() => toggleSelect(query.id)}
              />
            ))}
          </div>

          {visibleQueries.length < filteredQueries.length && (
            <div className="flex justify-center pt-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((count) => count + 10)}
              >
                Show 10 more
              </Button>
            </div>
          )}
        </>
      )}

      <BulkActionBar
        selectedCount={selectedIds.size}
        estimatedCost={estimatedCost}
        onClearSelection={clearSelection}
      />
    </div>
  );
}
