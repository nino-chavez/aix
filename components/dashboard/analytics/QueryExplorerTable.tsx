/**
 * QueryExplorerTable component
 * Table displaying queries with stats and pagination
 */

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ChevronRight, ChevronLeft } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { QueryWithStats } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';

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
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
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

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No queries found. Try adjusting your search criteria.
      </div>
    );
  }

  return (
    <div className="space-y-4">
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
                    <div className="mt-1">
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
