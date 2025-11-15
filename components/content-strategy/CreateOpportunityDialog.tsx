/**
 * Create Opportunity Dialog Component
 * Dialog to detect and create content opportunities from a query
 */

'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Loader2, Lightbulb, CheckCircle2 } from 'lucide-react';
import { detectOpportunities, createOpportunity } from '@/app/actions/content-opportunities';
import { useToast } from '@/lib/hooks/use-toast';
import { useRouter } from 'next/navigation';
import type { ContentOpportunity } from '@/lib/services/content-opportunity-service';
import { Badge } from '@/components/ui/badge';

interface CreateOpportunityDialogProps {
  queryId: string;
  queryText: string;
  children: React.ReactNode;
}

export function CreateOpportunityDialog({
  queryId,
  queryText,
  children,
}: CreateOpportunityDialogProps) {
  const [open, setOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [creating, setCreating] = useState(false);
  const [opportunities, setOpportunities] = useState<ContentOpportunity[]>([]);
  const { toast } = useToast();
  const router = useRouter();

  const handleDetect = async () => {
    setDetecting(true);
    try {
      const result = await detectOpportunities(queryId);
      if (result.success && result.data) {
        setOpportunities(result.data);
        if (result.data.length === 0) {
          toast({
            title: 'No opportunities found',
            description: 'No content opportunities detected for this query.',
          });
        }
      } else {
        toast({
          title: 'Detection failed',
          description: result.error || 'Failed to detect opportunities',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Detection failed',
        description: 'An error occurred while detecting opportunities',
        variant: 'destructive',
      });
    } finally {
      setDetecting(false);
    }
  };

  const handleCreate = async (opportunity: ContentOpportunity) => {
    setCreating(true);
    try {
      const result = await createOpportunity(opportunity);
      if (result.success && result.data) {
        toast({
          title: 'Opportunity created',
          description: 'Content opportunity has been created',
        });
        router.push(`/dashboard/content-opportunities/${result.data.id}`);
        setOpen(false);
      } else {
        toast({
          title: 'Creation failed',
          description: result.error || 'Failed to create opportunity',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Creation failed',
        description: 'An error occurred while creating opportunity',
        variant: 'destructive',
      });
    } finally {
      setCreating(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      // Reset state when closing
      setOpportunities([]);
    } else {
      // Auto-detect when opening
      handleDetect();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Content Opportunity</DialogTitle>
          <DialogDescription>
            Detect content opportunities from this query. Opportunities are created when your brand
            is not mentioned or ranks lower than competitors.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Query Info */}
          <div className="p-3 bg-muted/50 rounded-lg">
            <p className="text-sm font-medium mb-1">Query:</p>
            <p className="text-sm text-muted-foreground line-clamp-2">&quot;{queryText}&quot;</p>
          </div>

          {/* Detection Status */}
          {detecting && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Detecting opportunities...
            </div>
          )}

          {/* Opportunities List */}
          {!detecting && opportunities.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm font-medium">Detected Opportunities:</p>
              {opportunities.map((opp) => (
                <div
                  key={opp.id}
                  className="p-4 border rounded-lg space-y-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm">{opp.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{opp.description}</p>
                    </div>
                    <Badge
                      variant={
                        opp.priority === 'urgent'
                          ? 'destructive'
                          : opp.priority === 'high'
                          ? 'default'
                          : 'secondary'
                      }
                    >
                      {opp.priority}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-xs">
                      {opp.opportunityType.replace('_', ' ')}
                    </Badge>
                    {opp.ourRanking && (
                      <Badge variant="outline" className="text-xs">
                        Rank #{opp.ourRanking}
                      </Badge>
                    )}
                  </div>

                  <Button
                    onClick={() => handleCreate(opp)}
                    disabled={creating}
                    className="w-full"
                    size="sm"
                  >
                    {creating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Create Opportunity
                      </>
                    )}
                  </Button>
                </div>
              ))}
            </div>
          )}

          {!detecting && opportunities.length === 0 && (
            <div className="text-center py-8 text-sm text-muted-foreground">
              <Lightbulb className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No opportunities detected for this query.</p>
              <p className="text-xs mt-1">
                This might mean your brand is already well-positioned in the responses.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={creating}>
            Close
          </Button>
          {opportunities.length > 0 && (
            <Button
              onClick={handleDetect}
              disabled={detecting || creating}
              variant="secondary"
            >
              {detecting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Detecting...
                </>
              ) : (
                'Detect Again'
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

