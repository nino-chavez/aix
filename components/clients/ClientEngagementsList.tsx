'use client';

/**
 * Client Engagements List Component
 * Displays a list of client engagements with status, stats, and actions
 */

import { useState } from 'react';
import Link from 'next/link';
import { Briefcase, Calendar, Building2, FileText, Archive, MoreVertical, Plus } from 'lucide-react';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ClientEngagement } from '@/types/client-engagement';
import { archiveClientEngagement } from '@/app/actions/client-engagements';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface ClientEngagementsListProps {
  engagements: ClientEngagement[];
}

export function ClientEngagementsList({ engagements }: ClientEngagementsListProps) {
  const router = useRouter();
  const [archiving, setArchiving] = useState<string | null>(null);

  const handleArchive = async (engagementId: string) => {
    setArchiving(engagementId);
    try {
      const result = await archiveClientEngagement(engagementId);
      if (result.success) {
        toast.success('Engagement archived successfully');
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to archive engagement');
      }
    } catch (error) {
      toast.error('An error occurred while archiving the engagement');
    } finally {
      setArchiving(null);
    }
  };

  // Group engagements by status
  const activeEngagements = engagements.filter(e => e.status === 'active');
  const completedEngagements = engagements.filter(e => e.status === 'completed');
  const archivedEngagements = engagements.filter(e => e.status === 'archived');

  const getStatusBadge = (status: ClientEngagement['status']) => {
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

  if (engagements.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Client Engagements</CardTitle>
          <CardDescription>
            Create your first client engagement to get started
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/dashboard/clients/new">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Engagement
            </Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  const EngagementCard = ({ engagement }: { engagement: ClientEngagement }) => (
    <Card className="hover:bg-muted/50 transition-colors">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <Briefcase className="h-5 w-5 text-purple-500" />
              <CardTitle className="text-lg">
                <Link
                  href={`/dashboard/clients/${engagement.id}`}
                  className="hover:underline"
                >
                  {engagement.name}
                </Link>
              </CardTitle>
            </div>
            <CardDescription className="flex items-center gap-4 mt-2">
              {engagement.industry_category && (
                <span className="flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {engagement.industry_category}
                </span>
              )}
              {engagement.client_domain && (
                <span className="text-xs">{engagement.client_domain}</span>
              )}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(engagement.status)}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/clients/${engagement.id}`}>
                    View Details
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={`/dashboard/clients/${engagement.id}/edit`}>
                    Edit
                  </Link>
                </DropdownMenuItem>
                {engagement.status === 'active' && (
                  <DropdownMenuItem
                    onClick={() => handleArchive(engagement.id)}
                    disabled={archiving === engagement.id}
                  >
                    <Archive className="mr-2 h-4 w-4" />
                    Archive
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {engagement.engagement_start_date && (
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Started:</span>
              <span>
                {format(new Date(engagement.engagement_start_date), 'MMM d, yyyy')}
              </span>
            </div>
          )}
          {engagement.engagement_end_date && (
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">Ends:</span>
              <span>
                {format(new Date(engagement.engagement_end_date), 'MMM d, yyyy')}
              </span>
            </div>
          )}
        </div>
        {engagement.notes && (
          <div className="mt-4 flex items-start gap-2">
            <FileText className="h-4 w-4 text-muted-foreground mt-0.5" />
            <p className="text-sm text-muted-foreground line-clamp-2">
              {engagement.notes}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Active Engagements */}
      {activeEngagements.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Active Engagements</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeEngagements.map((engagement) => (
              <EngagementCard key={engagement.id} engagement={engagement} />
            ))}
          </div>
        </div>
      )}

      {/* Completed Engagements */}
      {completedEngagements.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Completed</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {completedEngagements.map((engagement) => (
              <EngagementCard key={engagement.id} engagement={engagement} />
            ))}
          </div>
        </div>
      )}

      {/* Archived Engagements */}
      {archivedEngagements.length > 0 && (
        <div>
          <h2 className="text-xl font-semibold mb-4">Archived</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {archivedEngagements.map((engagement) => (
              <EngagementCard key={engagement.id} engagement={engagement} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

