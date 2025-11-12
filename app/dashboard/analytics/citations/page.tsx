'use client';

export const dynamic = 'force-dynamic';


import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CitationChangesTimeline } from '@/components/analytics/CitationChangesTimeline';
import { CitationVolatilityChart } from '@/components/analytics/CitationVolatilityChart';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Component
// ============================================================================

function CitationTrackingPageContent() {
  const searchParams = useSearchParams();
  const [selectedQueryId, setSelectedQueryId] = useState<string>('');
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('perplexity');
  const [activeTab, setActiveTab] = useState<'changes' | 'volatility'>('changes');

  // Initialize from URL parameters
  useEffect(() => {
    const queryId = searchParams.get('queryId');
    const provider = searchParams.get('provider') as LLMProvider | null;

    if (queryId) {
      setSelectedQueryId(queryId);
    }
    if (provider && ['claude', 'gemini', 'gpt4', 'perplexity'].includes(provider)) {
      setSelectedProvider(provider);
    }
  }, [searchParams]);

  return (
    <div className="space-y-6 py-6">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Breadcrumbs */}
      <Breadcrumbs items={[
        { label: 'Analytics', href: '/dashboard/analytics' },
        { label: 'Citations' }
      ]} />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">
          Citation Tracking & Analytics
        </h1>
        <p className="mt-2 text-sm text-white/70">
          Monitor citation changes, volatility, and search result positioning over time
        </p>
      </div>

      {/* Query Selector */}
      <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="queryId"
              className="block text-sm font-medium text-white mb-2"
            >
              Query ID
            </label>
            <input
              type="text"
              id="queryId"
              value={selectedQueryId}
              onChange={(e) => setSelectedQueryId(e.target.value)}
              placeholder="Enter query ID to track citations"
              className="w-full rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <p className="mt-1 text-xs text-white/60">
              Enter the UUID of a query to view its citation tracking history
            </p>
          </div>

          <div>
            <label
              htmlFor="provider"
              className="block text-sm font-medium text-white mb-2"
            >
              Provider
            </label>
            <select
              id="provider"
              value={selectedProvider}
              onChange={(e) => setSelectedProvider(e.target.value as LLMProvider)}
              className="w-full rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm text-white focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="perplexity" className="bg-black">Perplexity</option>
              <option value="claude" className="bg-black">Claude</option>
              <option value="gpt4" className="bg-black">GPT-4</option>
              <option value="gemini" className="bg-black">Gemini</option>
            </select>
            <p className="mt-1 text-xs text-white/60">
              Select the LLM provider to filter results
            </p>
          </div>
        </div>
      </div>

      {/* Content Area */}
      {selectedQueryId ? (
        <>
          {/* Tabs */}
          <div className="bg-white/[0.03] border border-white/10 rounded-t-xl backdrop-blur-sm">
            <div className="flex border-b border-white/10">
              <button
                onClick={() => setActiveTab('changes')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'changes'
                    ? 'border-b-2 border-blue-500 text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Citation Changes
              </button>
              <button
                onClick={() => setActiveTab('volatility')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'volatility'
                    ? 'border-b-2 border-blue-500 text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Volatility Metrics
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white/[0.03] border border-white/10 rounded-b-xl p-6 backdrop-blur-sm">
            {activeTab === 'changes' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Citation Changes Timeline
                  </h2>
                  <p className="text-sm text-white/70">
                    Track when citations are gained, lost, or change ranking position
                  </p>
                </div>
                  <CitationChangesTimeline
                    queryId={selectedQueryId}
                    provider={selectedProvider}
                    limit={30}
                    showFilters={true}
                  />
                </div>
              )}

            {activeTab === 'volatility' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Volatility Analysis
                  </h2>
                  <p className="text-sm text-white/70">
                    Understand citation stability and change patterns over time
                  </p>
                </div>
                  <CitationVolatilityChart
                    queryId={selectedQueryId}
                    provider={selectedProvider}
                    limit={15}
                  />
                </div>
              )}
            </div>

            {/* Info Cards */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
              <InfoCard
                icon="📊"
                title="Change Detection"
                description="Automatically tracks when citations appear, disappear, or change ranking positions"
              />
              <InfoCard
                icon="🎯"
                title="Severity Classification"
                description="Changes are classified as minor, moderate, significant, or critical based on impact"
              />
              <InfoCard
                icon="📈"
                title="Volatility Scoring"
                description="0-100 score measuring citation stability based on change frequency and magnitude"
              />
            </div>
          </>
      ) : (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 text-center backdrop-blur-sm">
          <div className="max-w-md mx-auto">
            <div className="text-6xl mb-4">📊</div>
            <h2 className="text-xl font-semibold text-white mb-2">
              Select a Query to Begin
            </h2>
            <p className="text-sm text-white/70 mb-8">
              Enter a query ID above to view citation tracking analytics, change
              history, and volatility metrics for that specific query.
            </p>

            <div className="space-y-4 text-left">
              <FeatureItem
                icon="✅"
                title="Citation Gained"
                description="Track when your content appears in new search results"
              />
              <FeatureItem
                icon="❌"
                title="Citation Lost"
                description="Get alerted when citations are removed from results"
              />
              <FeatureItem
                icon="📈"
                title="Rank Changes"
                description="Monitor position movements and ranking improvements"
              />
              <FeatureItem
                icon="🎯"
                title="Cause Attribution"
                description="Understand potential reasons behind citation changes"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CitationTrackingPage() {
  return (
    <Suspense fallback={<div className="space-y-6 py-6"><div className="text-white">Loading...</div></div>}>
      <CitationTrackingPageContent />
    </Suspense>
  );
}

// ============================================================================
// Helper Components
// ============================================================================

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
      <p className="text-xs text-white/70">{description}</p>
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 text-2xl">{icon}</div>
      <div>
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        <p className="text-xs text-white/70 mt-0.5">{description}</p>
      </div>
    </div>
  );
}
