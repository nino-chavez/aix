'use client';

/**
 * Shared Query View Component
 * Read-only view of query results for public sharing
 * P0-006: Share Query Results via Link
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, DollarSign, Clock, Calendar } from 'lucide-react';
import { formatDistanceToNow, format } from 'date-fns';
import type { SharedQueryData } from '@/app/actions/sharing';

interface SharedQueryViewProps {
  data: SharedQueryData;
}

const providerColors: Record<string, string> = {
  claude: 'bg-blue-500',
  gemini: 'bg-green-500',
  gpt4: 'bg-purple-500',
  perplexity: 'bg-orange-500',
};

const providerNames: Record<string, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

export function SharedQueryView({ data }: SharedQueryViewProps) {
  const { query, responses, link } = data;

  const totalCost = responses.reduce((sum, r) => sum + r.cost, 0);
  const totalCitations = responses.reduce((sum, r) => sum + r.citations.length, 0);

  return (
    <div className="min-h-screen bg-muted/30 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-card rounded-lg shadow-sm p-6">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                <Calendar className="h-4 w-4" />
                <span>
                  Shared {formatDistanceToNow(new Date(link.created_at), { addSuffix: true })}
                </span>
                {link.is_password_protected && (
                  <Badge variant="secondary" className="ml-2">
                    Password Protected
                  </Badge>
                )}
              </div>
              <h1 className="text-3xl font-bold">{query.query_text}</h1>
              <p className="text-sm text-muted-foreground mt-2">
                Executed {formatDistanceToNow(new Date(query.created_at), { addSuffix: true })} •{' '}
                {responses.length} {responses.length === 1 ? 'response' : 'responses'}
              </p>
            </div>

            {/* Summary Stats */}
            <div className="flex flex-wrap gap-4 pt-4 border-t">
              <div className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">{totalCitations} Citations</span>
              </div>
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">${totalCost.toFixed(4)} Total Cost</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  Viewed {link.access_count} {link.access_count === 1 ? 'time' : 'times'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Responses */}
        <div className="space-y-4">
          {responses.map((response) => (
            <Card key={response.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        providerColors[response.provider] || 'bg-gray-500'
                      }`}
                    />
                    <div>
                      <CardTitle className="text-lg">
                        {providerNames[response.provider] || response.provider}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {response.model}
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      ${response.cost.toFixed(4)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {response.latency_ms}ms
                    </span>
                    <span>
                      {response.tokens_input + response.tokens_output} tokens
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Response Text */}
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">
                    {response.response_text}
                  </p>
                </div>

                {/* Citations */}
                {response.citations.length > 0 && (
                  <div className="pt-4 border-t space-y-3">
                    <h4 className="text-sm font-semibold">
                      Citations ({response.citations.length})
                    </h4>
                    <div className="space-y-2">
                      {response.citations
                        .sort((a, b) => a.position - b.position)
                        .map((citation) => (
                          <div
                            key={citation.id}
                            className="flex items-start gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                          >
                            <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-medium">
                              {citation.position}
                            </div>

                            <div className="flex-1 min-w-0 space-y-1">
                              <a
                                href={citation.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm font-medium text-primary hover:underline flex items-center gap-1 break-all"
                              >
                                <span className="truncate">
                                  {citation.title || citation.domain}
                                </span>
                                <ExternalLink className="h-3 w-3 flex-shrink-0" />
                              </a>

                              <p className="text-xs text-muted-foreground">{citation.domain}</p>

                              {citation.snippet && (
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {citation.snippet}
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground py-6">
          <p>
            This is a shared view of query results. The original query was executed on{' '}
            {format(new Date(query.created_at), 'MMMM d, yyyy')}.
          </p>
          <p className="mt-2">Powered by AIQ - Answer Intelligence Platform</p>
        </div>
      </div>
    </div>
  );
}
