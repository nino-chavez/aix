'use client';

/**
 * Reassign Brands Dialog
 * Bulk reassign brands to a different client engagement
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { reassignBrandsToEngagement } from '@/app/actions/brands';
import { getActiveClientEngagements } from '@/app/actions/client-engagements';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import type { ClientEngagement } from '@/types/client-engagement';
import type { Brand } from '@/types/brands';

interface ReassignBrandsDialogProps {
  brandIds: string[];
  brands: Brand[];
  currentEngagementId?: string | null;
  children: React.ReactNode;
}

export function ReassignBrandsDialog({
  brandIds,
  brands,
  currentEngagementId,
  children,
}: ReassignBrandsDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [engagements, setEngagements] = useState<ClientEngagement[]>([]);
  const [loadingEngagements, setLoadingEngagements] = useState(false);
  const [selectedEngagementId, setSelectedEngagementId] = useState<string>('');
  const router = useRouter();
  const { toast } = useToast();

  // Load engagements when dialog opens
  useEffect(() => {
    if (open) {
      setLoadingEngagements(true);
      getActiveClientEngagements()
        .then((result) => {
          if (result.success && result.data) {
            setEngagements(result.data);
            // Pre-select current engagement if provided
            if (currentEngagementId) {
              setSelectedEngagementId(currentEngagementId);
            }
          }
        })
        .catch((error) => {
          console.error('Error loading engagements:', error);
          toast({
            title: 'Error',
            description: 'Failed to load client engagements',
            variant: 'destructive',
          });
        })
        .finally(() => {
          setLoadingEngagements(false);
        });
    }
  }, [open, currentEngagementId, toast]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const engagementId = selectedEngagementId || null;

      const result = await reassignBrandsToEngagement(brandIds, engagementId);

      if (result.success) {
        toast({
          title: 'Brands reassigned',
          description: `${result.data?.reassigned || brandIds.length} brand(s) have been reassigned.`,
        });
        setOpen(false);
        router.refresh();
      } else {
        toast({
          title: 'Failed to reassign brands',
          description: result.error || 'An error occurred',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to reassign brands',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Reassign Brands</DialogTitle>
            <DialogDescription>
              Move {brandIds.length} brand(s) to a different client engagement.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Selected Brands */}
            <div className="space-y-2">
              <Label>Selected Brands</Label>
              <div className="rounded-lg border p-3 bg-muted/50 max-h-32 overflow-y-auto">
                <ul className="text-sm space-y-1">
                  {brands.map((brand) => (
                    <li key={brand.id} className="flex items-center gap-2">
                      <span className="font-medium">{brand.brand_name}</span>
                      {brand.domain && (
                        <span className="text-muted-foreground text-xs">
                          ({brand.domain})
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Engagement Selection */}
            <div className="space-y-2">
              <Label htmlFor="engagement">Client Engagement</Label>
              {loadingEngagements ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading engagements...
                </div>
              ) : (
                <Select
                  value={selectedEngagementId}
                  onValueChange={setSelectedEngagementId}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select client engagement" />
                  </SelectTrigger>
                  <SelectContent>
                    {engagements.map((engagement) => (
                      <SelectItem key={engagement.id} value={engagement.id}>
                        {engagement.name}
                        {engagement.industry_category && ` (${engagement.industry_category})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <p className="text-xs text-muted-foreground">
                All selected brands will be moved to this engagement
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !selectedEngagementId}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Reassign Brands
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

