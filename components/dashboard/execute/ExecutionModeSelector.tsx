/**
 * Execution Mode Selector Component
 * Segmented control for selecting between single query and batch execution modes
 */

'use client';

import { Zap, List } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface ExecutionModeSelectorProps {
  mode: 'single' | 'batch';
  onChange: (mode: 'single' | 'batch') => void;
  disabled?: boolean;
}

export function ExecutionModeSelector({
  mode,
  onChange,
  disabled = false,
}: ExecutionModeSelectorProps) {
  return (
    <TooltipProvider>
      <div className="flex flex-col gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white mb-1">Execution Mode</h3>
          <p className="text-xs text-gray-300">
            {mode === 'single'
              ? 'Execute a single query for quick testing'
              : 'Execute multiple queries at once for comprehensive analysis'}
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex rounded-lg border border-white/20 bg-[#2D2D2D] p-1 shadow-sm">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => !disabled && onChange('single')}
                disabled={disabled}
                className={cn(
                  'flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                  mode === 'single'
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                )}
              >
                <Zap className="h-4 w-4" />
                <span>Quick Test</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="bg-gray-900 border-white/20 text-white">
              <p className="text-xs">
                Execute a single query across selected LLM providers for quick testing and
                exploration
              </p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => !disabled && onChange('batch')}
                disabled={disabled}
                className={cn(
                  'flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-all',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
                  'disabled:cursor-not-allowed disabled:opacity-50',
                  mode === 'batch'
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/30'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                )}
              >
                <List className="h-4 w-4" />
                <span>Batch Execute</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="bg-gray-900 border-white/20 text-white">
              <p className="text-xs">
                Execute multiple queries in parallel across selected LLM providers for systematic
                analysis
              </p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </TooltipProvider>
  );
}

