'use client';

/**
 * Query Execution Form Component
 * Handles single and batch query execution with real-time progress
 */

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { executeQuery, executeBatch } from '@/app/actions/queries';
import { getQueriesFromSet } from '@/app/actions/query-library';
import {
  Loader2,
  Play,
  FileText,
  CheckCircle2,
  XCircle,
  DollarSign,
  Clock,
  LinkIcon,
  Library,
  Server,
} from 'lucide-react';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { SearchPersona } from '@/packages/llm-clients/src/llm-client-base';
import Link from 'next/link';
import { ExecutionProgress, type ExecutionStep } from './ExecutionProgress';
import { RunningBatches } from './RunningBatches';
import { QueryExamples } from '@/components/execute/QueryExamples';
import { TemplateSelector } from '@/components/execute/TemplateSelector';
import { CostEstimate } from '@/components/execute/CostEstimate';
import { SearchPersonaSelector } from '@/components/execute/SearchPersonaSelector';
import { WebSearchConfigPanel, type WebSearchConfig } from '@/components/execute/WebSearchConfigPanel';
import { InlineCostCalculator } from './InlineCostCalculator';
import { StickyExecuteButton } from './StickyExecuteButton';
import { QueryWizard } from './QueryWizard';
import { inferSearchPersonaFromSet } from '@/lib/utils/persona-mapping';
import { estimateQueryCost } from '@/lib/services/cost-estimation-service';
import { QueryModeSelector, QueryQualityIndicator, PerspectiveResultsPanel } from './';
import type { QueryGenerationMode } from '@/types/query-generation-modes';
import type { MultiPerspectiveResult } from '@/types/testing-perspective';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface QueryExecutionFormProps {
  configuredProviders: LLMProvider[];
  querySetId?: string;
  initialQuery?: string;
  initialProviders?: string; // Comma-separated list: "claude,gpt4,gemini"
}

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

export function QueryExecutionForm({
  configuredProviders,
  querySetId,
  initialQuery,
  initialProviders,
}: QueryExecutionFormProps) {
  const [mode, setMode] = useState<'single' | 'batch'>(querySetId ? 'batch' : 'single');
  const [queryText, setQueryText] = useState(initialQuery || '');
  const [batchQueries, setBatchQueries] = useState('');
  const [querySetName, setQuerySetName] = useState<string | null>(null);
  const [isLoadingQuerySet, setIsLoadingQuerySet] = useState(false);

  // Parse initial providers from URL parameter
  const getInitialProviders = (): LLMProvider[] => {
    if (initialProviders) {
      const providerList = initialProviders.split(',').filter(p =>
        ['claude', 'gemini', 'gpt4', 'perplexity'].includes(p)
      ) as LLMProvider[];

      // Only use providers that are actually configured
      return providerList.filter(p => configuredProviders.includes(p));
    }
    return configuredProviders;
  };

  const [selectedProviders, setSelectedProviders] = useState<LLMProvider[]>(getInitialProviders());
  const [selectedPersona, setSelectedPersona] = useState<SearchPersona>('default');
  const [webSearchConfig, setWebSearchConfig] = useState<WebSearchConfig>({
    claudeEnabled: true,
    geminiEnabled: true,
    claudeMaxSearches: 5,
  });

  // Phase 4: Query Generation Mode
  const [queryGenerationMode, setQueryGenerationMode] = useState<QueryGenerationMode>('default');
  const [qualityThreshold, setQualityThreshold] = useState<number>(70);

  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    data?: {
      totalResponses?: number;
      completedQueries?: number;
      totalCitations: number;
      totalCost: number;
      executionTimeMs: number;
      batchId?: string;
      results?: Array<{
        provider: LLMProvider;
        responseText: string;
        citationCount: number;
        cost: number;
        latencyMs: number;
      }>;
      // Phase 4: Query Generation Mode metadata
      queryGenerationMode?: QueryGenerationMode;
      qualityAssessment?: {
        overallScore: number;
        complexity: number;
        conversationality: number;
        intent: number;
        answerability: number;
        issues: string[];
        recommendations: string[];
      };
      perspectiveInsights?: MultiPerspectiveResult;
    };
    error?: string;
  } | null>(null);

  // Progress tracking
  const [executionSteps, setExecutionSteps] = useState<ExecutionStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [executionStartTime, setExecutionStartTime] = useState<number | undefined>();
  const [totalQueries, setTotalQueries] = useState<number | undefined>();
  const [completedQueries, setCompletedQueries] = useState<number>(0);
  const [createdBatchId, setCreatedBatchId] = useState<string | null>(null);
  const [expectedOutputLength, setExpectedOutputLength] = useState<'short' | 'medium' | 'long'>('medium');

  // Load query set if provided
  useEffect(() => {
    if (querySetId) {
      setIsLoadingQuerySet(true);
      getQueriesFromSet(querySetId)
        .then((response) => {
          if (response.success && response.data) {
            const { querySet, queries } = response.data;
            const queryTexts = queries.map((q) => q.queryText).join('\n');
            setBatchQueries(queryTexts);
            setQuerySetName(querySet.name);
            setMode('batch');

            // Infer search persona from generation personas
            const generationPersonas = queries.map((q) => q.persona ?? null);
            const inferredPersona = inferSearchPersonaFromSet(generationPersonas);
            setSelectedPersona(inferredPersona);
          }
        })
        .finally(() => {
          setIsLoadingQuerySet(false);
        });
    }
  }, [querySetId]);

  // Load pending queries from sessionStorage (Execute Now flow)
  useEffect(() => {
    if (!querySetId) {
      const pendingQueries = sessionStorage.getItem('pendingQueries');
      if (pendingQueries) {
        try {
          const queries = JSON.parse(pendingQueries) as string[];
          setBatchQueries(queries.join('\n'));
          setMode('batch');
          setQuerySetName('Generated Queries (Unsaved)');
          // Clear from session storage
          sessionStorage.removeItem('pendingQueries');
        } catch (error) {
          console.error('Failed to load pending queries:', error);
        }
      }
    }
  }, [querySetId]);

  const handleProviderToggle = (provider: LLMProvider) => {
    setSelectedProviders((prev) =>
      prev.includes(provider) ? prev.filter((p) => p !== provider) : [...prev, provider]
    );
  };

  const handleExecute = async () => {
    if (selectedProviders.length === 0) {
      alert('Please select at least one provider');
      return;
    }

    if (mode === 'single' && !queryText.trim()) {
      alert('Please enter a query');
      return;
    }

    if (mode === 'batch' && !batchQueries.trim()) {
      alert('Please enter at least one query');
      return;
    }

    setIsExecuting(true);
    setResult(null);
    setExecutionStartTime(Date.now());

    // Initialize progress steps
    const steps: ExecutionStep[] = [];

    if (mode === 'batch') {
      const queries = batchQueries
        .split('\n')
        .map((q) => q.trim())
        .filter((q) => q.length > 0);

      setTotalQueries(queries.length);
      setCompletedQueries(0);

      steps.push({
        id: 'validate-batch',
        label: 'Validating batch configuration',
        status: 'in_progress',
        message: `Preparing ${queries.length} queries across ${selectedProviders.length} providers...`,
      });
    } else {
      steps.push({
        id: 'validate-query',
        label: 'Validating query',
        status: 'in_progress',
        message: `Preparing to query ${selectedProviders.length} providers...`,
      });
    }

    steps.push({
      id: 'execute-llm',
      label: `Executing across ${selectedProviders.length} provider${selectedProviders.length > 1 ? 's' : ''}`,
      status: 'pending',
      message: mode === 'batch'
        ? 'Running queries in parallel across all providers...'
        : 'Sending query to all selected providers...',
    });

    steps.push({
      id: 'extract-citations',
      label: 'Extracting citations',
      status: 'pending',
      message: 'Parsing URLs and citation metadata...',
    });

    steps.push({
      id: 'save-results',
      label: 'Saving results',
      status: 'pending',
      message: 'Storing responses and analytics data...',
    });

    setExecutionSteps(steps);
    setCurrentStepIndex(0);

    // Helper to update step status
    const updateStep = (index: number, updates: Partial<ExecutionStep>) => {
      setExecutionSteps((prev) =>
        prev.map((step, i) =>
          i === index ? { ...step, ...updates } : step
        )
      );
    };

    try {
      // Step 1: Validation (simulate)
      await new Promise(resolve => setTimeout(resolve, 500));
      updateStep(0, { status: 'completed', duration: 0.5 });
      updateStep(1, { status: 'in_progress' });
      setCurrentStepIndex(1);

      if (mode === 'single') {
        const response = await executeQuery({
          queryText,
          providers: selectedProviders,
          webSearchConfig: {
            claudeEnabled: webSearchConfig.claudeEnabled,
            geminiEnabled: webSearchConfig.geminiEnabled,
            claudeMaxSearches: webSearchConfig.claudeMaxSearches,
          },
          // Phase 4: Query Generation Mode
          queryGenerationMode,
          qualityThreshold,
          // organizationDomain will be needed for Premium mode - TODO: get from user context
        });

        // Step 2: LLM Execution complete
        updateStep(1, { status: 'completed' });
        updateStep(2, { status: 'in_progress' });
        setCurrentStepIndex(2);
        await new Promise(resolve => setTimeout(resolve, 300));

        // Step 3: Citation extraction complete
        updateStep(2, { status: 'completed', duration: 0.3 });
        updateStep(3, { status: 'in_progress' });
        setCurrentStepIndex(3);
        await new Promise(resolve => setTimeout(resolve, 200));

        // Step 4: Save complete
        updateStep(3, { status: 'completed', duration: 0.2 });

        setResult(response);
      } else {
        const queries = batchQueries
          .split('\n')
          .map((q) => q.trim())
          .filter((q) => q.length > 0);

        const response = await executeBatch({
          queries,
          providers: selectedProviders,
          batchName: `Batch Execution - ${new Date().toLocaleDateString()}`,
          persona: selectedPersona,
          webSearchConfig: {
            claudeEnabled: webSearchConfig.claudeEnabled,
            geminiEnabled: webSearchConfig.geminiEnabled,
            claudeMaxSearches: webSearchConfig.claudeMaxSearches,
          },
        });

        // Step 2: LLM Execution complete
        updateStep(1, { status: 'completed' });
        updateStep(2, { status: 'in_progress' });
        setCurrentStepIndex(2);
        await new Promise(resolve => setTimeout(resolve, 500));

        // Step 3: Citation extraction complete
        updateStep(2, { status: 'completed', duration: 0.5 });
        updateStep(3, { status: 'in_progress' });
        setCurrentStepIndex(3);
        await new Promise(resolve => setTimeout(resolve, 300));

        // Step 4: Save complete
        updateStep(3, { status: 'completed', duration: 0.3 });

        // Update completed queries
        if (response.data?.completedQueries) {
          setCompletedQueries(response.data.completedQueries);
        }

        // Capture batch ID if this is a batch execution
        if (response.data?.batchId) {
          setCreatedBatchId(response.data.batchId);
        }

        setResult(response);
      }

      // Mark all as completed
      setExecutionSteps((prev) =>
        prev.map((step) => ({ ...step, status: 'completed' as const }))
      );
    } catch (error) {
      console.error('Execution error:', error);

      // Mark current step as error
      updateStep(currentStepIndex, {
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      });

      setResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      setIsExecuting(false);
    }
  };

  // Calculate estimated cost and time for sticky button
  const estimatedCost = useMemo(() => {
    if (!queryText && !batchQueries.trim()) return 0;
    const query = mode === 'single' ? queryText : batchQueries.split('\n').filter(q => q.trim())[0] || '';
    if (!query || selectedProviders.length === 0) return 0;
    
    const estimate = estimateQueryCost(query, selectedProviders, { expectedOutputLength });
    let total = estimate.total;
    
    // Add web search costs
    if (webSearchConfig.claudeEnabled && selectedProviders.includes('claude')) {
      total += (webSearchConfig.claudeMaxSearches || 0) * 0.01;
    }
    if (webSearchConfig.geminiEnabled && selectedProviders.includes('gemini')) {
      total += 0.035;
    }
    
    // Multiply by query count for batch
    if (mode === 'batch') {
      const queryCount = batchQueries.split('\n').filter(q => q.trim()).length;
      return total * queryCount;
    }
    
    return total;
  }, [queryText, batchQueries, mode, selectedProviders, expectedOutputLength, webSearchConfig]);

  const estimatedTime = useMemo(() => {
    if (selectedProviders.length === 0) return '0s';
    const times = { claude: 5, gemini: 4, gpt4: 5, perplexity: 7 };
    const maxTime = Math.max(...selectedProviders.map(p => times[p]));
    if (mode === 'batch') {
      const queryCount = batchQueries.split('\n').filter(q => q.trim()).length;
      return `~${maxTime * queryCount}s`;
    }
    return `~${maxTime}s`;
  }, [selectedProviders, mode, batchQueries]);

  // Calculate execution progress percentage
  const executionProgress = useMemo(() => {
    if (!isExecuting || executionSteps.length === 0) return undefined;
    return Math.round((currentStepIndex / executionSteps.length) * 100);
  }, [isExecuting, executionSteps.length, currentStepIndex]);

  // Feature flag: Use wizard for progressive disclosure (can be toggled)
  const useWizard = true; // Set to false to use original layout

  // Refine handler for wizard step 3
  const handleRefine = () => {
    setResult(null);
    // Reset to step 1 would be handled by wizard state
  };

  if (useWizard) {
    return (
      <div className="space-y-6 pb-32 min-h-screen">
        {/* Running Batches Monitor */}
        <RunningBatches trackBatchId={createdBatchId || undefined} />

        {/* Query Set Loaded Banner */}
        {querySetName && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Library className="h-5 w-5 text-blue-600" />
                <div className="flex-1">
                  <p className="font-medium text-blue-900">Query Set Loaded: {querySetName}</p>
                  <p className="text-sm text-blue-700">
                    {batchQueries.split('\n').filter((q) => q.trim()).length} queries ready for
                    execution
                  </p>
                </div>
                <Link href="/dashboard/library">
                  <Button variant="outline" size="sm">
                    Back to Library
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loading Query Set */}
        {isLoadingQuerySet && (
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-gray-300">Loading query set...</p>
            </CardContent>
          </Card>
        )}

        {!isLoadingQuerySet && (
          <QueryWizard
            queryText={queryText}
            setQueryText={setQueryText}
            batchQueries={batchQueries}
            setBatchQueries={setBatchQueries}
            mode={mode}
            setMode={setMode}
            configuredProviders={configuredProviders}
            selectedProviders={selectedProviders}
            setSelectedProviders={setSelectedProviders}
            expectedOutputLength={expectedOutputLength}
            setExpectedOutputLength={setExpectedOutputLength}
            webSearchConfig={webSearchConfig}
            estimatedCost={estimatedCost}
            estimatedTime={estimatedTime}
            onExecute={handleExecute}
            isExecuting={isExecuting}
            queryGenerationMode={queryGenerationMode}
            setQueryGenerationMode={setQueryGenerationMode}
            selectedPersona={selectedPersona}
            setSelectedPersona={setSelectedPersona}
            setWebSearchConfig={setWebSearchConfig}
            result={result}
            onRefine={handleRefine}
            querySetId={querySetId}
            disabled={isExecuting}
          />
        )}

        {/* Sticky Execute Button - Still shown for wizard */}
        <StickyExecuteButton
          providers={selectedProviders}
          estimatedCost={estimatedCost}
          estimatedTime={estimatedTime}
          isExecuting={isExecuting}
          executionProgress={executionProgress}
          mode={mode}
          queryCount={mode === 'batch' ? batchQueries.split('\n').filter(q => q.trim()).length : undefined}
          onClick={handleExecute}
          disabled={mode === 'single' ? !queryText.trim() : !batchQueries.trim()}
          error={result && !result.success ? result.error : null}
        />

        {/* Execution Progress */}
        {isExecuting && executionSteps.length > 0 && (
          <ExecutionProgress
            steps={executionSteps}
            currentStep={currentStepIndex}
            estimatedTime={mode === 'batch' ? (totalQueries || 0) * 3 : 15}
            startTime={executionStartTime}
            totalQueries={totalQueries}
            completedQueries={completedQueries}
          />
        )}
      </div>
    );
  }

  // Original layout (fallback)
  return (
    <div className="space-y-6 pb-24">
      {/* Running Batches Monitor */}
      <RunningBatches trackBatchId={createdBatchId || undefined} />

      {/* Query Set Loaded Banner */}
      {querySetName && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Library className="h-5 w-5 text-blue-600" />
              <div className="flex-1">
                <p className="font-medium text-blue-900">Query Set Loaded: {querySetName}</p>
                <p className="text-sm text-blue-700">
                  {batchQueries.split('\n').filter((q) => q.trim()).length} queries ready for
                  execution
                </p>
              </div>
              <Link href="/dashboard/library">
                <Button variant="outline" size="sm">
                  Back to Library
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading Query Set */}
      {isLoadingQuerySet && (
        <Card>
          <CardContent className="py-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
            <p className="text-sm text-gray-300">Loading query set...</p>
          </CardContent>
        </Card>
      )}

      {/* Execution Mode - Auto-detected, shown as indicator */}
      {!isLoadingQuerySet && (
        <div className="flex items-center gap-2 text-sm text-gray-300">
          <span>Mode:</span>
          <Badge variant={mode === 'single' ? 'default' : 'secondary'}>
            {mode === 'single' ? 'Single Query' : 'Batch Queries'}
          </Badge>
          {querySetId && (
            <span className="text-xs text-gray-400">(Auto-detected from query set)</span>
          )}
          {!querySetId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMode(mode === 'single' ? 'batch' : 'single')}
              className="h-6 text-xs text-gray-400 hover:text-gray-300"
            >
              Switch to {mode === 'single' ? 'Batch' : 'Single'}
            </Button>
          )}
        </div>
      )}

      {/* Query Examples Link (Single Mode Only) */}
      {mode === 'single' && !isExecuting && (
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-gray-300 hover:text-white">
              <FileText className="h-4 w-4 mr-2" />
              View Query Examples →
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Query Examples</DialogTitle>
              <DialogDescription className="text-sm text-gray-300">
                Browse example queries organized by category to help you get started
              </DialogDescription>
            </DialogHeader>
            <QueryExamples
              onSelectExample={(query) => {
                setQueryText(query);
                // Close dialog and scroll to input
                setTimeout(() => {
                  const input = document.querySelector('[data-onboarding="query-input"]');
                  if (input) {
                    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }, 100);
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {/* Query Input */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{mode === 'single' ? 'Query Text' : 'Batch Queries'}</CardTitle>
              <CardDescription className="text-sm text-gray-300">
                {mode === 'single'
                  ? 'Enter a problem-focused query for AEO/GEO analysis'
                  : 'Enter one query per line'}
              </CardDescription>
            </div>
            {mode === 'single' && (
              <TemplateSelector
                onSelectTemplate={(query) => {
                  setQueryText(query);
                  // Scroll to input after a short delay
                  setTimeout(() => {
                    const input = document.querySelector('[data-onboarding="query-input"]');
                    if (input) {
                      input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }, 100);
                }}
              >
                <Button variant="outline" size="sm" disabled={isExecuting}>
                  <FileText className="h-4 w-4 mr-2" />
                  Templates
                </Button>
              </TemplateSelector>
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
              disabled={isExecuting}
              className="text-base h-14 min-h-[56px] text-[16px] focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 placeholder:text-gray-400"
            />
          ) : (
            <textarea
              placeholder="What are the best running shoes for beginners?&#10;How do I remove wine stains from carpet?&#10;What are the symptoms of vitamin D deficiency?"
              value={batchQueries}
              onChange={(e) => setBatchQueries(e.target.value)}
              disabled={isExecuting}
              className="w-full min-h-[200px] p-3 border rounded-md text-sm resize-y bg-background text-foreground placeholder:text-gray-400 text-[16px] focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            />
          )}
          {mode === 'batch' && (
            <p className="text-sm text-gray-300 mt-2">
              {batchQueries.split('\n').filter((q) => q.trim()).length} queries
            </p>
          )}
        </CardContent>
      </Card>

      {/* Provider Selection */}
      <Card>
        <CardHeader>
          <CardTitle>LLM Providers</CardTitle>
          <CardDescription className="text-sm text-gray-300">Select which providers to query (at least one required)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {configuredProviders.map((provider) => (
              <Badge
                key={provider}
                variant={selectedProviders.includes(provider) ? 'default' : 'outline'}
                className="cursor-pointer"
                onClick={() => handleProviderToggle(provider)}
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

          {/* Batch Cost Calculator */}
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

      {/* Phase 4: Query Generation Mode Selection */}
      <QueryModeSelector
        selectedMode={queryGenerationMode}
        onChange={setQueryGenerationMode}
        showCostEstimate={true}
        disabled={isExecuting}
      />

      {/* Search Persona Selection */}
      <SearchPersonaSelector
        value={selectedPersona}
        onChange={setSelectedPersona}
        disabled={isExecuting}
      />

      {/* Web Search Configuration */}
      <WebSearchConfigPanel
        value={webSearchConfig}
        onChange={setWebSearchConfig}
        disabled={isExecuting}
        queryCount={mode === 'batch'
          ? batchQueries.split('\n').filter((q) => q.trim()).length
          : 1
        }
      />

      {/* Expected Response Length (for cost estimation accuracy) */}
      {!isExecuting && (queryText || batchQueries.trim()) && selectedProviders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cost Estimation Settings</CardTitle>
            <CardDescription className="text-sm text-gray-300">
              Adjust expected response length for more accurate cost estimates
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="output-length">Expected Response Length</Label>
              <Select
                value={expectedOutputLength}
                onValueChange={(value) => setExpectedOutputLength(value as 'short' | 'medium' | 'long')}
              >
                <SelectTrigger id="output-length">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">Short (~50-200 tokens)</SelectItem>
                  <SelectItem value="medium">Medium (~200-500 tokens)</SelectItem>
                  <SelectItem value="long">Long (~500-1500 tokens)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-gray-300">
                Helps provide more accurate cost estimates
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sticky Execute Button */}
      <StickyExecuteButton
        providers={selectedProviders}
        estimatedCost={estimatedCost}
        estimatedTime={estimatedTime}
        isExecuting={isExecuting}
        executionProgress={executionProgress}
        mode={mode}
        queryCount={mode === 'batch' ? batchQueries.split('\n').filter(q => q.trim()).length : undefined}
        onClick={handleExecute}
        disabled={mode === 'single' ? !queryText.trim() : !batchQueries.trim()}
        error={result && !result.success ? result.error : null}
      />

      {/* Execution Progress */}
      {isExecuting && executionSteps.length > 0 && (
        <ExecutionProgress
          steps={executionSteps}
          currentStep={currentStepIndex}
          estimatedTime={mode === 'batch' ? (totalQueries || 0) * 3 : 15}
          startTime={executionStartTime}
          totalQueries={totalQueries}
          completedQueries={completedQueries}
        />
      )}

      {/* Results */}
      {result && (
        <Card className={result.success ? 'border-green-500' : 'border-destructive'}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {result.success ? (
                <>
                  {mode === 'batch' && result.data?.batchId ? (
                    <>
                      <Server className="h-5 w-5 text-blue-500" />
                      Batch Queued
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                      Execution Complete
                    </>
                  )}
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-destructive" />
                  Execution Failed
                </>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {result.success && result.data ? (
              <div className="space-y-4">
                {/* Batch Execution Notice */}
                {mode === 'batch' && result.data.batchId && (
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <Server className="h-5 w-5 text-blue-400 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium text-blue-400 mb-1">Batch Execution Started</p>
                        <p className="text-sm text-blue-300/80 mb-3">
                          Your batch has been queued and is processing in the background. 
                          Monitor progress in the "Active Batch Executions" card above or navigate to the batch dashboard.
                        </p>
                        <div className="flex gap-2">
                          <Link href={`/dashboard/batches?batchId=${result.data.batchId}`}>
                            <Button variant="outline" size="sm" className="text-xs">
                              View Batch Details
                            </Button>
                          </Link>
                          <Link href="/dashboard/batches">
                            <Button variant="ghost" size="sm" className="text-xs">
                              View All Batches
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Summary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-300">Responses</p>
                    <p className="text-2xl font-bold">
                      {result.data.totalResponses || result.data.completedQueries || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-300">Citations</p>
                    <p className="text-2xl font-bold">{result.data.totalCitations || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-300 flex items-center gap-1">
                      <DollarSign className="h-3 w-3" />
                      Total Cost
                    </p>
                    <p className="text-2xl font-bold">${(result.data.totalCost || 0).toFixed(4)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-300 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Time
                    </p>
                    <p className="text-2xl font-bold">
                      {((result.data.executionTimeMs || 0) / 1000).toFixed(1)}s
                    </p>
                  </div>
                </div>

                {/* Phase 4: Quality Assessment Display (Rich/Premium modes) */}
                {result.data.qualityAssessment && (
                  <div className="mt-6">
                    <QueryQualityIndicator
                      assessment={result.data.qualityAssessment}
                      threshold={qualityThreshold}
                      showDetails={true}
                    />
                  </div>
                )}

                {/* Phase 4: Perspective Insights Display (Premium mode) */}
                {result.data.perspectiveInsights && (
                  <div className="mt-6">
                    <PerspectiveResultsPanel
                      results={result.data.perspectiveInsights}
                      showDetails={true}
                    />
                  </div>
                )}

                {/* Single Query Results */}
                {mode === 'single' && result.data.results && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Provider Results:</p>
                    {result.data.results.map((providerResult) => (
                      <div
                        key={providerResult.provider}
                        className="border rounded-md p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <Badge>{PROVIDER_LABELS[providerResult.provider]}</Badge>
                            <div className="flex gap-3 text-sm text-gray-300">
                            <span>
                              <LinkIcon className="h-3 w-3 inline mr-1" />
                              {providerResult.citationCount} citations
                            </span>
                            <span>
                              <DollarSign className="h-3 w-3 inline mr-1" />
                              ${providerResult.cost.toFixed(4)}
                            </span>
                            <span>
                              <Clock className="h-3 w-3 inline mr-1" />
                              {providerResult.latencyMs}ms
                            </span>
                          </div>
                        </div>
                        <p className="text-sm text-gray-300 line-clamp-3">
                          {providerResult.responseText}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* View Results Link */}
                <div className="pt-4 border-t">
                  <Link href="/dashboard/analytics">
                    <Button variant="outline" className="w-full">
                      <FileText className="h-4 w-4 mr-2" />
                      View Results in Analytics Dashboard
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-sm text-destructive">{result.error || 'Unknown error'}</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
