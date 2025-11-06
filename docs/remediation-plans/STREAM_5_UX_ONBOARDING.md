# Stream 5: User Experience & Onboarding

**Status:** Planning
**Priority:** P1 (High Priority)
**Estimated Duration:** 2-3 days
**Dependencies:** None
**Assigned Agent:** Agent 5

## Overview

Stream 5 focuses on improving first-time user experience and query creation efficiency through onboarding, examples, and templates.

## Features in Stream

### P1-023: Onboarding Tour
- **Priority:** P1
- **Complexity:** Medium (4-6 hours)
- **Impact:** High - New users lack guidance

### P1-024: Query Examples
- **Priority:** P1
- **Complexity:** Low (2-3 hours)
- **Impact:** High - Users don't know what makes good queries

### P1-019: Query Templates
- **Priority:** P1
- **Complexity:** Medium (4-6 hours)
- **Impact:** Medium - Improves query creation efficiency

## Implementation Plan

### Day 1: Onboarding Tour (P1-023)

#### Database Schema
```sql
-- Track user onboarding progress
CREATE TABLE IF NOT EXISTS public.user_onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  -- Progress tracking
  completed_steps TEXT[] DEFAULT '{}',
  current_step TEXT,
  is_completed BOOLEAN DEFAULT false,
  dismissed BOOLEAN DEFAULT false,

  -- Timestamps
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  last_interaction_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(user_id, organization_id)
);

-- RLS policies
ALTER TABLE public.user_onboarding_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own onboarding progress"
  ON public.user_onboarding_progress
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own onboarding progress"
  ON public.user_onboarding_progress
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own onboarding progress"
  ON public.user_onboarding_progress
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Indexes
CREATE INDEX idx_onboarding_user_org ON public.user_onboarding_progress(user_id, organization_id);
CREATE INDEX idx_onboarding_completed ON public.user_onboarding_progress(is_completed);
```

#### Onboarding Steps Configuration
```typescript
// lib/config/onboarding-steps.ts
export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  targetElement?: string; // CSS selector for spotlight
  targetRoute?: string;   // Route to navigate to
  action?: {
    label: string;
    type: 'navigate' | 'demo' | 'skip';
    value?: string;
  };
  position: 'top' | 'bottom' | 'left' | 'right' | 'center';
  order: number;
  skippable: boolean;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to AIQ',
    description: 'Track how your brand appears in AI-generated answers across multiple LLMs.',
    targetRoute: '/dashboard',
    position: 'center',
    order: 1,
    skippable: false,
  },
  {
    id: 'api-keys',
    title: 'Configure API Keys',
    description: 'Add your LLM provider API keys to start querying AI models.',
    targetRoute: '/dashboard/settings/api-keys',
    targetElement: '[data-onboarding="api-keys"]',
    action: {
      label: 'Add API Keys',
      type: 'navigate',
      value: '/dashboard/settings/api-keys',
    },
    position: 'bottom',
    order: 2,
    skippable: true,
  },
  {
    id: 'first-query',
    title: 'Execute Your First Query',
    description: 'Run a query across multiple AI models to see how they respond.',
    targetRoute: '/dashboard/execute',
    targetElement: '[data-onboarding="query-input"]',
    action: {
      label: 'Try an Example',
      type: 'demo',
      value: 'example-query',
    },
    position: 'bottom',
    order: 3,
    skippable: false,
  },
  {
    id: 'view-results',
    title: 'Analyze Results',
    description: 'View detailed responses and citations from each AI model.',
    targetRoute: '/dashboard/analytics/queries',
    targetElement: '[data-onboarding="query-list"]',
    position: 'top',
    order: 4,
    skippable: false,
  },
  {
    id: 'export-share',
    title: 'Export & Share',
    description: 'Export results to CSV/JSON or generate shareable links for clients.',
    targetElement: '[data-onboarding="export-button"]',
    position: 'left',
    order: 5,
    skippable: true,
  },
  {
    id: 'scheduled-queries',
    title: 'Automate with Schedules',
    description: 'Set up recurring queries to monitor your brand visibility over time.',
    targetRoute: '/dashboard/schedules',
    targetElement: '[data-onboarding="schedules"]',
    action: {
      label: 'Create Schedule',
      type: 'navigate',
      value: '/dashboard/schedules/new',
    },
    position: 'right',
    order: 6,
    skippable: true,
  },
  {
    id: 'complete',
    title: 'You\'re All Set!',
    description: 'You\'ve completed the onboarding tour. Explore AIQ and track your brand\'s AI visibility.',
    position: 'center',
    order: 7,
    skippable: false,
  },
];
```

#### Onboarding Service
```typescript
// lib/services/onboarding-service.ts
export interface OnboardingProgress {
  id: string;
  userId: string;
  organizationId: string;
  completedSteps: string[];
  currentStep: string | null;
  isCompleted: boolean;
  dismissed: boolean;
  startedAt: string;
  completedAt: string | null;
  lastInteractionAt: string;
}

export async function getOnboardingProgress(
  userId: string,
  organizationId: string
): Promise<OnboardingProgress | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('user_onboarding_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // No record found
    throw error;
  }

  return {
    id: data.id,
    userId: data.user_id,
    organizationId: data.organization_id,
    completedSteps: data.completed_steps || [],
    currentStep: data.current_step,
    isCompleted: data.is_completed,
    dismissed: data.dismissed,
    startedAt: data.started_at,
    completedAt: data.completed_at,
    lastInteractionAt: data.last_interaction_at,
  };
}

export async function initializeOnboarding(
  userId: string,
  organizationId: string
): Promise<OnboardingProgress> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('user_onboarding_progress')
    .insert({
      user_id: userId,
      organization_id: organizationId,
      current_step: ONBOARDING_STEPS[0].id,
      completed_steps: [],
    })
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    userId: data.user_id,
    organizationId: data.organization_id,
    completedSteps: data.completed_steps || [],
    currentStep: data.current_step,
    isCompleted: data.is_completed,
    dismissed: data.dismissed,
    startedAt: data.started_at,
    completedAt: data.completed_at,
    lastInteractionAt: data.last_interaction_at,
  };
}

export async function completeOnboardingStep(
  userId: string,
  organizationId: string,
  stepId: string
): Promise<void> {
  const supabase = createClient();

  const progress = await getOnboardingProgress(userId, organizationId);
  if (!progress) throw new Error('Onboarding progress not found');

  const completedSteps = [...progress.completedSteps, stepId];
  const currentStepIndex = ONBOARDING_STEPS.findIndex(s => s.id === stepId);
  const nextStep = ONBOARDING_STEPS[currentStepIndex + 1];
  const isCompleted = !nextStep;

  await supabase
    .from('user_onboarding_progress')
    .update({
      completed_steps: completedSteps,
      current_step: nextStep?.id || null,
      is_completed: isCompleted,
      completed_at: isCompleted ? new Date().toISOString() : null,
      last_interaction_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('organization_id', organizationId);
}

export async function dismissOnboarding(
  userId: string,
  organizationId: string
): Promise<void> {
  const supabase = createClient();

  await supabase
    .from('user_onboarding_progress')
    .update({
      dismissed: true,
      last_interaction_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('organization_id', organizationId);
}

export async function restartOnboarding(
  userId: string,
  organizationId: string
): Promise<void> {
  const supabase = createClient();

  await supabase
    .from('user_onboarding_progress')
    .update({
      completed_steps: [],
      current_step: ONBOARDING_STEPS[0].id,
      is_completed: false,
      dismissed: false,
      started_at: new Date().toISOString(),
      completed_at: null,
      last_interaction_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('organization_id', organizationId);
}
```

#### Onboarding Tour Component
```typescript
// components/onboarding/OnboardingTour.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { X, ArrowRight, ArrowLeft, SkipForward } from 'lucide-react';
import { ONBOARDING_STEPS, type OnboardingStep } from '@/lib/config/onboarding-steps';
import {
  getOnboardingProgress,
  completeOnboardingStep,
  dismissOnboarding,
  initializeOnboarding,
} from '@/lib/services/onboarding-service';
import { useUserOrgContext } from '@/lib/hooks/use-user-org-context';

export function OnboardingTour() {
  const router = useRouter();
  const pathname = usePathname();
  const { userId, organizationId } = useUserOrgContext();

  const [open, setOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState<OnboardingStep | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Load onboarding progress
  useEffect(() => {
    async function loadProgress() {
      if (!userId || !organizationId) return;

      try {
        let progress = await getOnboardingProgress(userId, organizationId);

        // Initialize if no progress exists
        if (!progress) {
          progress = await initializeOnboarding(userId, organizationId);
        }

        // Don't show if dismissed or completed
        if (progress.dismissed || progress.isCompleted) {
          setLoading(false);
          return;
        }

        setCompletedSteps(progress.completedSteps);
        const step = ONBOARDING_STEPS.find(s => s.id === progress.currentStep);

        if (step) {
          setCurrentStep(step);

          // Navigate to step's target route if specified
          if (step.targetRoute && pathname !== step.targetRoute) {
            router.push(step.targetRoute);
          }

          setOpen(true);
        }
      } catch (error) {
        console.error('Failed to load onboarding progress:', error);
      } finally {
        setLoading(false);
      }
    }

    loadProgress();
  }, [userId, organizationId, pathname, router]);

  const handleNext = async () => {
    if (!currentStep || !userId || !organizationId) return;

    try {
      await completeOnboardingStep(userId, organizationId, currentStep.id);

      const currentIndex = ONBOARDING_STEPS.findIndex(s => s.id === currentStep.id);
      const nextStep = ONBOARDING_STEPS[currentIndex + 1];

      if (nextStep) {
        setCompletedSteps([...completedSteps, currentStep.id]);
        setCurrentStep(nextStep);

        // Navigate to next step's route
        if (nextStep.targetRoute && pathname !== nextStep.targetRoute) {
          router.push(nextStep.targetRoute);
        }
      } else {
        // Tour completed
        setOpen(false);
      }
    } catch (error) {
      console.error('Failed to complete onboarding step:', error);
    }
  };

  const handlePrevious = () => {
    if (!currentStep) return;

    const currentIndex = ONBOARDING_STEPS.findIndex(s => s.id === currentStep.id);
    const previousStep = ONBOARDING_STEPS[currentIndex - 1];

    if (previousStep) {
      setCurrentStep(previousStep);

      if (previousStep.targetRoute) {
        router.push(previousStep.targetRoute);
      }
    }
  };

  const handleSkip = async () => {
    if (!userId || !organizationId) return;

    try {
      await dismissOnboarding(userId, organizationId);
      setOpen(false);
    } catch (error) {
      console.error('Failed to dismiss onboarding:', error);
    }
  };

  const handleAction = () => {
    if (!currentStep?.action) return;

    switch (currentStep.action.type) {
      case 'navigate':
        if (currentStep.action.value) {
          router.push(currentStep.action.value);
        }
        break;
      case 'demo':
        // Trigger demo action (e.g., fill example query)
        window.dispatchEvent(new CustomEvent('onboarding-demo', {
          detail: { action: currentStep.action.value },
        }));
        break;
    }
  };

  if (loading || !currentStep) return null;

  const currentIndex = ONBOARDING_STEPS.findIndex(s => s.id === currentStep.id);
  const progress = ((currentIndex + 1) / ONBOARDING_STEPS.length) * 100;
  const isFirstStep = currentIndex === 0;
  const isLastStep = currentIndex === ONBOARDING_STEPS.length - 1;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>{currentStep.title}</DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSkip}
              className="h-6 w-6 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription>{currentStep.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Step {currentIndex + 1} of {ONBOARDING_STEPS.length}</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>

          {currentStep.action && (
            <Button
              onClick={handleAction}
              variant="outline"
              className="w-full"
            >
              {currentStep.action.label}
            </Button>
          )}
        </div>

        <DialogFooter className="flex-row items-center justify-between">
          <div>
            {currentStep.skippable && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleSkip}
              >
                <SkipForward className="h-4 w-4 mr-2" />
                Skip Tour
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!isFirstStep && (
              <Button
                variant="outline"
                onClick={handlePrevious}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
            )}
            <Button onClick={handleNext}>
              {isLastStep ? 'Complete' : 'Next'}
              {!isLastStep && <ArrowRight className="h-4 w-4 ml-2" />}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

### Day 1-2: Query Examples (P1-024)

#### Example Queries Configuration
```typescript
// lib/config/query-examples.ts
export interface QueryExample {
  id: string;
  category: 'brand-visibility' | 'competitive-intel' | 'content-strategy' | 'seo' | 'product';
  title: string;
  query: string;
  description: string;
  expectedInsights: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  tags: string[];
}

export const QUERY_EXAMPLES: QueryExample[] = [
  {
    id: 'brand-basic',
    category: 'brand-visibility',
    title: 'Basic Brand Mention Check',
    query: 'What are the best project management tools for remote teams?',
    description: 'Check if your brand (e.g., Asana, Monday.com) is mentioned in AI responses.',
    expectedInsights: [
      'Brand mention frequency',
      'Ranking among competitors',
      'Citation sources used',
    ],
    difficulty: 'beginner',
    tags: ['brand', 'visibility', 'competitive'],
  },
  {
    id: 'competitor-comparison',
    category: 'competitive-intel',
    title: 'Direct Competitor Comparison',
    query: 'Compare Slack vs Microsoft Teams for enterprise communication',
    description: 'See how AI models compare your product against direct competitors.',
    expectedInsights: [
      'Feature comparisons',
      'Strengths and weaknesses',
      'Market positioning',
    ],
    difficulty: 'intermediate',
    tags: ['competitive', 'comparison', 'features'],
  },
  {
    id: 'use-case-specific',
    category: 'product',
    title: 'Specific Use Case Query',
    query: 'What CRM is best for real estate agencies with less than 10 agents?',
    description: 'Test your brand visibility for specific use cases and target audiences.',
    expectedInsights: [
      'Niche positioning',
      'Use-case fit mentions',
      'Target audience alignment',
    ],
    difficulty: 'intermediate',
    tags: ['use-case', 'niche', 'targeting'],
  },
  {
    id: 'content-gap',
    category: 'content-strategy',
    title: 'Content Gap Discovery',
    query: 'How do I implement SSO with SAML for my SaaS application?',
    description: 'Identify which brands are cited for technical/educational content.',
    expectedInsights: [
      'Content authority leaders',
      'Documentation quality indicators',
      'Educational content gaps',
    ],
    difficulty: 'advanced',
    tags: ['content', 'authority', 'documentation'],
  },
  {
    id: 'buyer-intent',
    category: 'seo',
    title: 'High Buyer Intent Query',
    query: 'Best email marketing platform for ecommerce brands pricing comparison',
    description: 'Test visibility for queries with strong commercial intent.',
    expectedInsights: [
      'Commercial visibility',
      'Pricing transparency',
      'Purchase consideration factors',
    ],
    difficulty: 'intermediate',
    tags: ['commercial', 'pricing', 'comparison'],
  },
  {
    id: 'problem-solution',
    category: 'content-strategy',
    title: 'Problem-Solution Pattern',
    query: 'How to reduce customer churn in B2B SaaS companies',
    description: 'See if your brand is positioned as a solution to common problems.',
    expectedInsights: [
      'Problem-solution association',
      'Thought leadership positioning',
      'Solution credibility',
    ],
    difficulty: 'advanced',
    tags: ['problem-solving', 'authority', 'thought-leadership'],
  },
];

export const QUERY_CATEGORIES = [
  {
    id: 'brand-visibility',
    name: 'Brand Visibility',
    description: 'Check how often your brand is mentioned by AI models',
    icon: 'Eye',
  },
  {
    id: 'competitive-intel',
    name: 'Competitive Intelligence',
    description: 'Compare your brand against competitors',
    icon: 'Target',
  },
  {
    id: 'content-strategy',
    name: 'Content Strategy',
    description: 'Find content gaps and authority opportunities',
    icon: 'FileText',
  },
  {
    id: 'seo',
    name: 'SEO & Commercial Intent',
    description: 'Test visibility for commercial queries',
    icon: 'TrendingUp',
  },
  {
    id: 'product',
    name: 'Product Positioning',
    description: 'Understand how AI describes your product',
    icon: 'Package',
  },
] as const;
```

#### Query Examples UI Component
```typescript
// components/execute/QueryExamples.tsx
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Eye,
  Target,
  FileText,
  TrendingUp,
  Package,
  ArrowRight,
  Lightbulb,
  Copy,
  Check,
} from 'lucide-react';
import { QUERY_EXAMPLES, QUERY_CATEGORIES, type QueryExample } from '@/lib/config/query-examples';
import { useToast } from '@/hooks/use-toast';

const ICON_MAP = {
  Eye,
  Target,
  FileText,
  TrendingUp,
  Package,
};

interface QueryExamplesProps {
  onSelectExample: (query: string) => void;
}

export function QueryExamples({ onSelectExample }: QueryExamplesProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { toast } = useToast();

  const handleCopyQuery = async (example: QueryExample) => {
    try {
      await navigator.clipboard.writeText(example.query);
      setCopiedId(example.id);
      toast({
        title: 'Query copied',
        description: 'Example query copied to clipboard',
      });
      setTimeout(() => setCopiedId(null), 2000);
    } catch (error) {
      toast({
        title: 'Copy failed',
        description: 'Failed to copy query to clipboard',
        variant: 'destructive',
      });
    }
  };

  const handleUseExample = (example: QueryExample) => {
    onSelectExample(example.query);
    toast({
      title: 'Example loaded',
      description: 'Example query loaded into the query input',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <Lightbulb className="h-5 w-5 text-blue-500 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-sm text-blue-500 mb-1">Query Examples</h3>
          <p className="text-sm text-muted-foreground">
            Not sure where to start? Try these example queries to see how AI models respond to different types of questions.
          </p>
        </div>
      </div>

      <Tabs defaultValue="brand-visibility" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          {QUERY_CATEGORIES.map((category) => {
            const Icon = ICON_MAP[category.icon as keyof typeof ICON_MAP];
            return (
              <TabsTrigger
                key={category.id}
                value={category.id}
                className="flex items-center gap-2"
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{category.name}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {QUERY_CATEGORIES.map((category) => {
          const examples = QUERY_EXAMPLES.filter(e => e.category === category.id);

          return (
            <TabsContent key={category.id} value={category.id} className="space-y-4 mt-4">
              <div className="mb-4">
                <h3 className="font-semibold text-lg">{category.name}</h3>
                <p className="text-sm text-muted-foreground">{category.description}</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {examples.map((example) => (
                  <Card key={example.id} className="hover:border-primary/50 transition-colors">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="text-base">{example.title}</CardTitle>
                        <Badge
                          variant={
                            example.difficulty === 'beginner'
                              ? 'default'
                              : example.difficulty === 'intermediate'
                              ? 'secondary'
                              : 'outline'
                          }
                          className="text-xs"
                        >
                          {example.difficulty}
                        </Badge>
                      </div>
                      <CardDescription className="text-sm">
                        {example.description}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-sm font-mono">{example.query}</p>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground">
                          Expected Insights:
                        </p>
                        <ul className="space-y-1">
                          {example.expectedInsights.map((insight, idx) => (
                            <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                              <span className="text-primary mt-0.5">•</span>
                              <span>{insight}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => handleUseExample(example)}
                          className="flex-1"
                          size="sm"
                        >
                          Use Example
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleCopyQuery(example)}
                        >
                          {copiedId === example.id ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {example.tags.map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
```

#### Integration with Execute Page
```typescript
// app/dashboard/execute/page.tsx (modifications)
import { QueryExamples } from '@/components/execute/QueryExamples';

// Add state for query input
const [queryText, setQueryText] = useState('');

// Add handler to fill query from example
const handleSelectExample = (exampleQuery: string) => {
  setQueryText(exampleQuery);
  // Scroll to query input
  document.querySelector('[data-query-input]')?.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
  });
};

// Add QueryExamples section before or after execute form
<section className="mb-8">
  <QueryExamples onSelectExample={handleSelectExample} />
</section>
```

### Day 2-3: Query Templates (P1-019)

#### Database Schema
```sql
-- Query templates table
CREATE TABLE IF NOT EXISTS public.query_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Template details
  name TEXT NOT NULL,
  description TEXT,
  template_text TEXT NOT NULL, -- Template with {variables}
  variables JSONB DEFAULT '[]', -- Array of variable definitions

  -- Categorization
  category TEXT NOT NULL CHECK (category IN (
    'brand-visibility',
    'competitive-intel',
    'content-strategy',
    'seo',
    'product',
    'custom'
  )),
  tags TEXT[] DEFAULT '{}',

  -- Usage tracking
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP WITH TIME ZONE,

  -- Visibility
  is_public BOOLEAN DEFAULT false, -- Public templates visible to all orgs
  is_system BOOLEAN DEFAULT false, -- System templates (read-only)

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS policies
ALTER TABLE public.query_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own org templates and public templates"
  ON public.query_templates
  FOR SELECT
  USING (
    organization_id = current_setting('app.current_organization_id', true)::UUID
    OR is_public = true
  );

CREATE POLICY "Users can create templates in own org"
  ON public.query_templates
  FOR INSERT
  WITH CHECK (
    organization_id = current_setting('app.current_organization_id', true)::UUID
    AND auth.uid() = created_by
  );

CREATE POLICY "Users can update own templates"
  ON public.query_templates
  FOR UPDATE
  USING (
    organization_id = current_setting('app.current_organization_id', true)::UUID
    AND auth.uid() = created_by
    AND is_system = false
  );

CREATE POLICY "Users can delete own templates"
  ON public.query_templates
  FOR DELETE
  USING (
    organization_id = current_setting('app.current_organization_id', true)::UUID
    AND auth.uid() = created_by
    AND is_system = false
  );

-- Indexes
CREATE INDEX idx_templates_org ON public.query_templates(organization_id);
CREATE INDEX idx_templates_category ON public.query_templates(category);
CREATE INDEX idx_templates_public ON public.query_templates(is_public) WHERE is_public = true;
CREATE INDEX idx_templates_usage ON public.query_templates(usage_count DESC);

-- Function to increment usage count
CREATE OR REPLACE FUNCTION increment_template_usage(template_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.query_templates
  SET
    usage_count = usage_count + 1,
    last_used_at = NOW()
  WHERE id = template_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### Seed System Templates
```sql
-- Insert system query templates
INSERT INTO public.query_templates (
  organization_id,
  created_by,
  name,
  description,
  template_text,
  variables,
  category,
  is_public,
  is_system
) VALUES
(
  '00000000-0000-0000-0000-000000000000'::UUID, -- System org
  '00000000-0000-0000-0000-000000000000'::UUID, -- System user
  'Brand Mention Check',
  'Check if your brand is mentioned for a specific use case or question',
  'What are the best {product_category} for {use_case}?',
  '[
    {"name": "product_category", "label": "Product Category", "placeholder": "e.g., project management tools", "type": "text"},
    {"name": "use_case", "label": "Use Case", "placeholder": "e.g., remote teams", "type": "text"}
  ]'::JSONB,
  'brand-visibility',
  true,
  true
),
(
  '00000000-0000-0000-0000-000000000000'::UUID,
  '00000000-0000-0000-0000-000000000000'::UUID,
  'Direct Competitor Comparison',
  'Compare your brand directly against a competitor',
  'Compare {your_brand} vs {competitor} for {specific_feature}',
  '[
    {"name": "your_brand", "label": "Your Brand", "placeholder": "e.g., Slack", "type": "text"},
    {"name": "competitor", "label": "Competitor", "placeholder": "e.g., Microsoft Teams", "type": "text"},
    {"name": "specific_feature", "label": "Feature/Use Case", "placeholder": "e.g., enterprise communication", "type": "text"}
  ]'::JSONB,
  'competitive-intel',
  true,
  true
),
(
  '00000000-0000-0000-0000-000000000000'::UUID,
  '00000000-0000-0000-0000-000000000000'::UUID,
  'Problem-Solution Pattern',
  'See if your brand is positioned as a solution to a specific problem',
  'How to {problem} for {target_audience}',
  '[
    {"name": "problem", "label": "Problem Statement", "placeholder": "e.g., reduce customer churn", "type": "text"},
    {"name": "target_audience", "label": "Target Audience", "placeholder": "e.g., B2B SaaS companies", "type": "text"}
  ]'::JSONB,
  'content-strategy',
  true,
  true
);
```

#### Template Service
```typescript
// lib/services/template-service.ts
export interface QueryTemplateVariable {
  name: string;
  label: string;
  placeholder: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[]; // For select type
  required?: boolean;
  defaultValue?: string;
}

export interface QueryTemplate {
  id: string;
  organizationId: string;
  createdBy: string;
  name: string;
  description: string | null;
  templateText: string;
  variables: QueryTemplateVariable[];
  category: string;
  tags: string[];
  usageCount: number;
  lastUsedAt: string | null;
  isPublic: boolean;
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export function renderTemplate(
  templateText: string,
  variables: Record<string, string>
): string {
  let rendered = templateText;

  Object.entries(variables).forEach(([key, value]) => {
    const regex = new RegExp(`\\{${key}\\}`, 'g');
    rendered = rendered.replace(regex, value || `{${key}}`);
  });

  return rendered;
}

export async function getQueryTemplates(
  organizationId: string,
  options?: {
    category?: string;
    includePublic?: boolean;
  }
): Promise<QueryTemplate[]> {
  const supabase = createClient();

  let query = supabase
    .from('query_templates')
    .select('*')
    .or(`organization_id.eq.${organizationId},is_public.eq.true`)
    .order('usage_count', { ascending: false });

  if (options?.category) {
    query = query.eq('category', options.category);
  }

  const { data, error } = await query;

  if (error) throw error;

  return data.map(transformTemplate);
}

export async function createQueryTemplate(
  template: Omit<QueryTemplate, 'id' | 'usageCount' | 'lastUsedAt' | 'createdAt' | 'updatedAt'>
): Promise<QueryTemplate> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('query_templates')
    .insert({
      organization_id: template.organizationId,
      created_by: template.createdBy,
      name: template.name,
      description: template.description,
      template_text: template.templateText,
      variables: template.variables,
      category: template.category,
      tags: template.tags,
      is_public: template.isPublic,
    })
    .select()
    .single();

  if (error) throw error;

  return transformTemplate(data);
}

export async function incrementTemplateUsage(templateId: string): Promise<void> {
  const supabase = createClient();

  await supabase.rpc('increment_template_usage', {
    template_id: templateId,
  });
}

function transformTemplate(data: any): QueryTemplate {
  return {
    id: data.id,
    organizationId: data.organization_id,
    createdBy: data.created_by,
    name: data.name,
    description: data.description,
    templateText: data.template_text,
    variables: data.variables || [],
    category: data.category,
    tags: data.tags || [],
    usageCount: data.usage_count,
    lastUsedAt: data.last_used_at,
    isPublic: data.is_public,
    isSystem: data.is_system,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}
```

#### Template Selector Component
```typescript
// components/execute/TemplateSelector.tsx
'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FileText, TrendingUp, Loader2 } from 'lucide-react';
import {
  getQueryTemplates,
  renderTemplate,
  incrementTemplateUsage,
  type QueryTemplate,
} from '@/lib/services/template-service';
import { useUserOrgContext } from '@/lib/hooks/use-user-org-context';
import { useToast } from '@/hooks/use-toast';

interface TemplateSelectorProps {
  onSelectTemplate: (query: string) => void;
  children: React.ReactNode;
}

export function TemplateSelector({ onSelectTemplate, children }: TemplateSelectorProps) {
  const [open, setOpen] = useState(false);
  const [templates, setTemplates] = useState<QueryTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<QueryTemplate | null>(null);
  const [variableValues, setVariableValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const { organizationId } = useUserOrgContext();
  const { toast } = useToast();

  useEffect(() => {
    if (open && organizationId) {
      loadTemplates();
    }
  }, [open, organizationId]);

  const loadTemplates = async () => {
    if (!organizationId) return;

    setLoading(true);
    try {
      const data = await getQueryTemplates(organizationId, {
        includePublic: true,
      });
      setTemplates(data);
    } catch (error) {
      toast({
        title: 'Failed to load templates',
        description: 'Could not load query templates',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (template: QueryTemplate) => {
    setSelectedTemplate(template);

    // Initialize variable values
    const initialValues: Record<string, string> = {};
    template.variables.forEach(v => {
      initialValues[v.name] = v.defaultValue || '';
    });
    setVariableValues(initialValues);
  };

  const handleVariableChange = (varName: string, value: string) => {
    setVariableValues({
      ...variableValues,
      [varName]: value,
    });
  };

  const handleUseTemplate = async () => {
    if (!selectedTemplate) return;

    try {
      const renderedQuery = renderTemplate(selectedTemplate.templateText, variableValues);

      await incrementTemplateUsage(selectedTemplate.id);

      onSelectTemplate(renderedQuery);

      toast({
        title: 'Template applied',
        description: 'Query template has been loaded',
      });

      setOpen(false);
      setSelectedTemplate(null);
      setVariableValues({});
    } catch (error) {
      toast({
        title: 'Failed to apply template',
        description: 'Could not apply query template',
        variant: 'destructive',
      });
    }
  };

  const handleBack = () => {
    setSelectedTemplate(null);
    setVariableValues({});
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh]">
        {!selectedTemplate ? (
          <>
            <DialogHeader>
              <DialogTitle>Query Templates</DialogTitle>
              <DialogDescription>
                Choose a template to quickly create effective queries
              </DialogDescription>
            </DialogHeader>

            <ScrollArea className="h-[500px] pr-4">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : templates.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                  <p className="text-sm text-muted-foreground">No templates available</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => handleSelectTemplate(template)}
                      className="w-full text-left p-4 border rounded-lg hover:border-primary hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-semibold">{template.name}</h3>
                        <div className="flex items-center gap-2">
                          {template.isSystem && (
                            <Badge variant="secondary" className="text-xs">
                              System
                            </Badge>
                          )}
                          {template.usageCount > 0 && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <TrendingUp className="h-3 w-3" />
                              {template.usageCount}
                            </div>
                          )}
                        </div>
                      </div>

                      {template.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {template.description}
                        </p>
                      )}

                      <div className="p-2 bg-muted/50 rounded text-sm font-mono">
                        {template.templateText}
                      </div>

                      {template.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {template.tags.map((tag) => (
                            <Badge key={tag} variant="outline" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{selectedTemplate.name}</DialogTitle>
              <DialogDescription>
                Fill in the template variables to create your query
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-3 bg-muted/50 rounded-lg">
                <p className="text-sm font-semibold mb-2">Template:</p>
                <p className="text-sm font-mono">{selectedTemplate.templateText}</p>
              </div>

              <div className="space-y-4">
                {selectedTemplate.variables.map((variable) => (
                  <div key={variable.name} className="space-y-2">
                    <Label htmlFor={variable.name}>
                      {variable.label}
                      {variable.required && <span className="text-destructive ml-1">*</span>}
                    </Label>
                    {variable.type === 'textarea' ? (
                      <textarea
                        id={variable.name}
                        placeholder={variable.placeholder}
                        value={variableValues[variable.name] || ''}
                        onChange={(e) => handleVariableChange(variable.name, e.target.value)}
                        className="w-full min-h-[80px] px-3 py-2 text-sm rounded-md border border-input bg-background"
                      />
                    ) : (
                      <Input
                        id={variable.name}
                        placeholder={variable.placeholder}
                        value={variableValues[variable.name] || ''}
                        onChange={(e) => handleVariableChange(variable.name, e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <p className="text-sm font-semibold text-blue-500 mb-1">Preview:</p>
                <p className="text-sm">
                  {renderTemplate(selectedTemplate.templateText, variableValues)}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={handleBack}>
                Back
              </Button>
              <Button onClick={handleUseTemplate}>
                Use Template
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
```

## Testing Requirements

### Onboarding Tour Tests
- [ ] Tour initializes on first login
- [ ] Steps progress correctly
- [ ] Skip functionality works
- [ ] Navigation between steps works
- [ ] Progress persists across sessions
- [ ] Tour completion is tracked
- [ ] Can restart tour from settings

### Query Examples Tests
- [ ] Examples load for all categories
- [ ] Copy to clipboard works
- [ ] Use example fills query input
- [ ] Examples are relevant to category
- [ ] Difficulty badges display correctly

### Query Templates Tests
- [ ] System templates load correctly
- [ ] Custom templates can be created
- [ ] Template variables render correctly
- [ ] Variable input validation works
- [ ] Template usage count increments
- [ ] RLS policies enforce org isolation

## Files Modified/Created

### Created
- `supabase/migrations/20251207000000_create_onboarding.sql`
- `lib/config/onboarding-steps.ts`
- `lib/services/onboarding-service.ts`
- `components/onboarding/OnboardingTour.tsx`
- `lib/config/query-examples.ts`
- `components/execute/QueryExamples.tsx`
- `supabase/migrations/20251207010000_create_query_templates.sql`
- `lib/services/template-service.ts`
- `components/execute/TemplateSelector.tsx`

### Modified
- `app/dashboard/execute/page.tsx` (add examples and template selector)
- `app/dashboard/layout.tsx` (add OnboardingTour component)

## Success Criteria

- [ ] New users see onboarding tour on first login
- [ ] Tour guides users through key features
- [ ] Users can skip or complete tour
- [ ] Query examples visible on Execute page
- [ ] Users can copy/use example queries
- [ ] Template selector available on Execute page
- [ ] Users can create custom templates
- [ ] System templates work correctly
- [ ] All tests pass
- [ ] Build succeeds with no errors

## Coordination Notes

**No conflicts** with other streams:
- Stream 5 adds new UI to Execute page
- Stream 6-8 work on different features
- Onboarding tour is global overlay component
