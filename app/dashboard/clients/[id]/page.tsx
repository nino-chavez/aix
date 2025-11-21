/**
 * Client Engagement Detail Page
 * View details, brands, and analytics for a specific client engagement
 */

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Briefcase, Building2, Calendar, FileText } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getClientEngagementWithStats } from '@/app/actions/client-engagements';
import { getBrands } from '@/app/actions/brands';
import { format } from 'date-fns';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Edit, Move } from 'lucide-react';
import { ReassignBrandsDialog } from '@/components/clients/ReassignBrandsDialog';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getClientEngagementWithStats(id);

  if (!result.success || !result.data) {
    return {
      title: 'Client Engagement | AIQ',
    };
  }

  return {
    title: `${result.data.name} | AIQ`,
    description: `Client engagement details for ${result.data.name}`,
  };
}

export const dynamic = 'force-dynamic';

async function EngagementDetails({ engagementId }: { engagementId: string }) {
  const [engagementResult, brandsResult] = await Promise.all([
    getClientEngagementWithStats(engagementId),
    getBrands({ clientEngagementId: engagementId }),
  ]);

  if (!engagementResult.success || !engagementResult.data) {
    return <div>Error loading engagement details</div>;
  }

  const engagement = engagementResult.data;
  const brands = brandsResult.success ? brandsResult.data || [] : [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-500">Active</Badge>;
      case 'completed':
        return <Badge className="bg-blue-500">Completed</Badge>;
      case 'archived':
        return <Badge variant="secondary">Archived</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Engagement Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-2xl flex items-center gap-2">
                <Briefcase className="h-6 w-6 text-purple-500" />
                {engagement.name}
              </CardTitle>
              <CardDescription className="mt-2 flex items-center gap-4">
                {engagement.industry_category && (
                  <span className="flex items-center gap-1">
                    <Building2 className="h-4 w-4" />
                    {engagement.industry_category}
                  </span>
                )}
                {getStatusBadge(engagement.status)}
              </CardDescription>
            </div>
            <Link href={`/dashboard/clients/${engagementId}/edit`}>
              <Button variant="outline" size="sm">
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {engagement.client_domain && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Client Domain</p>
                <p className="text-sm">{engagement.client_domain}</p>
              </div>
            )}
            {engagement.engagement_start_date && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Start Date</p>
                  <p className="text-sm">
                    {format(new Date(engagement.engagement_start_date), 'MMM d, yyyy')}
                  </p>
                </div>
              </div>
            )}
            {engagement.engagement_end_date && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium text-muted-foreground">End Date</p>
                  <p className="text-sm">
                    {format(new Date(engagement.engagement_end_date), 'MMM d, yyyy')}
                  </p>
                </div>
              </div>
            )}
            {engagement.last_activity_date && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Last Activity</p>
                <p className="text-sm">
                  {format(new Date(engagement.last_activity_date), 'MMM d, yyyy')}
                </p>
              </div>
            )}
          </div>
          {engagement.notes && (
            <div className="flex items-start gap-2 pt-4 border-t">
              <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Notes</p>
                <p className="text-sm whitespace-pre-wrap">{engagement.notes}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Brands</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{engagement.brand_count || 0}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Brands in this engagement
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Queries</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{engagement.query_count || 0}</p>
            <p className="text-sm text-muted-foreground mt-1">
              Total queries executed
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mt-2">{getStatusBadge(engagement.status)}</div>
            <p className="text-sm text-muted-foreground mt-1">
              Engagement status
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Brands List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Brands in This Engagement</CardTitle>
              <CardDescription>
                All brands associated with this client engagement
              </CardDescription>
            </div>
            {brands.length > 0 && (
              <ReassignBrandsDialog
                brandIds={brands.map((b) => b.id)}
                brands={brands}
                currentEngagementId={engagementId}
              >
                <Button variant="outline" size="sm">
                  <Move className="mr-2 h-4 w-4" />
                  Reassign Brands
                </Button>
              </ReassignBrandsDialog>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {brands.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground mb-4">No brands in this engagement yet</p>
              <Link href="/dashboard/brands">
                <Button variant="outline">Add Brands</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/dashboard/brands/${brand.id}`}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="font-medium">{brand.brand_name}</p>
                    {brand.domain && (
                      <p className="text-sm text-muted-foreground">{brand.domain}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {brand.is_your_brand && (
                      <Badge variant="default">Your Brand</Badge>
                    )}
                    {brand.is_competitor && (
                      <Badge variant="secondary">Competitor</Badge>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default async function ClientEngagementDetailPage({ params }: PageProps) {
  const { id } = await params;
  const result = await getClientEngagementWithStats(id);

  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/clients">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Client Engagement
          </h1>
          <p className="mt-2 text-white/70">
            View details and manage brands for this engagement
          </p>
        </div>
      </div>

      {/* Engagement Details */}
      <Suspense
        fallback={
          <Card>
            <CardHeader>
              <CardTitle>Loading engagement...</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64 animate-pulse rounded-lg bg-muted" />
            </CardContent>
          </Card>
        }
      >
        <EngagementDetails engagementId={id} />
      </Suspense>
    </div>
  );
}

