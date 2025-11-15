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
          <h3 className="text-lg font-semibold text-white">Query Validation Mode</h3>
          <p className="text-sm text-gray-300">
            Control how queries are validated and processed before execution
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

      {/* Radio Button Mode Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap gap-3">
          {Object.values(MODE_CONFIGS).map((config) => {
            const Icon = config.icon;
            const isSelected = selectedMode === config.mode;

            return (
              <label
                key={config.mode}
                className={`
                  flex-1 min-w-[200px] cursor-pointer
                  ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                <input
                  type="radio"
                  name="query-mode"
                  value={config.mode}
                  checked={isSelected}
                  onChange={() => !disabled && onChange(config.mode)}
                  className="sr-only"
                  disabled={disabled}
                />
                <div
                  className={`
                    relative p-4 rounded-lg border-2 transition-all
                    ${isSelected
                      ? 'border-brand-500 bg-brand-500/10 shadow-lg shadow-brand-500/20'
                      : 'border-white/10 bg-white/[0.01] hover:border-brand-500/50 hover:bg-white/[0.02]'
                    }
                  `}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`
                        w-5 h-5 rounded-full border-2 flex items-center justify-center
                        ${isSelected
                          ? 'border-brand-500 bg-brand-500'
                          : 'border-white/30'
                        }
                      `}>
                        {isSelected && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                      <Icon className={`h-5 w-5 ${config.color}`} />
                      <span className="font-semibold text-white">{config.name}</span>
                      {config.recommended && (
                        <Badge variant="secondary" className="text-xs">
                          Recommended
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {/* One-line summary */}
                  <p className="text-xs text-gray-300 mb-3">
                    {config.mode === 'simple' ? 'Fast' : 
                     config.mode === 'default' ? 'Balanced' :
                     config.mode === 'rich' ? 'Quality' : 'Thorough'}
                  </p>

                  {/* Key Metrics */}
                  {showCostEstimate && (
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1 text-gray-300">
                        <Clock className="h-3 w-3" />
                        <span>{config.timeEstimate}</span>
                      </div>
                      <div className={`flex items-center gap-1 font-medium ${
                        config.costMultiplier === 1
                          ? 'text-green-500'
                          : config.costMultiplier < 2
                          ? 'text-yellow-500'
                          : 'text-orange-500'
                      }`}>
                        <DollarSign className="h-3 w-3" />
                        <span>{config.costMultiplier}x</span>
                      </div>
                    </div>
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {/* Expandable Details for Selected Mode */}
        {selectedMode && (
          <Card className="bg-white/[0.03] border-white/10">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-brand-400 mt-0.5" />
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h4 className="text-sm font-semibold text-white">
                      {MODE_CONFIGS[selectedMode].name} Mode
                    </h4>
                    {MODE_CONFIGS[selectedMode].recommended && (
                      <Badge className="bg-brand-500/20 text-brand-300 border-brand-500/40 text-xs">
                        Recommended for most users
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-gray-300 mb-3">
                    {MODE_CONFIGS[selectedMode].description}
                  </p>
                  <div className="space-y-1">
                    {MODE_CONFIGS[selectedMode].features.map((feature, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-gray-300">
                        <CheckCircle2 className="h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                  {selectedMode === 'rich' && (
                    <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-white/10">
                      💡 Queries with quality scores below 70 will be blocked and require refinement.
                    </p>
                  )}
                  {selectedMode === 'premium' && (
                    <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-white/10">
                      💡 Your query will be tested across 5 perspectives (Standard, Commercial, Technical, Educational, Competitive) to identify visibility gaps.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

    </div>
  );
}
