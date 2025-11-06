/**
 * Batch Executions Dashboard
 * Comprehensive view of all batch executions with status, progress, and history
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { BatchExecutionsDashboard } from '@/components/dashboard/batches/BatchExecutionsDashboard';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

export const metadata = {
  title: 'Batch Executions | AIQ',
  description: 'Monitor and manage batch query executions',
};

interface PageProps {
  searchParams: Promise<{ batchId?: string; status?: string }>;
}

export default async function BatchesPage({ searchParams }: PageProps) {
  const { batchId, status } = await searchParams;

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Batch Executions</h1>
        <p className="text-white/70 mt-2">
          Monitor batch query executions, track progress, and view execution history
        </p>
      </div>

      {/* Dashboard Content */}
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading batch executions...</p>
            </CardContent>
          </Card>
        }
      >
        <BatchExecutionsDashboard selectedBatchId={batchId} filterStatus={status} />
      </Suspense>
    </div>
  );
}

