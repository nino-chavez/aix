'use client';

import { TrendingUp, Activity, BarChart3 } from 'lucide-react';

type ForecastMethod = 'linear' | 'exponential' | 'moving_average' | 'auto';

interface ForecastMethodSelectorProps {
  selected: ForecastMethod;
  onSelect: (method: ForecastMethod) => void;
  recommendation?: {
    method: 'linear' | 'exponential' | 'moving_average';
    reason: string;
    confidence: 'high' | 'medium' | 'low';
  };
}

export function ForecastMethodSelector({
  selected,
  onSelect,
  recommendation,
}: ForecastMethodSelectorProps) {
  const methods = [
    {
      id: 'auto' as const,
      label: 'Auto (Recommended)',
      icon: Activity,
      description: 'Automatically selects the best method based on your data patterns',
    },
    {
      id: 'linear' as const,
      label: 'Linear Regression',
      icon: TrendingUp,
      description: 'Best for stable, linear growth trends',
    },
    {
      id: 'exponential' as const,
      label: 'Exponential Smoothing',
      icon: Activity,
      description: 'Adapts to recent changes, good for fluctuating costs',
    },
    {
      id: 'moving_average' as const,
      label: 'Moving Average',
      icon: BarChart3,
      description: 'Simple baseline using recent average costs',
    },
  ];

  const getConfidenceColor = (confidence: string) => {
    switch (confidence) {
      case 'high':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-text-secondary bg-background-secondary border-border-subtle';
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {methods.map((method) => {
          const Icon = method.icon;
          const isSelected = selected === method.id;
          const isRecommended = recommendation?.method === method.id;

          return (
            <button
              key={method.id}
              onClick={() => onSelect(method.id)}
              className={`
                relative p-4 rounded-lg border-2 text-left transition-all
                ${
                  isSelected
                    ? 'border-primary-main bg-primary-surface'
                    : 'border-border-subtle bg-background-primary hover:border-border-strong'
                }
              `}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`
                  p-2 rounded-lg
                  ${
                    isSelected
                      ? 'bg-primary-main text-white'
                      : 'bg-background-secondary text-text-secondary'
                  }
                `}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-body-md font-semibold text-text-primary">
                      {method.label}
                    </h4>
                    {isRecommended && (
                      <span className="px-2 py-0.5 text-xs font-medium text-primary-main bg-primary-surface rounded-full">
                        Recommended
                      </span>
                    )}
                  </div>
                  <p className="text-body-sm text-text-secondary mt-1">
                    {method.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Recommendation details */}
      {recommendation && selected === 'auto' && (
        <div
          className={`
          p-4 rounded-lg border
          ${getConfidenceColor(recommendation.confidence)}
        `}
        >
          <div className="flex items-start gap-3">
            <Activity className="w-5 h-5 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-body-md font-semibold">
                  Recommended: {methods.find((m) => m.id === recommendation.method)?.label}
                </h4>
                <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-white/50 capitalize">
                  {recommendation.confidence} confidence
                </span>
              </div>
              <p className="text-body-sm mt-2">{recommendation.reason}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
