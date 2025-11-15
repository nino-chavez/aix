/**
 * ProviderMultiSelect component
 * Multi-select provider chips with metadata display
 */

'use client';

import { Check, X } from 'lucide-react';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import { PROVIDER_METADATA, getAllProviders, getFormattedCost } from '@/lib/constants/provider-metadata';

interface ProviderMultiSelectProps {
  selectedProviders: LLMProvider[];
  onSelectionChange: (providers: LLMProvider[]) => void;
  className?: string;
}

export function ProviderMultiSelect({
  selectedProviders,
  onSelectionChange,
  className = '',
}: ProviderMultiSelectProps) {
  const allProviders = getAllProviders();

  const toggleProvider = (provider: LLMProvider) => {
    if (selectedProviders.includes(provider)) {
      onSelectionChange(selectedProviders.filter(p => p !== provider));
    } else {
      onSelectionChange([...selectedProviders, provider]);
    }
  };

  const selectAll = () => {
    onSelectionChange(allProviders);
  };

  const isAllSelected = selectedProviders.length === allProviders.length;

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-white">
          Compare Providers:
        </label>
        <button
          onClick={selectAll}
          className="text-xs text-gray-400 hover:text-gray-300"
        >
          {isAllSelected ? 'Deselect All' : 'Select All'}
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        {allProviders.map((provider) => {
          const metadata = PROVIDER_METADATA[provider];
          const isSelected = selectedProviders.includes(provider);

          return (
            <button
              key={provider}
              onClick={() => toggleProvider(provider)}
              className={`
                flex flex-col items-start gap-1 px-4 py-3 rounded-lg border-2 transition-all
                ${isSelected
                  ? 'border-[#5B7CFF] bg-[#5B7CFF]/10'
                  : 'border-[#374151] bg-white/5 hover:border-[#4B5563]'
                }
              `}
            >
              <div className="flex items-center gap-2 w-full">
                {isSelected ? (
                  <Check className="h-4 w-4 text-[#5B7CFF]" />
                ) : (
                  <X className="h-4 w-4 text-gray-400" />
                )}
                <span className="text-sm font-medium text-white">
                  {metadata.label}
                </span>
              </div>
              <div className="text-xs text-gray-400 ml-6">
                {metadata.model}
              </div>
              <div className="text-xs text-gray-500 ml-6">
                {getFormattedCost(provider)}
              </div>
            </button>
          );
        })}
      </div>

      {selectedProviders.length > 0 && (
        <div className="text-xs text-gray-400">
          Comparing {selectedProviders.length} provider{selectedProviders.length !== 1 ? 's' : ''}
        </div>
      )}
    </div>
  );
}

