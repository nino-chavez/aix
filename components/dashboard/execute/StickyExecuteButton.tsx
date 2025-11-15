/**
 * Sticky Execute Button Component
 * Fixed position button at bottom of viewport showing execution state, cost, and time
 */

'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Play,
  Loader2,
  CheckCircle2,
  XCircle,
  DollarSign,
  Clock,
} from 'lucide-react';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { formatCost } from '@/lib/services/cost-estimation-service';

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

interface StickyExecuteButtonProps {
  providers: LLMProvider[];
  estimatedCost: number;
  estimatedTime: string;
  isExecuting: boolean;
  executionProgress?: number; // 0-100
  mode: 'single' | 'batch';
  queryCount?: number;
  onClick: () => void;
  disabled?: boolean;
  error?: string | null;
}

export function StickyExecuteButton({
  providers,
  estimatedCost,
  estimatedTime,
  isExecuting,
  executionProgress,
  mode,
  queryCount,
  onClick,
  disabled = false,
  error = null,
}: StickyExecuteButtonProps) {
  const canExecute = providers.length > 0 && !disabled && !isExecuting;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-sm border-t border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-3 min-h-[64px]">
          {/* Left: Providers and Info */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {providers.length > 0 ? (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm text-gray-300 hidden sm:inline">Providers:</span>
                  {providers.map((provider) => (
                    <Badge key={provider} variant="outline" className="text-xs">
                      {PROVIDER_LABELS[provider]}
                    </Badge>
                  ))}
                </div>
                <div className="hidden md:flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1 text-gray-300">
                    <DollarSign className="h-4 w-4" />
                    <span className="font-medium">{formatCost(estimatedCost)}</span>
                  </div>
                  <div className="flex items-center gap-1 text-gray-300">
                    <Clock className="h-4 w-4" />
                    <span>{estimatedTime}</span>
                  </div>
                  {mode === 'batch' && queryCount && (
                    <div className="text-gray-300">
                      {queryCount} queries
                    </div>
                  )}
                </div>
              </>
            ) : (
              <span className="text-sm text-gray-400">
                Select at least one provider to execute
              </span>
            )}
          </div>

          {/* Right: Execute Button */}
          <div className="flex items-center gap-3">
            {isExecuting && executionProgress !== undefined && (
              <div className="hidden sm:block w-32">
                <Progress value={executionProgress} className="h-2" />
                <p className="text-xs text-gray-400 mt-1 text-center">
                  {executionProgress}%
                </p>
              </div>
            )}
            <Button
              onClick={onClick}
              disabled={!canExecute}
              size="lg"
              className={`
                min-w-[140px] bg-brand-500 hover:bg-brand-600 text-white
                ${isExecuting ? 'cursor-wait' : ''}
                ${error ? 'bg-red-500 hover:bg-red-600' : ''}
              `}
            >
              {isExecuting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Executing...
                </>
              ) : error ? (
                <>
                  <XCircle className="h-4 w-4 mr-2" />
                  Error
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Execute {mode === 'single' ? 'Query' : 'Batch'}
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="px-4 pb-3">
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-2">
              <p className="text-xs text-red-400">{error}</p>
            </div>
          </div>
        )}

        {/* Success Message */}
        {!isExecuting && !error && providers.length > 0 && (
          <div className="px-4 pb-2 hidden md:block">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <CheckCircle2 className="h-3 w-3 text-green-500" />
              <span>Ready to execute</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

