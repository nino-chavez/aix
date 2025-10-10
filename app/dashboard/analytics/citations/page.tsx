'use client';

export const dynamic = 'force-dynamic';


import { useState } from 'react';
import { CitationChangesTimeline } from '@/components/analytics/CitationChangesTimeline';
import { CitationVolatilityChart } from '@/components/analytics/CitationVolatilityChart';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Component
// ============================================================================

export default function CitationTrackingPage() {
  const [selectedQueryId, setSelectedQueryId] = useState<string>('');
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>('perplexity');
  const [activeTab, setActiveTab] = useState<'changes' | 'volatility'>('changes');

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Citation Tracking & Analytics
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Monitor citation changes, volatility, and search result positioning over time
          </p>
        </div>

        {/* Query Selector */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="queryId"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Query ID
              </label>
              <input
                type="text"
                id="queryId"
                value={selectedQueryId}
                onChange={(e) => setSelectedQueryId(e.target.value)}
                placeholder="Enter query ID to track citations"
                className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <p className="mt-1 text-xs text-gray-500">
                Enter the UUID of a query to view its citation tracking history
              </p>
            </div>

            <div>
              <label
                htmlFor="provider"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Provider
              </label>
              <select
                id="provider"
                value={selectedProvider}
                onChange={(e) => setSelectedProvider(e.target.value as LLMProvider)}
                className="w-full rounded-md border border-gray-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="perplexity">Perplexity</option>
                <option value="claude">Claude</option>
                <option value="gpt4">GPT-4</option>
                <option value="gemini">Gemini</option>
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Select the LLM provider to filter results
              </p>
            </div>
          </div>
        </div>

        {/* Content Area */}
        {selectedQueryId ? (
          <>
            {/* Tabs */}
            <div className="bg-white rounded-t-lg shadow-sm border border-b-0 border-gray-200">
              <div className="flex border-b border-gray-200">
                <button
                  onClick={() => setActiveTab('changes')}
                  className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                    activeTab === 'changes'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Citation Changes
                </button>
                <button
                  onClick={() => setActiveTab('volatility')}
                  className={`flex-1 px-6 py-3 text-sm font-medium transition-colors ${
                    activeTab === 'volatility'
                      ? 'border-b-2 border-blue-500 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  Volatility Metrics
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div className="bg-white rounded-b-lg shadow-sm border border-gray-200 p-6">
              {activeTab === 'changes' && (
                <div>
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-2">
                      Citation Changes Timeline
                    </h2>
                    <p className="text-sm text-gray-600">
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
                    <h2 className="text-lg font-semibold text-gray-900 mb-2">
                      Volatility Analysis
                    </h2>
                    <p className="text-sm text-gray-600">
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
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="text-6xl mb-4">📊</div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Select a Query to Begin
              </h2>
              <p className="text-sm text-gray-600">
                Enter a query ID above to view citation tracking analytics, change
                history, and volatility metrics for that specific query.
              </p>

              <div className="mt-8 space-y-4 text-left">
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
    </div>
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
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="text-3xl mb-3">{icon}</div>
      <h3 className="text-sm font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-xs text-gray-600">{description}</p>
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
        <h4 className="text-sm font-semibold text-gray-900">{title}</h4>
        <p className="text-xs text-gray-600 mt-0.5">{description}</p>
      </div>
    </div>
  );
}
