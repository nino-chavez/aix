'use client';

/**
 * Query Generator Form
 * Interface for AI-powered query generation
 */

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { generateQueries, type GeneratedQuery } from '@/app/actions/query-generation';
import { saveQuerySet } from '@/app/actions/query-library';
import {
  saveQueryGenerationTemplate,
  loadQueryGenerationTemplates,
  deleteQueryGenerationTemplate,
  type QueryGenerationTemplate,
} from '@/app/actions/query-generation-templates';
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
  RefreshCw,
  Bookmark,
  Trash2,
} from 'lucide-react';
import { estimateCrawlCost, type CrawlConfig } from '@/lib/utils/url-crawler';
import { GenerationProgress, type GenerationStep } from './GenerationProgress';
import { OnboardingTour } from './OnboardingTour';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

type WorkflowState = 'idle' | 'generating' | 'generated' | 'saved' | 'executing' | 'executed';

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
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);
  const [previewQueries, setPreviewQueries] = useState<GeneratedQuery[]>([]);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [templates, setTemplates] = useState<QueryGenerationTemplate[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [templatesLoaded, setTemplatesLoaded] = useState(false);
  const [showSaveTemplateDialog, setShowSaveTemplateDialog] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [workflowState, setWorkflowState] = useState<WorkflowState>('idle');
  const [selectedQueryIndices, setSelectedQueryIndices] = useState<number[]>([]);
  const [stageFilter, setStageFilter] = useState<'all' | 'awareness' | 'consideration' | 'decision'>(
    'all'
  );
  const [hasExecuted, setHasExecuted] = useState(false);
  const [showWhatsNext, setShowWhatsNext] = useState(true);
  const [generationMeta, setGenerationMeta] = useState<{
    totalGenerated: number;
    estimatedCost?: number;
  } | null>(null);
  const [saveGuardDismissed, setSaveGuardDismissed] = useState(false);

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

  // Derived workflow state for clearer button logic
  useEffect(() => {
    if (isGenerating) {
      setWorkflowState('generating');
      return;
    }

    if (generatedQueries.length === 0) {
      setWorkflowState('idle');
      return;
    }

    if (hasExecuted) {
      setWorkflowState('executed');
      return;
    }

    if (saveSuccess) {
      setWorkflowState('saved');
      return;
    }

    setWorkflowState('generated');
  }, [isGenerating, generatedQueries.length, saveSuccess, hasExecuted]);

  // Load onboarding dismissal state for "What's Next?" card
  useEffect(() => {
    try {
      const dismissed = window.localStorage.getItem('aiq.generate.whatsNext.dismissed');
      if (dismissed === 'true') {
        setShowWhatsNext(false);
        setSaveGuardDismissed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleDismissWhatsNext = () => {
    setShowWhatsNext(false);
    setSaveGuardDismissed(true);
    try {
      window.localStorage.setItem('aiq.generate.whatsNext.dismissed', 'true');
    } catch {
      // Ignore storage errors
    }
  };

  // Preview generation - debounced
  const generatePreview = useCallback(async () => {
    // Only generate preview if we have enough context
    if (!url && !industry && !customIndustry) {
      setPreviewQueries([]);
      return;
    }

    setIsLoadingPreview(true);
    try {
      const result = await generateQueries({
        // If URL is provided, let it auto-detect industry. Otherwise use selected industry or 'general'
        industry: url ? '' : (customIndustry || industry || 'general'),
        focus: focus || undefined,
        personas: selectedPersonas.length > 0 ? selectedPersonas : undefined,
        journeyStages: selectedStages.length > 0 ? selectedStages : undefined,
        count: 3, // Only generate 3 preview queries
        problemFocused: true,
        url: url || undefined,
        crawlConfig: url && crawlEnabled
          ? {
              enabled: true,
              depth: crawlDepth,
              maxPages: 3, // Limit for preview
              sameOriginOnly: true,
            }
          : undefined,
      });

      if (result.success && result.data) {
        setPreviewQueries(result.data.queries.slice(0, 3));
      }
    } catch (err) {
      console.error('Preview generation failed:', err);
    } finally {
      setIsLoadingPreview(false);
    }
  }, [url, industry, customIndustry, focus, selectedPersonas, selectedStages, crawlEnabled, crawlDepth]);

  // Debounced preview generation
  useEffect(() => {
    const timer = setTimeout(() => {
      if (url || industry || customIndustry) {
        generatePreview();
      }
    }, 1000); // 1 second debounce

    return () => clearTimeout(timer);
  }, [url, industry, customIndustry, focus, selectedPersonas, selectedStages, generatePreview]);

  // Lazy load templates when dropdown is opened
  const loadTemplates = useCallback(async () => {
    if (templatesLoaded || isLoadingTemplates) return;
    
    setIsLoadingTemplates(true);
    try {
      const result = await loadQueryGenerationTemplates();
      if (result.success && result.data) {
        setTemplates(result.data.templates);
        setTemplatesLoaded(true);
      }
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setIsLoadingTemplates(false);
    }
  }, [templatesLoaded, isLoadingTemplates]);

  // Keyboard shortcuts - Note: handleGenerate and handleSave are defined later in the component
  // We use them directly without adding to dependencies to avoid circular reference
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+Enter or Ctrl+Enter to generate
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (!isGenerating && (url || industry || customIndustry)) {
          // Trigger generation - calling via DOM event to avoid dependency
          const generateBtn = document.querySelector('[data-action="generate"]') as HTMLButtonElement;
          if (generateBtn && !generateBtn.disabled) {
            generateBtn.click();
          }
        }
      }

      // Cmd+S or Ctrl+S to save (if queries exist)
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (generatedQueries.length > 0 && !isSaving) {
          // Trigger save - calling via DOM event to avoid dependency
          const saveBtn = document.querySelector('[data-action="save"]') as HTMLButtonElement;
          if (saveBtn && !saveBtn.disabled) {
            saveBtn.click();
          }
        }
      }

      // Escape to close advanced options
      if (e.key === 'Escape' && showAdvancedOptions) {
        setShowAdvancedOptions(false);
      }

      // Cmd+R or Ctrl+R to refresh preview
      if ((e.metaKey || e.ctrlKey) && e.key === 'r') {
        e.preventDefault();
        if (!isLoadingPreview && (url || industry || customIndustry)) {
          generatePreview();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGenerating, isSaving, url, industry, customIndustry, generatedQueries, showAdvancedOptions, isLoadingPreview, generatePreview]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError(null);
    setSaveSuccess(false);
    setHasExecuted(false);
    setSelectedQueryIndices([]);
    setGenerationMeta(null);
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
        setGenerationMeta({
          totalGenerated: result.data.totalGenerated,
          estimatedCost: result.data.estimatedCost,
        });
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

  const handleExport = (queriesToExport?: GeneratedQuery[]) => {
    const source = queriesToExport && queriesToExport.length > 0 ? queriesToExport : generatedQueries;
    if (source.length === 0) return;

    const csv = [
      'Query Text,Persona,Journey Stage,Category,Intent',
      ...source.map(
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

  const getSelectedQueries = () => {
    if (selectedQueryIndices.length === 0) {
      return generatedQueries;
    }
    return selectedQueryIndices
      .filter((index) => index >= 0 && index < generatedQueries.length)
      .map((index) => generatedQueries[index]);
  };

  const handleExecuteNow = (queriesToExecute?: GeneratedQuery[]) => {
    const source =
      queriesToExecute && queriesToExecute.length > 0 ? queriesToExecute : getSelectedQueries();
    if (source.length === 0) return;

    // Store queries in sessionStorage to pass to execute page
    sessionStorage.setItem('pendingQueries', JSON.stringify(source.map((q) => q.text)));
    setHasExecuted(true);
    router.push('/dashboard/execute');
  };

  const handleSaveAndExecute = async (queriesToUse?: GeneratedQuery[]) => {
    const source = queriesToUse && queriesToUse.length > 0 ? queriesToUse : getSelectedQueries();
    if (source.length === 0) return;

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
        queries: source,
        tags: [industryLabel, 'ai-generated', ...(url ? ['url-mode'] : [])],
      });

      if (result.success && result.data) {
        setSaveSuccess(true);
        // Redirect to execute page with query set ID
        setHasExecuted(true);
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

  const handleSaveAsTemplate = async () => {
    if (!templateName.trim()) {
      setError('Template name is required');
      return;
    }

    setIsSavingTemplate(true);
    setError(null);

    try {
      const result = await saveQueryGenerationTemplate({
        name: templateName,
        description: templateDescription || undefined,
        config: {
          industry,
          customIndustry,
          focus,
          personas: selectedPersonas,
          journeyStages: selectedStages,
          count,
          crawlEnabled,
          crawlDepth,
          crawlMaxPages,
        },
      });

      if (result.success) {
        // Reload templates
        setTemplatesLoaded(false);
        await loadTemplates();

        setShowSaveTemplateDialog(false);
        setTemplateName('');
        setTemplateDescription('');
      } else {
        setError(result.error || 'Failed to save template');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleLoadTemplate = (template: QueryGenerationTemplate) => {
    const config = template.config;
    if (config.industry) setIndustry(config.industry);
    if (config.customIndustry) setCustomIndustry(config.customIndustry);
    if (config.focus) setFocus(config.focus);
    if (config.personas) setSelectedPersonas(config.personas);
    if (config.journeyStages) setSelectedStages(config.journeyStages);
    if (config.count) setCount(config.count);
    if (config.crawlEnabled !== undefined) setCrawlEnabled(config.crawlEnabled);
    if (config.crawlDepth !== undefined) setCrawlDepth(config.crawlDepth);
    if (config.crawlMaxPages !== undefined) setCrawlMaxPages(config.crawlMaxPages);
  };

  const handleDeleteTemplate = async (templateId: string) => {
    try {
      const result = await deleteQueryGenerationTemplate(templateId);
      if (result.success) {
        // Update templates list immediately for better UX
        setTemplates(templates.filter((t) => t.id !== templateId));
        // If no templates left, reset loaded state so they can be reloaded if needed
        if (templates.length === 1) {
          setTemplatesLoaded(false);
        }
      } else {
        setError(result.error || 'Failed to delete template');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const toggleQuerySelection = (index: number) => {
    setSelectedQueryIndices((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const clearSelection = () => setSelectedQueryIndices([]);

  const filteredQueries = useMemo(
    () =>
      generatedQueries
        .map((q, index) => ({ query: q, index }))
        .filter(({ query }) => {
          if (stageFilter === 'all') return true;
          return query.journeyStage === stageFilter;
        }),
    [generatedQueries, stageFilter]
  );

  const allFilteredSelected =
    filteredQueries.length > 0 &&
    filteredQueries.every(({ index }) => selectedQueryIndices.includes(index));

  const selectedCount = selectedQueryIndices.length;

  const estimatedSelectionCost = useMemo(() => {
    if (!generationMeta || !generationMeta.estimatedCost || !generationMeta.totalGenerated) {
      return null;
    }
    const total = generationMeta.totalGenerated;
    if (total === 0) return null;
    const countForCost =
      selectedCount > 0 ? selectedCount : filteredQueries.length || generatedQueries.length;
    if (countForCost === 0) return null;
    const perQuery = generationMeta.estimatedCost / total;
    return perQuery * countForCost;
  }, [generationMeta, selectedCount, filteredQueries.length, generatedQueries.length]);

  const canExecute = generatedQueries.length > 0 && (saveSuccess || saveGuardDismissed);

  return (
    <TooltipProvider>
      <div className="space-y-6">
        {/* Onboarding Tour */}
        <OnboardingTour />

        {/* Configuration Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-medium text-gray-400">Query Generation Settings</CardTitle>
          <CardDescription className="text-sm">Configure AI parameters for query generation</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Templates Section */}
          <div className="flex items-center gap-2 pb-4 border-b border-gray-700" data-tour="templates">
            <DropdownMenu onOpenChange={(open) => {
              if (open && !templatesLoaded) {
                loadTemplates();
              }
            }}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Bookmark className="h-4 w-4" />
                  {isLoadingTemplates ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Loading Templates...
                    </>
                  ) : templates.length > 0 ? (
                    <>Load Template ({templates.length})</>
                  ) : (
                    <>Load Template</>
                  )}
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                {isLoadingTemplates ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    Loading templates...
                  </div>
                ) : templates.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No templates saved yet
                  </div>
                ) : (
                  templates.map((template) => (
                    <DropdownMenuItem
                      key={template.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <button
                        onClick={() => handleLoadTemplate(template)}
                        className="flex-1 text-left"
                      >
                        <div className="font-medium text-sm">{template.name}</div>
                        {template.description && (
                          <div className="text-xs text-muted-foreground">{template.description}</div>
                        )}
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTemplate(template.id);
                        }}
                        className="p-1 hover:bg-destructive/10 rounded"
                        title="Delete template"
                      >
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </button>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSaveTemplateDialog(true)}
              className="flex items-center gap-2"
            >
              <Bookmark className="h-4 w-4" />
              Save as Template
            </Button>

            <p className="text-xs text-gray-400 ml-auto">
              Save frequently used configurations for quick access
            </p>
          </div>

          {/* Save Template Dialog */}
          {showSaveTemplateDialog && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-md w-full mx-4">
                <h3 className="text-lg font-semibold text-white mb-4">Save as Template</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-300 mb-2 block">
                      Template Name *
                    </label>
                    <Input
                      value={templateName}
                      onChange={(e) => setTemplateName(e.target.value)}
                      placeholder="e.g., B2B SaaS Standard"
                      className="focus-visible:ring-2 focus-visible:ring-brand-500"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-300 mb-2 block">
                      Description (Optional)
                    </label>
                    <Input
                      value={templateDescription}
                      onChange={(e) => setTemplateDescription(e.target.value)}
                      placeholder="Describe when to use this template"
                      className="focus-visible:ring-2 focus-visible:ring-brand-500"
                    />
                  </div>
                  <div className="flex gap-2 justify-end pt-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowSaveTemplateDialog(false);
                        setTemplateName('');
                        setTemplateDescription('');
                      }}
                      disabled={isSavingTemplate}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSaveAsTemplate}
                      disabled={isSavingTemplate || !templateName.trim()}
                      className="bg-brand-500 hover:bg-brand-600"
                    >
                      {isSavingTemplate ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Save Template
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick Start Section */}
          <div className="space-y-4">
            <div data-tour="url-input">
              <label className="text-base font-medium mb-3 block text-white">
                Your URL
              </label>
              <Input
                placeholder="https://www.example.com/products"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="font-mono text-base h-12 focus-visible:ring-2 focus-visible:ring-brand-500"
              />
              <p className="text-sm text-gray-400 mt-2">
                {url ? (
                  <span className="text-green-400 font-medium">
                    ✓ AI will analyze your URL and generate relevant queries automatically
                  </span>
                ) : (
                  '💡 Tip: Paste your URL for instant, context-aware query generation'
                )}
              </p>
            </div>

            {/* Number of Queries with Dynamic Cost Calculator */}
            <div data-tour="query-count">
              <label className="text-base font-medium mb-3 block text-white">
                Number of Queries
              </label>
              <div className="flex items-center gap-4 mb-2">
                <input
                  type="range"
                  min="10"
                  max="100"
                  step="10"
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-brand-500"
                />
                <span className="text-2xl font-bold text-white min-w-[3ch] text-right">{count}</span>
              </div>

              {/* Cost Breakdown Card */}
              <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-300">Estimated Cost</span>
                  <span className={`text-lg font-bold ${
                    count * 0.002 < 0.05 ? 'text-green-400' :
                    count * 0.002 < 0.1 ? 'text-yellow-400' :
                    'text-orange-400'
                  }`}>
                    ${(count * 0.002).toFixed(3)}
                  </span>
                </div>
                <div className="text-xs text-gray-400 space-y-1">
                  <div className="flex justify-between">
                    <span>💰 Cost Breakdown:</span>
                  </div>
                  <div className="flex justify-between pl-4">
                    <span>• {count} queries × 1 LLM</span>
                    <span>${(count * 0.002).toFixed(3)}</span>
                  </div>
                  <div className="flex justify-between pl-4">
                    <span>• ~$0.0002 per query</span>
                    <span className="text-gray-500">Claude API</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400 pt-2 border-t border-gray-700">
                  <span>⚡</span>
                  <span>Typical completion: {url && crawlEnabled ? '2-3' : '1-2'} minutes</span>
                </div>
              </div>
            </div>

            {/* Query Preview Panel */}
            {(url || industry || customIndustry) && (
              <div className="bg-gradient-to-br from-brand-500/5 to-purple-500/5 border border-brand-500/20 rounded-lg p-5" data-tour="preview">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-semibold text-white">Query Preview</h3>
                    <p className="text-xs text-gray-400 mt-1">
                      Live preview of 3 sample queries based on your settings
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => generatePreview()}
                      disabled={isLoadingPreview}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-brand-400 bg-brand-500/10 hover:bg-brand-500/20 border border-brand-500/30 hover:border-brand-500/50 rounded transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
                      title="Refresh preview (Cmd+R)"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isLoadingPreview ? 'animate-spin' : ''}`} />
                      <span>Refresh</span>
                    </button>
                    <div className="text-xs text-brand-400 bg-brand-500/10 px-2 py-1 rounded border border-brand-500/30">
                      {previewQueries.length} of {count}
                    </div>
                  </div>
                </div>

                {isLoadingPreview ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 animate-pulse">
                        <div className="h-4 bg-gray-700 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-700 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : previewQueries.length > 0 ? (
                  <div className="space-y-3">
                    {previewQueries.map((query, idx) => (
                      <div key={idx} className="bg-gray-800/70 border border-brand-500/20 rounded-lg p-4 hover:border-brand-500/40 transition-colors">
                        <div className="flex items-start gap-3 mb-2">
                          <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-brand-500/20 text-brand-400 text-xs font-medium">
                            {idx + 1}
                          </span>
                          <p className="text-sm text-white/90 italic leading-relaxed">
                            "{query.text}"
                          </p>
                        </div>
                        <div className="flex gap-2 flex-wrap pl-9">
                          {query.persona && (
                            <span className="text-xs bg-brand-500/10 border border-brand-500/30 text-brand-400 px-2 py-0.5 rounded">
                              {query.persona}
                            </span>
                          )}
                          {query.journeyStage && (
                            <span className="text-xs bg-purple-500/10 border border-purple-500/30 text-purple-400 px-2 py-0.5 rounded">
                              {query.journeyStage}
                            </span>
                          )}
                        </div>
                        {query.intent && (
                          <p className="text-xs text-gray-400 italic mt-2 pl-9">
                            Intent: {query.intent}
                          </p>
                        )}
                      </div>
                    ))}
                    <div className="text-xs text-gray-400 text-center pt-2 border-t border-gray-700">
                      ← Based on: {url ? 'URL content' : customIndustry || industry}
                      {selectedPersonas.length > 0 && `, ${selectedPersonas.join(', ')}`}
                      {selectedStages.length > 0 && `, ${selectedStages.join(', ')}`}
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 text-center">
                    <p className="text-sm text-gray-400">
                      Enter a URL or select an industry to see preview queries
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Advanced Options Toggle */}
          <div className="border-t border-gray-700 pt-6" data-tour="advanced-options">
            <button
              type="button"
              onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
              className="flex items-center gap-2 text-sm text-gray-400 hover:text-brand-400 transition-colors focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 rounded px-2 py-1"
            >
              <span className="font-medium">⚙️ Advanced Options</span>
              <span className="text-xs">
                {showAdvancedOptions ? '(Click to hide)' : '(Optional customization)'}
              </span>
            </button>
          </div>

          {/* Advanced Options - Collapsible */}
          {showAdvancedOptions && (
            <div className="space-y-6 bg-gray-900/50 rounded-lg p-6 border border-gray-700">
              <p className="text-xs text-yellow-400 bg-yellow-500/10 border border-yellow-500/30 rounded p-2">
                💡 These settings are optional when using URL mode. They help filter and categorize queries.
              </p>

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

          {/* Industry Selection */}
          <div>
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
                  className={`cursor-pointer transition-all focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${
                    industry === ind && !customIndustry
                      ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
                      : 'bg-transparent border-gray-700 text-gray-300 hover:border-brand-500/50 hover:text-brand-400'
                  }`}
                  onClick={() => {
                    setIndustry(ind);
                    setCustomIndustry('');
                  }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={industry === ind && !customIndustry}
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
          <div>
            <label className="text-sm font-medium mb-2 block">
              Focus Area (Optional)
            </label>
            <Input
              placeholder="e.g., DIY plumbing repairs, CRM software comparison"
              value={focus}
              onChange={(e) => setFocus(e.target.value)}
              className="focus-visible:ring-2 focus-visible:ring-brand-500"
            />
            <p className="text-xs text-gray-400 mt-1">
              💡 Tip: Narrow down queries to a specific topic within the industry
            </p>
          </div>

          {/* Personas */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">
                Target Personas (Optional)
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
                  className={`cursor-pointer transition-all focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${
                    selectedPersonas.includes(persona)
                      ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
                      : 'bg-transparent border-gray-700 text-gray-300 hover:border-brand-500/50 hover:text-brand-400'
                  }`}
                  onClick={() => {
                    setSelectedPersonas((prev) =>
                      prev.includes(persona)
                        ? prev.filter((p) => p !== persona)
                        : [...prev, persona]
                    );
                  }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={selectedPersonas.includes(persona)}
                  aria-label={`${persona} persona${selectedPersonas.includes(persona) ? ' selected' : ''}`}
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
                Buyer Journey Stages (Optional)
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
                  className={`cursor-pointer transition-all focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900 ${
                    selectedStages.includes(stage)
                      ? 'bg-brand-500/10 border-brand-500/30 text-brand-400'
                      : 'bg-transparent border-gray-700 text-gray-300 hover:border-brand-500/50 hover:text-brand-400'
                  }`}
                  onClick={() => {
                    setSelectedStages((prev) =>
                      prev.includes(stage)
                        ? prev.filter((s) => s !== stage)
                        : [...prev, stage]
                    );
                  }}
                  tabIndex={0}
                  role="button"
                  aria-pressed={selectedStages.includes(stage)}
                  aria-label={`${stage} journey stage${selectedStages.includes(stage) ? ' selected' : ''}`}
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

            </div>
          )}

          {/* Generate Button - High contrast, prominent */}
          <div className="relative" data-tour="generate-button">
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              data-action="generate"
              className="w-full h-14 text-lg font-semibold bg-brand-500 hover:bg-brand-600 text-white shadow-lg shadow-brand-500/20 transition-all hover:shadow-xl hover:shadow-brand-500/30"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5 mr-2" />
                  Generate Queries
                </>
              )}
            </Button>
            {!isGenerating && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-xs font-mono bg-white/10 border border-white/20 rounded">
                  <span className="text-xs">⌘</span>
                  <span>+</span>
                  <span>Enter</span>
                </kbd>
              </div>
            )}
          </div>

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

        {/* Next Steps Guidance - progressive, dismissible */}
        {generatedQueries.length > 0 && showWhatsNext && (
          <Card className="border-blue-200/30 bg-blue-950/40">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-blue-50 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-400" />
                What's Next?
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDismissWhatsNext}
                className="h-7 px-2 text-xs text-blue-100 hover:text-white hover:bg-blue-900/60"
                aria-label="Dismiss next steps guidance"
              >
                Got it
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Step 1: Save */}
                {!saveSuccess && (
                  <div className="flex gap-3 items-start">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white font-semibold text-sm flex-shrink-0">
                      1
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-blue-50 mb-1">Save to Library</h4>
                      <p className="text-xs text-blue-200 mb-2">
                        Save these queries for future use, tracking, and execution.
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleSave}
                        disabled={isSaving || generatedQueries.length === 0}
                        data-action="save"
                        className="text-xs border-blue-400/60 text-blue-50 hover:bg-blue-500/20"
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
                {saveSuccess && !hasExecuted && (
                  <div className="flex gap-3 items-start">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white font-semibold text-sm flex-shrink-0">
                      2
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-blue-50 mb-1">Execute Queries</h4>
                      <p className="text-xs text-blue-200 mb-2">
                        Run these queries across multiple LLM providers using your saved set.
                      </p>
                      <Button
                        size="sm"
                        className="text-xs bg-blue-500 text-white hover:bg-blue-400"
                        onClick={() => handleSaveAndExecute()}
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Execute Saved Queries
                      </Button>
                    </div>
                  </div>
                )}

                {/* Step 3: Analyze */}
                {hasExecuted && (
                  <div className="flex gap-3 items-start">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white font-semibold text-sm flex-shrink-0">
                      3
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-blue-50 mb-1">View Results</h4>
                      <p className="text-xs text-blue-200 mb-2">
                        Analyze citations and competitive intelligence for your executed runs.
                      </p>
                      <Link href="/dashboard/analytics">
                        <Button variant="ghost" size="sm" className="text-xs text-blue-50">
                          <BarChart3 className="h-3 w-3 mr-1" />
                          Open Analytics
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Generated Queries */}
        {generatedQueries.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>
                  Generated Queries{' '}
                  {filteredQueries.length !== generatedQueries.length
                    ? `(${filteredQueries.length} of ${generatedQueries.length} shown)`
                    : `(${generatedQueries.length})`}
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleExport(getSelectedQueries())}
                    disabled={generatedQueries.length === 0}
                  >
                    <Download className="h-4 w-4 mr-1" />
                    {selectedCount > 0 ? 'Export Selected' : 'Export CSV'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSave}
                    disabled={isSaving || generatedQueries.length === 0}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-1" />
                    )}
                    Save to Library
                  </Button>
                </div>
              </CardTitle>
              {saveSuccess && (
                <p className="text-sm text-green-500">✓ Saved to query library successfully.</p>
              )}
            </CardHeader>
            <CardContent>
              {/* Selection + execution toolbar */}
              <div className="flex flex-col gap-3 mb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={allFilteredSelected}
                      onCheckedChange={() => {
                        if (allFilteredSelected) {
                          // Deselect all filtered
                          setSelectedQueryIndices((prev) =>
                            prev.filter(
                              (index) => !filteredQueries.some((item) => item.index === index)
                            )
                          );
                        } else {
                          // Select all filtered
                          const indices = filteredQueries.map((item) => item.index);
                          setSelectedQueryIndices((prev) => Array.from(new Set([...prev, ...indices])));
                        }
                      }}
                      aria-label={allFilteredSelected ? 'Deselect all queries' : 'Select all queries'}
                    />
                    <span className="text-xs text-muted-foreground">
                      {selectedCount > 0
                        ? `${selectedCount} of ${generatedQueries.length} queries selected`
                        : 'No queries selected'}
                    </span>
                    {selectedCount > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={clearSelection}
                      >
                        Clear selection
                      </Button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <Button
                            size="sm"
                            disabled={!canExecute || filteredQueries.length === 0}
                            onClick={() => handleSaveAndExecute()}
                          >
                            <Play className="h-4 w-4 mr-1" />
                            {selectedCount > 0
                              ? `Execute (${selectedCount} selected)`
                              : `Execute All (${filteredQueries.length})`}
                          </Button>
                        </span>
                      </TooltipTrigger>
                      {!canExecute && (
                        <TooltipContent>
                          <p className="text-xs">
                            Save these queries before executing, or dismiss onboarding to bypass the
                            save requirement.
                          </p>
                        </TooltipContent>
                      )}
                    </Tooltip>

                    {estimatedSelectionCost !== null && (
                      <span className="text-[11px] text-muted-foreground">
                        Est. cost:{' '}
                        <span className="font-medium text-foreground">
                          ${estimatedSelectionCost.toFixed(2)}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Stage filters */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-muted-foreground">Buyer journey:</span>
                  <Badge
                    variant={stageFilter === 'all' ? 'default' : 'outline'}
                    className={cn(
                      'cursor-pointer text-[11px] px-2 py-0.5',
                      stageFilter === 'all'
                        ? 'bg-brand-500 text-white'
                        : 'bg-transparent text-muted-foreground'
                    )}
                    onClick={() => setStageFilter('all')}
                    role="button"
                    tabIndex={0}
                    aria-pressed={stageFilter === 'all'}
                  >
                    All stages
                  </Badge>
                  {JOURNEY_STAGES.map((stage) => (
                    <Badge
                      key={stage}
                      variant={stageFilter === stage ? 'default' : 'outline'}
                      className={cn(
                        'cursor-pointer text-[11px] px-2 py-0.5 capitalize',
                        stageFilter === stage
                          ? 'bg-brand-500 text-white'
                          : 'bg-transparent text-muted-foreground'
                      )}
                      onClick={() => setStageFilter(stage)}
                      role="button"
                      tabIndex={0}
                      aria-pressed={stageFilter === stage}
                    >
                      {stage}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto" role="list">
                {filteredQueries.map(({ query, index }) => {
                  const isSelected = selectedQueryIndices.includes(index);
                  return (
                    <div
                      key={`${index}-${query.text}`}
                      role="listitem"
                      className={cn(
                        'group flex gap-3 rounded-lg border p-4 transition-colors',
                        isSelected
                          ? 'border-brand-500 bg-brand-500/10'
                          : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.04]'
                      )}
                    >
                      <div className="pt-0.5">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleQuerySelection(index)}
                          aria-label={isSelected ? 'Deselect query' : 'Select query'}
                        />
                      </div>
                      <div className="space-y-2 min-w-0">
                        <p className="text-sm text-slate-50 leading-snug break-words">
                          {query.text}
                        </p>
                        <div className="flex gap-2 flex-wrap">
                          {query.persona && (
                            <Badge variant="outline" className="text-[11px]">
                              {query.persona}
                            </Badge>
                          )}
                          {query.journeyStage && (
                            <Badge variant="outline" className="text-[11px] capitalize">
                              {query.journeyStage}
                            </Badge>
                          )}
                          {query.category && (
                            <Badge variant="outline" className="text-[11px]">
                              {query.category}
                            </Badge>
                          )}
                        </div>
                        {query.intent && (
                          <p className="text-xs text-slate-300">{query.intent}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </TooltipProvider>
  );
}
