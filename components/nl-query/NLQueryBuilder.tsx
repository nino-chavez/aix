/**
 * Natural Language Query Builder
 *
 * Complete interface for building queries with natural language.
 * Combines input, templates, and history.
 *
 * Part of Phase 22 Sprint 4: Natural Language Query Builder
 */

'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { NLQueryInput } from './NLQueryInput';
import { QueryTemplates } from './QueryTemplates';
import { QueryHistory } from './QueryHistory';
import type {
  ParseResult,
  ParsedQuery,
  QueryTemplate,
  QueryHistory as QueryHistoryType,
} from '@/lib/services/nl-query-parser-service';

export interface NLQueryBuilderProps {
  onApplyFilters?: (filters: ParsedQuery) => void;
  context?: {
    availableBrands?: string[];
    availableNarratives?: string[];
  };
}

export function NLQueryBuilder({
  onApplyFilters,
  context,
}: NLQueryBuilderProps) {
  const [activeTab, setActiveTab] = useState('input');

  const handleQueryParsed = (result: ParseResult) => {
    // Optionally show preview or auto-switch tabs
    console.log('Query parsed:', result);
  };

  const handleApplyFilters = (filters: ParsedQuery) => {
    onApplyFilters?.(filters);
    // Reset to input tab after applying
    setActiveTab('input');
  };

  const handleSelectTemplate = (template: QueryTemplate) => {
    // Apply template filters directly
    onApplyFilters?.(template.filter_config);
    setActiveTab('input');
  };

  const handleSelectHistory = (history: QueryHistoryType) => {
    // Apply historical filters
    onApplyFilters?.(history.parsed_filters);
    setActiveTab('input');
  };

  return (
    <Card className="border-purple-200 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-background">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-purple-600" />
          <div>
            <CardTitle>Natural Language Query Builder</CardTitle>
            <CardDescription>
              Ask questions in plain English and let AI build your query
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="input">Ask Question</TabsTrigger>
            <TabsTrigger value="templates">Templates</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          {/* Ask Question Tab */}
          <TabsContent value="input" className="space-y-4 mt-4">
            <NLQueryInput
              onQueryParsed={handleQueryParsed}
              onApplyFilters={handleApplyFilters}
              context={context}
              autoFocus
            />

            <div className="text-xs text-muted-foreground space-y-1 pt-2 border-t">
              <p className="font-medium">Example queries:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>&quot;Show me all Nike mentions with positive sentiment&quot;</li>
                <li>&quot;What queries have high visibility scores?&quot;</li>
                <li>&quot;Compare Apple vs Samsung mentions&quot;</li>
                <li>&quot;Show recent activity from the last 7 days&quot;</li>
                <li>&quot;Find negative sentiment for Tesla&quot;</li>
              </ul>
            </div>
          </TabsContent>

          {/* Templates Tab */}
          <TabsContent value="templates" className="mt-4">
            <QueryTemplates onSelectTemplate={handleSelectTemplate} />
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history" className="mt-4">
            <QueryHistory onSelectHistory={handleSelectHistory} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
