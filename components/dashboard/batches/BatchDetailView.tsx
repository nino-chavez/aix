'use client';

/**
 * Batch Detail View Component
 * Shows detailed information about a single batch execution including all queries
 */

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getBatchQueries } from '@/app/actions/queries';
import {
  Loader2,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ExternalLink,
  DollarSign,
  Clock,
  FileText,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

interface BatchQuery {
  id: string;
  queryText: string;
  createdAt: string;
  responses: Array<{
    id: string;
    provider: string;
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
    }>;
  }>;
  totalCost: number;
  hasError: boolean;
}

interface BatchDetailViewProps {
  batchId: string;
  batchName?: string;
  onBack: () => void;
}

export function BatchDetailView({ batchId, batchName, onBack }: BatchDetailViewProps) {
  const [queries, setQueries] = useState<BatchQuery[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQueries = async () => {
      setIsLoading(true);
      setError(null);
      const response = await getBatchQueries(batchId);
      if (response.success && response.data) {
        setQueries(response.data as BatchQuery[]);
      } else {
        setError(response.error || 'Failed to load batch queries');
      }
      setIsLoading(false);
    };

    fetchQueries();
  }, [batchId]);

  const totalQueries = queries.length;
  const successfulQueries = queries.filter((q) => !q.hasError).length;
  const failedQueries = queries.filter((q) => q.hasError).length;
  const totalCost = queries.reduce((sum, q) => sum + q.totalCost, 0);
  const totalCitations = queries.reduce(
    (sum, q) => sum + q.responses.reduce((s, r) => s + r.citations.length, 0),
    0
  );

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading batch details...</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex flex-col items-center justify-center text-center">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <p className="text-lg font-semibold mb-2">Error loading batch details</p>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={onBack} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to batches
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button onClick={onBack} variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h2 className="text-2xl font-bold">
              {batchName || `Batch ${batchId.slice(0, 8)}`}
            </h2>
            <p className="text-sm text-muted-foreground">
              Detailed view of all queries in this batch
            </p>
          </div>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Queries</p>
                <p className="text-2xl font-bold">{totalQueries}</p>
              </div>
              <FileText className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Successful</p>
                <p className="text-2xl font-bold text-green-600">{successfulQueries}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Failed</p>
                <p className="text-2xl font-bold text-destructive">{failedQueries}</p>
              </div>
              <XCircle className="h-8 w-8 text-destructive" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Cost</p>
                <p className="text-2xl font-bold">${totalCost.toFixed(4)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Queries List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Queries ({totalQueries})</h3>
        {queries.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              No queries found in this batch
            </CardContent>
          </Card>
        ) : (
          queries.map((query, index) => (
            <Card key={query.id} className={query.hasError ? 'border-destructive/50' : ''}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline">Query #{index + 1}</Badge>
                      {query.hasError ? (
                        <Badge variant="destructive">Failed</Badge>
                      ) : (
                        <Badge variant="default" className="bg-green-600">
                          Success
                        </Badge>
                      )}
                      {query.totalCost > 0 && (
                        <Badge variant="outline" className="text-xs">
                          ${query.totalCost.toFixed(4)}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="text-base font-medium mb-1">
                      {query.queryText}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {formatDistanceToNow(new Date(query.createdAt), { addSuffix: true })}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {query.responses.length === 0 ? (
                  <div className="text-sm text-muted-foreground py-4">
                    No responses recorded for this query
                  </div>
                ) : (
                  <div className="space-y-4">
                    {query.responses.map((response) => (
                      <div
                        key={response.id}
                        className="border rounded-lg p-4 bg-muted/30 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{response.provider}</Badge>
                            <span className="text-xs text-muted-foreground">
                              {response.model}
                            </span>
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
                        <div className="text-sm text-muted-foreground line-clamp-3">
                          {response.responseText}
                        </div>
                        {response.citations.length > 0 && (
                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-muted-foreground">
                              Citations ({response.citations.length})
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {response.citations.slice(0, 5).map((citation) => (
                                <Link
                                  key={citation.id}
                                  href={citation.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1 underline"
                                >
                                  {citation.domain}
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              ))}
                              {response.citations.length > 5 && (
                                <span className="text-xs text-muted-foreground">
                                  +{response.citations.length - 5} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                        <div className="mt-3 pt-3 border-t">
                          <Link href={`/dashboard/analytics/queries/${query.id}`}>
                            <Button variant="outline" size="sm" className="w-full">
                              View Full Query Details
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

