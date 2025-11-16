/**
 * Prompt Library Content Component
 * Client component for managing search state and template display
 */

'use client';

import { useState, useMemo, useEffect } from 'react';
import { PromptLibrarySearch } from './PromptLibrarySearch';
import { PromptLibraryFilters, type PromptFilters } from './PromptLibraryFilters';
import { BulkSelectionProvider, useBulkSelection } from '@/lib/context/BulkSelectionContext';
import { BulkSelectionToolbar } from '@/components/dashboard/BulkSelectionToolbar';
import { BulkDeleteConfirmDialog } from '@/components/dashboard/BulkDeleteConfirmDialog';
import { BulkTagDialog } from '@/components/dashboard/BulkTagDialog';
import { BulkChangeBrandDialog } from '@/components/dashboard/BulkChangeBrandDialog';
import { SelectableCard } from '@/components/dashboard/SelectableCard';
import type { PromptTemplate } from '@/lib/services/prompt-template-service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Clock, TrendingUp, Play, FileText } from 'lucide-react';
import Link from 'next/link';
import { CopyButton } from '@/components/ui/copy-button';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
  bulkDeleteTemplates,
  bulkTagTemplates,
  bulkUpdateTemplateBrand,
} from '@/app/actions/bulk-operations';
import { countQuerySetsUsingTemplate } from '@/app/actions/prompt-templates';

interface PromptLibraryContentProps {
  initialTemplates: PromptTemplate[];
}

function PromptLibraryContentInner({ initialTemplates }: PromptLibraryContentProps) {
  const router = useRouter();
  const { selectedIds, clearSelection } = useBulkSelection();
  const [searchResults, setSearchResults] = useState<PromptTemplate[] | null>(null);
  const [filters, setFilters] = useState<PromptFilters>({});
  const [querySetCounts, setQuerySetCounts] = useState<Record<string, number>>({});

  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);

  const baseTemplates = searchResults !== null ? searchResults : initialTemplates;
  const isSearching = searchResults !== null;

  // Fetch query set counts for templates
  useEffect(() => {
    const fetchCounts = async () => {
      const counts: Record<string, number> = {};
      await Promise.all(
        baseTemplates.map(async (template) => {
          const result = await countQuerySetsUsingTemplate(template.id);
          if (result.success && result.data) {
            counts[template.id] = result.data.count;
          }
        })
      );
      setQuerySetCounts(counts);
    };

    if (baseTemplates.length > 0) {
      fetchCounts();
    }
  }, [baseTemplates]);

  // Extract available filter options
  const { availableCategories, availableTags, availableBrands } = useMemo(() => {
    const categories = new Set<string>();
    const tags = new Set<string>();
    const brandsMap = new Map<string, any>();

    initialTemplates.forEach((template) => {
      if (template.category) categories.add(template.category);
      template.tags.forEach((tag) => tags.add(tag));
      if (template.brand) {
        brandsMap.set(template.brand.id, {
          id: template.brand.id,
          name: template.brand.name,
          domain: template.brand.domain,
        });
      }
    });

    return {
      availableCategories: Array.from(categories).sort(),
      availableTags: Array.from(tags).sort(),
      availableBrands: Array.from(brandsMap.values())
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [initialTemplates]);

  // Apply filters to templates
  const templates = useMemo(() => {
    let filtered = baseTemplates;

    // Category filter
    if (filters.category) {
      filtered = filtered.filter((t) => t.category === filters.category);
    }

    // Tags filter
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter((t) =>
        filters.tags!.some((tag) => t.tags.includes(tag))
      );
    }

    // Min usage filter
    if (filters.minUsage !== undefined) {
      filtered = filtered.filter((t) => t.usage_count >= filters.minUsage!);
    }

    // Date range filter
    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom);
      filtered = filtered.filter((t) => new Date(t.created_at) >= fromDate);
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo);
      filtered = filtered.filter((t) => new Date(t.created_at) <= toDate);
    }

    // Shared only filter
    if (filters.sharedOnly) {
      filtered = filtered.filter((t) => t.is_shared || t.shared_with_team);
    }

    // Latest version only filter
    if (filters.latestOnly) {
      filtered = filtered.filter((t) => t.is_latest);
    }

    return filtered;
  }, [baseTemplates, filters]);

  // Bulk action handlers
  const handleBulkDelete = () => {
    if (selectedIds.size === 0) return;
    setDeleteDialogOpen(true);
  };

  const confirmBulkDelete = async () => {
    const ids = Array.from(selectedIds);
    const result = await bulkDeleteTemplates(ids);

    if (result.success) {
      toast.success(`Deleted ${result.successCount} template${result.successCount > 1 ? 's' : ''}`);
      clearSelection();
      router.refresh();
    } else {
      toast.error(result.errors?.[0] || 'Failed to delete templates');
    }
  };

  const handleBulkTag = () => {
    if (selectedIds.size === 0) return;
    setTagDialogOpen(true);
  };

  const confirmBulkTag = async (tags: string[]) => {
    const ids = Array.from(selectedIds);
    const result = await bulkTagTemplates(ids, tags);

    if (result.success) {
      toast.success(`Tagged ${result.successCount} template${result.successCount > 1 ? 's' : ''}`);
      clearSelection();
      router.refresh();
    } else {
      toast.error(result.errors?.[0] || 'Failed to tag templates');
    }
  };

  const handleBulkChangeBrand = () => {
    if (selectedIds.size === 0) return;
    setBrandDialogOpen(true);
  };

  const confirmBulkChangeBrand = async (brandId: string | null) => {
    const ids = Array.from(selectedIds);
    const result = await bulkUpdateTemplateBrand(ids, brandId);

    if (result.success) {
      toast.success(`Updated brand for ${result.successCount} template${result.successCount > 1 ? 's' : ''}`);
      clearSelection();
      router.refresh();
    } else {
      toast.error(result.errors?.[0] || 'Failed to update brand');
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <div className="flex items-center gap-4">
        <PromptLibrarySearch onResultsChange={setSearchResults} />
        {(isSearching || Object.keys(filters).length > 0) && (
          <span className="text-sm text-white/60">
            {templates.length} result{templates.length !== 1 ? 's' : ''}
          </span>
        )}
      </div>

      {/* Bulk Selection Toolbar */}
      <BulkSelectionToolbar
        allItemIds={templates.map(t => t.id)}
        onBulkDelete={handleBulkDelete}
        onBulkTag={handleBulkTag}
        onBulkChangeBrand={handleBulkChangeBrand}
      />

      {/* Content Grid with Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <div className="lg:col-span-1">
          <PromptLibraryFilters
            onFiltersChange={setFilters}
            availableCategories={availableCategories}
            availableTags={availableTags}
          />
        </div>

        {/* Templates List */}
        <div className="lg:col-span-3">
      {templates.length === 0 ? (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 backdrop-blur-sm text-center">
          <div className="mx-auto h-12 w-12 text-white/40 mb-4">
            <svg
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold mb-2 text-white">
            {isSearching ? 'No templates found' : 'No templates yet'}
          </h3>
          <p className="text-sm text-white/60">
            {isSearching
              ? 'Try adjusting your search terms'
              : 'Create your first prompt template to get started'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {templates.map((template) => (
            <SelectableCard key={template.id} id={template.id}>
              <div
                className="group rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.05] hover:border-purple-500/20 transition-all backdrop-blur-sm"
              >
              <Link href={`/dashboard/prompts/${template.id}`} className="block p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-semibold text-white group-hover:text-purple-400 transition-colors">
                        {template.name}
                      </h3>
                      {template.category && (
                        <Badge variant="outline" className="text-xs border-white/20 text-white/70">
                          {template.category}
                        </Badge>
                      )}
                      {template.version > 1 && (
                        <Badge variant="secondary" className="text-xs bg-white/10 text-white/80">
                          v{template.version}
                        </Badge>
                      )}
                    </div>
                    {template.description && (
                      <p className="text-sm text-white/60 mb-2">
                        {template.description}
                      </p>
                    )}
                    <p className="text-sm font-mono bg-black/20 text-white/70 p-2 rounded border border-white/5">
                      {template.template.length > 100
                        ? `${template.template.substring(0, 100)}...`
                        : template.template}
                    </p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-white/50">
                      {template.usage_count > 0 && (
                        <span className="flex items-center gap-1 text-amber-400">
                          <TrendingUp className="h-3 w-3" />
                          {template.usage_count} uses
                        </span>
                      )}
                      {querySetCounts[template.id] !== undefined && querySetCounts[template.id] > 0 && (
                        <span className="flex items-center gap-1 text-blue-400">
                          <FileText className="h-3 w-3" />
                          {querySetCounts[template.id]} query set{querySetCounts[template.id] !== 1 ? 's' : ''}
                        </span>
                      )}
                      {Array.isArray(template.variables) && template.variables.length > 0 && (
                        <span>
                          {template.variables.length} variable
                          {template.variables.length !== 1 ? 's' : ''}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(template.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>

              {/* Quick Actions */}
              <div className="flex items-center gap-2 px-4 pb-3 pt-0 border-t border-white/5">
                <CopyButton
                  value={template.template}
                  label="Copy Template"
                  className="text-white/60 hover:text-white"
                />
                <Link href={`/dashboard/execute?templateId=${template.id}`}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-white/60 hover:text-white hover:bg-white/5"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span className="text-xs">Use Template</span>
                  </Button>
                </Link>
              </div>
              </div>
            </SelectableCard>
          ))}
        </div>
      )}
        </div>
      </div>

      {/* Confirmation Dialogs */}
      <BulkDeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        itemCount={selectedIds.size}
        itemType="template"
        onConfirm={confirmBulkDelete}
      />
      <BulkTagDialog
        open={tagDialogOpen}
        onOpenChange={setTagDialogOpen}
        itemCount={selectedIds.size}
        itemType="template"
        onConfirm={confirmBulkTag}
      />
      <BulkChangeBrandDialog
        open={brandDialogOpen}
        onOpenChange={setBrandDialogOpen}
        itemCount={selectedIds.size}
        itemType="template"
        availableBrands={availableBrands}
        onConfirm={confirmBulkChangeBrand}
      />
    </div>
  );
}

// Wrap with BulkSelectionProvider
export function PromptLibraryContent({ initialTemplates }: PromptLibraryContentProps) {
  return (
    <BulkSelectionProvider>
      <PromptLibraryContentInner initialTemplates={initialTemplates} />
    </BulkSelectionProvider>
  );
}
