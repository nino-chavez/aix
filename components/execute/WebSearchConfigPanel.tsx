'use client';

import { Info, Search, DollarSign } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

export interface WebSearchConfig {
  claudeEnabled: boolean;
  geminiEnabled: boolean;
  claudeMaxSearches: number;
}

interface WebSearchConfigPanelProps {
  value: WebSearchConfig;
  onChange: (config: WebSearchConfig) => void;
  disabled?: boolean;
  queryCount: number; // For cost estimation
}

export function WebSearchConfigPanel({
  value,
  onChange,
  disabled = false,
  queryCount,
}: WebSearchConfigPanelProps) {
  // Cost estimates (per query)
  const CLAUDE_SEARCH_COST_PER_USE = 0.01; // $0.01 per search
  const GEMINI_GROUNDING_COST = 0.035; // $0.035 per query

  // Calculate estimated costs
  const claudeCostPerQuery = value.claudeEnabled
    ? value.claudeMaxSearches * CLAUDE_SEARCH_COST_PER_USE
    : 0;
  const geminiCostPerQuery = value.geminiEnabled ? GEMINI_GROUNDING_COST : 0;

  const totalCostPerQuery = claudeCostPerQuery + geminiCostPerQuery;
  const totalBatchCost = totalCostPerQuery * queryCount;

  // Cost savings if disabled
  const maxCostPerQuery = 5 * CLAUDE_SEARCH_COST_PER_USE + GEMINI_GROUNDING_COST;
  const savings = (maxCostPerQuery - totalCostPerQuery) * queryCount;

  return (
    <div className="space-y-4 rounded-lg border border-neutral-800 bg-neutral-900/30 p-4">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-brand-400" />
        <h3 className="text-sm font-medium text-neutral-200">
          Web Search Configuration
        </h3>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Info className="h-4 w-4 text-neutral-500" />
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <p className="text-xs">
                Control web search citations to manage costs. Claude uses
                web_search tool ($0.01/search), Gemini uses Google Search grounding
                ($0.035/query).
              </p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="space-y-3">
        {/* Claude Web Search Toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="claude-search" className="text-sm text-neutral-300">
              Claude Web Search
            </Label>
            <p className="text-xs text-neutral-500">
              ${CLAUDE_SEARCH_COST_PER_USE.toFixed(3)} per search (max {value.claudeMaxSearches}/query)
            </p>
          </div>
          <Switch
            id="claude-search"
            checked={value.claudeEnabled}
            onCheckedChange={(checked) =>
              onChange({ ...value, claudeEnabled: checked })
            }
            disabled={disabled}
          />
        </div>

        {/* Claude Max Searches Slider (only show if enabled) */}
        {value.claudeEnabled && (
          <div className="space-y-2 pl-4 border-l-2 border-brand-500/30">
            <Label htmlFor="claude-max-searches" className="text-sm text-neutral-300">
              Max Searches per Query: {value.claudeMaxSearches}
            </Label>
            <Slider
              id="claude-max-searches"
              min={1}
              max={5}
              step={1}
              value={[value.claudeMaxSearches]}
              onValueChange={(values) =>
                onChange({ ...value, claudeMaxSearches: values[0] })
              }
              disabled={disabled}
              className="w-full"
            />
            <p className="text-xs text-neutral-500">
              Cost: ${(value.claudeMaxSearches * CLAUDE_SEARCH_COST_PER_USE).toFixed(3)}/query
            </p>
          </div>
        )}

        {/* Gemini Google Search Toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="gemini-search" className="text-sm text-neutral-300">
              Gemini Google Search
            </Label>
            <p className="text-xs text-neutral-500">
              ${GEMINI_GROUNDING_COST.toFixed(3)} per query (grounding)
            </p>
          </div>
          <Switch
            id="gemini-search"
            checked={value.geminiEnabled}
            onCheckedChange={(checked) =>
              onChange({ ...value, geminiEnabled: checked })
            }
            disabled={disabled}
          />
        </div>
      </div>

      {/* Cost Summary */}
      <div className="mt-4 rounded-md bg-neutral-800/50 p-3 space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-neutral-300">
          <DollarSign className="h-4 w-4 text-green-400" />
          Cost Estimate
        </div>
        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-neutral-400">
            <span>Per query:</span>
            <span className="font-mono text-neutral-200">
              ${totalCostPerQuery.toFixed(4)}
            </span>
          </div>
          <div className="flex justify-between text-neutral-400">
            <span>Batch total ({queryCount} queries):</span>
            <span className="font-mono text-neutral-200">
              ${totalBatchCost.toFixed(4)}
            </span>
          </div>
          {savings > 0 && (
            <div className="flex justify-between text-green-400 pt-1 border-t border-neutral-700">
              <span>Savings vs. max:</span>
              <span className="font-mono">-${savings.toFixed(4)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Warning if both disabled */}
      {!value.claudeEnabled && !value.geminiEnabled && (
        <div className="rounded-md bg-yellow-900/20 border border-yellow-500/30 p-3">
          <p className="text-xs text-yellow-200">
            <strong>Note:</strong> Web search is disabled for both Claude and Gemini.
            Citations will only be available from GPT-4 and Perplexity.
          </p>
        </div>
      )}
    </div>
  );
}
