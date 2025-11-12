'use client';

export const dynamic = 'force-dynamic';


import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { MarketShareChart } from '@/components/analytics/MarketShareChart';
import { DomainPerformanceTable } from '@/components/analytics/DomainPerformanceTable';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Component
// ============================================================================

function CompetitiveIntelligencePageContent() {
  const searchParams = useSearchParams();
  const [selectedQueryId, setSelectedQueryId] = useState<string>('');
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('perplexity');
  const [activeTab, setActiveTab] = useState<'market-share' | 'performance'>('market-share');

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
        { label: 'Competitive' }
      ]} />

      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">
          Competitive Intelligence
        </h1>
        <p className="mt-2 text-sm text-white/70">
          Monitor market share, domain performance, and competitive positioning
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
              placeholder="Enter query ID to analyze competition"
              className="w-full rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <p className="mt-1 text-xs text-white/60">
              Enter the UUID of a query to view competitive intelligence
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
                onClick={() => setActiveTab('market-share')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'market-share'
                    ? 'border-b-2 border-blue-500 text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Market Share Analysis
              </button>
              <button
                onClick={() => setActiveTab('performance')}
                className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                  activeTab === 'performance'
                    ? 'border-b-2 border-blue-500 text-white'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Domain Performance
              </button>
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white/[0.03] border border-white/10 rounded-b-xl p-6 backdrop-blur-sm">
            {activeTab === 'market-share' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Market Share Distribution
                  </h2>
                  <p className="text-sm text-white/70">
                    Analyze citation market share across domains with HHI concentration index
                  </p>
                </div>
                <MarketShareChart
                  queryId={selectedQueryId}
                  provider={selectedProvider}
                  limit={10}
                />
              </div>
            )}

            {activeTab === 'performance' && (
              <div>
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-white mb-2">
                    Domain Performance Rankings
                  </h2>
                  <p className="text-sm text-white/70">
                    Detailed performance metrics for top domains by citation count
                  </p>
                </div>
                <DomainPerformanceTable
                  queryId={selectedQueryId}
                  provider={selectedProvider}
                  limit={20}
                />
              </div>
            )}
          </div>

          {/* Info Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <InfoCard
              icon="📊"
              title="Market Share"
              description="Calculate domain market share based on citation frequency"
            />
            <InfoCard
              icon="🎯"
              title="HHI Index"
              description="Herfindahl-Hirschman Index measures market concentration (0-10000)"
            />
            <InfoCard
              icon="🏆"
              title="Rankings"
              description="Domain rankings by citation count and average position"
            />
          </div>
        </>
      ) : (
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 text-center backdrop-blur-sm">
          <div className="max-w-md mx-auto">
            <div className="text-6xl mb-4">🎯</div>
            <h2 className="text-xl font-semibold text-white mb-2">
              Select a Query to Begin
            </h2>
            <p className="text-sm text-white/70 mb-8">
              Enter a query ID above to view competitive intelligence, market share
              analysis, and domain performance metrics.
            </p>

            <div className="space-y-4 text-left">
              <FeatureItem
                icon="📊"
                title="Market Share Analysis"
                description="Understand which domains dominate citation results"
              />
              <FeatureItem
                icon="🎯"
                title="HHI Concentration Index"
                description="Measure market concentration using industry-standard HHI"
              />
              <FeatureItem
                icon="🏆"
                title="Domain Rankings"
                description="See top-performing domains by citations and position"
              />
              <FeatureItem
                icon="📈"
                title="Performance Trends"
                description="Track domain citation performance over time"
              />
            </div>

            <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl backdrop-blur-sm">
              <h3 className="text-sm font-semibold text-blue-400 mb-2">
                HHI Interpretation
              </h3>
              <div className="text-xs text-white/80 space-y-1">
                <div><span className="font-medium">Competitive:</span> HHI &lt; 1500</div>
                <div><span className="font-medium">Moderate:</span> HHI 1500-2500</div>
                <div><span className="font-medium">Concentrated:</span> HHI &gt; 2500</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CompetitiveIntelligencePage() {
  return (
    <Suspense fallback={<div className="space-y-6 py-6"><div className="text-white">Loading...</div></div>}>
      <CompetitiveIntelligencePageContent />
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
