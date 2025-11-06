/**
 * QueryExplorerTable component
 * Table displaying queries with stats and pagination
 */

'use client';

import { useState } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import type { QueryWithStats } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { exportQueriesBatch } from '@/app/actions/analytics';
import { useToast } from '@/hooks/use-toast';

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
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedQueries(new Set())}
                >
                  Clear Selection
                </Button>
                {selectedQueries.size >= 2 && selectedQueries.size <= 5 && (
                  <Button variant="outline" size="sm" onClick={handleCompare}>
                    Compare ({selectedQueries.size})
                  </Button>
                )}
                <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="default" size="sm">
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
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="flex gap-1">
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
                    <div className="text-right">
                      <div className="text-sm font-semibold">
                        {query.totalCitations} citations
                      </div>
                      <div className="text-xs text-muted-foreground font-mono">
                        ${query.totalCost.toFixed(4)}
                      </div>
                    </div>
                  </div>
                </div>
              </button>

              {/* Expanded Details */}
              {isExpanded && (
                <div className="border-t bg-muted/30 p-4">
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
                  <div className="mt-3">
                    <p className="text-xs text-muted-foreground mb-2">Full Query:</p>
                    <p className="text-sm">{query.queryText}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t">
                    <Link href={`/dashboard/analytics/queries/${query.id}`}>
                      <Button variant="outline" size="sm" className="w-full">
                        View Full Responses & Citations
                      </Button>
                    </Link>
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
    </div>
  );
}
