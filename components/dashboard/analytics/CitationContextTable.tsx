/**
 * CitationContextTable component
 * Displays citation contexts with pagination
 */

'use client';

import Link from 'next/link';
import { ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { CitationContext } from '@/app/actions/analytics';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { CitationSourceBadge } from '@/components/citations/CitationSourceBadge';

interface CitationContextTableProps {
  data: CitationContext[];
  total: number;
  currentPage: number;
  domain: string;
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

export function CitationContextTable({
  data,
  total,
  currentPage,
  domain,
}: CitationContextTableProps) {
  const totalPages = Math.ceil(total / 20);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground">
        No citation contexts found for this domain
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Citation Cards */}
      <div className="space-y-3">
        {data.map((citation) => (
          <Card key={citation.id} className="p-4 hover:bg-muted/50 transition-colors">
            <div className="space-y-3">
              {/* Header Row */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium line-clamp-2">
                    {citation.queryText}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                  <Badge
                    variant="secondary"
                    className={`${providerColors[citation.provider]} text-white text-xs`}
                  >
                    {providerNames[citation.provider]}
                  </Badge>
                  <Badge variant="outline" className="text-xs">
                    #{citation.position}
                  </Badge>
                  {citation.sourceType && (
                    <CitationSourceBadge sourceType={citation.sourceType} showIcon={true} />
                  )}
                </div>
              </div>

              {/* Citation Snippet */}
              {citation.snippet && (
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {citation.snippet}
                </p>
              )}

              {/* Footer Row */}
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {new Date(citation.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                {citation.url && (
                  <a
                    href={citation.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 hover:text-foreground"
                  >
                    View source
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t pt-4">
          <div className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * 20 + 1} to{' '}
            {Math.min(currentPage * 20, total)} of {total} citations
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/analytics/domain/${encodeURIComponent(domain)}?page=${
                currentPage - 1
              }`}
              className={currentPage === 1 ? 'pointer-events-none' : ''}
            >
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
            </Link>
            <span className="text-sm text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Link
              href={`/dashboard/analytics/domain/${encodeURIComponent(domain)}?page=${
                currentPage + 1
              }`}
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
