/**
 * AIQ Score Dashboard
 * Main landing page showcasing overall Answer Intelligence Quotient
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import {
  TrendingUp,
  Target,
  Sparkles,
  Play,
  ArrowRight,
  BarChart3,
  Zap,
  Brain,
} from 'lucide-react';
import { getDashboardSummary } from '@/app/actions/analytics';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';

export const metadata = {
  title: 'Dashboard | AIQ',
  description: 'Your Answer Intelligence Quotient score and insights',
};

// AIQ Score Component
async function AIQScoreCard({ brandId }: { brandId?: string | null }) {
  const result = await getDashboardSummary({ brandId });

  if (!result.success || !result.data) {
    return (
      <div className="bg-gradient-to-br from-blue-500/20 to-purple-600/20 border border-white/20 rounded-2xl p-12 text-center backdrop-blur-sm">
        <div className="text-white/60">Unable to calculate AIQ Score</div>
      </div>
    );
  }

  const { data } = result;

  // Calculate AIQ Score (0-100)
  // Formula: (citations per query * 10) + (unique domains * 2) + (positive trend bonus)
  const totalCitations = data.totalCitations.current;
  const totalQueries = data.totalQueries.current;
  const citationsPerQuery = totalQueries > 0 ? totalCitations / totalQueries : 0;
  const baseScore = Math.min(citationsPerQuery * 10, 70);
  const diversityBonus = Math.min(data.topDomainCitations.current > 0 ? 15 : 0, 15);
  const citationsDelta = data.totalCitations.deltaPercent ?? 0;
  const trendBonus = citationsDelta > 0 ? Math.min(citationsDelta / 2, 15) : 0;
  const aiqScore = Math.round(baseScore + diversityBonus + trendBonus);

  const getScoreGrade = (score: number) => {
    if (score >= 90) return { grade: 'A+', color: 'text-green-400', bg: 'from-green-500/20 to-emerald-600/20' };
    if (score >= 80) return { grade: 'A', color: 'text-green-400', bg: 'from-green-500/20 to-blue-600/20' };
    if (score >= 70) return { grade: 'B', color: 'text-blue-400', bg: 'from-blue-500/20 to-cyan-600/20' };
    if (score >= 60) return { grade: 'C', color: 'text-yellow-400', bg: 'from-yellow-500/20 to-orange-600/20' };
    return { grade: 'D', color: 'text-orange-400', bg: 'from-orange-500/20 to-red-600/20' };
  };

  const scoreInfo = getScoreGrade(aiqScore);

  return (
    <div className={`bg-gradient-to-br ${scoreInfo.bg} border border-white/20 rounded-2xl p-12 text-center backdrop-blur-sm relative overflow-hidden`}>
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -ml-32 -mb-32" />

      <div className="relative z-10">
        <div className="inline-block mb-4 px-4 py-2 bg-white/10 border border-white/20 rounded-full text-xs font-medium tracking-wider text-white/70">
          YOUR AI VISIBILITY SCORE
        </div>

        <div className="mb-6">
          <div className="flex items-center justify-center gap-4 mb-2">
            <div className={`text-8xl font-bold ${scoreInfo.color}`}>{aiqScore}</div>
            <div className="text-left">
              <div className={`text-4xl font-bold ${scoreInfo.color}`}>{scoreInfo.grade}</div>
              <div className="text-sm text-white/60">out of 100</div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 text-white/70">
            {data.period.compare && citationsDelta > 0 ? (
              <>
                <TrendingUp className="h-5 w-5 text-green-400" />
                <span className="text-green-400 font-medium">+{citationsDelta.toFixed(1)}%</span>
                <span>vs previous period</span>
              </>
            ) : (
              <>
                <Target className="h-5 w-5" />
                <span>Track your progress over time</span>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto">
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm">
            <div className="text-3xl font-bold text-white mb-1">{totalCitations.toLocaleString()}</div>
            <div className="text-xs text-white/60">Total Citations</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm">
            <div className="text-3xl font-bold text-white mb-1">{totalQueries.toLocaleString()}</div>
            <div className="text-xs text-white/60">Queries Tested</div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-xl p-4 backdrop-blur-sm">
            <div className="text-3xl font-bold text-white mb-1">{citationsPerQuery.toFixed(1)}</div>
            <div className="text-xs text-white/60">Avg per Query</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Quick Actions
function QuickActions() {
  const actions = [
    {
      icon: Sparkles,
      title: 'Generate Queries',
      description: 'AI-powered query generation for systematic testing',
      href: '/dashboard/generate',
      color: 'from-yellow-500/20 to-orange-600/20',
      iconColor: 'text-yellow-400',
    },
    {
      icon: Play,
      title: 'Execute Tests',
      description: 'Run queries across multiple LLM providers',
      href: '/dashboard/execute',
      color: 'from-green-500/20 to-emerald-600/20',
      iconColor: 'text-green-400',
    },
    {
      icon: BarChart3,
      title: 'View Analytics',
      description: 'Deep dive into citation data and trends',
      href: '/dashboard/analytics',
      color: 'from-blue-500/20 to-cyan-600/20',
      iconColor: 'text-blue-400',
    },
    {
      icon: Brain,
      title: 'Get Recommendations',
      description: 'AI-suggested queries to improve your score',
      href: '/dashboard/recommendations',
      color: 'from-purple-500/20 to-pink-600/20',
      iconColor: 'text-purple-400',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {actions.map((action) => {
        const Icon = action.icon;
        return (
          <Link key={action.href} href={action.href}>
            <div className={`bg-gradient-to-br ${action.color} border border-white/10 rounded-xl p-6 backdrop-blur-sm hover:border-white/30 transition-all group cursor-pointer`}>
              <Icon className={`h-8 w-8 ${action.iconColor} mb-4`} />
              <h3 className="text-lg font-semibold text-white mb-2">{action.title}</h3>
              <p className="text-sm text-white/60 mb-4">{action.description}</p>
              <div className="flex items-center text-white/70 text-sm group-hover:text-white transition-colors">
                <span>Get started</span>
                <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

// How AIQ Score Works
function HowItWorks() {
  return (
    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-8 backdrop-blur-sm">
      <h2 className="text-2xl font-bold text-white mb-6">How Your AIQ Score is Calculated</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-blue-500/20 border border-blue-500/30">
              <Target className="h-5 w-5 text-blue-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Citation Rate</h3>
          </div>
          <p className="text-sm text-white/60">
            Average citations per query across all LLM providers. Higher is better - shows your brand is consistently mentioned.
          </p>
          <div className="mt-3 text-xs text-white/50">Worth up to 70 points</div>
        </div>

        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-purple-500/20 border border-purple-500/30">
              <Zap className="h-5 w-5 text-purple-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Domain Diversity</h3>
          </div>
          <p className="text-sm text-white/60">
            Number of unique domains citing your brand. Demonstrates broad visibility across different sources.
          </p>
          <div className="mt-3 text-xs text-white/50">Worth up to 15 points</div>
        </div>

        <div>
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-green-500/20 border border-green-500/30">
              <TrendingUp className="h-5 w-5 text-green-400" />
            </div>
            <h3 className="text-lg font-semibold text-white">Growth Trend</h3>
          </div>
          <p className="text-sm text-white/60">
            Positive momentum in citations vs. previous period. Shows you're improving your AI visibility over time.
          </p>
          <div className="mt-3 text-xs text-white/50">Worth up to 15 points</div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
        <p className="text-sm text-white/70">
          <strong className="text-white">💡 Tip:</strong> Improve your score by generating diverse queries, testing across all providers, and tracking trends over time.
        </p>
      </div>
    </div>
  );
}

// Main Page
export default async function DashboardHomePage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string }>;
}) {
  const { brand: brandId } = await searchParams;

  return (
    <div className="space-y-8 py-8">
      {/* Brand Context Indicator */}
      <BrandContextIndicator showDismiss />

      {/* Header */}
      <div>
        <h1 className="text-4xl font-bold text-white mb-2">Welcome to AIQ</h1>
        <p className="text-white/70 text-lg">
          Track and optimize your brand's visibility in AI-generated answers
        </p>
      </div>

      {/* AIQ Score */}
      <Suspense
        fallback={
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-12 text-center backdrop-blur-sm">
            <div className="animate-pulse space-y-4">
              <div className="h-24 w-24 bg-white/5 rounded-full mx-auto" />
              <div className="h-8 w-48 bg-white/5 rounded mx-auto" />
            </div>
          </div>
        }
      >
        <AIQScoreCard brandId={brandId} />
      </Suspense>

      {/* Quick Actions */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-4">Quick Actions</h2>
        <QuickActions />
      </div>

      {/* How It Works */}
      <HowItWorks />

      {/* CTA */}
      <div className="bg-gradient-to-r from-blue-500/20 to-purple-600/20 border border-white/20 rounded-xl p-8 text-center backdrop-blur-sm">
        <h2 className="text-2xl font-bold text-white mb-3">Ready to Improve Your Score?</h2>
        <p className="text-white/70 mb-6 max-w-2xl mx-auto">
          Start by generating industry-specific queries, execute them across multiple LLM providers, and analyze the results to identify optimization opportunities.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/dashboard/generate">
            <Button className="bg-white/10 border border-white/20 hover:bg-white/15 hover:border-white/30 text-white">
              <Sparkles className="h-4 w-4 mr-2" />
              Generate Queries
            </Button>
          </Link>
          <Link href="/dashboard/analytics">
            <Button className="bg-white text-black hover:bg-white/90">
              <BarChart3 className="h-4 w-4 mr-2" />
              View Full Analytics
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
