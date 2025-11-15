'use client';

/**
 * Query Comparison View Component
 * Displays multiple queries side-by-side for comparison
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DollarSign,
  Clock,
  FileText,
  Link as LinkIcon,
  Download,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { useState, useMemo } from 'react';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { exportQueryDetails } from '@/app/actions/analytics';
import { useToast } from '@/lib/hooks/use-toast';
import {
  compareQueryResponses,
  compareMultipleQueries,
  type ResponseComparison,
} from '@/lib/services/response-comparison-service';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Format date relative to now
function formatDateRelative(date: string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  return then.toLocaleDateString();
}

interface QueryComparisonViewProps {
  queries: Array<{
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
      }>;
    }>;
    totalCost: number;
    totalCitations: number;
  }>;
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

export function QueryComparisonView({ queries }: QueryComparisonViewProps) {
  const { toast } = useToast();
  const [exporting, setExporting] = useState<string | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider | 'all'>('all');

  // Calculate comparison metrics (P1-011)
  const comparisons = useMemo(() => {
    return compareMultipleQueries(queries);
  }, [queries]);

  // Get all providers
  const allProviders = useMemo(() => {
    const providers = new Set<LLMProvider>();
    queries.forEach((q) => {
      q.responses.forEach((r) => providers.add(r.provider));
    });
    return Array.from(providers);
  }, [queries]);

  // Calculate overall metrics across all queries
  const overallMetrics = useMemo(() => {
    if (comparisons.length === 0) return null;

    const avgSimilarity =
      comparisons.reduce((sum, c) => sum + c.metrics.similarity, 0) / comparisons.length;
    const avgCitationOverlap =
      comparisons.reduce((sum, c) => sum + c.metrics.citationOverlap, 0) / comparisons.length;

    // Aggregate shared citations
    const sharedCitationCounts = new Map<string, number>();
    comparisons.forEach((c) => {
      c.metrics.sharedCitations.forEach((cit) => {
        sharedCitationCounts.set(cit.url, (sharedCitationCounts.get(cit.url) || 0) + 1);
      });
    });

    const mostSharedCitations = Array.from(sharedCitationCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([url]) => {
        const cit = comparisons[0].metrics.sharedCitations.find((c) => c.url === url);
        return cit || { url, domain: url.split('/')[2] || url };
      });

    return {
      avgSimilarity: Math.round(avgSimilarity),
      avgCitationOverlap: Math.round(avgCitationOverlap),
      mostSharedCitations,
      totalComparisons: comparisons.length,
    };
  }, [comparisons]);

  const handleExportQuery = async (queryId: string, format: 'csv' | 'json') => {
    setExporting(queryId);
    try {
      const result = await exportQueryDetails(queryId, format);
      
      if (!result.success || !result.data) {
        throw new Error(result.error || 'Export failed');
      }

      const blob = new Blob([result.data], {
        type: format === 'json' ? 'application/json' : 'text/csv',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename || `query-export.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Export successful',
        description: `Query exported as ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: 'Export failed',
        description: error instanceof Error ? error.message : 'Failed to export query',
        variant: 'destructive',
      });
    } finally {
      setExporting(null);
    }
  };

  // Calculate comparison metrics
  const avgCost = queries.reduce((sum, q) => sum + q.totalCost, 0) / queries.length;
  const avgCitations = queries.reduce((sum, q) => sum + q.totalCitations, 0) / queries.length;
  const totalResponses = queries.reduce((sum, q) => sum + q.responses.length, 0);
  const avgResponses = totalResponses / queries.length;

  // Calculate word counts for each provider
  const wordCount: Record<LLMProvider, number> = {} as Record<LLMProvider, number>;
  queries.forEach((q) => {
    q.responses.forEach((r) => {
      if (!wordCount[r.provider]) {
        wordCount[r.provider] = 0;
      }
      wordCount[r.provider] += r.responseText.split(/\s+/).filter((w) => w.length > 0).length;
    });
  });

  return (
    <div className="space-y-6">
      {/* Enhanced Comparison Summary (P1-011) */}
      <Card>
        <CardHeader>
          <CardTitle>Comparison Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Queries Compared</p>
              <p className="text-2xl font-bold">{queries.length}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Avg Cost</p>
              <p className="text-2xl font-bold">${avgCost.toFixed(4)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Avg Citations</p>
              <p className="text-2xl font-bold">{Math.round(avgCitations)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Avg Responses</p>
              <p className="text-2xl font-bold">{Math.round(avgResponses)}</p>
            </div>
          </div>
          
          {/* Response Similarity Metrics (P1-011) */}
          {overallMetrics && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
              <div className="p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Response Similarity</p>
                  <Badge variant={overallMetrics.avgSimilarity > 70 ? 'default' : overallMetrics.avgSimilarity > 50 ? 'secondary' : 'outline'}>
                    {overallMetrics.avgSimilarity}%
                  </Badge>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all"
                    style={{ width: `${overallMetrics.avgSimilarity}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Average similarity across all provider responses
                </p>
              </div>
              
              <div className="p-4 bg-muted/30 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Citation Overlap</p>
                  <Badge variant={overallMetrics.avgCitationOverlap > 50 ? 'default' : 'secondary'}>
                    {overallMetrics.avgCitationOverlap}%
                  </Badge>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{ width: `${overallMetrics.avgCitationOverlap}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Percentage of citations shared across providers
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Provider Filter (P1-011) */}
      {allProviders.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Provider Filter</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={selectedProvider === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedProvider('all')}
              >
                All Providers
              </Button>
              {allProviders.map((provider) => (
                <Button
                  key={provider}
                  variant={selectedProvider === provider ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedProvider(provider)}
                  className={selectedProvider === provider ? providerColors[provider] : ''}
                >
                  {providerNames[provider]}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Enhanced Side-by-Side Comparison with Provider Focus (P1-011) */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="responses">Response Comparison</TabsTrigger>
          <TabsTrigger value="citations">Citation Analysis</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {queries.map((query, idx) => {
              const comparison = comparisons[idx];
              return (
          <Card key={query.id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg">Query {idx + 1}</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDateRelative(query.createdAt)}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleExportQuery(query.id, 'csv')}
                    disabled={exporting === query.id}
                  >
                    {exporting === query.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                  </Button>
                  <Link href={`/dashboard/analytics/queries/${query.id}`}>
                    <Button variant="ghost" size="sm">
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              {/* Query Text */}
              <div>
                <p className="text-sm font-medium mb-2">Query</p>
                <p className="text-sm text-muted-foreground line-clamp-3">
                  {query.queryText}
                </p>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Cost</p>
                  <p className="font-semibold">${query.totalCost.toFixed(4)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Citations</p>
                  <p className="font-semibold">{query.totalCitations}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Responses</p>
                  <p className="font-semibold">{query.responses.length}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Avg Latency</p>
                  <p className="font-semibold">
                    {query.responses.length > 0
                      ? Math.round(
                          query.responses.reduce((sum, r) => sum + r.latencyMs, 0) /
                            query.responses.length
                        )
                      : 0}
                    ms
                  </p>
                </div>
              </div>

              {/* Providers */}
              <div>
                <p className="text-sm font-medium mb-2">Providers</p>
                <div className="flex flex-wrap gap-1">
                  {allProviders.map((provider) => {
                    const hasProvider = query.responses.some((r) => r.provider === provider);
                    return (
                      <Badge
                        key={provider}
                        variant={hasProvider ? 'default' : 'outline'}
                        className={`${hasProvider ? providerColors[provider] : ''} ${hasProvider ? 'text-white' : ''} text-xs`}
                      >
                        {providerNames[provider]}
                      </Badge>
                    );
                  })}
                </div>
              </div>

              {/* Response Summary with Similarity (P1-011) */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium">Responses</p>
                  {comparison && (
                    <Badge variant="outline" className="text-xs">
                      {comparison.metrics.similarity}% similar
                    </Badge>
                  )}
                </div>
                <div className="space-y-2">
                  {query.responses
                    .filter((r) => selectedProvider === 'all' || r.provider === selectedProvider)
                    .map((response) => (
                    <div
                      key={response.id}
                      className="p-2 bg-muted/30 rounded border border-border/50"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Badge
                          className={`${providerColors[response.provider]} text-white text-xs`}
                        >
                          {providerNames[response.provider]}
                        </Badge>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span>${response.cost.toFixed(4)}</span>
                          <span>{response.latencyMs}ms</span>
                          <span>{response.responseText.split(/\s+/).filter((w) => w.length > 0).length} words</span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {response.responseText.substring(0, 150)}...
                      </p>
                      {response.citations.length > 0 && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <LinkIcon className="h-3 w-3" />
                          {response.citations.length} citation
                          {response.citations.length !== 1 ? 's' : ''}
                          {comparison && comparison.metrics.sharedCitations.some((c) =>
                            response.citations.some((rc) => rc.url === c.url)
                          ) && (
                            <Badge variant="outline" className="ml-1 text-xs">
                              Shared
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                    ))}
                </div>
              </div>

              {/* Provider Differences (P1-011) */}
              {comparison && comparison.metrics.providerDifferences.length > 0 && (
                <div className="pt-3 border-t">
                  <p className="text-xs font-medium mb-2">Key Differences</p>
                  <div className="space-y-2">
                    {comparison.metrics.providerDifferences.slice(0, 2).map((diff) => (
                      <div key={diff.provider} className="p-2 bg-blue-500/10 rounded border border-blue-500/20">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge className={`${providerColors[diff.provider]} text-white text-xs`}>
                            {providerNames[diff.provider]}
                          </Badge>
                          <span className="text-xs text-muted-foreground">Unique:</span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {diff.uniquePoints[0]}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* View Full Details */}
              <Link href={`/dashboard/analytics/queries/${query.id}`}>
                <Button variant="outline" size="sm" className="w-full">
                  View Full Details
                </Button>
              </Link>
            </CardContent>
          </Card>
            );
            })}
          </div>
        </TabsContent>

        <TabsContent value="responses" className="space-y-4">
          {/* Provider-by-Provider Response Comparison (P1-011) */}
          {allProviders.map((provider) => {
            const providerResponses = queries
              .map((q) => q.responses.find((r) => r.provider === provider))
              .filter(Boolean);

            if (providerResponses.length === 0) return null;

            return (
              <Card key={provider}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Badge className={`${providerColors[provider]} text-white`}>
                      {providerNames[provider]}
                    </Badge>
                    Response Comparison
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {providerResponses.map((response, idx) => (
                      <div key={response?.id || idx} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="text-sm font-medium mb-1">Query {idx + 1}</p>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {queries[idx].queryText}
                            </p>
                          </div>
                          <div className="text-xs text-muted-foreground text-right">
                            <p>${response?.cost.toFixed(4)}</p>
                            <p>{response?.latencyMs}ms</p>
                            <p>{response ? response.responseText.split(/\s+/).filter((w) => w.length > 0).length : 0} words</p>
                          </div>
                        </div>
                        <div className="prose prose-sm max-w-none dark:prose-invert">
                          <p className="text-sm whitespace-pre-wrap line-clamp-5">
                            {response?.responseText}
                          </p>
                        </div>
                        {response && response.citations.length > 0 && (
                          <div className="mt-3 pt-3 border-t">
                            <p className="text-xs font-medium mb-2">
                              Citations ({response.citations.length})
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {response.citations.slice(0, 5).map((citation) => (
                                <Badge key={citation.id} variant="outline" className="text-xs">
                                  {citation.domain}
                                </Badge>
                              ))}
                              {response.citations.length > 5 && (
                                <Badge variant="outline" className="text-xs">
                                  +{response.citations.length - 5} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        <TabsContent value="citations" className="space-y-4">
          {/* Citation Overlap Analysis (P1-011) */}
          {comparisons.map((comparison, idx) => (
            <Card key={comparison.queryId}>
              <CardHeader>
                <CardTitle>Citation Analysis - Query {idx + 1}</CardTitle>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {comparison.queryText}
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Shared Citations */}
                  {comparison.metrics.sharedCitations.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <p className="text-sm font-medium">
                          Shared Citations ({comparison.metrics.sharedCitations.length})
                        </p>
                      </div>
                      <div className="space-y-2">
                        {comparison.metrics.sharedCitations.map((citation) => (
                          <div
                            key={citation.url}
                            className="p-2 bg-green-500/10 border border-green-500/20 rounded text-sm"
                          >
                            <a
                              href={citation.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-400 hover:underline flex items-center gap-1"
                            >
                              {citation.domain}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Unique Citations by Provider */}
                  {comparison.metrics.uniqueCitations.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-4 w-4 text-amber-500" />
                        <p className="text-sm font-medium">Provider-Specific Citations</p>
                      </div>
                      <div className="space-y-3">
                        {comparison.metrics.uniqueCitations.map((unique) => (
                          <div key={unique.provider} className="p-3 border rounded-lg">
                            <Badge className={`${providerColors[unique.provider]} text-white mb-2`}>
                              {providerNames[unique.provider]} ({unique.citations.length})
                            </Badge>
                            <div className="space-y-1 mt-2">
                              {unique.citations.slice(0, 3).map((citation) => (
                                <div
                                  key={citation.url}
                                  className="text-xs text-muted-foreground flex items-center gap-1"
                                >
                                  <LinkIcon className="h-3 w-3" />
                                  <a
                                    href={citation.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:underline"
                                  >
                                    {citation.domain}
                                  </a>
                                </div>
                              ))}
                              {unique.citations.length > 3 && (
                                <p className="text-xs text-muted-foreground">
                                  +{unique.citations.length - 3} more
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Citation Overlap Percentage */}
                  <div className="p-3 bg-muted/30 rounded">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Citation Overlap</p>
                      <Badge variant="default">{comparison.metrics.citationOverlap}%</Badge>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2 mt-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all"
                        style={{ width: `${comparison.metrics.citationOverlap}%` }}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>

      {/* Detailed Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Metric</th>
                  {queries.map((_, idx) => (
                    <th key={idx} className="text-right p-2">
                      Query {idx + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <td className="p-2 font-medium">Query Text</td>
                  {queries.map((query) => (
                    <td key={query.id} className="p-2 text-right text-muted-foreground">
                      <p className="line-clamp-2">{query.queryText}</p>
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2 font-medium">Total Cost</td>
                  {queries.map((query) => (
                    <td key={query.id} className="p-2 text-right font-mono">
                      ${query.totalCost.toFixed(4)}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2 font-medium">Total Citations</td>
                  {queries.map((query) => (
                    <td key={query.id} className="p-2 text-right">
                      {query.totalCitations}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2 font-medium">Response Count</td>
                  {queries.map((query) => (
                    <td key={query.id} className="p-2 text-right">
                      {query.responses.length}
                    </td>
                  ))}
                </tr>
                <tr className="border-b">
                  <td className="p-2 font-medium">Avg Latency</td>
                  {queries.map((query) => (
                    <td key={query.id} className="p-2 text-right">
                      {query.responses.length > 0
                        ? Math.round(
                            query.responses.reduce((sum, r) => sum + r.latencyMs, 0) /
                              query.responses.length
                          )
                        : 0}
                      ms
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-2 font-medium">Providers</td>
                  {queries.map((query) => (
                    <td key={query.id} className="p-2 text-right">
                      <div className="flex flex-wrap gap-1 justify-end">
                        {Array.from(
                          new Set(query.responses.map((r) => r.provider))
                        ).map((provider) => (
                          <Badge
                            key={provider}
                            className={`${providerColors[provider]} text-white text-xs`}
                          >
                            {providerNames[provider]}
                          </Badge>
                        ))}
                      </div>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

