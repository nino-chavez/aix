'use client';

/**
 * Query Detail View Component
 * Shows full details of a single query including all LLM responses and citations
 * Enhanced with P0-006 (Sharing) and P0-008 (Citation Verification)
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
  ArrowLeft,
  ExternalLink,
  DollarSign,
  Clock,
  FileText,
  CheckCircle2,
  Link as LinkIcon,
  Download,
  Loader2,
  Share2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  AlertTriangle,
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { LLMProvider } from '@/lib/api/llm-client-base';
import { exportQueryDetails, verifyCitation } from '@/app/actions/analytics';
import { useToast } from '@/hooks/use-toast';
import { ShareQueryDialog } from './ShareQueryDialog';
import { ReportGeneratorDialog } from '../reports/ReportGeneratorDialog';
import { CitationQualityBadge } from '@/components/citations/CitationQualityBadge';
import {
  getBulkCitationQuality,
} from '@/app/actions/analytics';
import type { CitationQualityScore } from '@/lib/services/citation-quality-service';

interface QueryDetailViewProps {
  query: {
    id: string;
    queryText: string;
    createdAt: string;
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

export function QueryDetailView({ query }: QueryDetailViewProps) {
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<'csv' | 'json'>('csv');
  const [verifyingCitations, setVerifyingCitations] = useState<Set<string>>(new Set());
  const [qualityScores, setQualityScores] = useState<Map<string, CitationQualityScore>>(new Map());
  const [loadingQuality, setLoadingQuality] = useState(false);
  const { toast } = useToast();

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
      } catch (error) {
        console.error('Failed to load citation quality scores:', error);
      } finally {
        setLoadingQuality(false);
      }
    };

    loadQualityScores();
  }, [query]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const result = await exportQueryDetails(query.id, exportFormat);
      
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
    } catch (error) {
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
    } catch (error) {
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
        <h2 className="text-xl font-semibold text-white">
          LLM Responses ({query.responses.length})
        </h2>
        {query.responses.map((response) => (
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
              {/* Response Text */}
              <div className="prose prose-sm max-w-none dark:prose-invert mb-6">
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {response.responseText}
                </div>
              </div>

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
                                {citation.verificationStatus && citation.verificationStatus !== 'unverified' && (
                                  <Badge
                                    variant={
                                      citation.verificationStatus === 'valid'
                                        ? 'default'
                                        : 'destructive'
                                    }
                                    className="text-xs"
                                  >
                                    {citation.verificationStatus === 'valid' && (
                                      <ShieldCheck className="h-3 w-3 mr-1" />
                                    )}
                                    {citation.verificationStatus === 'invalid' && (
                                      <ShieldX className="h-3 w-3 mr-1" />
                                    )}
                                    {citation.verificationStatus === 'inaccessible' && (
                                      <ShieldAlert className="h-3 w-3 mr-1" />
                                    )}
                                    {citation.verificationStatus === 'error' && (
                                      <AlertTriangle className="h-3 w-3 mr-1" />
                                    )}
                                    {citation.verificationStatus}
                                  </Badge>
                                )}
                                {qualityScores.has(citation.id) && (
                                  <CitationQualityBadge quality={qualityScores.get(citation.id)!} />
                                )}
                                {loadingQuality && !qualityScores.has(citation.id) && (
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
      </div>
    </div>
  );
}

