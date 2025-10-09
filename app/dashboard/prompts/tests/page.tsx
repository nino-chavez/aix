/**
 * Prompt A/B Tests Page
 *
 * List and manage prompt A/B tests.
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import type { Metadata } from 'next';
import { listPromptTests } from '@/app/actions/prompt-tests';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Play, Pause, CheckCircle, XCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'A/B Tests | AEO/GEO Platform',
  description: 'Manage prompt A/B tests and experiments',
};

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

function getStatusIcon(status: string) {
  switch (status) {
    case 'draft':
      return <Clock className="h-4 w-4" />;
    case 'running':
      return <Play className="h-4 w-4" />;
    case 'completed':
      return <CheckCircle className="h-4 w-4" />;
    case 'paused':
      return <Pause className="h-4 w-4" />;
    case 'failed':
      return <XCircle className="h-4 w-4" />;
    default:
      return <Clock className="h-4 w-4" />;
  }
}

async function TestsList() {
  const result = await listPromptTests({ limit: 50 });

  if (!result.success || !result.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Tests</CardTitle>
          <CardDescription>A/B tests for prompt optimization</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {result.error || 'Failed to load tests'}
          </p>
        </CardContent>
      </Card>
    );
  }

  const tests = result.data;

  if (tests.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Your Tests</CardTitle>
          <CardDescription>A/B tests for prompt optimization</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="mx-auto h-12 w-12 text-muted-foreground mb-4">
              <svg
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                />
              </svg>
            </div>
            <h3 className="text-lg font-semibold mb-2">No tests yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first A/B test to start optimizing prompts
            </p>
            <Button asChild>
              <Link href="/dashboard/prompts/tests/new">
                <Plus className="mr-2 h-4 w-4" />
                Create Test
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Group by status
  const testsByStatus = tests.reduce((acc, test) => {
    if (!acc[test.status]) acc[test.status] = [];
    acc[test.status].push(test);
    return acc;
  }, {} as Record<string, typeof tests>);

  const statusOrder = ['running', 'paused', 'draft', 'completed', 'failed'];

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-5">
        {statusOrder.map((status) => {
          const count = testsByStatus[status]?.length || 0;
          if (count === 0 && status !== 'running') return null;

          return (
            <Card key={status}>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground capitalize">
                  {status}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  {getStatusIcon(status)}
                  <span className="text-2xl font-bold">{count}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Test List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>All Tests</CardTitle>
              <CardDescription>
                {tests.length} test{tests.length !== 1 ? 's' : ''}
              </CardDescription>
            </div>
            <Button asChild>
              <Link href="/dashboard/prompts/tests/new">
                <Plus className="mr-2 h-4 w-4" />
                New Test
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tests.map((test) => (
              <Link
                key={test.id}
                href={`/dashboard/prompts/tests/${test.id}`}
                className="block"
              >
                <div className="rounded-lg border p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{test.name}</h3>
                        <Badge className={getStatusColor(test.status)}>
                          {test.status}
                        </Badge>
                        {test.confidence_level && (
                          <Badge variant="outline" className="text-xs">
                            {(test.confidence_level * 100).toFixed(0)}% confidence
                          </Badge>
                        )}
                      </div>
                      {test.description && (
                        <p className="text-sm text-muted-foreground mb-2">
                          {test.description}
                        </p>
                      )}
                      {test.hypothesis && (
                        <div className="text-sm bg-muted/50 p-2 rounded mb-2">
                          <span className="font-semibold">Hypothesis: </span>
                          {test.hypothesis}
                        </div>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span>
                          Sample size: {test.sample_size} queries per variant
                        </span>
                        {test.started_at && (
                          <span>
                            Started: {new Date(test.started_at).toLocaleDateString()}
                          </span>
                        )}
                        {test.completed_at && (
                          <span>
                            Completed:{' '}
                            {new Date(test.completed_at).toLocaleDateString()}
                          </span>
                        )}
                        <span>
                          Created: {new Date(test.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PromptTestsPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">A/B Tests</h1>
        <p className="mt-2 text-muted-foreground">
          Test prompt variations and optimize with statistical confidence
        </p>
      </div>

      {/* Content */}
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-lg bg-muted" />}
      >
        <TestsList />
      </Suspense>
    </div>
  );
}
