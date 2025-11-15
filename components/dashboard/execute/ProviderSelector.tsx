/**
 * Unified Provider Selector
 * Combines API key status and provider selection in one interface
 * Shows which providers are configured (available) vs selected (enabled for this run)
 */

'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import type { LLMProvider } from '@/lib/api/llm-client-base';

const PROVIDER_LABELS: Record<LLMProvider, string> = {
  claude: 'Claude',
  gemini: 'Gemini',
  gpt4: 'GPT-4',
  perplexity: 'Perplexity',
};

const ALL_PROVIDERS: LLMProvider[] = ['claude', 'gemini', 'gpt4', 'perplexity'];

interface ProviderSelectorProps {
  configuredProviders: LLMProvider[];
  selectedProviders: LLMProvider[];
  onToggleProvider: (provider: LLMProvider) => void;
  disabled?: boolean;
}

export function ProviderSelector({
  configuredProviders,
  selectedProviders,
  onToggleProvider,
  disabled = false,
}: ProviderSelectorProps) {
  const handleProviderClick = (provider: LLMProvider) => {
    if (disabled) return;
    
    // Only allow toggling if provider is configured
    if (configuredProviders.includes(provider)) {
      onToggleProvider(provider);
    }
  };

  const isConfigured = (provider: LLMProvider) => configuredProviders.includes(provider);
  const isSelected = (provider: LLMProvider) => selectedProviders.includes(provider);

  return (
    <Card>
      <CardHeader>
        <CardTitle>LLM Providers</CardTitle>
        <CardDescription className="text-sm text-gray-300">
          Select providers to query for this execution (at least one required)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {/* Provider Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {ALL_PROVIDERS.map((provider) => {
              const configured = isConfigured(provider);
              const selected = isSelected(provider);

              return (
                <button
                  key={provider}
                  type="button"
                  onClick={() => handleProviderClick(provider)}
                  disabled={!configured || disabled}
                  className={`
                    relative p-4 rounded-lg border-2 transition-all text-left
                    ${selected
                      ? 'border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/20'
                      : configured
                      ? 'border-white/10 bg-white/[0.01] hover:border-brand-500/50 hover:bg-white/[0.02]'
                      : 'border-white/5 bg-white/[0.005] opacity-40 cursor-not-allowed'
                    }
                    ${!configured ? 'cursor-not-allowed' : 'cursor-pointer'}
                    ${disabled ? 'opacity-50' : ''}
                  `}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {configured ? (
                        <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                      ) : (
                        <Lock className="h-4 w-4 text-gray-500 flex-shrink-0" />
                      )}
                      <span className="font-semibold text-white text-sm">
                        {PROVIDER_LABELS[provider]}
                      </span>
                    </div>
                    {selected && (
                      <Badge className="bg-brand-500 text-white border-brand-500 text-xs">
                        Selected
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-1">
                    {configured ? (
                      <p className="text-xs text-gray-300">Available</p>
                    ) : (
                      <p className="text-xs text-gray-500">Not configured</p>
                    )}
                    {selected && (
                      <p className="text-xs text-brand-400 font-medium">Will be queried</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Summary */}
          <div className="pt-3 border-t border-white/10">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-gray-300">
                    {configuredProviders.length} available
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="border-brand-500/50 text-brand-400">
                    {selectedProviders.length} selected
                  </Badge>
                </div>
              </div>
              {configuredProviders.length < ALL_PROVIDERS.length && (
                <a
                  href="/dashboard/settings/api-keys"
                  className="text-xs text-gray-400 hover:text-gray-300 underline"
                >
                  Configure missing providers →
                </a>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

