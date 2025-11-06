# Stream 7: Query Enhancements

**Status:** Planning
**Priority:** P1 (High Priority)
**Estimated Duration:** 2-3 days
**Dependencies:** None
**Assigned Agent:** Agent 7

## Overview

Stream 7 enhances the query execution experience with cost estimation before execution and citation quality indicators for better data reliability assessment.

## Features in Stream

### P1-022: Cost Estimation Before Execution
- **Priority:** P1
- **Complexity:** Medium (2-4 hours)
- **Impact:** High - Users may incur unexpected costs

### P1-017: Citation Quality Indicators
- **Priority:** P1
- **Complexity:** Medium-High (6-8 hours)
- **Impact:** High - Users can't assess citation quality

## Implementation Plan

### Day 1: Cost Estimation (P1-022)

#### Cost Estimation Service
```typescript
// lib/services/cost-estimation-service.ts
import { LLMProvider } from '@/lib/api/llm-client-base';

// Token cost per 1M tokens (updated regularly)
const MODEL_COSTS = {
  claude: {
    'claude-3-5-sonnet-20241022': { input: 3.0, output: 15.0 },
    'claude-3-5-haiku-20241022': { input: 0.8, output: 4.0 },
  },
  gpt4: {
    'gpt-4-turbo': { input: 10.0, output: 30.0 },
    'gpt-4o': { input: 2.5, output: 10.0 },
    'gpt-4o-mini': { input: 0.15, output: 0.6 },
  },
  gemini: {
    'gemini-1.5-pro': { input: 1.25, output: 5.0 },
    'gemini-1.5-flash': { input: 0.075, output: 0.3 },
  },
  perplexity: {
    'sonar-pro': { input: 3.0, output: 15.0 },
    'sonar': { input: 1.0, output: 1.0 },
  },
} as const;

export interface CostEstimate {
  provider: LLMProvider;
  model: string;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCost: number;
  breakdown: {
    inputCost: number;
    outputCost: number;
  };
}

export interface TotalCostEstimate {
  total: number;
  byProvider: CostEstimate[];
  confidence: 'low' | 'medium' | 'high';
  notes: string[];
}

/**
 * Estimate cost for query execution
 */
export function estimateQueryCost(
  queryText: string,
  providers: LLMProvider[],
  options?: {
    models?: Partial<Record<LLMProvider, string>>;
    expectedOutputLength?: 'short' | 'medium' | 'long';
  }
): TotalCostEstimate {
  const estimates: CostEstimate[] = [];
  const notes: string[] = [];

  // Estimate input tokens (rough approximation: 1 token ≈ 4 characters)
  const estimatedInputTokens = Math.ceil(queryText.length / 4);

  // Estimate output tokens based on expected length
  const outputMultiplier = {
    short: 50,    // ~50-200 tokens
    medium: 300,  // ~200-500 tokens
    long: 800,    // ~500-1500 tokens
  };
  const estimatedOutputTokens = outputMultiplier[options?.expectedOutputLength || 'medium'];

  providers.forEach(provider => {
    const providerCosts = MODEL_COSTS[provider];
    const model = options?.models?.[provider] || Object.keys(providerCosts)[0];
    const modelCost = providerCosts[model as keyof typeof providerCosts];

    if (!modelCost) {
      notes.push(`Unknown model cost for ${provider}:${model}`);
      return;
    }

    const inputCost = (estimatedInputTokens / 1_000_000) * modelCost.input;
    const outputCost = (estimatedOutputTokens / 1_000_000) * modelCost.output;
    const total = inputCost + outputCost;

    estimates.push({
      provider,
      model,
      estimatedInputTokens,
      estimatedOutputTokens,
      estimatedCost: total,
      breakdown: {
        inputCost,
        outputCost,
      },
    });
  });

  const totalCost = estimates.reduce((sum, e) => sum + e.estimatedCost, 0);

  // Determine confidence level
  let confidence: 'low' | 'medium' | 'high' = 'high';
  if (!options?.expectedOutputLength) {
    confidence = 'medium';
    notes.push('Output length assumed to be medium');
  }
  if (queryText.length < 20) {
    confidence = 'low';
    notes.push('Very short query - output length highly variable');
  }

  return {
    total: totalCost,
    byProvider: estimates,
    confidence,
    notes,
  };
}

/**
 * Get current model costs
 */
export function getModelCosts() {
  return MODEL_COSTS;
}

/**
 * Format cost for display
 */
export function formatCost(cost: number): string {
  if (cost < 0.0001) return '<$0.0001';
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  if (cost < 1) return `$${cost.toFixed(3)}`;
  return `$${cost.toFixed(2)}`;
}
```

#### Cost Estimate Component
```typescript
// components/execute/CostEstimate.tsx
'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { DollarSign, Info, AlertTriangle } from 'lucide-react';
import { estimateQueryCost, formatCost, type TotalCostEstimate } from '@/lib/services/cost-estimation-service';
import { LLMProvider } from '@/lib/api/llm-client-base';

const PROVIDER_COLORS: Record<LLMProvider, string> = {
  claude: 'bg-blue-500',
  gemini: 'bg-green-500',
  gpt4: 'bg-purple-500',
  perplexity: 'bg-orange-500',
};

const PROVIDER_NAMES: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

interface CostEstimateProps {
  queryText: string;
  providers: LLMProvider[];
  models?: Partial<Record<LLMProvider, string>>;
  expectedOutputLength?: 'short' | 'medium' | 'long';
}

export function CostEstimate({
  queryText,
  providers,
  models,
  expectedOutputLength,
}: CostEstimateProps) {
  const estimate = useMemo(
    () => estimateQueryCost(queryText, providers, { models, expectedOutputLength }),
    [queryText, providers, models, expectedOutputLength]
  );

  if (!queryText || providers.length === 0) {
    return null;
  }

  const confidenceBadgeVariant = {
    low: 'destructive',
    medium: 'secondary',
    high: 'default',
  } as const;

  return (
    <Card className="border-blue-500/20 bg-blue-500/5">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-blue-500" />
            <CardTitle className="text-base">Estimated Cost</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={confidenceBadgeVariant[estimate.confidence]}>
              {estimate.confidence} confidence
            </Badge>
            {estimate.notes.length > 0 && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <ul className="text-xs space-y-1">
                      {estimate.notes.map((note, idx) => (
                        <li key={idx}>• {note}</li>
                      ))}
                    </ul>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
        <CardDescription>
          Estimated cost for {providers.length} provider{providers.length > 1 ? 's' : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Total Cost */}
        <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
          <span className="text-sm font-medium">Total Estimated Cost</span>
          <span className="text-2xl font-bold text-blue-500">
            {formatCost(estimate.total)}
          </span>
        </div>

        {/* Per-Provider Breakdown */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-muted-foreground">By Provider</h4>
          <div className="space-y-2">
            {estimate.byProvider.map(({ provider, model, estimatedCost, estimatedInputTokens, estimatedOutputTokens, breakdown }) => (
              <div
                key={provider}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${PROVIDER_COLORS[provider]}`} />
                  <div>
                    <p className="text-sm font-medium">{PROVIDER_NAMES[provider]}</p>
                    <p className="text-xs text-muted-foreground">{model}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{formatCost(estimatedCost)}</p>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-xs text-muted-foreground cursor-help">
                          ~{estimatedInputTokens + estimatedOutputTokens} tokens
                        </p>
                      </TooltipTrigger>
                      <TooltipContent>
                        <div className="text-xs space-y-1">
                          <p>Input: {estimatedInputTokens} tokens ({formatCost(breakdown.inputCost)})</p>
                          <p>Output: ~{estimatedOutputTokens} tokens ({formatCost(breakdown.outputCost)})</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
              </div>
            ))}
          </div>
        </div>

        {estimate.confidence !== 'high' && (
          <div className="flex items-start gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-500">Estimate Uncertainty</p>
              <p className="text-xs text-muted-foreground mt-1">
                Actual costs may vary based on response length and complexity. This is a rough estimate.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
```

#### Integration with Execute Page
```typescript
// app/dashboard/execute/page.tsx (modifications)
import { CostEstimate } from '@/components/execute/CostEstimate';

// Add state for output length selection
const [expectedOutputLength, setExpectedOutputLength] = useState<'short' | 'medium' | 'long'>('medium');

// Add CostEstimate component before execute button
<CostEstimate
  queryText={queryText}
  providers={selectedProviders}
  models={selectedModels}
  expectedOutputLength={expectedOutputLength}
/>

// Add output length selector
<div className="space-y-2">
  <Label>Expected Response Length</Label>
  <Select value={expectedOutputLength} onValueChange={setExpectedOutputLength}>
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="short">Short (~50-200 tokens)</SelectItem>
      <SelectItem value="medium">Medium (~200-500 tokens)</SelectItem>
      <SelectItem value="long">Long (~500-1500 tokens)</SelectItem>
    </SelectContent>
  </Select>
</div>
```

### Day 1-3: Citation Quality Indicators (P1-017)

#### Citation Quality Service
```typescript
// lib/services/citation-quality-service.ts
import { createClient } from '@/lib/supabase/server';

export interface CitationQualityScore {
  citationId: string;
  url: string;
  domain: string;

  // Quality indicators
  domainAuthority: number | null; // 0-100 (from external API or internal metrics)
  verificationStatus: 'valid' | 'invalid' | 'inaccessible' | 'unverified';
  isVerified: boolean;

  // Content quality signals
  hasTitle: boolean;
  hasSnippet: boolean;
  hasHTTPS: boolean;

  // Citation patterns
  citationCount: number; // How many times this domain/URL has been cited
  recency: 'recent' | 'moderate' | 'old' | 'unknown'; // Last time cited

  // Calculated quality score
  qualityScore: number; // 0-100
  qualityGrade: 'excellent' | 'good' | 'fair' | 'poor';

  // Recommendations
  trustworthy: boolean;
  warnings: string[];
}

/**
 * Calculate citation quality score
 */
export async function calculateCitationQuality(
  citationId: string
): Promise<CitationQualityScore> {
  const supabase = await createClient();

  // Fetch citation with verification status
  const { data: citation, error } = await supabase
    .from('citations')
    .select('*')
    .eq('id', citationId)
    .single();

  if (error || !citation) {
    throw new Error('Citation not found');
  }

  // Count how many times this domain has been cited
  const { count: domainCitationCount } = await supabase
    .from('citations')
    .select('id', { count: 'exact', head: true })
    .eq('domain', citation.domain);

  // Count how many times this exact URL has been cited
  const { count: urlCitationCount } = await supabase
    .from('citations')
    .select('id', { count: 'exact', head: true })
    .eq('url', citation.url);

  // Check domain quality signals
  const hasHTTPS = citation.url.startsWith('https://');
  const hasTitle = !!citation.title;
  const hasSnippet = !!citation.snippet;

  // Calculate quality score (0-100)
  let qualityScore = 0;

  // Verification status (40 points)
  if (citation.verification_status === 'valid') {
    qualityScore += 40;
  } else if (citation.verification_status === 'unverified') {
    qualityScore += 20;
  }

  // HTTPS (10 points)
  if (hasHTTPS) {
    qualityScore += 10;
  }

  // Has metadata (20 points)
  if (hasTitle) qualityScore += 10;
  if (hasSnippet) qualityScore += 10;

  // Citation frequency (30 points)
  const citationFrequencyScore = Math.min(30, (domainCitationCount || 0) * 2);
  qualityScore += citationFrequencyScore;

  // Determine grade
  let qualityGrade: 'excellent' | 'good' | 'fair' | 'poor';
  if (qualityScore >= 80) qualityGrade = 'excellent';
  else if (qualityScore >= 60) qualityGrade = 'good';
  else if (qualityScore >= 40) qualityGrade = 'fair';
  else qualityGrade = 'poor';

  // Generate warnings
  const warnings: string[] = [];
  if (!hasHTTPS) warnings.push('Not using HTTPS');
  if (!citation.verified) warnings.push('Not verified');
  if (citation.verification_status === 'invalid') warnings.push('URL is invalid');
  if (citation.verification_status === 'inaccessible') warnings.push('URL is not accessible');
  if (!hasTitle && !hasSnippet) warnings.push('Missing metadata');

  const trustworthy = qualityScore >= 60 && citation.verification_status === 'valid';

  return {
    citationId: citation.id,
    url: citation.url,
    domain: citation.domain,
    domainAuthority: null, // TODO: Integrate with domain authority API
    verificationStatus: citation.verification_status || 'unverified',
    isVerified: citation.verified || false,
    hasTitle,
    hasSnippet,
    hasHTTPS,
    citationCount: domainCitationCount || 0,
    recency: 'unknown', // TODO: Calculate from created_at
    qualityScore,
    qualityGrade,
    trustworthy,
    warnings,
  };
}

/**
 * Calculate quality scores for multiple citations
 */
export async function calculateBulkCitationQuality(
  citationIds: string[]
): Promise<Map<string, CitationQualityScore>> {
  const results = new Map<string, CitationQualityScore>();

  await Promise.all(
    citationIds.map(async (id) => {
      try {
        const quality = await calculateCitationQuality(id);
        results.set(id, quality);
      } catch (error) {
        console.error(`Failed to calculate quality for citation ${id}:`, error);
      }
    })
  );

  return results;
}
```

#### Citation Quality Badge Component
```typescript
// components/citations/CitationQualityBadge.tsx
'use client';

import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Shield, ShieldCheck, ShieldAlert, ShieldX, AlertTriangle } from 'lucide-react';
import type { CitationQualityScore } from '@/lib/services/citation-quality-service';

interface CitationQualityBadgeProps {
  quality: CitationQualityScore;
  showScore?: boolean;
}

const GRADE_CONFIG = {
  excellent: {
    label: 'Excellent',
    icon: ShieldCheck,
    variant: 'default' as const,
    color: 'text-green-500',
  },
  good: {
    label: 'Good',
    icon: Shield,
    variant: 'secondary' as const,
    color: 'text-blue-500',
  },
  fair: {
    label: 'Fair',
    icon: ShieldAlert,
    variant: 'outline' as const,
    color: 'text-yellow-500',
  },
  poor: {
    label: 'Poor',
    icon: ShieldX,
    variant: 'destructive' as const,
    color: 'text-red-500',
  },
};

export function CitationQualityBadge({ quality, showScore = false }: CitationQualityBadgeProps) {
  const config = GRADE_CONFIG[quality.qualityGrade];
  const Icon = config.icon;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge variant={config.variant} className="gap-1 cursor-help">
            <Icon className={`h-3 w-3 ${config.color}`} />
            {config.label}
            {showScore && ` (${quality.qualityScore})`}
          </Badge>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <div className="space-y-2">
            <div>
              <p className="font-semibold text-sm">Quality Score: {quality.qualityScore}/100</p>
              <p className="text-xs text-muted-foreground">Grade: {config.label}</p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold">Indicators:</p>
              <ul className="text-xs space-y-0.5">
                <li>✓ Verification: {quality.verificationStatus}</li>
                <li>✓ HTTPS: {quality.hasHTTPS ? 'Yes' : 'No'}</li>
                <li>✓ Metadata: {quality.hasTitle && quality.hasSnippet ? 'Complete' : 'Partial'}</li>
                <li>✓ Citations: {quality.citationCount}</li>
              </ul>
            </div>

            {quality.warnings.length > 0 && (
              <div className="space-y-1">
                <p className="text-xs font-semibold text-yellow-500">Warnings:</p>
                <ul className="text-xs space-y-0.5">
                  {quality.warnings.map((warning, idx) => (
                    <li key={idx} className="flex items-start gap-1">
                      <AlertTriangle className="h-3 w-3 text-yellow-500 mt-0.5" />
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs">
              {quality.trustworthy ? (
                <span className="text-green-500">✓ Trustworthy source</span>
              ) : (
                <span className="text-yellow-500">⚠ Use with caution</span>
              )}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
```

#### Update QueryDetailView with Quality Indicators
```typescript
// components/dashboard/analytics/QueryDetailView.tsx (modifications)
import { CitationQualityBadge } from '@/components/citations/CitationQualityBadge';
import { calculateCitationQuality } from '@/lib/services/citation-quality-service';

// Add state for quality scores
const [qualityScores, setQualityScores] = useState<Map<string, CitationQualityScore>>(new Map());

// Load quality scores when component mounts
useEffect(() => {
  const loadQualityScores = async () => {
    const citationIds = query.responses.flatMap(r => r.citations.map(c => c.id));
    const scores = await calculateBulkCitationQuality(citationIds);
    setQualityScores(scores);
  };

  loadQualityScores();
}, [query]);

// In citation card, add quality badge
{qualityScores.has(citation.id) && (
  <CitationQualityBadge quality={qualityScores.get(citation.id)!} />
)}
```

## Testing Requirements

### Cost Estimation Tests
- [ ] Cost estimates calculated correctly for different query lengths
- [ ] All provider costs calculated
- [ ] Confidence levels appropriate
- [ ] Component displays estimates correctly
- [ ] Updates when query/providers change

### Citation Quality Tests
- [ ] Quality scores calculated correctly
- [ ] Verification status considered
- [ ] HTTPS detection works
- [ ] Citation frequency counted accurately
- [ ] Warnings generated appropriately
- [ ] Quality badges display correctly
- [ ] Bulk calculation efficient

## Files Modified/Created

### Created
- `lib/services/cost-estimation-service.ts`
- `components/execute/CostEstimate.tsx`
- `lib/services/citation-quality-service.ts`
- `components/citations/CitationQualityBadge.tsx`

### Modified
- `app/dashboard/execute/page.tsx` (add cost estimate)
- `components/dashboard/analytics/QueryDetailView.tsx` (add quality badges)

## Success Criteria

- [ ] Cost estimates show before query execution
- [ ] Estimates update as query changes
- [ ] Provider-specific costs displayed
- [ ] Citation quality badges visible
- [ ] Quality tooltips show detailed info
- [ ] Warnings displayed for low-quality citations
- [ ] All tests pass
- [ ] Build succeeds with no errors

## Coordination Notes

**No conflicts** with other streams:
- Stream 7 enhances existing query execution and detail views
- Cost estimation is pre-execution feature
- Citation quality is post-execution enhancement
