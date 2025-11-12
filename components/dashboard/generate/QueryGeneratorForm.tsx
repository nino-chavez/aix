'use client';

/**
 * Query Generator Form
 * Interface for AI-powered query generation
 */

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { generateQueries, type GeneratedQuery } from '@/app/actions/query-generation';
import { saveQuerySet } from '@/app/actions/query-library';
import {
  Loader2,
  Sparkles,
  Save,
  Download,
  Play,
  Link2,
  AlertTriangle,
  ChevronDown,
  BarChart3,
} from 'lucide-react';
import { estimateCrawlCost, type CrawlConfig } from '@/lib/utils/url-crawler';
import { GenerationProgress, type GenerationStep } from './GenerationProgress';

// Industries likely to use AI citation analysis tools
const INDUSTRIES = [
  'b2b-saas',
  'enterprise-tech',
  'professional-services',
  'consulting',
  'marketing-agencies',
  'digital-transformation',
  'cybersecurity',
  'cloud-services',
  'data-analytics',
  'ai-ml',
];

const PERSONAS = ['consumer', 'professional', 'beginner', 'expert', 'decision-maker'];

const JOURNEY_STAGES: Array<'awareness' | 'consideration' | 'decision'> = [
  'awareness',
  'consideration',
  'decision',
];

export function QueryGeneratorForm() {
  const router = useRouter();
  const [url, setUrl] = useState('');
  const [industry, setIndustry] = useState(''); // No default - let user choose or use URL
  const [customIndustry, setCustomIndustry] = useState('');
  const [focus, setFocus] = useState('');
  const [selectedPersonas, setSelectedPersonas] = useState<string[]>([]); // No defaults
  const [selectedStages, setSelectedStages] = useState<typeof JOURNEY_STAGES>([]); // No defaults
  const [count, setCount] = useState(20);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [generatedQueries, setGeneratedQueries] = useState<GeneratedQuery[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Progress tracking
  const [generationSteps, setGenerationSteps] = useState<GenerationStep[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [generationStartTime, setGenerationStartTime] = useState<number | undefined>();

  // Crawl configuration
  const [crawlEnabled, setCrawlEnabled] = useState(false);
  const [crawlDepth, setCrawlDepth] = useState<0 | 1 | 2>(0);
  const [crawlMaxPages, setCrawlMaxPages] = useState(10);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Cost estimation
  const costEstimate = useMemo(() => {
    const config: CrawlConfig = {
      enabled: crawlEnabled,
      depth: crawlDepth,
      maxPages: crawlMaxPages,
      sameOriginOnly: true,
    };
    return estimateCrawlCost(config, count);
  }, [crawlEnabled, crawlDepth, crawlMaxPages, count]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setSaveSuccess(false);
    setGenerationStartTime(Date.now());

    // Initialize progress steps
    const steps: GenerationStep[] = [];

    if (url) {
      steps.push({
        id: 'fetch-url',
        label: 'Fetching page content',
        status: 'in_progress',
        message: 'Loading your website...',
      });

      if (crawlEnabled && crawlDepth > 0) {
        steps.push({
          id: 'crawl-pages',
          label: `Crawling related pages (depth: ${crawlDepth})`,
          status: 'pending',
          message: `Analyzing up to ${crawlMaxPages} pages...`,
        });
      }

      steps.push({
        id: 'extract-context',
        label: 'Extracting topics and services',
        status: 'pending',
        message: 'Analyzing page content...',
      });
    }

    steps.push({
      id: 'generate-queries',
      label: `Generating ${count} queries`,
      status: 'pending',
      message: 'AI is creating realistic consumer queries...',
    });

    steps.push({
      id: 'categorize',
      label: 'Categorizing and tagging',
      status: 'pending',
      message: 'Organizing by persona and journey stage...',
    });

    setGenerationSteps(steps);
    setCurrentStepIndex(0);

    // Simulate step progression (since backend is a single call)
    // In a real implementation, you'd break the server action into streaming steps
    const updateStep = (index: number, updates: Partial<GenerationStep>) => {
      setGenerationSteps((prev) =>
        prev.map((step, i) =>
          i === index ? { ...step, ...updates } : step
        )
      );
    };

    try {
      // Step 1: Start generation
      const stepDelay = url ? 2000 : 1000;

      // Progress through steps
      for (let i = 0; i < steps.length - 1; i++) {
        setTimeout(() => {
          updateStep(i, { status: 'completed', duration: stepDelay / 1000 });
          updateStep(i + 1, { status: 'in_progress' });
          setCurrentStepIndex(i + 1);
        }, (i + 1) * stepDelay);
      }

      const result = await generateQueries({
        industry: customIndustry || industry,
        focus: focus || undefined,
        personas: selectedPersonas,
        journeyStages: selectedStages,
        count,
        problemFocused: true,
        url: url || undefined,
        crawlConfig: url
          ? {
              enabled: crawlEnabled,
              depth: crawlDepth,
              maxPages: crawlMaxPages,
              sameOriginOnly: true,
            }
          : undefined,
      });

      if (result.success && result.data) {
        // Mark all steps as completed
        setGenerationSteps((prev) =>
          prev.map((step) => ({ ...step, status: 'completed' as const }))
        );
        setGeneratedQueries(result.data.queries);
      } else {
        // Mark current step as error
        updateStep(currentStepIndex, {
          status: 'error',
          message: result.error || 'Failed to generate queries',
        });
        setError(result.error || 'Failed to generate queries');
      }
    } catch (err) {
      updateStep(currentStepIndex, {
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (generatedQueries.length === 0) return;

    setIsSaving(true);
    setError(null);

    try {
      // Use URL-derived name if available, otherwise use industry/custom
      const industryLabel = customIndustry || industry || (url ? 'url-generated' : 'uncategorized');
      const name = url
        ? `${new URL(url).hostname} - ${new Date().toLocaleDateString()}`
        : `${industryLabel} - ${new Date().toLocaleDateString()}`;

      const result = await saveQuerySet({
        name,
        description: url ? `URL: ${url}` : (focus ? `Focus: ${focus}` : undefined),
        industry: industryLabel,
        focus: focus || undefined,
        queries: generatedQueries,
        tags: [industryLabel, 'ai-generated', ...(url ? ['url-mode'] : [])],
      });

      if (result.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setError(result.error || 'Failed to save queries');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = () => {
    const csv = [
      'Query Text,Persona,Journey Stage,Category,Intent',
      ...generatedQueries.map(
        (q) =>
          `"${q.text}","${q.persona || ''}","${q.journeyStage || ''}","${q.category || ''}","${q.intent || ''}"`
      ),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `queries-${Date.now()}.csv`;
    a.click();
  };

  const handleExecuteNow = () => {
    // Store queries in sessionStorage to pass to execute page
    sessionStorage.setItem('pendingQueries', JSON.stringify(generatedQueries.map(q => q.text)));
    router.push('/dashboard/execute');
  };

  const handleSaveAndExecute = async () => {
    if (generatedQueries.length === 0) return;

    setIsSaving(true);
    setError(null);

    try {
      // Use URL-derived name if available, otherwise use industry/custom
      const industryLabel = customIndustry || industry || (url ? 'url-generated' : 'uncategorized');
      const name = url
        ? `${new URL(url).hostname} - ${new Date().toLocaleDateString()}`
        : `${industryLabel} - ${new Date().toLocaleDateString()}`;

      const result = await saveQuerySet({
        name,
        description: url ? `URL: ${url}` : (focus ? `Focus: ${focus}` : undefined),
        industry: industryLabel,
        focus: focus || undefined,
        queries: generatedQueries,
        tags: [industryLabel, 'ai-generated', ...(url ? ['url-mode'] : [])],
      });

      if (result.success && result.data) {
        // Redirect to execute page with query set ID
        router.push(`/dashboard/execute?setId=${result.data.querySetId}`);
      } else {
        setError(result.error || 'Failed to save queries');
        setIsSaving(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle>Query Generation Settings</CardTitle>
          <CardDescription>Configure AI parameters for query generation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* URL Input - NEW! */}
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
            <label className="text-sm font-medium mb-2 block text-blue-400">
              🎯 Your URL (Recommended)
            </label>
            <Input
              placeholder="https://www.accenture.com/us-en/services"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="font-mono text-sm"
            />
            <p className="text-xs text-white/60 mt-2">
              {url ? (
                <span className="text-green-400 font-medium">
                  ✓ URL Mode Active - Queries will be generated based on your page content. Manual settings below are optional and used for filtering only.
                </span>
              ) : (
                'Paste your page URL and AIQ will automatically extract topics, services, and products to generate relevant queries. Leave blank to use manual settings below.'
              )}
            </p>
          </div>

          {/* Crawl Configuration - Show when URL provided */}
          {url && (
            <div className="border border-purple-500/30 rounded-lg p-4 space-y-3 bg-purple-500/5">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Advanced: Crawl Related Pages
                </label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-xs"
                >
                  {showAdvanced ? 'Hide' : 'Show'} Options
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="crawl-enabled"
                  checked={crawlEnabled}
                  onChange={(e) => {
                    setCrawlEnabled(e.target.checked);
                    if (e.target.checked && crawlDepth === 0) {
                      setCrawlDepth(1); // Default to depth 1 when enabling
                    }
                  }}
                  className="rounded"
                />
                <label htmlFor="crawl-enabled" className="text-sm cursor-pointer">
                  Follow links from this page
                  {crawlEnabled && crawlDepth > 0 && (
                    <span className="text-purple-400 ml-2">
                      (Depth: {crawlDepth}, ~{costEstimate.pages} pages, Est: ${costEstimate.totalCost.toFixed(4)})
                    </span>
                  )}
                </label>
              </div>

              {showAdvanced && crawlEnabled && (
                <div className="space-y-3 pl-6 border-l-2 border-purple-500/30">
                  {/* Crawl Depth */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Crawl Depth: {crawlDepth}
                    </label>
                    <div className="space-y-2">
                      {[
                        { value: 1, label: 'Shallow (Direct links only)', pages: '~3-5' },
                        { value: 2, label: 'Deep (2 levels)', pages: '~8-10' },
                      ].map((option) => (
                        <label key={option.value} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="crawl-depth"
                            value={option.value}
                            checked={crawlDepth === option.value}
                            onChange={() => setCrawlDepth(option.value as 1 | 2)}
                            className="rounded-full"
                          />
                          <span className="text-sm">
                            {option.label}
                            <span className="text-muted-foreground ml-1">({option.pages} pages)</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Max Pages */}
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Max Pages: {crawlMaxPages}
                    </label>
                    <input
                      type="range"
                      min="3"
                      max="10"
                      step="1"
                      value={crawlMaxPages}
                      onChange={(e) => setCrawlMaxPages(Number(e.target.value))}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Hard limit to prevent runaway costs (max: 10 pages)
                    </p>
                  </div>

                  {/* Cost Warning */}
                  {costEstimate.totalCost > 0.02 && (
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded p-3">
                      <div className="flex gap-2">
                        <AlertTriangle className="h-4 w-4 text-yellow-400 flex-shrink-0 mt-0.5" />
                        <div className="text-xs text-yellow-400">
                          <strong>Cost Warning:</strong> Crawling {costEstimate.pages} pages will cost ~$
                          {costEstimate.totalCost.toFixed(4)} ({costEstimate.tokens.toLocaleString()} tokens).
                          Consider starting with single-page mode.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {crawlEnabled && (
                <p className="text-xs text-purple-300/70 italic">
                  ℹ️ Crawling captures more context but increases cost and generation time (adds 1-2 min)
                </p>
              )}
            </div>
          )}

          {/* Manual Settings - Show as optional when URL provided */}
          {url && (
            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
              <p className="text-xs text-yellow-400">
                <strong>Note:</strong> With URL mode active, the settings below are optional. They'll help filter and categorize queries but won't override the URL content analysis.
              </p>
            </div>
          )}

          {/* Industry Selection */}
          <div className={url ? 'opacity-60' : ''}>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                Industry {url && <span className="text-xs text-muted-foreground">(Optional with URL)</span>}
              </label>
              {(industry || customIndustry) && (
                <button
                  type="button"
                  onClick={() => {
                    setIndustry('');
                    setCustomIndustry('');
                  }}
                  className="text-xs text-white/50 hover:text-white/80 underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2 mb-2">
              {INDUSTRIES.map((ind) => (
                <Badge
                  key={ind}
                  variant={industry === ind && !customIndustry ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => {
                    setIndustry(ind);
                    setCustomIndustry('');
                  }}
                >
                  {ind}
                </Badge>
              ))}
            </div>
            <Input
              placeholder="Or enter custom industry..."
              value={customIndustry}
              onChange={(e) => setCustomIndustry(e.target.value)}
              className="mt-2"
            />
            {!industry && !customIndustry && !url && (
              <p className="text-xs text-yellow-500/70 mt-2">
                ⚠ Select an industry or provide a URL for better query generation
              </p>
            )}
          </div>

          {/* Focus Area */}
          <div className={url ? 'opacity-60' : ''}>
            <label className="text-sm font-medium mb-2 block">
              Focus Area {url ? <span className="text-xs text-muted-foreground">(Auto-detected from URL)</span> : '(Optional)'}
            </label>
            <Input
              placeholder="e.g., DIY plumbing repairs, CRM software comparison"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Narrow down queries to a specific topic within the industry
            </p>
          </div>

          {/* Personas */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                Target Personas {url && <span className="text-xs text-muted-foreground">(For filtering)</span>}
              </label>
              {selectedPersonas.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedPersonas([])}
                  className="text-xs text-white/50 hover:text-white/80 underline"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {PERSONAS.map((persona) => (
                <Badge
                  key={persona}
                  variant={selectedPersonas.includes(persona) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => {
                    setSelectedPersonas((prev) =>
                      prev.includes(persona)
                        ? prev.filter((p) => p !== persona)
                        : [...prev, persona]
                    );
                  }}
                >
                  {persona}
                  {selectedPersonas.includes(persona) && ' ✓'}
                </Badge>
              ))}
            </div>
            {selectedPersonas.length === 0 && !url && (
              <p className="text-xs text-yellow-500/70 mt-2">
                ⚠ Select at least one persona, or provide a URL to auto-detect
              </p>
            )}
          </div>

          {/* Journey Stages */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                Buyer Journey Stages {url && <span className="text-xs text-muted-foreground">(For distribution)</span>}
              </label>
              {selectedStages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedStages([])}
                  className="text-xs text-white/50 hover:text-white/80 underline"
                >
                  Clear all
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {JOURNEY_STAGES.map((stage) => (
                <Badge
                  key={stage}
                  variant={selectedStages.includes(stage) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => {
                    setSelectedStages((prev) =>
                      prev.includes(stage)
                        ? prev.filter((s) => s !== stage)
                        : [...prev, stage]
                    );
                  }}
                >
                  {stage}
                  {selectedStages.includes(stage) && ' ✓'}
                </Badge>
              ))}
            </div>
            {selectedStages.length === 0 && !url && (
              <p className="text-xs text-yellow-500/70 mt-2">
                ⚠ Select at least one journey stage, or provide a URL to auto-detect
              </p>
            )}
          </div>

          {/* Query Count */}
          <div>
            <label className="text-sm font-medium mb-2 block">
              Number of Queries: {count}
            </label>
            <input
              type="range"
              min="10"
              max="100"
              step="10"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Cost: ~${(count * 0.002).toFixed(3)} (uses Claude API)
            </p>
          </div>

          {/* Generate Button */}
          <Button onClick={handleGenerate} disabled={isGenerating} size="lg" className="w-full">
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 mr-2" />
                Generate Queries
              </>
            )}
          </Button>

          {error && (
            <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-md">{error}</div>
          )}
        </CardContent>
      </Card>

      {/* Generation Progress */}
      {isGenerating && generationSteps.length > 0 && (
        <GenerationProgress
          steps={generationSteps}
          currentStep={currentStepIndex}
          estimatedTime={url && crawlEnabled ? 120 : 60}
          startTime={generationStartTime}
        />
      )}

      {/* Next Steps Guidance */}
      {generatedQueries.length > 0 && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              What's Next?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Step 1: Save */}
              {!saveSuccess && (
                <div className="flex gap-3">
                  <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white font-semibold text-sm flex-shrink-0">
                    1
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-blue-900 mb-1">Save to Library</h4>
                    <p className="text-xs text-blue-700 mb-2">
                      Save these queries for future use and tracking
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="text-xs"
                    >
                      {isSaving ? (
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      ) : (
                        <Save className="h-3 w-3 mr-1" />
                      )}
                      Save Now
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 2: Execute */}
              <div className="flex gap-3">
                <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white font-semibold text-sm flex-shrink-0">
                  {saveSuccess ? '1' : '2'}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-blue-900 mb-1">Execute Queries</h4>
                  <p className="text-xs text-blue-700 mb-2">
                    Run these queries across multiple LLM providers
                  </p>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" disabled={isSaving} className="text-xs">
                        <Play className="h-3 w-3 mr-1" />
                        Execute
                        <ChevronDown className="h-3 w-3 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onClick={handleExecuteNow}>
                        <Play className="h-4 w-4 mr-2" />
                        Execute Now
                        <span className="ml-2 text-xs text-muted-foreground">(No save)</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleSaveAndExecute} disabled={isSaving}>
                        {isSaving ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4 mr-2" />
                        )}
                        Save & Execute
                        <span className="ml-2 text-xs text-muted-foreground">(Recommended)</span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Step 3: Analyze */}
              <div className="flex gap-3">
                <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white font-semibold text-sm flex-shrink-0">
                  {saveSuccess ? '2' : '3'}
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-blue-900 mb-1">View Results</h4>
                  <p className="text-xs text-blue-700 mb-2">
                    Analyze citations and competitive intelligence
                  </p>
                  <Link href="/dashboard/analytics">
                    <Button variant="ghost" size="sm" className="text-xs">
                      <BarChart3 className="h-3 w-3 mr-1" />
                      Analytics
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Generated Queries */}
      {generatedQueries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Generated Queries ({generatedQueries.length})</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={handleExport}>
                  <Download className="h-4 w-4 mr-1" />
                  Export CSV
                </Button>
                <Button variant="outline" size="sm" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4 mr-1" />
                  )}
                  Save to Library
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="sm" disabled={isSaving}>
                      <Play className="h-4 w-4 mr-1" />
                      Execute
                      <ChevronDown className="h-3 w-3 ml-1" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={handleExecuteNow}>
                      <Play className="h-4 w-4 mr-2" />
                      Execute Now
                      <span className="ml-2 text-xs text-muted-foreground">(No save)</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleSaveAndExecute} disabled={isSaving}>
                      {isSaving ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4 mr-2" />
                      )}
                      Save & Execute
                      <span className="ml-2 text-xs text-muted-foreground">(Recommended)</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardTitle>
            {saveSuccess && (
              <p className="text-sm text-green-600">✓ Saved to query library successfully!</p>
            )}
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[500px] overflow-y-auto">
              {generatedQueries.map((q, idx) => (
                <div key={idx} className="border rounded-md p-3 space-y-1">
                  <p className="text-sm">{q.text}</p>
                  <div className="flex gap-2 flex-wrap">
                    {q.persona && (
                      <Badge variant="outline" className="text-xs">
                        {q.persona}
                      </Badge>
                    )}
                    {q.journeyStage && (
                      <Badge variant="outline" className="text-xs">
                        {q.journeyStage}
                      </Badge>
                    )}
                    {q.category && (
                      <Badge variant="outline" className="text-xs">
                        {q.category}
                      </Badge>
                    )}
                  </div>
                  {q.intent && (
                    <p className="text-xs text-muted-foreground italic">{q.intent}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
