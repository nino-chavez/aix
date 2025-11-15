/**
 * QueryExplorerTable component
 * Table displaying queries with stats and pagination
 */

'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Download,
  Loader2,
  CheckSquare,
  Square,
  ExternalLink,
  RefreshCw,
  Trash2,
  MoreVertical,
  Play,
  DollarSign,
  Clock,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { QueryWithStats } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { exportQueriesBatch } from '@/app/actions/analytics';
import {
  bulkReexecuteQueries,
  bulkDeleteQueries,
  getBulkQueryStats,
} from '@/app/actions/bulk-operations';
import { useToast } from '@/lib/hooks/use-toast';
import { CitationVerificationBadge } from '@/components/citations/CitationVerificationBadge';

interface QueryExplorerTableProps {
  data: QueryWithStats[];
  total: number;
  currentPage: number;
}

const providerColors: Record<LLMProvider, string> = {
  claude: 'bg-blue-500',
  gemini: 'bg-green-500',
  gpt4: 'bg-purple-500',
  perplexity: 'bg-orange-500',
};

const providerNames: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

function formatMetadataValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return value.toString();
  if (Array.isArray(value)) {
    return value.map((item) => formatMetadataValue(item)).filter(Boolean).join(', ');
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

export function QueryExplorerTable({
  data,
  total,
  currentPage,
}: QueryExplorerTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedQueries, setSelectedQueries] = useState<Set<string>>(new Set());
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  
  // Bulk operations state (P1-015)
  const [reexecuteDialogOpen, setReexecuteDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [reexecuting, setReexecuting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedProviders, setSelectedProviders] = useState<LLMProvider[]>(['claude', 'gpt4', 'gemini', 'perplexity']);
  const [bulkStats, setBulkStats] = useState<any>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  
  const totalPages = Math.ceil(total / 20);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedQueries);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedQueries(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedQueries.size === data.length) {
      setSelectedQueries(new Set());
    } else {
      setSelectedQueries(new Set(data.map((q) => q.id)));
    }
  };

  const handleBatchExport = async () => {
    if (selectedQueries.size === 0) {
      return;
    }

    setExporting(true);
    try {
      const queryIds = Array.from(selectedQueries);
      const result = await exportQueriesBatch(queryIds, exportFormat);

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export failed');
      }

      // Create blob and download
      const blob = new Blob([result.data], {
        type: exportFormat === 'json' ? 'application/json' : 'text/csv',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || `queries-batch.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Export successful',
        description: `Exported ${selectedQueries.size} quer${selectedQueries.size === 1 ? 'y' : 'ies'} as ${exportFormat.toUpperCase()}`,
      });

      setExportDialogOpen(false);
      setSelectedQueries(new Set());
    } catch (error) {
      toast({
        title: 'Export failed',
        description: error instanceof Error ? error.message : 'Failed to export queries',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleCompare = () => {
    if (selectedQueries.size < 2 || selectedQueries.size > 5) {
      toast({
        title: 'Invalid selection',
        description: 'Please select 2-5 queries to compare',
        variant: 'destructive',
      });
      return;
    }

    const queryIds = Array.from(selectedQueries);
    const compareUrl = `/dashboard/analytics/queries/compare?${queryIds.map((id, idx) => `q${idx + 1}=${id}`).join('&')}`;
    router.push(compareUrl);
  };

  // Load bulk stats when selection changes (P1-015)
  const loadBulkStats = async () => {
    if (selectedQueries.size === 0) {
      setBulkStats(null);
      return;
    }

    setLoadingStats(true);
    try {
      const result = await getBulkQueryStats(Array.from(selectedQueries));
      if (result.success && result.data) {
        setBulkStats(result.data);
        // Auto-select providers that have responses
        if (result.data.providers.length > 0) {
          setSelectedProviders(result.data.providers);
        }
      }
    } catch (error) {
      console.error('Failed to load bulk stats:', error);
    } finally {
      setLoadingStats(false);
    }
  };

  // Load stats when selection changes
  useEffect(() => {
    loadBulkStats();
  }, [selectedQueries]);

  const handleBulkReexecute = async () => {
    if (selectedQueries.size === 0) {
      return;
    }

    setReexecuting(true);
    try {
      const result = await bulkReexecuteQueries(
        Array.from(selectedQueries),
        selectedProviders,
        `Bulk Re-execute - ${selectedQueries.size} queries`
      );

      if (result.success) {
        toast({
          title: 'Queries queued for re-execution',
          description: `${selectedQueries.size} quer${selectedQueries.size === 1 ? 'y' : 'ies'} added to batch`,
        });
        setReexecuteDialogOpen(false);
        setSelectedQueries(new Set());
        if (result.batchId) {
          router.push(`/dashboard/batches?batchId=${result.batchId}`);
        }
      } else {
        toast({
          title: 'Re-execution failed',
          description: result.error || 'Failed to re-execute queries',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Re-execution failed',
        description: 'An error occurred while re-executing queries',
        variant: 'destructive',
      });
    } finally {
      setReexecuting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedQueries.size === 0) {
      return;
    }

    setDeleting(true);
    try {
      const result = await bulkDeleteQueries(Array.from(selectedQueries));

      if (result.success) {
        toast({
          title: 'Queries deleted',
          description: `${result.deletedCount || selectedQueries.size} quer${selectedQueries.size === 1 ? 'y' : 'ies'} deleted`,
        });
        setDeleteDialogOpen(false);
        setSelectedQueries(new Set());
        router.refresh(); // Refresh to update the list
      } else {
        toast({
          title: 'Delete failed',
          description: result.error || 'Failed to delete queries',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Delete failed',
        description: 'An error occurred while deleting queries',
        variant: 'destructive',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No queries found. Try adjusting your search criteria.
      </div>
    );
  }

  const allSelected = data.length > 0 && selectedQueries.size === data.length;
  const someSelected = selectedQueries.size > 0 && selectedQueries.size < data.length;

  return (
    <div className="space-y-4">
      {/* Selection Toolbar */}
      {data.length > 0 && (
        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={allSelected}
                onCheckedChange={toggleSelectAll}
                className={someSelected && !allSelected ? 'opacity-50' : ''}
              />
              <span className="text-sm text-muted-foreground">
                {selectedQueries.size > 0
                  ? `${selectedQueries.size} selected`
                  : 'Select queries'}
              </span>
            </div>
            {selectedQueries.size > 0 && (
              <div className="flex items-center gap-2">
                {/* Bulk Stats (P1-015) */}
                {bulkStats && (
                  <div className="flex items-center gap-3 text-xs text-muted-foreground px-3 py-1.5 bg-muted/30 rounded">
                    <span>{bulkStats.totalQueries} queries</span>
                    <span>•</span>
                    <span>{bulkStats.totalCitations} citations</span>
                    <span>•</span>
                    <span>${bulkStats.totalCost.toFixed(2)}</span>
                  </div>
                )}
                {loadingStats && (
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                )}
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSelectedQueries(new Set());
                    setBulkStats(null);
                  }}
                >
                  Clear
                </Button>
                
                {/* Bulk Actions Dropdown (P1-015) */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm">
                      <MoreVertical className="h-4 w-4 mr-2" />
                      Actions
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {selectedQueries.size >= 2 && selectedQueries.size <= 5 && (
                      <>
                        <DropdownMenuItem onClick={handleCompare}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Compare ({selectedQueries.size})
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                      </>
                    )}
                    <DropdownMenuItem onClick={() => setReexecuteDialogOpen(true)}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Re-execute ({selectedQueries.size})
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setExportDialogOpen(true)}>
                      <Download className="h-4 w-4 mr-2" />
                      Export ({selectedQueries.size})
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => setDeleteDialogOpen(true)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete ({selectedQueries.size})
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
                
                <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="default" size="sm" className="hidden">
                      <Download className="h-4 w-4 mr-2" />
                      Export ({selectedQueries.size})
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Export Selected Queries</DialogTitle>
                      <DialogDescription>
                        Export {selectedQueries.size} selected quer{selectedQueries.size === 1 ? 'y' : 'ies'} in your preferred format.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Export Format</label>
                        <div className="flex gap-4">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="format"
                              value="csv"
                              checked={exportFormat === 'csv'}
                              onChange={(e) => setExportFormat(e.target.value as 'csv')}
                              className="w-4 h-4"
                            />
                            <span>CSV</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="format"
                              value="json"
                              checked={exportFormat === 'json'}
                              onChange={(e) => setExportFormat(e.target.value as 'json')}
                              className="w-4 h-4"
                            />
                            <span>JSON</span>
                          </label>
                        </div>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        <p>CSV: Spreadsheet-friendly format with flattened data</p>
                        <p>JSON: Complete structured data with all details</p>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setExportDialogOpen(false)}
                        disabled={exporting}
                      >
                        Cancel
                      </Button>
                      <Button onClick={handleBatchExport} disabled={exporting}>
                        {exporting ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Exporting...
                          </>
                        ) : (
                          <>
                            <Download className="h-4 w-4 mr-2" />
                            Export
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Query Cards */}
      <div className="space-y-3">
        {data.map((query) => {
          const isExpanded = expandedRows.has(query.id);
          const metadataEntries =
            query.metadata && typeof query.metadata === 'object' && !Array.isArray(query.metadata)
              ? Object.entries(query.metadata)
                  .map(([key, value]) => [key, formatMetadataValue(value)] as [string, string])
                  .filter(([, value]) => value !== '')
              : [];

          return (
            <Card key={query.id} className="overflow-hidden">
              <button
                onClick={() => toggleRow(query.id)}
                className="w-full p-4 text-left hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Query Text */}
                  <div className="flex-1 min-w-0 flex items-start gap-3">
                    <div className="mt-1 flex items-center gap-2">
                      <div
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={selectedQueries.has(query.id)}
                          onCheckedChange={() => toggleSelect(query.id)}
                        />
                      </div>
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-2">
                        {query.queryText}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(query.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                      {(query.personaId || query.journeyStage || query.problemFocused !== null || query.version) && (
                        <div className="mt-1 flex flex-wrap gap-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                          {query.personaId && (
                            <Badge variant="outline" className="px-2 py-0.5">
                              Persona: {query.personaId}
                            </Badge>
                          )}
                          {query.journeyStage && (
                            <Badge variant="outline" className="px-2 py-0.5">
                              Journey: {query.journeyStage}
                            </Badge>
                          )}
                          {query.problemFocused !== null && query.problemFocused !== undefined && (
                            <Badge variant="outline" className="px-2 py-0.5">
                              {query.problemFocused ? 'Problem-Focused' : 'Exploratory'}
                            </Badge>
                          )}
                          {query.version && (
                            <Badge variant="outline" className="px-2 py-0.5">
                              v{query.version}
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="flex gap-1 flex-wrap justify-end">
                      {query.providers.map((provider) => (
                        <Badge
                          key={provider}
                          variant="secondary"
                          className={`${providerColors[provider]} text-white text-xs px-2 py-0.5`}
                        >
                          {providerNames[provider]}
                        </Badge>
                      ))}
                    </div>
                    <div className="flex flex-col items-end gap-1 min-w-[160px]">
                      <div className="text-sm font-semibold">
                        {query.totalCitations} citation{query.totalCitations === 1 ? '' : 's'}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs font-mono gap-1 flex items-center px-2 py-1">
                          <DollarSign className="h-3 w-3" />
                          {query.totalCost >= 1
                            ? `$${query.totalCost.toFixed(2)}`
                            : `$${query.totalCost.toFixed(4)}`}
                        </Badge>
                        <Badge variant="outline" className="text-xs font-mono gap-1 flex items-center px-2 py-1">
                          <DollarSign className="h-3 w-3" />
                          Avg {query.avgCost >= 1 ? `$${query.avgCost.toFixed(2)}` : `$${query.avgCost.toFixed(4)}`}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Avg {query.avgLatency}ms
                      </div>
                    </div>
                  </div>
                </div>
              </button>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="border-t bg-muted/30 p-4 space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Total Responses:</span>{' '}
                      <span className="font-semibold">{query.responseCount}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total Citations:</span>{' '}
                      <span className="font-semibold">{query.totalCitations}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total Cost:</span>{' '}
                      <span className="font-mono font-semibold">
                        ${query.totalCost.toFixed(4)}
                      </span>
                    </div>
                  </div>
                  {(query.personaId || query.journeyStage || query.problemFocused !== null || query.version) && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      {query.personaId && (
                        <div>
                          <span className="text-muted-foreground">Persona:</span>{' '}
                          <span className="font-semibold">{query.personaId}</span>
                        </div>
                      )}
                      {query.journeyStage && (
                        <div>
                          <span className="text-muted-foreground">Journey Stage:</span>{' '}
                          <span className="font-semibold">{query.journeyStage}</span>
                        </div>
                      )}
                      {query.problemFocused !== null && query.problemFocused !== undefined && (
                        <div>
                          <span className="text-muted-foreground">Focus Type:</span>{' '}
                          <span className="font-semibold">
                            {query.problemFocused ? 'Problem-focused' : 'Exploratory'}
                          </span>
                        </div>
                      )}
                      {query.version && (
                        <div>
                          <span className="text-muted-foreground">Version:</span>{' '}
                          <span className="font-semibold">v{query.version}</span>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="mt-3">
                    <p className="text-xs text-muted-foreground mb-2">Full Query:</p>
                    <p className="text-sm">{query.queryText}</p>
                  </div>

                  {metadataEntries.length > 0 && (
                    <div className="pt-3 border-t">
                      <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                        Custom Metadata
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {metadataEntries.map(([key, value]) => (
                          <Badge key={`${query.id}-${key}`} variant="outline" className="text-xs">
                            {key}: {value}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Citation Context Preview (P1-012) */}
                  {query.sampleCitations && query.sampleCitations.length > 0 && (
                    <div className="mt-4 pt-3 border-t">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">
                        Sample Citations ({query.sampleCitations.length} of {query.totalCitations}):
                      </p>
                      <div className="space-y-2">
                        {query.sampleCitations.map((citation) => (
                          <div
                            key={citation.id}
                            className="p-2 bg-background/50 rounded border border-border/50 text-xs"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                {citation.title && (
                                  <p className="font-medium line-clamp-1 mb-1">
                                    {citation.title}
                                  </p>
                                )}
                                <a
                                  href={citation.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1 break-all"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {citation.domain}
                                  <ExternalLink className="h-3 w-3 flex-shrink-0" />
                                </a>
                                {citation.snippet && (
                                  <p className="text-muted-foreground line-clamp-1 mt-1">
                                    {citation.snippet}
                                  </p>
                                )}
                              </div>
                              <Badge
                                variant="secondary"
                                className={`${providerColors[citation.provider]} text-white text-xs`}
                              >
                                {providerNames[citation.provider]}
                              </Badge>
                              <CitationVerificationBadge
                                status={citation.verificationStatus ?? 'unverified'}
                                verifiedAt={citation.verifiedAt || null}
                                verificationError={citation.verificationError || null}
                                compact
                                className="text-[10px]"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      {query.totalCitations > query.sampleCitations.length && (
                        <p className="text-xs text-muted-foreground mt-2">
                          +{query.totalCitations - query.sampleCitations.length} more citation
                          {query.totalCitations - query.sampleCitations.length !== 1 ? 's' : ''}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4 pt-3 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <Link href={`/dashboard/analytics/queries/${query.id}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          View Details
                        </Button>
                      </Link>
                      <Link href={`/dashboard/analytics/citations?queryId=${query.id}&provider=${query.providers[0] || 'perplexity'}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          📊 Citations
                        </Button>
                      </Link>
                      <Link href={`/dashboard/analytics/competitive?queryId=${query.id}&provider=${query.providers[0] || 'perplexity'}`}>
                        <Button variant="outline" size="sm" className="w-full">
                          🎯 Competitive
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4">
          <div className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * 20 + 1} to{' '}
            {Math.min(currentPage * 20, total)} of {total} queries
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/analytics/queries?page=${currentPage - 1}`}
              className={currentPage === 1 ? 'pointer-events-none' : ''}
            >
              <Button variant="outline" size="sm" disabled={currentPage === 1}>
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
            </Link>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Link
              href={`/dashboard/analytics/queries?page=${currentPage + 1}`}
              className={currentPage === totalPages ? 'pointer-events-none' : ''}
            >
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Bulk Re-execute Dialog (P1-015) */}
      <Dialog open={reexecuteDialogOpen} onOpenChange={setReexecuteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Re-execute Selected Queries</DialogTitle>
            <DialogDescription>
              Re-run {selectedQueries.size} selected quer{selectedQueries.size === 1 ? 'y' : 'ies'} with the specified providers.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Select Providers</Label>
              <div className="flex flex-wrap gap-2">
                {(['claude', 'gpt4', 'gemini', 'perplexity'] as LLMProvider[]).map((provider) => (
                  <label key={provider} className="flex items-center gap-2 cursor-pointer">
                    <Checkbox
                      checked={selectedProviders.includes(provider)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setSelectedProviders([...selectedProviders, provider]);
                        } else {
                          setSelectedProviders(selectedProviders.filter((p) => p !== provider));
                        }
                      }}
                    />
                    <span className="text-sm">{providerNames[provider]}</span>
                  </label>
                ))}
              </div>
            </div>
            {bulkStats && (
              <div className="p-3 bg-muted/30 rounded text-sm space-y-1">
                <p className="font-semibold">Estimated Cost:</p>
                <p className="text-muted-foreground">
                  ~${((bulkStats.totalCost / bulkStats.totalQueries) * selectedProviders.length * selectedQueries.size).toFixed(2)}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setReexecuteDialogOpen(false)}
              disabled={reexecuting}
            >
              Cancel
            </Button>
            <Button onClick={handleBulkReexecute} disabled={reexecuting || selectedProviders.length === 0}>
              {reexecuting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Re-executing...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Re-execute
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Dialog (P1-015) */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Selected Queries</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedQueries.size} quer{selectedQueries.size === 1 ? 'y' : 'ies'}? This will also delete all associated responses and citations. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {bulkStats && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 rounded text-sm">
              <p className="font-semibold text-destructive mb-1">This will delete:</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>{bulkStats.totalQueries} queries</li>
                <li>{bulkStats.totalResponses} responses</li>
                <li>{bulkStats.totalCitations} citations</li>
              </ul>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleBulkDelete} disabled={deleting}>
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
