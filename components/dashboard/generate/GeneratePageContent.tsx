'use client';

/**
 * Generate Page Content - Client Component
 * Collapsible sections for a cleaner, less busy UI
 */

import { useState } from 'react';
import { QueryGeneratorForm } from './QueryGeneratorForm';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import { Lightbulb, Zap, Target, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';

function GeneratePageContent() {
  const [showExamples, setShowExamples] = useState(false);
  const [showHowItWorks, setShowHowItWorks] = useState(false);

  return (
    <div className="space-y-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />
      {/* Compact Info Cards - De-emphasized with subtle styling */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 opacity-50">
        <div className="border border-white/10 rounded-lg p-3 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-yellow-400" />
            <h3 className="text-xs font-medium text-white">AI-Powered</h3>
          </div>
          <p className="text-xs text-white/60 leading-relaxed">
            Claude generates realistic queries based on consumer search patterns
          </p>
        </div>

        <div className="border border-white/10 rounded-lg p-3 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-1.5">
            <Target className="h-3.5 w-3.5 text-blue-400" />
            <h3 className="text-xs font-medium text-white">Industry-Specific</h3>
          </div>
          <p className="text-xs text-white/60 leading-relaxed">
            Tailored queries with relevant terminology and context
          </p>
        </div>

        <div className="border border-white/10 rounded-lg p-3 backdrop-blur-sm">
          <div className="flex items-center gap-2 mb-1.5">
            <Zap className="h-3.5 w-3.5 text-green-400" />
            <h3 className="text-xs font-medium text-white">Systematic Testing</h3>
          </div>
          <p className="text-xs text-white/60 leading-relaxed">
            Generate 20-100 queries, save as sets, execute batch tests
          </p>
        </div>
      </div>

      {/* Generator Form - Primary Focus */}
      <QueryGeneratorForm />

      {/* Collapsible: Example Queries */}
      <div className="bg-white/[0.02] border border-white/10 rounded-xl backdrop-blur-sm overflow-hidden">
        <button
          onClick={() => setShowExamples(!showExamples)}
          className="w-full flex items-center justify-between p-4 hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Lightbulb className="h-5 w-5 text-purple-400" />
            <div className="text-left">
              <h3 className="text-sm font-semibold text-white">Example Generated Queries</h3>
              <p className="text-xs text-white/50">See sample outputs for different industries</p>
            </div>
          </div>
          {showExamples ? (
            <ChevronUp className="h-5 w-5 text-white/40" />
          ) : (
            <ChevronDown className="h-5 w-5 text-white/40" />
          )}
        </button>

        {showExamples && (
          <div className="p-6 pt-0 border-t border-white/10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-medium text-blue-400 bg-blue-500/20 px-2 py-1 rounded">
                    Home Improvement
                  </span>
                  <span className="text-xs text-white/50">Consumer • Awareness</span>
                </div>
                <p className="text-sm text-white/80 italic">
                  "What are the signs that I need to replace my water heater?"
                </p>
              </div>

              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-medium text-green-400 bg-green-500/20 px-2 py-1 rounded">
                    SaaS
                  </span>
                  <span className="text-xs text-white/50">Professional • Decision</span>
                </div>
                <p className="text-sm text-white/80 italic">
                  "Best project management tools for remote teams under 50 people?"
                </p>
              </div>

              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-medium text-yellow-400 bg-yellow-500/20 px-2 py-1 rounded">
                    E-commerce
                  </span>
                  <span className="text-xs text-white/50">Consumer • Consideration</span>
                </div>
                <p className="text-sm text-white/80 italic">
                  "How do I choose the right running shoes for marathon training?"
                </p>
              </div>

              <div className="bg-white/[0.03] border border-white/10 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs font-medium text-purple-400 bg-purple-500/20 px-2 py-1 rounded">
                    Healthcare
                  </span>
                  <span className="text-xs text-white/50">Consumer • Awareness</span>
                </div>
                <p className="text-sm text-white/80 italic">
                  "What symptoms should I watch for after a concussion?"
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Collapsible: How It Works */}
      <div className="bg-white/[0.02] border border-white/10 rounded-xl backdrop-blur-sm overflow-hidden">
        <button
          onClick={() => setShowHowItWorks(!showHowItWorks)}
          className="w-full flex items-center justify-between p-4 hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-3">
            <HelpCircle className="h-5 w-5 text-blue-400" />
            <div className="text-left">
              <h3 className="text-sm font-semibold text-white">How Query Generation Works</h3>
              <p className="text-xs text-white/50">Understanding the AI-powered process</p>
            </div>
          </div>
          {showHowItWorks ? (
            <ChevronUp className="h-5 w-5 text-white/40" />
          ) : (
            <ChevronDown className="h-5 w-5 text-white/40" />
          )}
        </button>

        {showHowItWorks && (
          <div className="p-6 pt-0 border-t border-white/10">
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm mb-2 text-white flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                    1
                  </span>
                  Industry & Focus
                </h4>
                <p className="text-xs text-white/60 pl-8">
                  Specify your industry and optional focus area. The AI uses this context to generate
                  relevant queries with appropriate terminology.
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2 text-white flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                    2
                  </span>
                  Personas & Journey Stages
                </h4>
                <p className="text-xs text-white/60 pl-8">
                  Select target personas and buyer journey stages. Queries are distributed across these
                  dimensions for comprehensive coverage.
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2 text-white flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                    3
                  </span>
                  AI Generation
                </h4>
                <p className="text-xs text-white/60 pl-8">
                  Claude analyzes real consumer search patterns and generates natural, conversational
                  queries that people actually ask AI assistants.
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2 text-white flex items-center gap-2">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-purple-500/20 text-purple-400 text-xs">
                    4
                  </span>
                  Save & Execute
                </h4>
                <p className="text-xs text-white/60 pl-8">
                  Save generated queries as a query set in your library. Execute them as a batch to test
                  across multiple LLM providers and analyze citation patterns.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default GeneratePageContent;
