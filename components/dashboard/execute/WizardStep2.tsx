/**
 * Wizard Step 2: Advanced Settings
 * Optional advanced configuration (collapsed by default)
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { QueryModeSelector } from './QueryModeSelector';
import { SearchPersonaSelector } from '@/components/execute/SearchPersonaSelector';
import { WebSearchConfigPanel, type WebSearchConfig } from '@/components/execute/WebSearchConfigPanel';
import type { QueryGenerationMode } from '@/types/query-generation-modes';
import type { SearchPersona } from '@/packages/llm-clients/src/llm-client-base';

interface WizardStep2Props {
  queryGenerationMode: QueryGenerationMode;
  setQueryGenerationMode: (mode: QueryGenerationMode) => void;
  selectedPersona: SearchPersona;
  setSelectedPersona: (persona: SearchPersona) => void;
  webSearchConfig: WebSearchConfig;
  setWebSearchConfig: (config: WebSearchConfig) => void;
  mode: 'single' | 'batch';
  batchQueries: string;
  onBack: () => void;
  isExecuting: boolean;
  disabled?: boolean;
}

export function WizardStep2({
  queryGenerationMode,
  setQueryGenerationMode,
  selectedPersona,
  setSelectedPersona,
  webSearchConfig,
  setWebSearchConfig,
  mode,
  batchQueries,
  onBack,
  isExecuting,
  disabled,
}: WizardStep2Props) {
  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={onBack}
        disabled={isExecuting || disabled}
        className="text-gray-300 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Basic Settings
      </Button>

      {/* Advanced Settings Sections */}
      <Card>
        <CardHeader>
          <CardTitle>Query Validation Mode</CardTitle>
          <CardDescription className="text-sm text-gray-300">
            Choose how queries are validated before execution. Default mode works for most use cases.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <QueryModeSelector
            selectedMode={queryGenerationMode}
            onChange={setQueryGenerationMode}
            showCostEstimate={true}
            disabled={isExecuting || disabled}
          />
        </CardContent>
      </Card>

      <SearchPersonaSelector
        value={selectedPersona}
        onChange={setSelectedPersona}
        disabled={isExecuting || disabled}
      />

      <WebSearchConfigPanel
        value={webSearchConfig}
        onChange={setWebSearchConfig}
        disabled={isExecuting || disabled}
        queryCount={mode === 'batch'
          ? batchQueries.split('\n').filter((q) => q.trim()).length
          : 1
        }
      />
    </div>
  );
}

