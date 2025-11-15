/**
 * Wizard Step 1: Query Input
 * Default view with query input, provider selection, cost estimate, and Execute button
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Settings, FileText, List, FileText as FileTextIcon } from 'lucide-react';
import { InlineCostCalculator } from './InlineCostCalculator';
import { TemplateSelector } from '@/components/execute/TemplateSelector';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { QueryExamples } from '@/components/execute/QueryExamples';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { WebSearchConfig } from '@/components/execute/WebSearchConfigPanel';

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

interface WizardStep1Props {
  queryText: string;
  setQueryText: (text: string) => void;
  batchQueries: string;
  setBatchQueries: (queries: string) => void;
  mode: 'single' | 'batch';
  setMode: (mode: 'single' | 'batch') => void;
  configuredProviders: LLMProvider[];
  selectedProviders: LLMProvider[];
  setSelectedProviders: (providers: LLMProvider[]) => void;
  expectedOutputLength: 'short' | 'medium' | 'long';
  setExpectedOutputLength: (length: 'short' | 'medium' | 'long') => void;
  webSearchConfig: WebSearchConfig;
  estimatedCost: number;
  estimatedTime: string;
  onExecute: () => void;
  isExecuting: boolean;
  onShowAdvanced: () => void;
  querySetId?: string;
  disabled?: boolean;
}

export function WizardStep1({
  queryText,
  setQueryText,
  batchQueries,
  setBatchQueries,
  mode,
  setMode,
  configuredProviders,
  selectedProviders,
  setSelectedProviders,
  expectedOutputLength,
  webSearchConfig,
  estimatedCost,
  estimatedTime,
  onExecute,
  isExecuting,
  onShowAdvanced,
  querySetId,
  disabled,
}: WizardStep1Props) {
  const handleProviderToggle = (provider: LLMProvider) => {
    setSelectedProviders(
      selectedProviders.includes(provider)
        ? selectedProviders.filter(p => p !== provider)
        : [...selectedProviders, provider]
    );
  };

  return (
    <div className="space-y-6">
      {/* Execution Mode Toggle - Prominent */}
      {!querySetId && (
        <Card className="bg-white/5 border-white/10">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white mb-1">Execution Mode</h3>
                <p className="text-xs text-gray-300">
                  {mode === 'single' 
                    ? 'Execute a single query for quick testing'
                    : 'Execute multiple queries at once for comprehensive analysis'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant={mode === 'single' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMode('single')}
                  disabled={disabled || isExecuting}
                  className="flex items-center gap-2"
                >
                  <FileTextIcon className="h-4 w-4" />
                  Single Query
                </Button>
                <Button
                  variant={mode === 'batch' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMode('batch')}
                  disabled={disabled || isExecuting}
                  className="flex items-center gap-2"
                >
                  <List className="h-4 w-4" />
                  Batch Queries
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Query Input - Largest Visual Weight */}
      <Card className="border-brand-500/30">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">
                {mode === 'single' ? 'What do you want to ask?' : 'Enter Multiple Queries'}
              </CardTitle>
              <CardDescription className="text-sm text-gray-300 mt-2">
                {mode === 'single'
                  ? 'Enter a problem-focused query for AEO/GEO analysis'
                  : 'Enter one query per line. Each query will be executed across all selected providers.'}
              </CardDescription>
            </div>
            {mode === 'single' && (
              <div className="flex gap-2">
                <TemplateSelector
                  onSelectTemplate={setQueryText}
                >
                  <Button variant="outline" size="sm" disabled={isExecuting || disabled}>
                    <FileText className="h-4 w-4 mr-2" />
                    Templates
                  </Button>
                </TemplateSelector>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white" disabled={isExecuting || disabled}>
                      <FileText className="h-4 w-4 mr-2" />
                      Examples →
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Query Examples</DialogTitle>
                      <DialogDescription className="text-sm text-gray-300">
                        Browse example queries organized by category
                      </DialogDescription>
                    </DialogHeader>
                    <QueryExamples
                      onSelectExample={(query) => {
                        setQueryText(query);
                      }}
                    />
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {mode === 'single' ? (
            <Input
              data-onboarding="query-input"
              placeholder="e.g., How do I fix a leaking faucet?"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              disabled={isExecuting || disabled}
              className="text-base h-14 min-h-[56px] text-[16px] focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 placeholder:text-gray-400"
            />
          ) : (
            <textarea
              placeholder="What are the best running shoes for beginners?&#10;How do I remove wine stains from carpet?"
              value={batchQueries}
              onChange={(e) => setBatchQueries(e.target.value)}
              disabled={isExecuting || disabled}
              className="w-full min-h-[200px] p-3 border rounded-md text-sm resize-y bg-background text-foreground placeholder:text-gray-400 text-[16px] focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            />
          )}
        </CardContent>
      </Card>

      {/* Provider Selection with Inline Cost */}
      <Card>
        <CardHeader>
          <CardTitle>LLM Providers</CardTitle>
          <CardDescription className="text-sm text-gray-300">
            Select which providers to query (at least one required)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {configuredProviders.map((provider) => (
              <Badge
                key={provider}
                variant={selectedProviders.includes(provider) ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => !disabled && handleProviderToggle(provider)}
              >
                {PROVIDER_LABELS[provider]}
                {selectedProviders.includes(provider) && ' ✓'}
              </Badge>
            ))}
          </div>

          {/* Inline Cost Calculator */}
          {mode === 'single' && queryText && selectedProviders.length > 0 && (
            <InlineCostCalculator
              queryText={queryText}
              providers={selectedProviders}
              webSearchConfig={webSearchConfig}
              expectedOutputLength={expectedOutputLength}
              queryCount={1}
            />
          )}

          {mode === 'batch' && batchQueries.trim() && selectedProviders.length > 0 && (
            <InlineCostCalculator
              queryText={batchQueries.split('\n').filter(q => q.trim())[0] || ''}
              providers={selectedProviders}
              webSearchConfig={webSearchConfig}
              expectedOutputLength={expectedOutputLength}
              queryCount={batchQueries.split('\n').filter(q => q.trim()).length}
            />
          )}
        </CardContent>
      </Card>

      {/* Advanced Settings Button */}
      <div className="flex items-center justify-center">
        <Button
          variant="ghost"
          onClick={onShowAdvanced}
          disabled={isExecuting || disabled}
          className="text-gray-300 hover:text-white"
        >
          <Settings className="h-4 w-4 mr-2" />
          Advanced Settings (persona, mode, web search)
        </Button>
      </div>
    </div>
  );
}

