'use client';

/**
 * Add Brand Dialog
 *
 * Form to add a new brand to the watchlist.
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createBrand } from '@/app/actions/brands';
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
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface AddBrandDialogProps {
  children: React.ReactNode;
}

export function AddBrandDialog({ children }: AddBrandDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    brand_name: '',
    domain: '',
    category: '',
    description: '',
    aliases: '',
    is_your_brand: false,
    is_competitor: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const aliases = formData.aliases
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a.length > 0);

      const result = await createBrand({
        brand_name: formData.brand_name,
        domain: formData.domain || undefined,
        category: formData.category || undefined,
        description: formData.description || undefined,
        aliases: aliases.length > 0 ? aliases : undefined,
        is_your_brand: formData.is_your_brand,
        is_competitor: formData.is_competitor,
      });

      if (result.success) {
        toast({
          title: 'Brand added',
          description: `${formData.brand_name} has been added to your watchlist.`,
        });
        setOpen(false);
        setFormData({
          brand_name: '',
          domain: '',
          category: '',
          description: '',
          aliases: '',
          is_your_brand: false,
          is_competitor: false,
        });
        router.refresh();
      } else {
        toast({
          title: 'Failed to add brand',
          description: result.error || 'An error occurred',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to add brand',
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
            <DialogTitle>Add Brand</DialogTitle>
            <DialogDescription>
              Add a brand to track mentions and sentiment in AI responses.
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
                placeholder="e.g., OpenAI, Microsoft, Google"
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
              <p className="text-xs text-muted-foreground">
                Optional. Used to match citations.
              </p>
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
                placeholder="Brief description of the brand"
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
                placeholder="e.g., OpenAI, Open AI, ChatGPT (comma-separated)"
              />
              <p className="text-xs text-muted-foreground">
                Alternative names to track. Separate with commas.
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
              Add Brand
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
