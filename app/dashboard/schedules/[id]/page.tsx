/**
 * Schedule Detail Page
 * View and manage a single schedule
 */

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getSchedule, getScheduleExecutions } from '@/app/actions/schedules';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';

interface PageProps {
  params: Promise<{ id: string }>;
}

async function ScheduleDetailContent({ scheduleId }: { scheduleId: string }) {
  const scheduleResult = await getSchedule(scheduleId);
  const executionsResult = await getScheduleExecutions(scheduleId);

  if (!scheduleResult.success || !scheduleResult.data) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-destructive mb-4">
            {scheduleResult.error || 'Schedule not found'}
          </p>
          <Link href="/dashboard/schedules">
            <Button variant="outline">Back to Schedules</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const schedule = scheduleResult.data;
  const executions = executionsResult.success ? executionsResult.data || [] : [];

  return (
    <div className="space-y-6">
      {/* Schedule Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{schedule.name}</CardTitle>
              {schedule.description && (
                <p className="text-sm text-muted-foreground mt-1">{schedule.description}</p>
              )}
            </div>
            <Badge variant={schedule.isActive ? 'default' : 'secondary'}>
              {schedule.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Frequency</p>
              <p className="font-semibold">{schedule.frequency}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Time</p>
              <p className="font-semibold">{schedule.timeOfDay}</p>
            </div>
            {schedule.nextRun && (
              <div>
                <p className="text-muted-foreground">Next Run</p>
                <p className="font-semibold">{new Date(schedule.nextRun).toLocaleString()}</p>
              </div>
            )}
            {schedule.lastRun && (
              <div>
                <p className="text-muted-foreground">Last Run</p>
                <p className="font-semibold">{new Date(schedule.lastRun).toLocaleString()}</p>
              </div>
            )}
          </div>
          <div>
            <p className="text-sm text-muted-foreground mb-2">Providers</p>
            <div className="flex flex-wrap gap-1">
              {schedule.providers.map((provider) => (
                <Badge key={provider} variant="secondary">
                  {provider}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Execution History */}
      <Card>
        <CardHeader>
          <CardTitle>Execution History</CardTitle>
        </CardHeader>
        <CardContent>
          {executions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No executions yet</p>
          ) : (
            <div className="space-y-2">
              {executions.map((execution) => (
                <div
                  key={execution.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div>
                    <p className="font-semibold">
                      {new Date(execution.startedAt).toLocaleString()}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {execution.queriesExecuted} queries • ${execution.totalCost.toFixed(4)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      execution.status === 'completed'
                        ? 'default'
                        : execution.status === 'failed'
                        ? 'destructive'
                        : 'secondary'
                    }
                  >
                    {execution.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default async function ScheduleDetailPage({ params }: PageProps) {
  const { id } = await params;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/schedules">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Schedules
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-white">Schedule Details</h1>
        </div>
      </div>

      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading schedule...</p>
            </CardContent>
          </Card>
        }
      >
        <ScheduleDetailContent scheduleId={id} />
      </Suspense>
    </div>
  );
}

