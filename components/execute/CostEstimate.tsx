/**
 * Cost Estimate Component
 * Displays estimated cost before query execution
 * P1-022: Cost Estimation Before Execution
 */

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
import {
  estimateQueryCost,
  formatCost,
  type TotalCostEstimate,
} from '@/lib/services/cost-estimation-service';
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
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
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
            {estimate.byProvider.map(
              ({
                provider,
                model,
                estimatedCost,
                estimatedInputTokens,
                estimatedOutputTokens,
                breakdown,
              }) => (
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
                            <p>
                              Input: {estimatedInputTokens} tokens (
                              {formatCost(breakdown.inputCost)})
                            </p>
                            <p>
                              Output: ~{estimatedOutputTokens} tokens (
                              {formatCost(breakdown.outputCost)})
                            </p>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
              )
            )}
          </div>
        </div>

        {estimate.confidence !== 'high' && (
          <div className="flex items-start gap-2 p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-500">Estimate Uncertainty</p>
              <p className="text-xs text-muted-foreground mt-1">
                Actual costs may vary based on response length and complexity. This is a rough
                estimate.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

