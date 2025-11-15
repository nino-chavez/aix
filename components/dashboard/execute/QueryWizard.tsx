/**
 * Query Wizard Component
 * Progressive disclosure wizard for query execution
 * Step 1: Query Input (Default)
 * Step 2: Advanced Settings (Optional)
 * Step 3: Results Review
 */

'use client';

import { useState, useEffect } from 'react';
import { WizardStep1 } from './WizardStep1';
import { WizardStep2 } from './WizardStep2';
import { WizardStep3 } from './WizardStep3';
import type { LLMProvider } from '@/lib/api/llm-client-base';
import type { SearchPersona } from '@/packages/llm-clients/src/llm-client-base';
import type { QueryGenerationMode } from '@/types/query-generation-modes';
import type { WebSearchConfig } from '@/components/execute/WebSearchConfigPanel';

export type WizardStep = 1 | 2 | 3;

interface QueryWizardProps {
  // Step 1 props
  queryText: string;
  setQueryText: (text: string) => void;
  batchQueries: string;
  setBatchQueries: (queries: string) => void;
  mode: 'single' | 'batch';
  setMode: (mode: 'single' | 'batch') => void;
  configuredProviders: LLMProvider[];
  selectedProviders: LLMProvider[];
  setSelectedProviders: (providers: LLMProvider[]) => void;
  expectedOutputLength: 'short' | 'medium' | 'long';
  setExpectedOutputLength: (length: 'short' | 'medium' | 'long') => void;
  webSearchConfig: WebSearchConfig;
  estimatedCost: number;
  estimatedTime: string;
  onExecute: () => void;
  isExecuting: boolean;
  
  // Step 2 props
  queryGenerationMode: QueryGenerationMode;
  setQueryGenerationMode: (mode: QueryGenerationMode) => void;
  selectedPersona: SearchPersona;
  setSelectedPersona: (persona: SearchPersona) => void;
  setWebSearchConfig: (config: WebSearchConfig) => void;
  
  // Step 3 props
  result: {
    success: boolean;
    data?: any;
    error?: string;
  } | null;
  onRefine: () => void;
  
  // Common
  querySetId?: string;
  disabled?: boolean;
}

export function QueryWizard(props: QueryWizardProps) {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Move to step 2 when advanced settings are opened
  const handleShowAdvanced = () => {
    setShowAdvanced(true);
    setCurrentStep(2);
  };

  // Move back to step 1
  const handleBackToBasic = () => {
    setShowAdvanced(false);
    setCurrentStep(1);
  };

  // Move to step 3 after execution
  useEffect(() => {
    if (props.result && currentStep !== 3) {
      setCurrentStep(3);
    }
  }, [props.result, currentStep]);

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      <div className="flex items-center gap-2">
        <div className={`
          flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
          ${currentStep >= 1 ? 'bg-brand-500 text-white' : 'bg-white/10 text-gray-400'}
        `}>
          1
        </div>
        <div className={`flex-1 h-1 ${currentStep >= 2 ? 'bg-brand-500' : 'bg-white/10'}`} />
        <div className={`
          flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
          ${currentStep >= 2 ? 'bg-brand-500 text-white' : 'bg-white/10 text-gray-400'}
        `}>
          2
        </div>
        <div className={`flex-1 h-1 ${currentStep >= 3 ? 'bg-brand-500' : 'bg-white/10'}`} />
        <div className={`
          flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
          ${currentStep >= 3 ? 'bg-brand-500 text-white' : 'bg-white/10 text-gray-400'}
        `}>
          3
        </div>
      </div>

      {/* Step Content */}
      {currentStep === 1 && (
        <WizardStep1
          {...props}
          onShowAdvanced={handleShowAdvanced}
        />
      )}

      {currentStep === 2 && showAdvanced && (
        <WizardStep2
          {...props}
          onBack={handleBackToBasic}
        />
      )}

      {currentStep === 3 && props.result && (
        <WizardStep3
          {...props}
          onRefine={props.onRefine}
        />
      )}
    </div>
  );
}

