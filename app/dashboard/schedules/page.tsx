/**
 * Schedules Page
 * Manage scheduled query executions
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { ScheduledQueriesList } from '@/components/dashboard/schedules/ScheduledQueriesList';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export const metadata = {
  title: 'Schedules | AIQ',
  description: 'Manage scheduled query executions',
};

export default async function SchedulesPage() {
  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Schedules</h1>
          <p className="text-white/70 mt-2">
            Schedule recurring query executions to run automatically
          </p>
        </div>
        <Link href="/dashboard/schedules/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Schedule
          </Button>
        </Link>
      </div>

      {/* Schedules List */}
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading schedules...</p>
            </CardContent>
          </Card>
        }
      >
        <ScheduledQueriesList />
      </Suspense>
    </div>
  );
}

