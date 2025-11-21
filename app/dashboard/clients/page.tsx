/**
 * Client Engagements Management Page
 * List and manage client engagements for multi-client consultant workflows
 */

import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { Plus, Briefcase } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getClientEngagements } from '@/app/actions/client-engagements';
import { ClientEngagementsList } from '@/components/clients/ClientEngagementsList';

export const metadata: Metadata = {
  title: 'Client Engagements | AIQ',
  description: 'Manage client engagements for multi-client consultant workflows',
};

export const dynamic = 'force-dynamic';

async function EngagementsData() {
  const result = await getClientEngagements();

  if (!result.success) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-destructive">
            Error loading engagements: {result.error || 'Unknown error'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return <ClientEngagementsList engagements={result.data || []} />;
}

export default async function ClientsPage() {
  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Client Engagements
          </h1>
          <p className="mt-2 text-white/70">
            Manage your client engagements and switch between different client contexts
          </p>
        </div>
        <Link href="/dashboard/clients/new">
          <Button className="bg-purple-500 hover:bg-purple-600 text-white">
            <Plus className="mr-2 h-4 w-4" />
            New Engagement
          </Button>
        </Link>
      </div>

      {/* Engagements List */}
      <Suspense
        fallback={
          <Card>
            <CardHeader>
              <CardTitle>Client Engagements</CardTitle>
              <CardDescription>Loading engagements...</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-lg bg-muted"
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        }
      >
        <EngagementsData />
      </Suspense>
    </div>
  );
}

