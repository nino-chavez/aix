/**
 * Query Set Detail Page
 * View and manage individual queries within a query set
 */

// Force dynamic rendering
export const dynamic = 'force-dynamic';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { getQueriesFromSet } from '@/app/actions/query-library';
import { QuerySetDetailContainer } from '@/components/dashboard/library/QuerySetDetailContainer';
import { ArrowLeft, Play, Calendar, Tag, FileText } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export const metadata = {
  title: 'Query Set Details | AIQ',
  description: 'View and manage queries in a saved query set',
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function QuerySetDetailPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getQueriesFromSet(id);

  if (!result.success || !result.data) {
    notFound();
  }

  const { querySet, queries } = result.data;

  // Get user and organization info
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    notFound();
  }

  const { data: userOrg } = await supabase
    .from('user_organizations')
    .select('organization_id')
    .eq('user_id', user.id)
    .single();

  if (!userOrg) {
    notFound();
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link href="/dashboard/library">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Library
              </Button>
            </Link>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{querySet.name}</h1>
          {querySet.description && (
            <p className="text-muted-foreground">{querySet.description}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Link href={`/dashboard/execute?setId=${querySet.id}`}>
            <Button>
              <Play className="h-4 w-4 mr-2" />
              Execute All Queries
            </Button>
          </Link>
        </div>
      </div>

      {/* Metadata Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Query Set Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Total Queries</p>
                <p className="text-lg font-semibold">{querySet.totalQueries}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="text-lg font-semibold">
                  {new Date(querySet.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Industry</p>
                <p className="text-lg font-semibold">{querySet.industry}</p>
              </div>
            </div>
          </div>

          {/* Tags */}
          {querySet.tags && querySet.tags.length > 0 && (
            <div>
              <p className="text-sm text-muted-foreground mb-2">Tags</p>
              <div className="flex flex-wrap gap-2">
                {querySet.tags.map((tag) => (
                  <Badge key={tag} variant="outline">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Focus Area */}
          {querySet.focus && (
            <div>
              <p className="text-sm text-muted-foreground mb-1">Focus Area</p>
              <p className="text-sm">{querySet.focus}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabbed Interface with Data Loading */}
      <QuerySetDetailContainer
        querySetId={querySet.id}
        queries={queries}
        organizationId={userOrg.organization_id}
        userId={user.id}
        querySetName={querySet.name}
      />
    </div>
  );
}
