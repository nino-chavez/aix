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
  CheckCircle2,
  Circle,
  Globe,
  BarChart,
} from 'lucide-react';
import { getDashboardSummary } from '@/app/actions/analytics';
import { BrandContextIndicator } from '@/components/navigation/BrandContextIndicator';

export const metadata = {
  title: 'Dashboard | AIQ',
  description: 'Your Answer Intelligence Quotient score and insights',
};

// Score Grade Legend Component
function ScoreGradeLegend({ score }: { score: number }) {
  const grades = [
    { label: 'F', range: '0-25', color: 'bg-[#EF4444]', start: 0, end: 25 }, // semantic-error light
    { label: 'D', range: '26-50', color: 'bg-chart-8', start: 26, end: 50 }, // Orange
    { label: 'C', range: '51-65', color: 'bg-chart-3', start: 51, end: 65 }, // Warning
    { label: 'B', range: '66-80', color: 'bg-[#84CC16]', start: 66, end: 80 }, // Light green
    { label: 'A', range: '81-100', color: 'bg-[#22C55E]', start: 81, end: 100 }, // Green
  ];

  // Calculate arrow position: score as percentage of 0-100 scale
  const arrowPosition = Math.min(Math.max((score / 100) * 100, 0), 100);

  return (
    <div className="mt-6 space-y-3">
      {/* Grade Scale Bar */}
      <div className="relative h-6 rounded-full overflow-hidden bg-bg-tertiary">
        {grades.map((grade, idx) => {
          // Calculate segment width as percentage
          const segmentWidth = ((grade.end - grade.start + 1) / 100) * 100;
          // Calculate segment left position
          const segmentLeft = grades.slice(0, idx).reduce((acc, g) => {
            return acc + ((g.end - g.start + 1) / 100) * 100;
          }, 0);
          
          return (
            <div
              key={grade.label}
              className={`absolute h-full ${grade.color}`}
              style={{
                left: `${segmentLeft}%`,
                width: `${segmentWidth}%`,
              }}
            />
          );
        })}
        
        {/* Arrow indicator */}
        {score > 0 && (
          <div
            className="absolute top-0 h-full w-0.5 bg-brand-500 z-10"
            style={{ left: `${arrowPosition}%` }}
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2">
              <div className="w-0 h-0 border-l-[4px] border-r-[4px] border-b-[6px] border-l-transparent border-r-transparent border-b-brand-500" />
            </div>
          </div>
        )}
      </div>

      {/* Grade Labels */}
      <div className="flex justify-between text-xs text-white/60">
        {grades.map((grade) => (
          <div key={grade.label} className="flex flex-col items-center">
            <span className="font-semibold text-white">{grade.label}</span>
            <span className="text-white/50">({grade.range})</span>
          </div>
        ))}
      </div>

      {/* Current Position Indicator */}
      {score > 0 && (
        <div className="text-center text-sm text-white/70">
          <span className="text-brand-500">↑ You are here</span>
        </div>
      )}
    </div>
  );
}

// Onboarding Card Component
function OnboardingCard() {
  return (
    <div className="bg-bg-secondary border-2 border-brand-500/20 rounded-2xl p-8 backdrop-blur-sm relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/5 rounded-full blur-3xl -mr-32 -mt-32" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-brand-500/5 rounded-full blur-3xl -ml-32 -mb-32" />

      <div className="relative z-10">
        <div className="inline-block mb-6 px-4 py-2 bg-brand-500/10 border border-brand-500/30 rounded-full text-xs font-medium tracking-wider text-brand-500">
          YOUR AI VISIBILITY JOURNEY STARTS HERE
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-white/70">Progress</span>
            <span className="text-sm font-semibold text-white">0 of 3 steps complete</span>
          </div>
          <div className="h-2 bg-bg-tertiary rounded-full overflow-hidden">
            <div className="h-full bg-brand-500 rounded-full" style={{ width: '0%' }} />
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-4 mb-6">
          {/* Step 1 */}
          <div className="flex items-start gap-4 p-4 bg-brand-500/10 border border-brand-500/30 rounded-lg">
            <CheckCircle2 className="h-5 w-5 text-brand-500 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-white">Step 1: Generate Industry-Specific Queries</h3>
                <span className="px-2 py-0.5 bg-brand-500 text-white text-xs font-medium rounded">RECOMMENDED</span>
              </div>
              <p className="text-sm text-white/70 mb-3">Create test queries tailored to your industry</p>
              <Link href="/dashboard/generate">
                <Button className="bg-brand-500 hover:bg-brand-600 text-white">
                  Start Generating →
                </Button>
              </Link>
            </div>
          </div>

          {/* Step 2 */}
          <div className="flex items-start gap-4 p-4 bg-bg-tertiary border border-border rounded-lg opacity-60">
            <Circle className="h-5 w-5 text-white/40 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-white/60">Step 2: Execute Tests Across LLM Providers</h3>
                <span className="px-2 py-0.5 bg-white/10 text-white/60 text-xs font-medium rounded">Step 2</span>
              </div>
              <p className="text-sm text-white/50 mb-3">Run queries across multiple AI providers</p>
              <p className="text-xs text-white/40 italic">(Complete Step 1 first)</p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="flex items-start gap-4 p-4 bg-bg-tertiary border border-border rounded-lg opacity-60">
            <Circle className="h-5 w-5 text-white/40 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-white/60">Step 3: View Your AIQ Score & Insights</h3>
                <span className="px-2 py-0.5 bg-white/10 text-white/60 text-xs font-medium rounded">Step 3</span>
              </div>
              <p className="text-sm text-white/50 mb-3">See your AI visibility score and detailed analytics</p>
              <p className="text-xs text-white/40 italic">(Complete Steps 1-2 first)</p>
            </div>
          </div>
        </div>

        <div className="text-center text-sm text-white/60">
          Estimated time: 15-30 minutes
        </div>
      </div>
    </div>
  );
}

// Score Calculation Preview Component
function ScoreCalculationPreview() {
  return (
    <div className="mt-8 bg-bg-primary border border-border rounded-xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">Your AIQ Score Will Measure:</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="flex items-start gap-3">
          <BarChart className="h-5 w-5 text-brand-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-semibold text-white">Citation Rate</div>
            <div className="text-sm text-white/60">35 points</div>
            <div className="text-xs text-white/50 mt-1">How often LLMs mention your brand</div>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Globe className="h-5 w-5 text-brand-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-semibold text-white">Domain Diversity</div>
            <div className="text-sm text-white/60">35 points</div>
            <div className="text-xs text-white/50 mt-1">Breadth of topic coverage</div>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <TrendingUp className="h-5 w-5 text-brand-500 mt-0.5 flex-shrink-0" />
          <div>
            <div className="font-semibold text-white">Growth Trend</div>
            <div className="text-sm text-white/60">30 points</div>
            <div className="text-xs text-white/50 mt-1">Positive momentum in AI visibility</div>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-border text-center">
        <p className="text-sm text-white/70">
          <span className="font-semibold text-white">Total: 0-100 score (A-F grade)</span>
        </p>
      </div>
    </div>
  );
}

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

  // Detect zero state
  const isZeroState = totalQueries === 0 || totalCitations === 0;

  // If zero state, show onboarding card
  if (isZeroState) {
    return (
      <>
        <OnboardingCard />
        <ScoreCalculationPreview />
      </>
    );
  }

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

          {/* Grade Legend */}
          <ScoreGradeLegend score={aiqScore} />

          <div className="flex items-center justify-center gap-2 text-white/70 mt-4">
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

        {/* Neutral metric cards (replaced red alarm state) */}
        <div className="grid grid-cols-3 gap-6 max-w-2xl mx-auto">
          <div className="bg-bg-secondary border border-border rounded-xl p-4 backdrop-blur-sm">
            <div className="text-3xl font-bold text-white mb-1">{totalCitations.toLocaleString()}</div>
            <div className="text-xs text-white/70">Total Citations</div>
          </div>
          <div className="bg-bg-secondary border border-border rounded-xl p-4 backdrop-blur-sm">
            <div className="text-3xl font-bold text-white mb-1">{totalQueries.toLocaleString()}</div>
            <div className="text-xs text-white/70">Queries Tested</div>
          </div>
          <div className="bg-bg-secondary border border-border rounded-xl p-4 backdrop-blur-sm">
            <div className="text-3xl font-bold text-white mb-1">{citationsPerQuery.toFixed(1)}</div>
            <div className="text-xs text-white/70">Avg per Query</div>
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
      step: 1,
      icon: Sparkles,
      title: 'Generate Queries',
      description: 'Create industry-specific test queries',
      href: '/dashboard/generate',
      recommended: true,
      enabled: true,
    },
    {
      step: 2,
      icon: Play,
      title: 'Execute Tests',
      description: 'Run queries across LLM providers',
      href: '/dashboard/execute',
      recommended: false,
      enabled: false,
    },
    {
      step: 3,
      icon: BarChart3,
      title: 'View Analytics',
      description: 'Deep dive into citation data and trends',
      href: '/dashboard/analytics',
      recommended: false,
      enabled: false,
    },
    {
      step: 4,
      icon: Brain,
      title: 'Get Recommendations',
      description: 'AI-suggested queries to improve your score',
      href: '/dashboard/recommendations',
      recommended: false,
      enabled: false,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Step 1 - Prominent */}
      {actions[0] && (() => {
        const action = actions[0];
        const Icon = action.icon;
        return (
          <Link href={action.href}>
            <div className="bg-bg-secondary border-2 border-brand-500 rounded-xl p-6 hover:border-brand-600 transition-all group cursor-pointer">
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-brand-500/20 border border-brand-500/30 flex-shrink-0">
                  <Icon className="h-5 w-5 text-brand-500" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-white">{action.step}. {action.title}</h3>
                    {action.recommended && (
                      <span className="px-2 py-0.5 bg-brand-500 text-white text-xs font-medium rounded">RECOMMENDED</span>
                    )}
                  </div>
                  <p className="text-sm text-white/70 mb-4">{action.description}</p>
                  <Button className="bg-brand-500 hover:bg-brand-600 text-white">
                    Start Generating →
                  </Button>
                </div>
              </div>
            </div>
          </Link>
        );
      })()}

      {/* Steps 2-4 - Collapsed/Disabled */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {actions.slice(1).map((action) => {
          const Icon = action.icon;
          const content = (
            <div className={`bg-bg-secondary border border-border rounded-xl p-6 opacity-60 ${action.enabled ? 'hover:border-white/30 cursor-pointer' : 'cursor-not-allowed'}`}>
              <div className="flex items-start gap-4">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-bg-tertiary border border-border flex-shrink-0">
                  <Icon className="h-5 w-5 text-white/40" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-semibold text-white/60">{action.step}. {action.title}</h3>
                    <span className="px-2 py-0.5 bg-white/10 text-white/60 text-xs font-medium rounded">Step {action.step}</span>
                  </div>
                  <p className="text-sm text-white/50 mb-4">{action.description}</p>
                  <div className="flex items-center text-white/40 text-sm">
                    <span>Get Started →</span>
                  </div>
                </div>
              </div>
            </div>
          );

          if (action.enabled) {
            return (
              <Link key={action.href} href={action.href}>
                {content}
              </Link>
            );
          }

          return (
            <div key={action.href} className="cursor-not-allowed">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// How AIQ Score Works
function HowItWorks() {
  return (
    <div className="bg-bg-secondary border border-border rounded-xl p-8 backdrop-blur-sm">
      <h2 className="text-2xl font-bold text-white mb-6">Your AIQ Score Measures 3 Key Dimensions</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-bg-primary border border-border rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-brand-500/20 border border-brand-500/30">
              <BarChart className="h-5 w-5 text-brand-500" />
            </div>
            <h3 className="text-lg font-semibold text-white">Citation Rate</h3>
          </div>
          <p className="text-sm text-white/70">
            How often LLMs mention your brand across queries. Higher is better - shows your brand is consistently mentioned.
          </p>
          <div className="mt-3 text-xs text-white/60 font-medium">Worth up to 35 points</div>
        </div>

        <div className="bg-bg-primary border border-border rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-brand-500/20 border border-brand-500/30">
              <Globe className="h-5 w-5 text-brand-500" />
            </div>
            <h3 className="text-lg font-semibold text-white">Domain Diversity</h3>
          </div>
          <p className="text-sm text-white/70">
            Breadth of topic coverage across sources. Demonstrates broad visibility across different domains.
          </p>
          <div className="mt-3 text-xs text-white/60 font-medium">Worth up to 35 points</div>
        </div>

        <div className="bg-bg-primary border border-border rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-brand-500/20 border border-brand-500/30">
              <TrendingUp className="h-5 w-5 text-brand-500" />
            </div>
            <h3 className="text-lg font-semibold text-white">Growth Trend</h3>
          </div>
          <p className="text-sm text-white/70">
            Positive momentum in AI visibility. Shows you're improving your brand's presence in AI-generated answers over time.
          </p>
          <div className="mt-3 text-xs text-white/60 font-medium">Worth up to 30 points</div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-brand-500/10 border border-brand-500/20 rounded-lg">
        <p className="text-sm text-white/90">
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

      {/* Quick Actions */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-4">Quick Actions</h2>
        <QuickActions />
      </div>
    </div>
  );
}
