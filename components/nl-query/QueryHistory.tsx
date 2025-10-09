/**
 * Query History Component
 *
 * Shows recent parsed queries for quick re-use.
 *
 * Part of Phase 22 Sprint 4: Natural Language Query Builder
 */

'use client';

import { useState, useEffect } from 'react';
import { History, Check, X, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  getQueryHistory,
  searchQueryHistory,
} from '@/app/actions/nl-query-parser';
import type { QueryHistory as QueryHistoryType } from '@/lib/services/nl-query-parser-service';
import { formatDistanceToNow } from 'date-fns';

export interface QueryHistoryProps {
  onSelectHistory?: (history: QueryHistoryType) => void;
}

export function QueryHistory({ onSelectHistory }: QueryHistoryProps) {
  const [history, setHistory] = useState<QueryHistoryType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (searchTerm.trim()) {
      const timer = setTimeout(() => {
        handleSearch();
      }, 500);
      return () => clearTimeout(timer);
    } else {
      loadHistory();
      return undefined;
    }
  }, [searchTerm]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const result = await getQueryHistory({ limit: 20 });
      if (result.success) {
        setHistory(result.data);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = async () => {
    setIsLoading(true);
    try {
      const result = await searchQueryHistory({
        searchTerm: searchTerm.trim(),
        limit: 20,
      });
      if (result.success) {
        setHistory(result.data);
      }
    } catch (error) {
      console.error('Failed to search history:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getConfidenceColor = (confidence: number | null) => {
    if (!confidence) return 'bg-gray-500';
    if (confidence >= 0.8) return 'bg-green-500';
    if (confidence >= 0.6) return 'bg-yellow-500';
    return 'bg-orange-500';
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <History className="h-5 w-5" />
            <CardTitle>Recent Queries</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="h-5 w-5" />
          <CardTitle>Recent Queries</CardTitle>
        </div>
        <CardDescription>
          Your recent natural language queries
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search history..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* History List */}
        <ScrollArea className="h-[400px]">
          <div className="space-y-2">
            {history.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No query history yet
              </div>
            ) : (
              history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelectHistory?.(item)}
                  className="w-full text-left p-3 rounded-lg border hover:border-purple-300 hover:bg-purple-50/50 dark:hover:border-purple-700 dark:hover:bg-purple-950/20 transition-colors"
                >
                  <div className="space-y-2">
                    {/* Query Text */}
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium line-clamp-2">
                        {item.natural_language_query}
                      </p>
                      {item.user_accepted !== null && (
                        <div className="flex-shrink-0">
                          {item.user_accepted ? (
                            <Check className="h-4 w-4 text-green-600" />
                          ) : (
                            <X className="h-4 w-4 text-red-600" />
                          )}
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {item.confidence_score !== null && (
                        <div className="flex items-center gap-1">
                          <div
                            className={`h-2 w-2 rounded-full ${getConfidenceColor(item.confidence_score)}`}
                          />
                          <span className="text-xs text-muted-foreground">
                            {Math.round(item.confidence_score * 100)}%
                          </span>
                        </div>
                      )}
                      {item.parsed_filters.filters && (
                        <Badge variant="secondary" className="text-xs">
                          {item.parsed_filters.filters.length} filters
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(item.created_at), {
                          addSuffix: true,
                        })}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
