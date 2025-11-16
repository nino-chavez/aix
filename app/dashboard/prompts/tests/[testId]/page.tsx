/**
 * Prompt A/B Test Details Page
 *
 * View test results, variant performance, and winner analysis.
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { getPromptTest } from '@/app/actions/prompt-tests';
import { TestHeader } from '@/components/dashboard/prompts/tests/TestHeader';
import { TestStats } from '@/components/dashboard/prompts/tests/TestStats';
import { TestWinnerAnalysis } from '@/components/dashboard/prompts/tests/TestWinnerAnalysis';
import { TestVariantsPerformance } from '@/components/dashboard/prompts/tests/TestVariantsPerformance';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Test Details | AIQ',
  description: 'View A/B test results and analysis',
};

interface PageProps {
  params: Promise<{
    testId: string;
  }>;
}

// Load test basic info for sample size (needed for stats)
async function TestInfo({ testId }: { testId: string }) {
  const testResult = await getPromptTest(testId);

  if (!testResult.success || !testResult.data) {
    notFound();
  }

  return testResult.data;
}

function HeaderSkeleton() {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex-1 space-y-2">
        <div className="h-9 w-64 bg-muted/50 rounded animate-pulse" />
        <div className="h-5 w-96 bg-muted/50 rounded animate-pulse" />
      </div>
      <div className="h-10 w-32 bg-muted/50 rounded animate-pulse" />
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-24 bg-muted/50 rounded-lg animate-pulse" />
      ))}
    </div>
  );
}

function ContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-48 bg-muted/50 rounded-lg animate-pulse" />
      <div className="h-96 bg-muted/50 rounded-lg animate-pulse" />
    </div>
  );
}

export default async function TestDetailPage({ params }: PageProps) {
  const { testId } = await params;
  const test = await TestInfo(testId);

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <Button variant="ghost" size="sm" asChild>
        <Link href="/dashboard/prompts/tests">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Tests
        </Link>
      </Button>

      {/* Header - Loaded with Suspense for progressive rendering */}
      <Suspense fallback={<HeaderSkeleton />}>
        <TestHeader testId={testId} />
      </Suspense>

      {/* Test Stats - Loaded with Suspense */}
      <Suspense fallback={<StatsSkeleton />}>
        <TestStats testId={testId} sampleSize={test.sample_size} />
      </Suspense>

      {/* Winner Analysis - Loaded with Suspense */}
      <Suspense fallback={null}>
        <TestWinnerAnalysis testId={testId} />
      </Suspense>

      {/* Variants Performance - Loaded with Suspense */}
      <Suspense fallback={<ContentSkeleton />}>
        <TestVariantsPerformance testId={testId} sampleSize={test.sample_size} />
      </Suspense>
    </div>
  );
}
