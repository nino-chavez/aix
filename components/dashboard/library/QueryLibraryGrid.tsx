'use client';

/**
 * Query Library Grid
 * Displays saved query sets in a grid layout with improved visual hierarchy
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { SelectableCard } from '@/components/dashboard/SelectableCard';
import type { QuerySet } from '@/app/actions/query-library';
import { 
  Tag, 
  MoreVertical, 
  Edit, 
  Copy, 
  Trash2,
  FileText,
  FileJson,
} from 'lucide-react';
import Link from 'next/link';
import { formatRelativeDate, getDateFreshnessLevel, formatFullDate } from '@/lib/utils/date';
import { deleteQuerySet, exportQuerySetCSV, exportQuerySetJSON } from '@/app/actions/query-library';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

interface QueryLibraryGridProps {
  querySets: QuerySet[];
  onTagClick?: (tag: string) => void;
}

function getTagColor(tag: string): string {
  // Industry tags - amber
  if (tag.includes('home') || tag.includes('ecommerce') || tag.includes('enterprise')) {
    return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
  }
  
  // Generation tags - blue
  if (tag === 'ai-generated' || tag === 'url-generated') {
    return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
  }
  
  // Mode tags - purple
  if (tag === 'url-mode' || tag.includes('mode')) {
    return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
  }
  
  // Default
  return 'bg-white/10 text-white/70 border-white/20';
}

export function QueryLibraryGrid({ querySets, onTagClick }: QueryLibraryGridProps) {
  const router = useRouter();
  const [exportingId, setExportingId] = useState<string | null>(null);

  if (querySets.length === 0) {
    return null;
  }

  const handleDelete = async (querySetId: string, querySetName: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!confirm(`Delete "${querySetName}"? This action cannot be undone.`)) {
      return;
    }

    const result = await deleteQuerySet(querySetId);
    if (result.success) {
      toast.success('Query set deleted');
      router.refresh();
    } else {
      toast.error(result.error || 'Failed to delete query set');
    }
  };

  const handleDuplicate = (querySet: QuerySet, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toast.info('Duplicate functionality coming soon');
  };

  const handleEdit = (querySetId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toast.info('Edit functionality coming soon');
  };

  const handleExport = async (querySetId: string, format: 'csv' | 'json', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setExportingId(querySetId);
    try {
      const result = format === 'csv' 
        ? await exportQuerySetCSV(querySetId)
        : await exportQuerySetJSON(querySetId);

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export failed');
      }

      // Create download link
      const blob = new Blob([result.data.content], {
        type: result.data.contentType,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.data.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(`Exported ${result.data.filename}`);
    } catch (error) {
      console.error('Export error:', error);
      toast.error(
        error instanceof Error ? error.message : 'Failed to export query set'
      );
    } finally {
      setExportingId(null);
    }
  };

  const handleCardClick = (querySetId: string, e: React.MouseEvent) => {
    // Only navigate if not clicking interactive elements
    if (
      e.target instanceof HTMLElement &&
      !e.target.closest('a, button, [role="button"], [role="menu"]')
    ) {
      router.push(`/dashboard/library/${querySetId}`);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {querySets.map((querySet) => {
        const freshnessLevel = getDateFreshnessLevel(querySet.createdAt);
        const relativeDate = formatRelativeDate(querySet.createdAt);
        const fullDate = formatFullDate(querySet.createdAt);
        
        return (
          <SelectableCard key={querySet.id} id={querySet.id}>
            <Card
              className={cn(
                "group hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-200 relative overflow-hidden bg-white/[0.02] border-white/10 hover:border-white/30 hover:bg-white/[0.04] cursor-pointer",
                "focus-within:ring-2 focus-within:ring-blue-500/50 focus-within:outline-none"
              )}
              onClick={(e) => handleCardClick(querySet.id, e)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  router.push(`/dashboard/library/${querySet.id}`);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`View query set: ${querySet.name}`}
            >
              <CardHeader className="pb-3">
                {/* Top Row: Query Count (Hero Metric) and Quick Actions */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  {/* Query Count - Hero Metric */}
                  <div className="flex-1">
                    <div className="text-3xl font-bold text-white leading-none mb-1">
                      {querySet.totalQueries}
                    </div>
                    <div className="text-[10px] text-white/50 uppercase tracking-wider">queries</div>
                  </div>

                  {/* Quick Actions Menu */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-white/60 hover:text-white hover:bg-white/10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent 
                        align="end" 
                        className="bg-black border-white/10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenuItem onClick={(e) => handleEdit(querySet.id, e)}>
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={(e) => handleDuplicate(querySet, e)}>
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-white/10" />
                        <DropdownMenuItem 
                          onClick={(e) => handleExport(querySet.id, 'csv', e)}
                          disabled={exportingId === querySet.id}
                        >
                          <FileText className="h-4 w-4 mr-2" />
                          Export CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={(e) => handleExport(querySet.id, 'json', e)}
                          disabled={exportingId === querySet.id}
                        >
                          <FileJson className="h-4 w-4 mr-2" />
                          Export JSON
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-white/10" />
                        <DropdownMenuItem
                          onClick={(e) => handleDelete(querySet.id, querySet.name, e)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* Brand Identity Row */}
                {querySet.brand && (
                  <div className="mb-2">
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-semibold uppercase tracking-wider"
                    >
                      {querySet.brand.name}
                    </Badge>
                  </div>
                )}

                {/* Title - Larger, More Prominent */}
                <Link 
                  href={`/dashboard/library/${querySet.id}`}
                  className="block"
                  onClick={(e) => e.stopPropagation()}
                >
                  <CardTitle className="text-lg font-semibold text-white group-hover:text-blue-400 transition-colors line-clamp-2 leading-tight">
                    {querySet.name}
                  </CardTitle>
                </Link>
                
                {/* Description */}
                {querySet.description && (
                  <CardDescription className="mt-2 text-sm text-white/60 line-clamp-2">
                    {querySet.description}
                  </CardDescription>
                )}

                {/* Industry Badge and Template Badge */}
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-[10px] text-white/60 border-white/20">
                    {querySet.industry}
                  </Badge>
                  {querySet.promptTemplate && (
                    <Link
                      href={`/dashboard/prompts/${querySet.promptTemplate.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Badge 
                        variant="outline" 
                        className="text-[10px] text-purple-400 border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 cursor-pointer"
                      >
                        Template: {querySet.promptTemplate.name}
                      </Badge>
                    </Link>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Tags - Categorized by Color */}
                {querySet.tags && querySet.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {querySet.tags.slice(0, 5).map((tag) => (
                      <Badge
                        key={tag}
                        variant="outline"
                        className={cn(
                          "text-[10px] cursor-pointer transition-colors",
                          getTagColor(tag),
                          onTagClick && "hover:opacity-80"
                        )}
                        onClick={(e) => {
                          e.stopPropagation();
                          onTagClick?.(tag);
                        }}
                      >
                        <Tag className="h-2.5 w-2.5 mr-1" />
                        {tag}
                      </Badge>
                    ))}
                    {querySet.tags.length > 5 && (
                      <Badge variant="outline" className="text-[10px] text-white/50 border-white/10">
                        +{querySet.tags.length - 5}
                      </Badge>
                    )}
                  </div>
                )}

                {/* Date - Relative Timestamp with Freshness Indicator */}
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="flex items-center gap-2">
                        {freshnessLevel === 'recent' && (
                          <div className="h-2 w-2 rounded-full bg-blue-400 flex-shrink-0" />
                        )}
                        <span
                          className={cn(
                            "text-xs font-medium",
                            freshnessLevel === 'old' ? 'text-zinc-500' : 'text-white/70'
                          )}
                        >
                          {relativeDate}
                        </span>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{fullDate}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t border-white/10">
                  <Link 
                    href={`/dashboard/execute?setId=${querySet.id}`} 
                    className="flex-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      size="sm"
                      className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold"
                    >
                      Execute
                    </Button>
                  </Link>
                  <Link 
                    href={`/dashboard/library/${querySet.id}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="border-white/20 text-white/80 hover:text-white hover:bg-white/5"
                    >
                      Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </SelectableCard>
        );
      })}
    </div>
  );
}
