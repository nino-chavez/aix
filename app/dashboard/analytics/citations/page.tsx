'use client';

export const dynamic = 'force-dynamic';


import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { BarChart3, CheckCircle2, XCircle, TrendingUp, Target } from 'lucide-react';
import { CitationChangesTimeline } from '@/components/analytics/CitationChangesTimeline';
import { CitationVolatilityChart } from '@/components/analytics/CitationVolatilityChart';
import { AnalyticsEmptyState } from '@/components/dashboard/analytics/AnalyticsEmptyState';
import { QuerySelector } from '@/components/dashboard/analytics/QuerySelector';
import { PriorityBadge } from '@/components/dashboard/analytics/PriorityBadge';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';
import { Badge } from '@/components/ui/badge';
import type { LLMProvider } from '@/lib/api/llm-client-base';

// ============================================================================
// Component
// ============================================================================

function CitationTrackingPageContent() {
  const searchParams = useSearchParams();
  const [selectedQueryId, setSelectedQueryId] = useState<string>('');
  const [selectedProviders, setSelectedProviders] = useState<LLMProvider[]>(['claude', 'gpt4', 'gemini', 'perplexity']);
  const [activeTab, setActiveTab] = useState<'changes' | 'volatility'>('changes');

  // Initialize from URL parameters
  useEffect(() => {
    const queryId = searchParams.get('queryId');
    const providersParam = searchParams.get('providers');

    if (queryId) {
      setSelectedQueryId(queryId);
    }
    if (providersParam) {
      const providers = providersParam.split(',').filter((p): p is LLMProvider =>
        ['claude', 'gemini', 'gpt4', 'perplexity'].includes(p)
      );
      if (providers.length > 0) {
        setSelectedProviders(providers);
      }
    } else {
      // Fallback to single provider for backward compatibility
      const provider = searchParams.get('provider') as LLMProvider | null;
      if (provider && ['claude', 'gemini', 'gpt4', 'perplexity'].includes(provider)) {
        setSelectedProviders([provider]);
      }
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
        <QuerySelector
          selectedQueryId={selectedQueryId}
          selectedProviders={selectedProviders}
          onQueryChange={setSelectedQueryId}
          onProvidersChange={setSelectedProviders}
        />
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
                    provider={selectedProviders[0]}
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
                    provider={selectedProviders[0]}
                    limit={15}
                  />
                </div>
              )}
            </div>

            {/* Info Cards */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <InfoCard
                icon={CheckCircle2}
                title="Citation Gained"
                description="Track when your content appears in new search results"
                priority="realtime"
                order={1}
                primary
              />
              <InfoCard
                icon={XCircle}
                title="Citation Lost"
                description="Get alerted when citations are removed from results"
                priority="realtime"
                order={2}
                primary
              />
            </div>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <InfoCard
                icon={TrendingUp}
                title="Rank Changes"
                description="Monitor position movements and ranking improvements"
                priority="trend"
                order={3}
              />
              <InfoCard
                icon={Target}
                title="Cause Attribution"
                description="Understand potential reasons behind citation changes"
                priority="insight"
                order={4}
              />
            </div>
          </>
      ) : (
        <AnalyticsEmptyState
          icon={BarChart3}
          title="Ready to analyze query performance"
          description="Enter a query ID above to view:"
          features={[
            {
              icon: CheckCircle2,
              title: 'Citation tracking and ranking changes',
              description: 'Monitor when citations appear, disappear, or change position',
            },
            {
              icon: TrendingUp,
              title: 'Competitive positioning analysis',
              description: 'Understand how your content ranks across different providers',
            },
            {
              icon: Target,
              title: 'Provider cost and quality comparison',
              description: 'Compare citation quality and costs across LLM providers',
            },
          ]}
          link={{
            label: 'Browse your recent queries →',
            href: '/dashboard/analytics/queries',
          }}
        />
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
  icon: Icon,
  title,
  description,
  priority,
  order,
  primary = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  priority?: 'realtime' | 'trend' | 'insight';
  order?: number;
  primary?: boolean;
}) {
  return (
    <div className={`bg-white/[0.03] border border-white/10 rounded-xl backdrop-blur-sm ${primary ? 'min-h-[120px]' : 'min-h-[100px]'} p-6`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {order && (
            <Badge variant="outline" className="text-xs font-semibold border-white/20 text-white/70">
              [{order}]
            </Badge>
          )}
          {priority && <PriorityBadge type={priority} />}
        </div>
        <Icon className="h-6 w-6 text-white/70" />
      </div>
      <h3 className="text-sm font-semibold text-white mb-2">{title}</h3>
      <p className="text-xs text-white/70">{description}</p>
    </div>
  );
}

