/**
 * Prompt A/B Test Details Page
 *
 * View test results, variant performance, and winner analysis.
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  getPromptTest,
  getTestVariants,
  getVariantStats,
  getTestWinnerAnalysis,
} from '@/app/actions/prompt-tests';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowLeft,
  Play,
  Pause,
  CheckCircle,
  Trophy,
  TrendingUp,
  TrendingDown,
  Activity,
} from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Test Details | AEO/GEO Platform',
  description: 'View A/B test results and analysis',
};

interface PageProps {
  params: Promise<{
    testId: string;
  }>;
}

function getStatusColor(status: string) {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-800';
    case 'running':
      return 'bg-blue-100 text-blue-800';
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'paused':
      return 'bg-yellow-100 text-yellow-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

async function TestDetails({ testId }: { testId: string }) {
  const [testResult, variantsResult, statsResult, winnerResult] =
    await Promise.all([
      getPromptTest(testId),
      getTestVariants(testId),
      getVariantStats(testId),
      getTestWinnerAnalysis(testId),
    ]);

  if (!testResult.success || !testResult.data) {
    notFound();
  }

  const test = testResult.data;
  const variants = variantsResult.success && variantsResult.data ? variantsResult.data : [];
  const stats = statsResult.success && statsResult.data ? statsResult.data : [];
  const winner = winnerResult.success ? winnerResult.data : null;

  // Calculate totals
  const totalRuns = stats.reduce((sum, s) => sum + s.total_runs, 0);
  const avgCitationCount =
    stats.reduce((sum, s) => sum + (s.avg_citation_count || 0), 0) /
    (stats.length || 1);
  const avgQualityScore =
    stats.reduce((sum, s) => sum + (s.avg_quality_score || 0), 0) /
    (stats.length || 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-bold">{test.name}</h1>
            <Badge className={getStatusColor(test.status)}>{test.status}</Badge>
          </div>
          {test.description && (
            <p className="text-muted-foreground mb-2">{test.description}</p>
          )}
          {test.hypothesis && (
            <div className="bg-muted/50 p-3 rounded-lg">
              <span className="font-semibold">Hypothesis: </span>
              {test.hypothesis}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {test.status === 'draft' && (
            <Button size="sm">
              <Play className="mr-2 h-4 w-4" />
              Start Test
            </Button>
          )}
          {test.status === 'running' && (
            <>
              <Button variant="outline" size="sm">
                <Pause className="mr-2 h-4 w-4" />
                Pause
              </Button>
              <Button size="sm">
                <CheckCircle className="mr-2 h-4 w-4" />
                Complete
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Test Configuration */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Runs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted-foreground" />
              <span className="text-2xl font-bold">{totalRuns}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Target: {test.sample_size * variants.length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Variants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold">{variants.length}</span>
            <p className="text-xs text-muted-foreground mt-1">
              {variants.filter((v) => v.is_control).length} control
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Citations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold">
              {avgCitationCount.toFixed(1)}
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Quality
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-2xl font-bold">
              {avgQualityScore.toFixed(1)}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Winner Analysis */}
      {winner && (
        <Card className="border-green-200 bg-green-50/50">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-yellow-600" />
              <CardTitle>Winner Detected</CardTitle>
            </div>
            <CardDescription>{winner.analysis.summary}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Winning Variant
                </div>
                <div className="font-semibold">{winner.winning_variant_name}</div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Improvement
                </div>
                <div className="flex items-center gap-2">
                  {winner.improvement_pct > 0 ? (
                    <TrendingUp className="h-4 w-4 text-green-600" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-600" />
                  )}
                  <span className="font-semibold">
                    {Math.abs(winner.improvement_pct).toFixed(1)}%
                  </span>
                </div>
              </div>
              <div>
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  Confidence
                </div>
                <div>
                  <Badge
                    variant={
                      winner.is_statistically_significant ? 'default' : 'secondary'
                    }
                  >
                    {winner.is_statistically_significant
                      ? 'Significant'
                      : 'Not Significant'}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="bg-white p-3 rounded-lg border">
              <div className="text-sm font-semibold mb-1">Recommendation:</div>
              <p className="text-sm text-muted-foreground">
                {winner.analysis.recommendation}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Variant Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Variant Performance</CardTitle>
          <CardDescription>
            Compare performance across all test variants
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.map((stat) => {
              const progressPct =
                (stat.total_runs / test.sample_size) * 100;

              return (
                <div
                  key={stat.variant_id}
                  className="rounded-lg border p-4"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <h4 className="font-semibold">{stat.variant_name}</h4>
                      {stat.is_control && (
                        <Badge variant="outline" className="text-xs">
                          Control
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {stat.total_runs} / {test.sample_size} runs
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-3">
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: `${Math.min(progressPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Citations</div>
                      <div className="font-semibold">
                        {stat.avg_citation_count?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Position</div>
                      <div className="font-semibold">
                        {stat.avg_citation_position?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Quality</div>
                      <div className="font-semibold">
                        {stat.avg_quality_score?.toFixed(2) || '0.00'}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Success Rate</div>
                      <div className="font-semibold">
                        {((stat.success_rate || 0) * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Avg Cost</div>
                      <div className="font-semibold">
                        ${stat.avg_cost?.toFixed(4) || '0.0000'}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Variants List */}
      <Card>
        <CardHeader>
          <CardTitle>Test Variants</CardTitle>
          <CardDescription>Prompt variations being tested</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {variants.map((variant) => (
              <div key={variant.id} className="rounded-lg border p-4">
                <div className="flex items-center gap-2 mb-2">
                  <h4 className="font-semibold">{variant.variant_name}</h4>
                  {variant.is_control && (
                    <Badge variant="outline" className="text-xs">
                      Control
                    </Badge>
                  )}
                </div>
                <p className="text-sm font-mono bg-muted/50 p-2 rounded">
                  {variant.prompt_text}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default async function TestDetailPage({ params }: PageProps) {
  const { testId } = await params;

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild>
        <Link href="/dashboard/prompts/tests">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tests
        </Link>
      </Button>

      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}
      >
        <TestDetails testId={testId} />
      </Suspense>
    </div>
  );
}
