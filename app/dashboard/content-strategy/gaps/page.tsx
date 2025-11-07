'use client';

export const dynamic = 'force-dynamic';


import { Suspense, useState } from 'react';
import { ContentGapAnalysis } from '@/components/content-strategy/ContentGapAnalysis';
import { analyzeContentGaps } from '@/app/actions/content-gaps';
import type { GapAnalysisSummary } from '@/lib/services/content-gap-analyzer';
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs';
import { Target, BarChart3, Trophy, Check, Search, FileText, Clock } from 'lucide-react';

// ============================================================================
// Component
// ============================================================================

export default function ContentGapsPage() {
  const [orgId] = useState('default-org');
  const [yourDomain, setYourDomain] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [summary, setSummary] = useState<GapAnalysisSummary | null>(null);

  async function handleAnalyze() {
    if (!yourDomain.trim()) {
      alert('Please enter your domain');
      return;
    }

    try {
      setIsAnalyzing(true);

      const result = await analyzeContentGaps({
        orgId,
        yourDomain: yourDomain.trim(),
      });

      if (result.success) {
        setHasAnalyzed(true);
        if (result.summary) {
          setSummary(result.summary);
        }
      } else {
        alert(result.error || 'Analysis failed');
      }
    } catch (error) {
      alert('Failed to analyze content gaps');
      console.error(error);
    } finally {
      setIsAnalyzing(false);
    }
  }

  return (
    <div className="space-y-6 py-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumbs items={[
          { label: 'Content Strategy', href: '/dashboard/content-strategy' },
          { label: 'Content Gaps' }
        ]} />

        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-white">Content Gap Analysis</h1>
          <p className="mt-2 text-sm text-white/70">
            Identify high-value content opportunities where competitors cite but you don&apos;t
          </p>
        </div>

        {/* Setup */}
        <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 mb-6 backdrop-blur-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="domain"
                className="block text-sm font-medium text-white mb-2"
              >
                Your Domain
              </label>
              <input
                type="text"
                id="domain"
                value={yourDomain}
                onChange={(e) => setYourDomain(e.target.value)}
                placeholder="example.com"
                className="w-full rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm text-white placeholder:text-white/40 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <p className="mt-1 text-xs text-white/60">
                Enter the domain you want to analyze (without http://)
              </p>
            </div>

            <div className="flex items-end">
              <button
                onClick={handleAnalyze}
                disabled={isAnalyzing || !yourDomain.trim()}
                className="w-full px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-white/10 disabled:text-white/40 disabled:cursor-not-allowed transition-colors"
              >
                {isAnalyzing ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                    Analyzing...
                  </span>
                ) : (
                  'Run Gap Analysis'
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <SummaryCard
              icon={<Target className="h-8 w-8" />}
              title="Total Opportunities"
              value={summary.totalGaps.toString()}
              subtitle="Content gaps found"
            />
            <SummaryCard
              icon={<BarChart3 className="h-8 w-8" />}
              title="Avg. Opportunity Score"
              value={Math.round(summary.avgOpportunityScore).toString()}
              subtitle="Out of 100"
            />
            <SummaryCard
              icon={<Trophy className="h-8 w-8" />}
              title="Competitor Citations"
              value={summary.totalCompetitorCitations.toString()}
              subtitle="Total across all gaps"
            />
            <SummaryCard
              icon={<Check className="h-8 w-8" />}
              title="Low Difficulty"
              value={summary.gapsByDifficulty?.low?.toString() || '0'}
              subtitle="Easy wins available"
            />
          </div>
        )}

        {/* Results */}
        {hasAnalyzed ? (
          <Suspense fallback={<ContentGapAnalysisFallback />}>
            <ContentGapAnalysis orgId={orgId} yourDomain={yourDomain} />
          </Suspense>
        ) : (
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 text-center backdrop-blur-sm">
            <div className="max-w-md mx-auto">
              <div className="flex justify-center mb-4">
                <Search className="h-16 w-16 text-white/40" />
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">
                Ready to Find Content Opportunities?
              </h2>
              <p className="text-sm text-white/70 mb-8">
                Enter your domain above and run a gap analysis to discover high-value content
                opportunities where your competitors are being cited.
              </p>

              <div className="mb-8 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl backdrop-blur-sm">
                <h3 className="text-sm font-semibold text-amber-400 mb-2">
                  ⚠️ Prerequisites Required
                </h3>
                <div className="text-xs text-white/80 space-y-1 text-left">
                  <div>1. Generate queries from <span className="font-medium text-white">Generate → Query Builder</span></div>
                  <div>2. Execute queries from <span className="font-medium text-white">Execute → Run Queries</span></div>
                  <div>3. Review results in <span className="font-medium text-white">Analytics → Citations</span></div>
                  <div>4. Return here to identify content gaps</div>
                </div>
              </div>

              <div className="space-y-4 text-left">
                <FeatureItem
                  icon={<Target className="h-6 w-6" />}
                  title="Opportunity Scoring"
                  description="Each gap is scored 0-100 based on competitor citations and difficulty"
                />
                <FeatureItem
                  icon={<FileText className="h-6 w-6" />}
                  title="Content Type Suggestions"
                  description="AI suggests the best content format (blog, guide, comparison, etc.)"
                />
                <FeatureItem
                  icon={<Trophy className="h-6 w-6" />}
                  title="Competitive Intelligence"
                  description="See which competitors dominate each query and their citation counts"
                />
                <FeatureItem
                  icon={<Clock className="h-6 w-6" />}
                  title="Effort Estimation"
                  description="Get estimated hours needed to create competitive content"
                />
              </div>

              <div className="mt-8 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl backdrop-blur-sm">
                <h3 className="text-sm font-semibold text-blue-400 mb-2">
                  How It Works
                </h3>
                <div className="text-xs text-white/80 space-y-1 text-left">
                  <div>1. We analyze all your queries for citation patterns</div>
                  <div>2. Identify queries where competitors cite but you don&apos;t</div>
                  <div>3. Calculate opportunity scores and difficulty levels</div>
                  <div>4. Suggest optimal content types to create</div>
                </div>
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

function SummaryCard({
  icon,
  title,
  value,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  subtitle: string;
}) {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-6 backdrop-blur-sm">
      <div className="text-blue-400 mb-3">{icon}</div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-xs font-medium text-white/80 mb-1">{title}</div>
      <div className="text-xs text-white/60">{subtitle}</div>
    </div>
  );
}

function FeatureItem({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex-shrink-0 text-blue-400">{icon}</div>
      <div>
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        <p className="text-xs text-white/70 mt-0.5">{description}</p>
      </div>
    </div>
  );
}

function ContentGapAnalysisFallback() {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-12 text-center backdrop-blur-sm">
      <div className="animate-pulse space-y-4">
        <div className="h-4 bg-white/10 rounded" />
        <div className="h-4 bg-white/10 rounded w-5/6 mx-auto" />
        <div className="h-4 bg-white/10 rounded w-2/3 mx-auto" />
        <div className="h-4 bg-white/10 rounded w-4/5 mx-auto" />
      </div>
    </div>
  );
}
