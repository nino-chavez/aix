/**
 * Wizard Step 1: Query Input
 * Default view with query input, provider selection, cost estimate, and Execute button
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Settings, FileText } from 'lucide-react';
import { InlineCostCalculator } from './InlineCostCalculator';
import { ProviderSelector } from './ProviderSelector';
import { TemplateSelector } from '@/components/execute/TemplateSelector';
import { QueryExamplesSidePanel } from '@/components/execute/QueryExamplesSidePanel';
import { ExecutionModeSelector } from './ExecutionModeSelector';
import { ExecutionFlowPreview } from './ExecutionFlowPreview';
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
  const [examplesPanelOpen, setExamplesPanelOpen] = useState(false);

  const handleProviderToggle = (provider: LLMProvider) => {
    setSelectedProviders(
      selectedProviders.includes(provider)
        ? selectedProviders.filter(p => p !== provider)
        : [...selectedProviders, provider]
    );
  };

  return (
    <div className="space-y-6">
      {/* Execution Mode Selector - Segmented Control */}
      {!querySetId && (
        <Card className="bg-white/5 border-white/10">
          <CardContent className="pt-6">
            <ExecutionModeSelector
              mode={mode}
              onChange={setMode}
              disabled={disabled || isExecuting}
            />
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
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-300 hover:text-white"
                  disabled={isExecuting || disabled}
                  onClick={() => setExamplesPanelOpen(true)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Examples →
                </Button>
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

      {/* Unified Provider Selector */}
      <ProviderSelector
        configuredProviders={configuredProviders}
        selectedProviders={selectedProviders}
        onToggleProvider={handleProviderToggle}
        disabled={disabled || isExecuting}
      />

      {/* Execution Flow Preview */}
      {(queryText || (mode === 'batch' && batchQueries.trim())) &&
        selectedProviders.length > 0 && (
          <ExecutionFlowPreview
            mode={mode}
            selectedProviders={selectedProviders}
            configuredProviders={configuredProviders}
            estimatedCost={estimatedCost}
            estimatedTime={estimatedTime}
            queryText={mode === 'single' ? queryText : undefined}
            queryCount={
              mode === 'batch' ? batchQueries.split('\n').filter((q) => q.trim()).length : undefined
            }
            disabled={disabled || isExecuting}
          />
        )}

      {/* Inline Cost Calculator - shown below provider selector */}
      <div className="space-y-4">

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
      </div>

      {/* Advanced Settings Button */}
      <div className="flex items-center justify-center pt-2">
        <Button
          variant="ghost"
          onClick={onShowAdvanced}
          disabled={isExecuting || disabled}
          className="text-gray-400 hover:text-white text-sm"
        >
          <Settings className="h-4 w-4 mr-2" />
          Advanced Options
        </Button>
        <span className="text-xs text-gray-500 ml-2">
          (Query validation mode, search persona, web search)
        </span>
      </div>

      {/* Query Examples Side Panel */}
      <QueryExamplesSidePanel
        open={examplesPanelOpen}
        onOpenChange={setExamplesPanelOpen}
        onSelectExample={(query) => {
          setQueryText(query);
        }}
      />
    </div>
  );
}

