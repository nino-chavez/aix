/**
 * Query Detail Page
 * Shows full details of a single query including all LLM responses and citations
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { QueryDetailView } from '@/components/dashboard/analytics/QueryDetailView';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';
import { getQueryDetails } from '@/app/actions/analytics';
import { notFound } from 'next/navigation';

interface PageProps {
  params: Promise<{ queryId: string }>;
}

export default async function QueryDetailPage({ params }: PageProps) {
  const { queryId } = await params;
  const result = await getQueryDetails(queryId);

  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <div className="space-y-6 p-6">
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading query details...</p>
            </CardContent>
          </Card>
        }
      >
        <QueryDetailView query={result.data} />
      </Suspense>
    </div>
  );
}

