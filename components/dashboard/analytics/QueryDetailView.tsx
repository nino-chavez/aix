'use client';

/**
 * Query Detail View Component
 * Shows full details of a single query including all LLM responses and citations
 * Enhanced with P0-006 (Sharing) and P0-008 (Citation Verification)
 */

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  ArrowLeft,
  ExternalLink,
  DollarSign,
  Clock,
  FileText,
  Link as LinkIcon,
  Download,
  Loader2,
  Share2,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  Filter,
  X,
  Info,
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { LLMProvider } from '@/lib/api/llm-client-base';
import { exportQueryDetails, verifyCitation } from '@/app/actions/analytics';
import { useToast } from '@/lib/hooks/use-toast';
import { ShareQueryDialog } from './ShareQueryDialog';
import { ReportGeneratorDialog } from '../reports/ReportGeneratorDialog';
import { CitationQualityBadge } from '@/components/citations/CitationQualityBadge';
import { CitationVerificationBadge } from '@/components/citations/CitationVerificationBadge';
import {
  getBulkCitationQuality,
} from '@/app/actions/analytics';
import type { CitationQualityScore } from '@/lib/services/citation-quality-service';
import { CreateOpportunityDialog } from '@/components/content-strategy/CreateOpportunityDialog';
import { getQueryExecutionHistoryById } from '@/app/actions/query-history';
import type { QueryExecutionHistory } from '@/app/actions/query-history';
import { getQueryPerformanceMetrics } from '@/app/actions/query-performance';
import type { QueryPerformanceMetrics } from '@/app/actions/query-performance';
import { getBulkResponseQuality } from '@/app/actions/response-quality';
import type { ResponseQualityScore } from '@/app/actions/response-quality';
import { getQueryVersions, createQueryVersion } from '@/app/actions/query-versioning';
import type { QueryVersion } from '@/app/actions/query-versioning';
import { History, TrendingUp, TrendingDown, Award, GitBranch, Plus } from 'lucide-react';

interface QueryDetailViewProps {
  query: {
    id: string;
    queryText: string;
    createdAt: string;
    personaId?: string | null;
    journeyStage?: string | null;
    problemFocused?: boolean | null;
    metadata?: Record<string, unknown> | null;
    version?: number | null;
    versionNotes?: string | null;
    isLatestVersion?: boolean | null;
    parentQueryId?: string | null;
    responses: Array<{
      id: string;
      provider: LLMProvider;
      model: string;
      responseText: string;
      cost: number;
      tokensInput: number;
      tokensOutput: number;
      latencyMs: number;
      createdAt: string;
      status?: 'success' | 'failed' | 'partial' | 'error';
      errorMessage?: string | null;
      errorCode?: string | null;
      errorDetails?: unknown | null;
      citations: Array<{
        id: string;
        url: string;
        domain: string;
        title: string | null;
        snippet: string | null;
        position: number;
        citationType: string | null;
        verified?: boolean;
        verificationStatus?: 'valid' | 'invalid' | 'inaccessible' | 'error' | 'unverified';
        verifiedAt?: string;
        verificationError?: string | null;
      }>;
    }>;
    totalCost: number;
    totalCitations: number;
  };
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
    return value.map(item => formatMetadataValue(item)).filter(Boolean).join(', ');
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

export function QueryDetailView({ query }: QueryDetailViewProps) {
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  const [verifyingCitations, setVerifyingCitations] = useState<Set<string>>(new Set());
  const [qualityScores, setQualityScores] = useState<Record<string, CitationQualityScore>>({});
  const [loadingQuality, setLoadingQuality] = useState(false);
  
  // Response quality scores (P1-018)
  const [responseQualityScores, setResponseQualityScores] = useState<Record<string, ResponseQualityScore>>({});
  const [loadingResponseQuality, setLoadingResponseQuality] = useState(false);
  
  // Filter state (P1-010: Query Result Filters)
  const [filterProvider, setFilterProvider] = useState<string>('all');
  const [filterMinCost, setFilterMinCost] = useState<string>('');
  const [filterMaxCost, setFilterMaxCost] = useState<string>('');
  const [filterMinCitations, setFilterMinCitations] = useState<string>('');
  const [filterMaxLatency, setFilterMaxLatency] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Execution history state (P1-014)
  const [executionHistory, setExecutionHistory] = useState<QueryExecutionHistory[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  
  // Performance metrics state (P1-016)
  const [performanceMetrics, setPerformanceMetrics] = useState<QueryPerformanceMetrics | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [showMetrics, setShowMetrics] = useState(false);
  
  // Query versioning state (P1-020)
  const [queryVersions, setQueryVersions] = useState<QueryVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [createVersionDialogOpen, setCreateVersionDialogOpen] = useState(false);
  const [newVersionText, setNewVersionText] = useState('');
  const [versionNotes, setVersionNotes] = useState('');
  const [creatingVersion, setCreatingVersion] = useState(false);
  
  const { toast } = useToast();

  const metadataEntries = useMemo(() => {
    const metadata = query.metadata;
    if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
      return [] as Array<[string, string]>;
    }

    return Object.entries(metadata)
      .map(([key, value]) => [key, formatMetadataValue(value)] as [string, string])
      .filter(([, value]) => value !== '');
  }, [query.metadata]);

  // Load quality scores when component mounts
  useEffect(() => {
    const loadQualityScores = async () => {
      const citationIds = query.responses.flatMap((r) => r.citations.map((c) => c.id));
      if (citationIds.length === 0) return;

      setLoadingQuality(true);
      try {
        const result = await getBulkCitationQuality(citationIds);
        if (result.success && result.data) {
          setQualityScores(result.data);
        }
      } catch (_error) {
        console.error('Failed to load citation quality scores:', error);
      } finally {
        setLoadingQuality(false);
      }
    };

    loadQualityScores();
  }, [query]);

  // Load response quality scores when component mounts (P1-018)
  useEffect(() => {
    const loadResponseQuality = async () => {
      const responseIds = query.responses.map((r) => r.id);
      if (responseIds.length === 0) return;

      setLoadingResponseQuality(true);
      try {
        const result = await getBulkResponseQuality(responseIds);
        if (result.success && result.data) {
          setResponseQualityScores(result.data);
        }
      } catch (_error) {
        console.error('Failed to load response quality scores:', error);
      } finally {
        setLoadingResponseQuality(false);
      }
    };

    loadResponseQuality();
  }, [query]);

  // Load execution history when requested (P1-014)
  useEffect(() => {
    if (showHistory && executionHistory.length === 0 && !loadingHistory) {
      const loadHistory = async () => {
        setLoadingHistory(true);
        try {
          const result = await getQueryExecutionHistoryById(query.id);
          if (result.success && result.data) {
            setExecutionHistory(result.data);
          }
        } catch (_error) {
          console.error('Failed to load execution history:', error);
          toast({
            title: 'Failed to load history',
            description: 'Could not load query execution history',
            variant: 'destructive',
          });
        } finally {
          setLoadingHistory(false);
        }
      };

      loadHistory();
    }
  }, [showHistory, query.id, executionHistory.length, loadingHistory, toast]);

  // Load performance metrics when requested (P1-016)
  useEffect(() => {
    if (showMetrics && !performanceMetrics && !loadingMetrics) {
      const loadMetrics = async () => {
        setLoadingMetrics(true);
        try {
          const result = await getQueryPerformanceMetrics(query.id, 30);
          if (result.success && result.data) {
            setPerformanceMetrics(result.data);
          }
        } catch (_error) {
          console.error('Failed to load performance metrics:', error);
          toast({
            title: 'Failed to load metrics',
            description: 'Could not load query performance metrics',
            variant: 'destructive',
          });
        } finally {
          setLoadingMetrics(false);
        }
      };

      loadMetrics();
    }
  }, [showMetrics, query.id, performanceMetrics, loadingMetrics, toast]);

  // Load query versions when requested (P1-020)
  useEffect(() => {
    if (showVersions && queryVersions.length === 0 && !loadingVersions) {
      const loadVersions = async () => {
        setLoadingVersions(true);
        try {
          const result = await getQueryVersions(query.id);
          if (result.success && result.data) {
            setQueryVersions(result.data);
          }
        } catch (_error) {
          console.error('Failed to load query versions:', error);
          toast({
            title: 'Failed to load versions',
            description: 'Could not load query version history',
            variant: 'destructive',
          });
        } finally {
          setLoadingVersions(false);
        }
      };

      loadVersions();
    }
  }, [showVersions, query.id, queryVersions.length, loadingVersions, toast]);

  // Handle create version (P1-020)
  const handleCreateVersion = async () => {
    if (!newVersionText.trim()) {
      toast({
        title: 'Invalid input',
        description: 'Please enter the new query text',
        variant: 'destructive',
      });
      return;
    }

    setCreatingVersion(true);
    try {
      const result = await createQueryVersion(query.id, newVersionText.trim(), versionNotes.trim() || undefined);
      
      if (result.success && result.data) {
        toast({
          title: 'Version created',
          description: `Created version ${result.data.version}`,
        });
        setCreateVersionDialogOpen(false);
        setNewVersionText('');
        setVersionNotes('');
        setQueryVersions([]); // Reset to reload
        setShowVersions(true); // Auto-show versions
      } else {
        toast({
          title: 'Failed to create version',
          description: result.error || 'Could not create query version',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Failed to create version',
        description: 'An error occurred while creating the version',
        variant: 'destructive',
      });
    } finally {
      setCreatingVersion(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await exportQueryDetails(query.id, exportFormat);
      
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export failed');
      }

      // Create blob and download
      const blob = new Blob([result.data as BlobPart], {
        type: exportFormat === 'json' ? 'application/json' : 'text/csv',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || `query-export.${exportFormat}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Export successful',
        description: `Query exported as ${exportFormat.toUpperCase()}`,
      });
      
      setExportDialogOpen(false);
    } catch (_error) {
      toast({
        title: 'Export failed',
        description: error instanceof Error ? error.message : 'Failed to export query',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleVerifyCitation = async (citationId: string) => {
    setVerifyingCitations((prev) => new Set(prev).add(citationId));

    try {
      const result = await verifyCitation(citationId);

      if (result.success && result.result) {
        const status = result.result.status;
        const statusMessages = {
          valid: 'Citation URL is valid and accessible',
          invalid: 'Citation URL is invalid',
          inaccessible: 'Citation URL is inaccessible',
          error: 'Error verifying citation',
        };

        toast({
          title: status === 'valid' ? 'Citation verified' : 'Verification complete',
          description: statusMessages[status] || result.result.error,
          variant: status === 'valid' ? 'default' : 'destructive',
        });

        // Trigger a page refresh to show updated verification status
        window.location.reload();
      } else {
        toast({
          title: 'Verification failed',
          description: result.error || 'Failed to verify citation',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Verification failed',
        description: 'An error occurred while verifying the citation',
        variant: 'destructive',
      });
    } finally {
      setVerifyingCitations((prev) => {
        const next = new Set(prev);
        next.delete(citationId);
        return next;
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/analytics/queries">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Queries
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white">Query Details</h1>
            <p className="text-sm text-white/70 mt-1">
              {formatDistanceToNow(new Date(query.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>
        <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Export Query Results</DialogTitle>
              <DialogDescription>
                Choose a format to export this query's results, responses, and citations.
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
              <Button onClick={handleExport} disabled={exporting}>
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

        <ReportGeneratorDialog queryId={query.id} queryText={query.queryText}>
          <Button variant="outline" size="sm">
            <FileText className="h-4 w-4 mr-2" />
            Generate Report
          </Button>
        </ReportGeneratorDialog>

        <ShareQueryDialog queryId={query.id}>
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-2" />
            Share
          </Button>
        </ShareQueryDialog>

        <CreateOpportunityDialog queryId={query.id} queryText={query.queryText}>
          <Button variant="outline" size="sm">
            <Lightbulb className="h-4 w-4 mr-2" />
            Create Opportunity
          </Button>
        </CreateOpportunityDialog>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowHistory(!showHistory)}
        >
          <History className="h-4 w-4 mr-2" />
          Execution History
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowMetrics(!showMetrics)}
        >
          <TrendingUp className="h-4 w-4 mr-2" />
          Performance Metrics
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowVersions(!showVersions)}
        >
          <GitBranch className="h-4 w-4 mr-2" />
          Versions
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setNewVersionText(query.queryText);
            setCreateVersionDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" />
          New Version
        </Button>
      </div>

      {/* Query Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Query
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg">{query.queryText}</p>
        </CardContent>
      </Card>

      {(query.personaId || query.journeyStage || query.problemFocused !== null || metadataEntries.length > 0 || query.version) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info className="h-5 w-5" />
              Query Metadata
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-sm">
              {query.personaId && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground tracking-wide">Persona</p>
                  <p className="font-medium mt-1">{query.personaId}</p>
                </div>
              )}
              {query.journeyStage && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground tracking-wide">Journey Stage</p>
                  <p className="font-medium mt-1">
                    {query.journeyStage.charAt(0).toUpperCase() + query.journeyStage.slice(1)}
                  </p>
                </div>
              )}
              {query.problemFocused !== null && query.problemFocused !== undefined && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground tracking-wide">Problem Focus</p>
                  <p className="font-medium mt-1">
                    {query.problemFocused ? 'Problem-focused' : 'Exploratory'}
                  </p>
                </div>
              )}
              {(query.version || query.versionNotes || query.isLatestVersion !== undefined) && (
                <div>
                  <p className="text-xs uppercase text-muted-foreground tracking-wide">Version</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    {query.version && (
                      <Badge variant="outline" className="text-xs">
                        v{query.version}
                      </Badge>
                    )}
                    {query.isLatestVersion === false && (
                      <Badge variant="secondary" className="text-xs">
                        Archived
                      </Badge>
                    )}
                    {query.isLatestVersion && (
                      <Badge variant="default" className="text-xs">
                        Latest
                      </Badge>
                    )}
                  </div>
                  {query.versionNotes && (
                    <p className="text-xs text-muted-foreground mt-2">{query.versionNotes}</p>
                  )}
                </div>
              )}
            </div>

            {metadataEntries.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs uppercase text-muted-foreground tracking-wide">Custom Metadata</p>
                <div className="flex flex-wrap gap-1.5">
                  {metadataEntries.map(([key, value]) => (
                    <Badge key={key} variant="outline" className="text-xs">
                      {key}: {value}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Execution History (P1-014) */}
      {showHistory && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Execution History
            </CardTitle>
            <CardDescription>
              All times this query has been executed
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingHistory ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : executionHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No execution history found
              </p>
            ) : (
              <div className="space-y-3">
                {executionHistory.map((execution, idx) => (
                  <div
                    key={execution.id}
                    className={`p-4 border rounded-lg ${
                      execution.id === query.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border bg-muted/30'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">
                          #{executionHistory.length - idx}
                        </span>
                        {execution.id === query.id && (
                          <Badge variant="default" className="text-xs">
                            Current
                          </Badge>
                        )}
                        <Badge
                          variant={
                            execution.status === 'completed'
                              ? 'default'
                              : execution.status === 'failed'
                              ? 'destructive'
                              : 'secondary'
                          }
                          className="text-xs"
                        >
                          {execution.status}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(execution.executedAt), {
                          addSuffix: true,
                        })}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-3">
                      <div>
                        <span className="text-muted-foreground">Providers:</span>
                        <div className="flex gap-1 mt-1">
                          {execution.providers.map((p) => (
                            <Badge
                              key={p}
                              variant="secondary"
                              className={`${providerColors[p]} text-white text-xs`}
                            >
                              {providerNames[p]}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Responses:</span>
                        <p className="font-semibold">{execution.responseCount}</p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Cost:</span>
                        <p className="font-mono font-semibold">
                          ${execution.totalCost.toFixed(4)}
                        </p>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Avg Latency:</span>
                        <p className="font-semibold">{execution.avgLatency}ms</p>
                      </div>
                    </div>
                    {execution.batchName && (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Batch: {execution.batchName}
                      </div>
                    )}
                    {execution.id !== query.id && (
                      <div className="mt-3 pt-3 border-t">
                        <Link href={`/dashboard/analytics/queries/${execution.id}`}>
                          <Button variant="outline" size="sm" className="w-full">
                            View This Execution
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Performance Metrics (P1-016) */}
      {showMetrics && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Performance Metrics
            </CardTitle>
            <CardDescription>
              Performance statistics for this query over the last 30 days
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingMetrics ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : !performanceMetrics ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No performance data available
              </p>
            ) : (
              <div className="space-y-6">
                {/* Overview Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 border rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Executions</p>
                    <p className="text-2xl font-bold">{performanceMetrics.executionCount}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Avg Cost</p>
                    <p className="text-2xl font-bold">${performanceMetrics.avgCost.toFixed(4)}</p>
                    {performanceMetrics.trends.costTrend !== 0 && (
                      <div className="flex items-center gap-1 mt-1 text-xs">
                        {performanceMetrics.trends.costTrend > 0 ? (
                          <TrendingUp className="h-3 w-3 text-destructive" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-green-500" />
                        )}
                        <span
                          className={
                            performanceMetrics.trends.costTrend > 0
                              ? 'text-destructive'
                              : 'text-green-500'
                          }
                        >
                          {Math.abs(performanceMetrics.trends.costTrend).toFixed(1)}%
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Avg Latency</p>
                    <p className="text-2xl font-bold">{performanceMetrics.avgLatency}ms</p>
                    {performanceMetrics.trends.latencyTrend !== 0 && (
                      <div className="flex items-center gap-1 mt-1 text-xs">
                        {performanceMetrics.trends.latencyTrend > 0 ? (
                          <TrendingUp className="h-3 w-3 text-destructive" />
                        ) : (
                          <TrendingDown className="h-3 w-3 text-green-500" />
                        )}
                        <span
                          className={
                            performanceMetrics.trends.latencyTrend > 0
                              ? 'text-destructive'
                              : 'text-green-500'
                          }
                        >
                          {Math.abs(performanceMetrics.trends.latencyTrend).toFixed(1)}%
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Success Rate</p>
                    <p className="text-2xl font-bold">{performanceMetrics.successRate.toFixed(1)}%</p>
                  </div>
                </div>

                {/* Detailed Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-semibold mb-3">Cost Metrics</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total Cost:</span>
                        <span className="font-mono font-semibold">
                          ${performanceMetrics.totalCost.toFixed(4)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Average Cost:</span>
                        <span className="font-mono">${performanceMetrics.avgCost.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 border rounded-lg">
                    <h4 className="font-semibold mb-3">Latency Metrics</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Average:</span>
                        <span className="font-semibold">{performanceMetrics.avgLatency}ms</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Min:</span>
                        <span>{performanceMetrics.minLatency}ms</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Max:</span>
                        <span>{performanceMetrics.maxLatency}ms</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Provider Breakdown */}
                {performanceMetrics.providers.length > 0 && (
                  <div className="p-4 border rounded-lg">
                    <h4 className="font-semibold mb-3">Provider Performance</h4>
                    <div className="space-y-3">
                      {performanceMetrics.providers.map((provider) => (
                        <div key={provider.provider} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="secondary"
                              className={`${providerColors[provider.provider]} text-white`}
                            >
                              {providerNames[provider.provider]}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {provider.executionCount} execution{provider.executionCount !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Cost: </span>
                              <span className="font-mono">${provider.avgCost.toFixed(4)}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Latency: </span>
                              <span>{provider.avgLatency}ms</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Success: </span>
                              <span>{provider.successRate.toFixed(1)}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Execution Timeline */}
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-3">Execution Timeline</h4>
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">First Executed:</span>
                      <span>{formatDistanceToNow(new Date(performanceMetrics.firstExecuted), { addSuffix: true })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Last Executed:</span>
                      <span>{formatDistanceToNow(new Date(performanceMetrics.lastExecuted), { addSuffix: true })}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Query Versions (P1-020) */}
      {showVersions && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5" />
              Query Versions
            </CardTitle>
            <CardDescription>
              Version history for this query
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingVersions ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : queryVersions.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground mb-4">No version history found</p>
                <p className="text-xs text-muted-foreground">Create a new version to track changes over time</p>
              </div>
            ) : (
              <div className="space-y-3">
                {queryVersions.map((version) => (
                  <div
                    key={version.id}
                    className={`p-4 border rounded-lg ${
                      version.id === query.id
                        ? 'border-primary bg-primary/5'
                        : version.isLatestVersion
                        ? 'border-green-500/30 bg-green-500/5'
                        : 'border-border bg-muted/30'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-muted-foreground">
                          v{version.version}
                        </span>
                        {version.id === query.id && (
                          <Badge variant="default" className="text-xs">
                            Current
                          </Badge>
                        )}
                        {version.isLatestVersion && version.id !== query.id && (
                          <Badge variant="secondary" className="text-xs bg-green-500/20">
                            Latest
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(version.createdAt), {
                          addSuffix: true,
                        })}
                      </div>
                    </div>
                    <p className="text-sm mb-2">{version.queryText}</p>
                    {version.versionNotes && (
                      <p className="text-xs text-muted-foreground italic mb-2">
                        Notes: {version.versionNotes}
                      </p>
                    )}
                    {version.id !== query.id && (
                      <div className="mt-3 pt-3 border-t">
                        <Link href={`/dashboard/analytics/queries/${version.id}`}>
                          <Button variant="outline" size="sm" className="w-full">
                            View This Version
                          </Button>
                        </Link>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Create Version Dialog (P1-020) */}
      <Dialog open={createVersionDialogOpen} onOpenChange={setCreateVersionDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Query Version</DialogTitle>
            <DialogDescription>
              Create a new version of this query to track changes over time
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="version-text">New Query Text</Label>
              <textarea
                id="version-text"
                value={newVersionText}
                onChange={(e) => setNewVersionText(e.target.value)}
                className="w-full min-h-[120px] p-3 border rounded-md text-sm resize-y bg-background text-foreground"
                placeholder="Enter the updated query text..."
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="version-notes">Version Notes (Optional)</Label>
              <Input
                id="version-notes"
                value={versionNotes}
                onChange={(e) => setVersionNotes(e.target.value)}
                placeholder="e.g., Updated to be more specific, Added context about..."
              />
              <p className="text-xs text-muted-foreground">
                Describe what changed in this version
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateVersionDialogOpen(false);
                setNewVersionText('');
                setVersionNotes('');
              }}
              disabled={creatingVersion}
            >
              Cancel
            </Button>
            <Button onClick={handleCreateVersion} disabled={creatingVersion || !newVersionText.trim()}>
              {creatingVersion ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Version
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Responses</p>
                <p className="text-2xl font-bold">{query.responses.length}</p>
              </div>
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Citations</p>
                <p className="text-2xl font-bold">{query.totalCitations}</p>
              </div>
              <LinkIcon className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Cost</p>
                <p className="text-2xl font-bold">${query.totalCost.toFixed(4)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Latency</p>
                <p className="text-2xl font-bold">
                  {query.responses.length > 0
                    ? Math.round(
                        query.responses.reduce((sum, r) => sum + r.latencyMs, 0) /
                          query.responses.length
                      )
                    : 0}
                  ms
                </p>
              </div>
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Responses */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">
            LLM Responses ({query.responses.length})
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </Button>
        </div>

        {/* Filter Panel (P1-010) */}
        {showFilters && (
          <Card className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="filter-provider">Provider</Label>
                <Select value={filterProvider} onValueChange={setFilterProvider}>
                  <SelectTrigger id="filter-provider">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Providers</SelectItem>
                    <SelectItem value="claude">Claude</SelectItem>
                    <SelectItem value="gpt4">GPT-4</SelectItem>
                    <SelectItem value="gemini">Gemini</SelectItem>
                    <SelectItem value="perplexity">Perplexity</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-min-cost">Min Cost ($)</Label>
                <Input
                  id="filter-min-cost"
                  type="number"
                  step="0.0001"
                  placeholder="0.0000"
                  value={filterMinCost}
                  onChange={(e) => setFilterMinCost(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-max-cost">Max Cost ($)</Label>
                <Input
                  id="filter-max-cost"
                  type="number"
                  step="0.0001"
                  placeholder="0.0000"
                  value={filterMaxCost}
                  onChange={(e) => setFilterMaxCost(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-min-citations">Min Citations</Label>
                <Input
                  id="filter-min-citations"
                  type="number"
                  placeholder="0"
                  value={filterMinCitations}
                  onChange={(e) => setFilterMinCitations(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-max-latency">Max Latency (ms)</Label>
                <Input
                  id="filter-max-latency"
                  type="number"
                  placeholder="∞"
                  value={filterMaxLatency}
                  onChange={(e) => setFilterMaxLatency(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 mt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilterProvider('all');
                  setFilterMinCost('');
                  setFilterMaxCost('');
                  setFilterMinCitations('');
                  setFilterMaxLatency('');
                }}
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          </Card>
        )}

        {/* Filtered Responses */}
        {(() => {
          const filteredResponses = query.responses.filter((response) => {
            // Provider filter
            if (filterProvider !== 'all' && response.provider !== filterProvider) {
              return false;
            }

            // Cost filters
            if (filterMinCost && response.cost < parseFloat(filterMinCost)) {
              return false;
            }
            if (filterMaxCost && response.cost > parseFloat(filterMaxCost)) {
              return false;
            }

            // Citation count filter
            if (filterMinCitations && response.citations.length < parseInt(filterMinCitations)) {
              return false;
            }

            // Latency filter
            if (filterMaxLatency && response.latencyMs > parseInt(filterMaxLatency)) {
              return false;
            }

            return true;
          });

          if (filteredResponses.length === 0) {
            return (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">No responses match the selected filters.</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => {
                      setFilterProvider('all');
                      setFilterMinCost('');
                      setFilterMaxCost('');
                      setFilterMinCitations('');
                      setFilterMaxLatency('');
                    }}
                  >
                    Clear Filters
                  </Button>
                </CardContent>
              </Card>
            );
          }

          return (
            <>
              {filteredResponses.length < query.responses.length && (
                <div className="text-sm text-muted-foreground">
                  Showing {filteredResponses.length} of {query.responses.length} responses
                </div>
              )}
              {filteredResponses.map((response) => (
                <Card key={response.id} className="overflow-hidden">
                  <CardHeader className="bg-muted/30">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Badge
                          className={`${providerColors[response.provider]} text-white`}
                        >
                          {providerNames[response.provider]}
                        </Badge>
                        <span className="text-sm text-muted-foreground">{response.model}</span>
                        {response.citations.length > 0 && (
                          <Badge variant="outline" className="text-xs">
                            {response.citations.length} citation{response.citations.length !== 1 ? 's' : ''}
                          </Badge>
                        )}
                        {/* Response Quality Badge (P1-018) */}
                        {responseQualityScores[response.id] && (
                          <Badge
                            variant={
                              responseQualityScores[response.id].grade === 'excellent'
                                ? 'default'
                                : responseQualityScores[response.id].grade === 'good'
                                ? 'secondary'
                                : 'outline'
                            }
                            className="text-xs"
                          >
                            <Award className="h-3 w-3 mr-1" />
                            {responseQualityScores[response.id].grade} ({responseQualityScores[response.id].overallScore})
                          </Badge>
                        )}
                        {loadingResponseQuality && !responseQualityScores[response.id] && (
                          <Badge variant="outline" className="text-xs">
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Scoring...
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {response.cost.toFixed(4)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {response.latencyMs}ms
                        </span>
                        <span>
                          {response.tokensInput + response.tokensOutput} tokens
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
                    {/* Error Display (P1-013) */}
                    {response.status === 'failed' && response.errorMessage && (
                      <div className="mb-4 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-semibold text-destructive">Execution Failed</h4>
                              {response.errorCode && (
                                <Badge variant="outline" className="text-xs">
                                  {response.errorCode}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mb-2">{response.errorMessage}</p>
                            {response.errorDetails && typeof response.errorDetails === 'object' && Object.keys(response.errorDetails).length > 0 && (
                              <details className="mt-2">
                                <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                                  View error details
                                </summary>
                                <pre className="mt-2 text-xs bg-muted p-2 rounded overflow-auto max-h-32">
                                  {JSON.stringify(response.errorDetails, null, 2)}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Response Quality Details (P1-018) */}
                    {response.status !== 'failed' && responseQualityScores[response.id] && (
                      <div className="mb-4 p-4 bg-muted/30 border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <h4 className="font-semibold flex items-center gap-2">
                            <Award className="h-4 w-4" />
                            Response Quality: {responseQualityScores[response.id].grade.toUpperCase()} ({responseQualityScores[response.id].overallScore}/100)
                          </h4>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                          <div>
                            <p className="text-xs text-muted-foreground">Completeness</p>
                            <p className="text-sm font-semibold">{responseQualityScores[response.id].completeness}/100</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Relevance</p>
                            <p className="text-sm font-semibold">{responseQualityScores[response.id].relevance}/100</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Structure</p>
                            <p className="text-sm font-semibold">{responseQualityScores[response.id].structure}/100</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Citations</p>
                            <p className="text-sm font-semibold">{responseQualityScores[response.id].citationQuality}/100</p>
                          </div>
                        </div>
                        {responseQualityScores[response.id].strengths.length > 0 && (
                          <div className="mb-2">
                            <p className="text-xs font-semibold text-green-600 dark:text-green-400 mb-1">Strengths:</p>
                            <div className="flex flex-wrap gap-1">
                              {responseQualityScores[response.id].strengths.map((strength, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs bg-green-500/10 border-green-500/20">
                                  {strength}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        {responseQualityScores[response.id].weaknesses.length > 0 && (
                          <div className="mb-2">
                            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 mb-1">Areas for Improvement:</p>
                            <div className="flex flex-wrap gap-1">
                              {responseQualityScores[response.id].weaknesses.map((weakness, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs bg-amber-500/10 border-amber-500/20">
                                  {weakness}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                        {responseQualityScores[response.id].recommendations.length > 0 && (
                          <details className="mt-2">
                            <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                              View recommendations
                            </summary>
                            <ul className="mt-2 space-y-1 text-xs text-muted-foreground list-disc list-inside">
                              {responseQualityScores[response.id].recommendations.map((rec, idx) => (
                                <li key={idx}>{rec}</li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </div>
                    )}

                    {/* Response Text */}
                    {response.status !== 'failed' && (
                      <div className="prose prose-sm max-w-none dark:prose-invert mb-6">
                        <div className="whitespace-pre-wrap text-sm leading-relaxed">
                          {response.responseText}
                        </div>
                      </div>
                    )}

                    {/* Citations */}
                    {response.citations.length > 0 ? (
                      <div className="space-y-3 border-t pt-4">
                        <h3 className="text-sm font-semibold flex items-center gap-2">
                          <LinkIcon className="h-4 w-4" />
                          Citations ({response.citations.length})
                        </h3>
                        <div className="space-y-2">
                          {response.citations.map((citation, idx) => (
                            <div
                              key={citation.id}
                              className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg border border-border/50"
                            >
                              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-xs font-semibold text-primary">
                                {idx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap mb-1">
                                      {citation.title && (
                                        <p className="text-sm font-medium line-clamp-1">
                                          {citation.title}
                                        </p>
                                      )}
                                      <CitationVerificationBadge
                                        status={citation.verificationStatus || 'unverified'}
                                        verifiedAt={citation.verifiedAt || null}
                                        verificationError={citation.verificationError || null}
                                      />
                                      {qualityScores[citation.id] && (
                                        <CitationQualityBadge quality={qualityScores[citation.id]} />
                                      )}
                                      {loadingQuality && !qualityScores[citation.id] && (
                                        <Badge variant="outline" className="text-xs">
                                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                          Loading...
                                        </Badge>
                                      )}
                                    </div>
                                    <a
                                      href={citation.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 flex items-center gap-1 mb-1 break-all"
                                    >
                                      {citation.domain}
                                      <ExternalLink className="h-3 w-3 flex-shrink-0" />
                                    </a>
                                    {citation.snippet && (
                                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                                        {citation.snippet}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 flex-shrink-0">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2"
                                      onClick={() => handleVerifyCitation(citation.id)}
                                      disabled={verifyingCitations.has(citation.id)}
                                      title="Verify citation URL"
                                    >
                                      {verifyingCitations.has(citation.id) ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <ShieldCheck className="h-3 w-3" />
                                      )}
                                    </Button>
                                    <Link
                                      href={citation.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex-shrink-0"
                                    >
                                      <Button variant="ghost" size="sm" className="h-7 px-2">
                                        <ExternalLink className="h-3 w-3" />
                                      </Button>
                                    </Link>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="border-t pt-4">
                        <p className="text-sm text-muted-foreground flex items-center gap-2">
                          <LinkIcon className="h-4 w-4" />
                          No citations found in this response
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </>
          );
        })()}
      </div>
    </div>
  );
}

