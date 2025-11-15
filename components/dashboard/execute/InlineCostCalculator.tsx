/**
 * Inline Cost Calculator Component
 * Displays real-time cost estimates inline with provider selection
 * Shows per-provider costs, aggregated totals, and web search cost impact
 */

'use client';

import { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Clock, AlertTriangle } from 'lucide-react';
import {
  estimateQueryCost,
  formatCost,
} from '@/lib/services/cost-estimation-service';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { WebSearchConfig } from '@/components/execute/WebSearchConfigPanel';

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

// Web search costs
const CLAUDE_SEARCH_COST_PER_USE = 0.01; // $0.01 per search
const GEMINI_GROUNDING_COST = 0.035; // $0.035 per query

// Estimated time per provider (seconds)
const PROVIDER_TIME_ESTIMATES: Record<LLMProvider, number> = {
  claude: 5,
  gemini: 4,
  gpt4: 5,
  perplexity: 7,
};

interface InlineCostCalculatorProps {
  queryText: string;
  providers: LLMProvider[];
  webSearchConfig?: WebSearchConfig;
  expectedOutputLength?: 'short' | 'medium' | 'long';
  queryCount?: number; // For batch execution
  showWarning?: boolean; // Show warning if cost exceeds threshold
}

export function InlineCostCalculator({
  queryText,
  providers,
  webSearchConfig,
  expectedOutputLength = 'medium',
  queryCount = 1,
  showWarning = true,
}: InlineCostCalculatorProps) {
  const costEstimate = useMemo(
    () => estimateQueryCost(queryText, providers, { expectedOutputLength }),
    [queryText, providers, expectedOutputLength]
  );

  // Calculate web search costs
  const webSearchCost = useMemo(() => {
    if (!webSearchConfig) return 0;

    let total = 0;
    if (webSearchConfig.claudeEnabled && providers.includes('claude')) {
      total += webSearchConfig.claudeMaxSearches * CLAUDE_SEARCH_COST_PER_USE;
    }
    if (webSearchConfig.geminiEnabled && providers.includes('gemini')) {
      total += GEMINI_GROUNDING_COST;
    }
    return total;
  }, [webSearchConfig, providers]);

  // Calculate per-provider costs with web search
  const providerCosts = useMemo(() => {
    return costEstimate.byProvider.map((providerEstimate) => {
      let additionalCost = 0;
      if (providerEstimate.provider === 'claude' && webSearchConfig?.claudeEnabled) {
        additionalCost = (webSearchConfig.claudeMaxSearches || 0) * CLAUDE_SEARCH_COST_PER_USE;
      }
      if (providerEstimate.provider === 'gemini' && webSearchConfig?.geminiEnabled) {
        additionalCost = GEMINI_GROUNDING_COST;
      }

      return {
        ...providerEstimate,
        totalCost: providerEstimate.estimatedCost + additionalCost,
        webSearchCost: additionalCost,
      };
    });
  }, [costEstimate.byProvider, webSearchConfig]);

  // Total cost per query
  const totalCostPerQuery = useMemo(() => {
    const baseCost = costEstimate.total;
    return baseCost + webSearchCost;
  }, [costEstimate.total, webSearchCost]);

  // Total cost for batch
  const totalBatchCost = totalCostPerQuery * queryCount;

  // Estimated time (max of selected providers)
  const estimatedTime = useMemo(() => {
    if (providers.length === 0) return 0;
    const maxTime = Math.max(...providers.map(p => PROVIDER_TIME_ESTIMATES[p]));
    return maxTime;
  }, [providers]);

  // Time range for multiple providers
  const timeRange = useMemo(() => {
    if (providers.length === 0) return '0s';
    const times = providers.map(p => PROVIDER_TIME_ESTIMATES[p]);
    const min = Math.min(...times);
    const max = Math.max(...times);
    if (min === max) return `~${max}s`;
    return `~${min}-${max}s`;
  }, [providers]);

  if (!queryText || providers.length === 0) {
    return null;
  }

  const showHighCostWarning = showWarning && totalBatchCost > 0.01;

  return (
    <div className="space-y-3">
      {/* Per-Provider Breakdown */}
      <div className="space-y-2">
        {providerCosts.map((providerCost) => (
          <div
            key={providerCost.provider}
            className="flex items-center justify-between p-2 bg-white/5 rounded-lg border border-white/10"
          >
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {PROVIDER_LABELS[providerCost.provider]}
              </Badge>
              <span className="text-sm text-gray-300">
                {formatCost(providerCost.totalCost)}/query
              </span>
              {providerCost.webSearchCost > 0 && (
                <span className="text-xs text-yellow-400">
                  (+{formatCost(providerCost.webSearchCost)} web search)
                </span>
              )}
            </div>
            <span className="text-xs text-gray-400">
              ~{PROVIDER_TIME_ESTIMATES[providerCost.provider]}s
            </span>
          </div>
        ))}
      </div>

      {/* Total Cost Summary */}
      <Card className="bg-brand-500/10 border-brand-500/30">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-brand-400" />
              <span className="text-sm font-medium text-gray-300">Total Cost Estimate</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-400" />
              <span className="text-xs text-gray-400">{timeRange}</span>
            </div>
          </div>

          <div className="space-y-1 pl-6">
            {queryCount > 1 ? (
              <>
                <div className="text-sm text-gray-300">
                  <span className="font-medium">{queryCount}</span> queries ×{' '}
                  <span className="font-medium">{providers.length}</span> providers ={' '}
                  <span className="font-medium">{queryCount * providers.length}</span> API calls
                </div>
                <div className="text-lg font-bold text-brand-400">
                  {formatCost(totalBatchCost)}
                </div>
                <div className="text-xs text-gray-400">
                  ({formatCost(totalCostPerQuery)} per query)
                </div>
              </>
            ) : (
              <div className="text-lg font-bold text-brand-400">
                {formatCost(totalCostPerQuery)}
              </div>
            )}

            {webSearchCost > 0 && (
              <div className="text-xs text-gray-400 pt-1 border-t border-white/10">
                +{formatCost(webSearchCost)} web search
              </div>
            )}
          </div>

          {showHighCostWarning && (
            <div className="flex items-start gap-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded mt-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-xs font-medium text-yellow-500">High Cost Warning</p>
                <p className="text-xs text-gray-300 mt-0.5">
                  This execution will cost {formatCost(totalBatchCost)}. Consider reducing
                  providers or query count to lower costs.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

