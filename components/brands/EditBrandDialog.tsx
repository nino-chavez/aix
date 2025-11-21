'use client';

/**
 * Edit Brand Dialog
 *
 * Form to edit an existing brand.
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { updateBrand } from '@/app/actions/brands';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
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

interface Brand {
  id: string;
  brand_name: string;
  domain?: string;
  category?: string;
  description?: string;
  aliases?: string[];
  is_your_brand: boolean;
  is_competitor: boolean;
  client_engagement_id?: string | null;
}

interface EditBrandDialogProps {
  brand: Brand;
  children: React.ReactNode;
}

export function EditBrandDialog({ brand, children }: EditBrandDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [engagements, setEngagements] = useState<ClientEngagement[]>([]);
  const [loadingEngagements, setLoadingEngagements] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    brand_name: brand.brand_name,
    domain: brand.domain || '',
    category: brand.category || '',
    description: brand.description || '',
    aliases: brand.aliases?.join(', ') || '',
    is_your_brand: brand.is_your_brand,
    is_competitor: brand.is_competitor,
    client_engagement_id: brand.client_engagement_id || '',
  });

  // Load engagements when dialog opens
  useEffect(() => {
    if (open) {
      setLoadingEngagements(true);
      getActiveClientEngagements()
        .then((result) => {
          if (result.success && result.data) {
            setEngagements(result.data);
          }
        })
        .catch((error) => {
          console.error('Error loading engagements:', error);
        })
        .finally(() => {
          setLoadingEngagements(false);
        });
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const aliases = formData.aliases
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a.length > 0);

      const result = await updateBrand(brand.id, {
        brand_name: formData.brand_name,
        domain: formData.domain || undefined,
        category: formData.category || undefined,
        description: formData.description || undefined,
        aliases: aliases.length > 0 ? aliases : undefined,
        is_your_brand: formData.is_your_brand,
        is_competitor: formData.is_competitor,
        client_engagement_id: formData.client_engagement_id || null,
      });

      if (result.success) {
        toast({
          title: 'Brand updated',
          description: `${formData.brand_name} has been updated.`,
        });
        setOpen(false);
        router.refresh();
      } else {
        toast({
          title: 'Failed to update brand',
          description: result.error || 'An error occurred',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to update brand',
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
            <DialogTitle>Edit Brand</DialogTitle>
            <DialogDescription>
              Update brand information and tracking settings.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Brand Name */}
            <div className="space-y-2">
              <Label htmlFor="brand_name">
                Brand Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="brand_name"
                value={formData.brand_name}
                onChange={(e) =>
                  setFormData({ ...formData, brand_name: e.target.value })
                }
                required
              />
            </div>

            {/* Domain */}
            <div className="space-y-2">
              <Label htmlFor="domain">Primary Domain</Label>
              <Input
                id="domain"
                value={formData.domain}
                onChange={(e) =>
                  setFormData({ ...formData, domain: e.target.value })
                }
                placeholder="e.g., openai.com"
              />
            </div>

            {/* Category */}
            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value })
                }
                placeholder="e.g., AI Tools, Cloud Platform"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
              />
            </div>

            {/* Aliases */}
            <div className="space-y-2">
              <Label htmlFor="aliases">Aliases</Label>
              <Input
                id="aliases"
                value={formData.aliases}
                onChange={(e) =>
                  setFormData({ ...formData, aliases: e.target.value })
                }
                placeholder="Comma-separated alternative names"
              />
            </div>

            {/* Client Engagement */}
            <div className="space-y-2">
              <Label htmlFor="client_engagement">Client Engagement</Label>
              {loadingEngagements ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading engagements...
                </div>
              ) : (
                <Select
                  value={formData.client_engagement_id || ''}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      client_engagement_id: value || null,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select client engagement" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No Engagement (Unassigned)</SelectItem>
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
                Assign this brand to a specific client engagement
              </p>
            </div>

            {/* Checkboxes */}
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_your_brand"
                  checked={formData.is_your_brand}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      is_your_brand: checked === true,
                    })
                  }
                />
                <Label
                  htmlFor="is_your_brand"
                  className="text-sm font-normal cursor-pointer"
                >
                  This is your brand
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_competitor"
                  checked={formData.is_competitor}
                  onCheckedChange={(checked) =>
                    setFormData({
                      ...formData,
                      is_competitor: checked === true,
                    })
                  }
                />
                <Label
                  htmlFor="is_competitor"
                  className="text-sm font-normal cursor-pointer"
                >
                  This is a competitor
                </Label>
              </div>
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
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
