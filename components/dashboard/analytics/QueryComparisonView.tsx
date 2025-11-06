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
import { useState } from 'react';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { exportQueryDetails } from '@/app/actions/analytics';
import { useToast } from '@/hooks/use-toast';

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

  // Get all unique providers across all queries
  const allProviders = new Set<LLMProvider>();
  queries.forEach((q) => {
    q.responses.forEach((r) => allProviders.add(r.provider));
  });

  return (
    <div className="space-y-6">
      {/* Comparison Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Comparison Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
        </CardContent>
      </Card>

      {/* Side-by-Side Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {queries.map((query, idx) => (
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
                  {Array.from(allProviders).map((provider) => {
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

              {/* Response Summary */}
              <div>
                <p className="text-sm font-medium mb-2">Responses</p>
                <div className="space-y-2">
                  {query.responses.map((response) => (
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
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* View Full Details */}
              <Link href={`/dashboard/analytics/queries/${query.id}`}>
                <Button variant="outline" size="sm" className="w-full">
                  View Full Details
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>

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

