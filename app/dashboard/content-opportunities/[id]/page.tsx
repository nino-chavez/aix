/**
 * Content Opportunity Detail Page
 * Detailed view of a single content opportunity with tasks
 */

import { Suspense } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getAllOpportunities, getOpportunityTasks, createOpportunityTasks } from '@/app/actions/content-opportunities';
import { TaskList } from '@/components/content-strategy/TaskList';
import { CreateBriefButton } from '@/components/content-strategy/CreateBriefButton';
import { CreateTasksButton } from '@/components/content-strategy/CreateTasksButton';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Opportunity Details | AIQ',
  description: 'View details and manage tasks for a content opportunity',
};

interface PageProps {
  params: {
    id: string;
  };
}

export default async function OpportunityDetailPage({ params }: PageProps) {
  const { id: opportunityId } = params;

  const [opportunityResult, tasksResult] = await Promise.all([
    getAllOpportunities(),
    getOpportunityTasks(opportunityId),
  ]);

  const opportunity =
    opportunityResult.success && opportunityResult.data
      ? opportunityResult.data.find((opp) => opp.id === opportunityId)
      : null;

  if (!opportunity) {
    return (
      <div className="space-y-6 p-6">
        <Link
          href="/dashboard/content-opportunities"
          className="inline-flex items-center text-sm text-white/70 hover:text-white"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Opportunities
        </Link>
        <Card>
          <CardContent className="py-8 text-center">
            <h2 className="text-xl font-semibold text-white mb-2">Opportunity Not Found</h2>
            <p className="text-muted-foreground">
              The requested opportunity could not be found or you do not have access.
            </p>
            <Link href="/dashboard/content-opportunities">
              <Button className="mt-4">Go to Opportunities</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const tasks = tasksResult.success && tasksResult.data ? tasksResult.data : [];

  const priorityVariant =
    opportunity.priority === 'urgent'
      ? 'destructive'
      : opportunity.priority === 'high'
      ? 'default'
      : 'secondary';

  const statusVariant =
    opportunity.status === 'completed'
      ? 'default'
      : opportunity.status === 'in_progress'
      ? 'secondary'
      : 'outline';

  return (
    <div className="space-y-6 p-6">
      {/* Back Navigation */}
      <Link
        href="/dashboard/content-opportunities"
        className="inline-flex items-center text-sm text-white/70 hover:text-white"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Opportunities
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">{opportunity.title}</h1>
          <p className="text-white/70 mt-2">{opportunity.description}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={priorityVariant}>{opportunity.priority}</Badge>
          <Badge variant={statusVariant}>{opportunity.status}</Badge>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Opportunity Details */}
        <Card>
          <CardHeader>
            <CardTitle>Opportunity Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Type</p>
              <p className="text-sm capitalize">
                {opportunity.opportunityType.replace('_', ' ')}
              </p>
            </div>

            {opportunity.ourRanking && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Current Ranking</p>
                <p className="text-sm">#{opportunity.ourRanking}</p>
              </div>
            )}

            {opportunity.targetRanking && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Target Ranking</p>
                <p className="text-sm">#{opportunity.targetRanking}</p>
              </div>
            )}

            {opportunity.estimatedImpact && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Estimated Impact</p>
                <p className="text-sm capitalize">{opportunity.estimatedImpact}</p>
              </div>
            )}

            {opportunity.estimatedEffort && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Estimated Effort</p>
                <p className="text-sm capitalize">{opportunity.estimatedEffort}</p>
              </div>
            )}

            {opportunity.relatedQueryText && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Related Query</p>
                <p className="text-sm italic">&quot;{opportunity.relatedQueryText}&quot;</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recommended Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Recommended Actions</CardTitle>
          </CardHeader>
          <CardContent>
            {opportunity.recommendedActions.length > 0 ? (
              <ul className="space-y-2">
                {opportunity.recommendedActions.map((action, idx) => (
                  <li key={idx} className="text-sm flex items-start gap-2">
                    <span className="text-primary mt-1">•</span>
                    <span>{action}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No recommended actions</p>
            )}
          </CardContent>
        </Card>

        {/* Keywords */}
        {opportunity.keywordsToTarget.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Keywords to Target</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {opportunity.keywordsToTarget.map((keyword, idx) => (
                  <Badge key={idx} variant="outline">
                    {keyword}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Content Type Suggestions */}
        {opportunity.contentTypeSuggestions.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Suggested Content Types</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {opportunity.contentTypeSuggestions.map((type, idx) => (
                  <Badge key={idx} variant="secondary">
                    {type.replace('_', ' ')}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Actions */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Actions</CardTitle>
            <CreateBriefButton opportunityId={opportunity.id} />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Create a content brief or generate tasks to start working on this opportunity.
          </p>
          {tasks.length === 0 && (
            <CreateTasksButton opportunityId={opportunity.id} />
          )}
        </CardContent>
      </Card>

      {/* Tasks */}
      <Suspense
        fallback={
          <Card>
            <CardContent className="py-8 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
              <p className="text-sm text-muted-foreground">Loading tasks...</p>
            </CardContent>
          </Card>
        }
      >
        <TaskList opportunityId={opportunityId} initialTasks={tasks} />
      </Suspense>
    </div>
  );
}

