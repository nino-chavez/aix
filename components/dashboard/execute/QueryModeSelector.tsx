/**
 * QueryModeSelector Component
 * Phase 4: Query Generation Mode Selection UI
 *
 * Allows users to select between 4 query generation modes:
 * - Simple: Basic query execution (no validation)
 * - Default: Standard execution (current behavior)
 * - Rich: Quality-validated queries (70+ score required)
 * - Premium: Multi-perspective testing + quality validation
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { QueryGenerationMode } from '@/types/query-generation-modes';
import {
  Zap,
  CheckCircle2,
  Sparkles,
  Crown,
  Info,
  DollarSign,
  Clock,
  Target
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface QueryModeSelectorProps {
  selectedMode: QueryGenerationMode;
  onChange: (mode: QueryGenerationMode) => void;
  showCostEstimate?: boolean;
  disabled?: boolean;
}

interface ModeConfig {
  mode: QueryGenerationMode;
  name: string;
  description: string;
  icon: React.ElementType;
  color: string;
  borderColor: string;
  bgColor: string;
  features: string[];
  costMultiplier: number; // Relative to Simple mode
  timeEstimate: string;
  recommended?: boolean;
}

const MODE_CONFIGS: Record<QueryGenerationMode, ModeConfig> = {
  simple: {
    mode: 'simple',
    name: 'Simple',
    description: 'Basic query execution with no validation',
    icon: Zap,
    color: 'text-gray-400',
    borderColor: 'border-gray-200',
    bgColor: 'bg-gray-50',
    features: [
      'Fast execution',
      'No quality checks',
      'No additional costs',
      'Best for testing',
    ],
    costMultiplier: 1,
    timeEstimate: '~2-5s',
  },
  default: {
    mode: 'default',
    name: 'Default',
    description: 'Standard query execution (recommended for most users)',
    icon: CheckCircle2,
    color: 'text-blue-600',
    borderColor: 'border-blue-200',
    bgColor: 'bg-blue-50',
    features: [
      'Standard execution',
      'Balanced performance',
      'No extra validation',
      'Current behavior',
    ],
    costMultiplier: 1,
    timeEstimate: '~2-5s',
    recommended: true,
  },
  rich: {
    mode: 'rich',
    name: 'Rich',
    description: 'Quality-validated queries with answerability prediction',
    icon: Sparkles,
    color: 'text-purple-600',
    borderColor: 'border-purple-200',
    bgColor: 'bg-purple-50',
    features: [
      'Quality validation (70+ score)',
      'Answerability prediction',
      'Query refinement suggestions',
      'Prevents low-quality queries',
    ],
    costMultiplier: 1.2,
    timeEstimate: '~4-8s',
  },
  premium: {
    mode: 'premium',
    name: 'Premium',
    description: 'Multi-perspective testing with comprehensive insights',
    icon: Crown,
    color: 'text-amber-600',
    borderColor: 'border-amber-200',
    bgColor: 'bg-amber-50',
    features: [
      'All Rich features',
      'Multi-perspective testing',
      'Segment visibility analysis',
      'Actionable recommendations',
    ],
    costMultiplier: 2.5,
    timeEstimate: '~10-15s',
  },
};

export function QueryModeSelector({
  selectedMode,
  onChange,
  showCostEstimate = true,
  disabled = false,
}: QueryModeSelectorProps) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Query Generation Mode</h3>
          <p className="text-sm text-white/60">
            Choose how your queries are validated and executed
          </p>
        </div>
        <Dialog open={showDetails} onOpenChange={setShowDetails}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="text-white/60 hover:text-white">
              <Info className="h-4 w-4 mr-2" />
              Learn More
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl bg-gray-900 border-white/10">
            <DialogHeader>
              <DialogTitle className="text-white">Query Generation Modes</DialogTitle>
              <DialogDescription className="text-white/70">
                Understanding the different execution modes and their benefits
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              {Object.values(MODE_CONFIGS).map((config) => {
                const Icon = config.icon;
                return (
                  <div key={config.mode} className="border border-white/10 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <Icon className={`h-5 w-5 ${config.color} mt-0.5`} />
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold text-white">{config.name}</h4>
                          {config.recommended && (
                            <Badge variant="secondary" className="text-xs">Recommended</Badge>
                          )}
                        </div>
                        <p className="text-sm text-white/70 mb-3">{config.description}</p>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="flex items-center gap-1 text-white/60">
                            <Clock className="h-3 w-3" />
                            {config.timeEstimate}
                          </div>
                          <div className="flex items-center gap-1 text-white/60">
                            <DollarSign className="h-3 w-3" />
                            {config.costMultiplier}x cost
                          </div>
                        </div>
                        <ul className="mt-3 space-y-1">
                          {config.features.map((feature, idx) => (
                            <li key={idx} className="text-sm text-white/60 flex items-start gap-2">
                              <Target className="h-3 w-3 mt-0.5 text-green-500" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Mode Selection Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.values(MODE_CONFIGS).map((config) => {
          const Icon = config.icon;
          const isSelected = selectedMode === config.mode;

          return (
            <Card
              key={config.mode}
              className={`
                relative cursor-pointer transition-all
                ${isSelected
                  ? 'ring-2 ring-blue-500 bg-white/5'
                  : 'hover:bg-white/[0.02] bg-white/[0.01]'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                border-white/10
              `}
              onClick={() => !disabled && onChange(config.mode)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <Icon className={`h-6 w-6 ${config.color}`} />
                  {config.recommended && (
                    <Badge variant="secondary" className="text-xs">
                      Recommended
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-white mt-2">{config.name}</CardTitle>
                <CardDescription className="text-white/60 text-xs">
                  {config.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Cost & Time Estimates */}
                {showCostEstimate && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/60">Execution Time</span>
                      <span className="text-white/80 font-medium">{config.timeEstimate}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-white/60">Relative Cost</span>
                      <span className={`font-medium ${
                        config.costMultiplier === 1
                          ? 'text-green-500'
                          : config.costMultiplier < 2
                          ? 'text-yellow-500'
                          : 'text-orange-500'
                      }`}>
                        {config.costMultiplier}x
                      </span>
                    </div>
                  </div>
                )}

                {/* Features List */}
                <div className="pt-3 border-t border-white/10">
                  <ul className="space-y-1.5">
                    {config.features.slice(0, 3).map((feature, idx) => (
                      <li key={idx} className="text-xs text-white/60 flex items-start gap-1.5">
                        <CheckCircle2 className="h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Selection Indicator */}
                {isSelected && (
                  <div className="pt-3 border-t border-white/10">
                    <div className="flex items-center gap-2 text-xs text-blue-400">
                      <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                      Currently Selected
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Selected Mode Summary */}
      <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-400 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-white mb-1">
              {MODE_CONFIGS[selectedMode].name} Mode Selected
            </h4>
            <p className="text-sm text-white/70">
              {MODE_CONFIGS[selectedMode].description}
            </p>
            {selectedMode === 'rich' && (
              <p className="text-xs text-white/60 mt-2">
                💡 Queries with quality scores below 70 will be blocked and require refinement.
              </p>
            )}
            {selectedMode === 'premium' && (
              <p className="text-xs text-white/60 mt-2">
                💡 Your query will be tested across 5 perspectives (Standard, Commercial, Technical, Educational, Competitive) to identify visibility gaps.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
