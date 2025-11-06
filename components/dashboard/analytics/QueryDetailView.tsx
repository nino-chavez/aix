'use client';

/**
 * Query Detail View Component
 * Shows full details of a single query including all LLM responses and citations
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  ArrowLeft,
  ExternalLink,
  DollarSign,
  Clock,
  FileText,
  CheckCircle2,
  Link as LinkIcon,
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { LLMProvider } from '@/lib/api/llm-client-base';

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
                              {citation.title && (
                                <p className="text-sm font-medium mb-1 line-clamp-1">
                                  {citation.title}
                                </p>
                              )}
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

