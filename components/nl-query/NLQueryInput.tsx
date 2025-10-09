/**
 * Natural Language Query Input Component
 *
 * Main input component for natural language queries with real-time parsing.
 *
 * Part of Phase 22 Sprint 4: Natural Language Query Builder
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import { Search, Sparkles, Loader2, AlertCircle, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  parseNaturalLanguageQuery,
  updateQueryFeedback,
} from '@/app/actions/nl-query-parser';
import type { ParseResult, ParsedQuery } from '@/lib/services/nl-query-parser-service';

export interface NLQueryInputProps {
  onQueryParsed?: (result: ParseResult) => void;
  onApplyFilters?: (filters: ParsedQuery) => void;
  placeholder?: string;
  autoFocus?: boolean;
  context?: {
    availableBrands?: string[];
    availableNarratives?: string[];
  };
}

export function NLQueryInput({
  onQueryParsed,
  onApplyFilters,
  placeholder = 'Ask anything... e.g., "Show Nike mentions with positive sentiment"',
  autoFocus = false,
  context,
}: NLQueryInputProps) {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);

  // Debounced parsing
  useEffect(() => {
    if (!query.trim() || query.length < 5) {
      setParseResult(null);
      setError(null);
      return;
    }

    const timer = setTimeout(() => {
      handleParse();
    }, 800);

    return () => clearTimeout(timer);
  }, [query]);

  const handleParse = useCallback(async () => {
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const result = await parseNaturalLanguageQuery({
        query: query.trim(),
        context,
      });

      if (result.success) {
        setParseResult(result.data);
        setHistoryId(result.data.parsed.filters?.[0]?.field || null); // Placeholder
        onQueryParsed?.(result.data);
      } else {
        setError(result.error.message);
        setParseResult(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse query');
      setParseResult(null);
    } finally {
      setIsLoading(false);
    }
  }, [query, context, onQueryParsed]);

  const handleApply = useCallback(async () => {
    if (!parseResult) return;

    // Record user acceptance
    if (historyId) {
      await updateQueryFeedback({
        historyId,
        accepted: true,
        modified: false,
      });
    }

    onApplyFilters?.(parseResult.parsed);
    setQuery('');
    setParseResult(null);
  }, [parseResult, historyId, onApplyFilters]);

  const handleReject = useCallback(async () => {
    if (historyId) {
      await updateQueryFeedback({
        historyId,
        accepted: false,
      });
    }

    setParseResult(null);
  }, [historyId]);

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'bg-green-500';
    if (confidence >= 0.6) return 'bg-yellow-500';
    return 'bg-orange-500';
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 0.8) return 'High confidence';
    if (confidence >= 0.6) return 'Medium confidence';
    return 'Low confidence';
  };

  return (
    <div className="space-y-3">
      {/* Input Field */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="text"
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && parseResult) {
              handleApply();
            }
          }}
          autoFocus={autoFocus}
          className="pl-10 pr-10"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />
        )}
        {!isLoading && query && (
          <Sparkles className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-500" />
        )}
      </div>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Parse Result Preview */}
      {parseResult && !error && (
        <Card className="p-4 space-y-3 border-purple-200 bg-purple-50/50 dark:border-purple-800 dark:bg-purple-950/20">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-purple-600" />
                <span className="text-sm font-medium">AI Parsed Query</span>
                <Badge
                  variant="secondary"
                  className={`${getConfidenceColor(parseResult.confidence)} text-white`}
                >
                  {getConfidenceLabel(parseResult.confidence)}
                </Badge>
              </div>
              {parseResult.explanation && (
                <p className="text-xs text-muted-foreground">
                  {parseResult.explanation}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleReject}
                className="h-8"
              >
                Reject
              </Button>
              <Button
                size="sm"
                onClick={handleApply}
                className="h-8 bg-purple-600 hover:bg-purple-700"
              >
                <Check className="mr-1 h-3 w-3" />
                Apply
              </Button>
            </div>
          </div>

          {/* Parsed Filters */}
          {parseResult.parsed.filters && parseResult.parsed.filters.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Filters ({parseResult.parsed.filters.length}):
              </p>
              <div className="flex flex-wrap gap-2">
                {parseResult.parsed.filters.map((filter, idx) => (
                  <Badge key={idx} variant="secondary" className="font-mono text-xs">
                    {filter.field} {filter.operator}{' '}
                    {Array.isArray(filter.value)
                      ? filter.value.join(', ')
                      : filter.value}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Sort & Time Range */}
          <div className="flex gap-4 text-xs text-muted-foreground">
            {parseResult.parsed.sort && (
              <span>
                Sort: {parseResult.parsed.sort[0].field}{' '}
                {parseResult.parsed.sort[0].direction}
              </span>
            )}
            {parseResult.parsed.time_range && (
              <span>Time: {parseResult.parsed.time_range}</span>
            )}
            {parseResult.parsed.limit && (
              <span>Limit: {parseResult.parsed.limit}</span>
            )}
          </div>

          {/* Suggestions */}
          {parseResult.suggestions && parseResult.suggestions.length > 0 && (
            <div className="space-y-1 pt-2 border-t">
              <p className="text-xs font-medium text-muted-foreground">
                Try these alternatives:
              </p>
              <div className="space-y-1">
                {parseResult.suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => setQuery(suggestion)}
                    className="block w-full text-left text-xs text-purple-600 hover:text-purple-700 hover:underline"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
