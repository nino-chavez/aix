/**
 * Execution Flow Preview Component
 * Visual preview showing the execution flow: Query → Providers → Time/Cost → Execute
 */

'use client';

import { ArrowDown, Clock, DollarSign, Play } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { cn } from '@/lib/utils';

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

interface ExecutionFlowPreviewProps {
  mode: 'single' | 'batch';
  selectedProviders: LLMProvider[];
  configuredProviders: LLMProvider[];
  estimatedCost: number;
  estimatedTime: string;
  queryText?: string;
  queryCount?: number;
  disabled?: boolean;
}

export function ExecutionFlowPreview({
  mode,
  selectedProviders,
  configuredProviders,
  estimatedCost,
  estimatedTime,
  queryText,
  queryCount,
  disabled = false,
}: ExecutionFlowPreviewProps) {
  // Don't show if no query or no providers selected
  if (!queryText && !queryCount) return null;
  if (selectedProviders.length === 0) return null;

  // Get provider status
  const getProviderStatus = (provider: LLMProvider): 'configured' | 'not-configured' => {
    return configuredProviders.includes(provider) ? 'configured' : 'not-configured';
  };

  // Generate button label
  const getButtonLabel = () => {
    if (mode === 'batch' && queryCount) {
      return `Execute ${queryCount} Queries`;
    }
    const providerCount = selectedProviders.length;
    if (providerCount === 1) {
      return `Test with ${PROVIDER_LABELS[selectedProviders[0]]}`;
    }
    return `Test with ${providerCount} LLMs`;
  };

  return (
    <div className="space-y-4 p-6 bg-white/5 border border-white/10 rounded-lg">
      <div className="text-sm font-semibold text-gray-300 mb-4">Execution Preview</div>

      {/* Query Preview */}
      <div className="flex items-start gap-3">
        <div className="flex-1 p-3 bg-white/5 rounded border border-white/10">
          {mode === 'single' && queryText && (
            <p className="text-sm text-white line-clamp-2">{queryText}</p>
          )}
          {mode === 'batch' && queryCount && (
            <p className="text-sm text-white">
              {queryCount} {queryCount === 1 ? 'query' : 'queries'} ready
            </p>
          )}
        </div>
      </div>

      {/* Downward Arrow */}
      <div className="flex justify-center">
        <ArrowDown className="h-5 w-5 text-gray-400 animate-pulse" />
      </div>

      {/* Provider Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {selectedProviders.map((provider) => {
          const status = getProviderStatus(provider);
          return (
            <Badge
              key={provider}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5',
                status === 'configured'
                  ? 'bg-brand-500/20 border-brand-500/50 text-brand-300'
                  : 'bg-gray-500/20 border-gray-500/50 text-gray-400'
              )}
              variant="outline"
            >
              {/* Status Indicator */}
              <div
                className={cn(
                  'w-2 h-2 rounded-full',
                  status === 'configured' ? 'bg-green-500' : 'bg-gray-500'
                )}
              />
              <span className="text-xs font-medium">{PROVIDER_LABELS[provider]}</span>
            </Badge>
          );
        })}
      </div>

      {/* Downward Arrow */}
      <div className="flex justify-center">
        <ArrowDown className="h-5 w-5 text-gray-400 animate-pulse" />
      </div>

      {/* Time & Cost Estimate */}
      <div className="flex items-center justify-between p-3 bg-white/5 rounded border border-white/10">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2 text-gray-300">
            <Clock className="h-4 w-4 text-gray-400" />
            <span>{estimatedTime}</span>
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <DollarSign className="h-4 w-4 text-gray-400" />
            <span>${estimatedCost.toFixed(4)}</span>
          </div>
        </div>
      </div>

      {/* Downward Arrow */}
      <div className="flex justify-center">
        <ArrowDown className="h-5 w-5 text-gray-400 animate-pulse" />
      </div>

      {/* Execute Button Preview */}
      <div className="flex justify-center">
        <Button
          disabled={disabled}
          className="bg-brand-500 hover:bg-brand-600 text-white px-6 py-2"
          size="lg"
        >
          <Play className="h-4 w-4 mr-2" />
          {getButtonLabel()}
        </Button>
      </div>
    </div>
  );
}

