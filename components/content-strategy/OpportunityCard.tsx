/**
 * Opportunity Card Component
 * Displays a single content opportunity in the Kanban board
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MoreVertical, FileText, CheckCircle, X } from 'lucide-react';
import type { ContentOpportunity } from '@/lib/services/content-opportunity-service';
import { updateOpportunity, createOpportunityBrief } from '@/app/actions/content-opportunities';
import { useToast } from '@/lib/hooks/use-toast';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface OpportunityCardProps {
  opportunity: ContentOpportunity;
  onUpdate?: () => void;
}

export function OpportunityCard({ opportunity, onUpdate }: OpportunityCardProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleStatusChange = async (newStatus: ContentOpportunity['status']) => {
    setLoading(true);
    try {
      const result = await updateOpportunity(opportunity.id, { status: newStatus });
      if (result.success) {
        toast({
          title: 'Opportunity updated',
          description: `Status changed to ${newStatus}`,
        });
        onUpdate?.();
      } else {
        toast({
          title: 'Update failed',
          description: result.error || 'Failed to update opportunity',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Update failed',
        description: 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBrief = async () => {
    setLoading(true);
    try {
      const result = await createOpportunityBrief(opportunity.id);
      if (result.success && result.data) {
        toast({
          title: 'Brief created',
          description: 'Content brief has been created',
        });
        router.push(`/content-briefs/${result.data}`);
      } else {
        toast({
          title: 'Failed to create brief',
          description: result.error || 'Failed to create brief',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to create brief',
        description: 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const priorityVariant =
    opportunity.priority === 'urgent'
      ? 'destructive'
      : opportunity.priority === 'high'
      ? 'default'
      : 'secondary';

  return (
    <Card className="cursor-pointer hover:border-primary transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/dashboard/content-opportunities/${opportunity.id}`}>
            <CardTitle className="text-base line-clamp-2 hover:text-primary">
              {opportunity.title}
            </CardTitle>
          </Link>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" disabled={loading}>
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleCreateBrief} disabled={loading}>
                <FileText className="h-4 w-4 mr-2" />
                Create Brief
              </DropdownMenuItem>
              {opportunity.status === 'open' && (
                <DropdownMenuItem
                  onClick={() => handleStatusChange('in_progress')}
                  disabled={loading}
                >
                  Mark In Progress
                </DropdownMenuItem>
              )}
              {opportunity.status === 'in_progress' && (
                <DropdownMenuItem
                  onClick={() => handleStatusChange('completed')}
                  disabled={loading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark Complete
                </DropdownMenuItem>
              )}
              {opportunity.status !== 'dismissed' && (
                <DropdownMenuItem
                  onClick={() => handleStatusChange('dismissed')}
                  disabled={loading}
                >
                  <X className="h-4 w-4 mr-2" />
                  Dismiss
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {opportunity.description}
        </p>

        <div className="flex flex-wrap gap-2">
          <Badge variant={priorityVariant}>{opportunity.priority}</Badge>
          {opportunity.ourRanking && (
            <Badge variant="outline">Rank #{opportunity.ourRanking}</Badge>
          )}
          <Badge variant="outline" className="text-xs">
            {opportunity.opportunityType.replace('_', ' ')}
          </Badge>
        </div>

        {opportunity.recommendedActions.length > 0 && (
          <div className="text-xs text-muted-foreground">
            {opportunity.recommendedActions.length} recommended action
            {opportunity.recommendedActions.length > 1 ? 's' : ''}
          </div>
        )}

        {opportunity.relatedQueryText && (
          <div className="text-xs text-muted-foreground italic">
            Query: &quot;{opportunity.relatedQueryText}&quot;
          </div>
        )}
      </CardContent>
    </Card>
  );
}

