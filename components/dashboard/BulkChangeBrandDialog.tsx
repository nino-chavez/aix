/**
 * Bulk Change Brand Dialog
 * Selector dialog for changing brand on multiple items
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
import { FolderOpen } from 'lucide-react';

interface Brand {
  id: string;
  name: string;
  logo_url?: string;
  primary_color?: string;
}

interface BulkChangeBrandDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemCount: number;
  itemType: 'query set' | 'template';
  availableBrands: Brand[];
  onConfirm: (brandId: string | null) => void;
}

export function BulkChangeBrandDialog({
  open,
  onOpenChange,
  itemCount,
  itemType,
  availableBrands,
  onConfirm,
}: BulkChangeBrandDialogProps) {
  const [selectedBrandId, setSelectedBrandId] = useState<string>('');

  const handleConfirm = () => {
    // Convert 'none' to null for removing brand
    const brandId = selectedBrandId === 'none' ? null : selectedBrandId;
    onConfirm(brandId);
    setSelectedBrandId('');
    onOpenChange(false);
  };

  const handleCancel = () => {
    setSelectedBrandId('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-full bg-brand-500/10 flex items-center justify-center">
              <FolderOpen className="h-5 w-5 text-brand-500" />
            </div>
            <DialogTitle>Change Brand for {itemCount} {itemType}{itemCount > 1 ? 's' : ''}</DialogTitle>
          </div>
          <DialogDescription>
            Select a brand to apply to all selected items, or choose "No Brand" to remove brand association.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Brand Selector */}
          <div className="space-y-2">
            <Label htmlFor="brand">Brand</Label>
            <Select value={selectedBrandId} onValueChange={setSelectedBrandId}>
              <SelectTrigger id="brand">
                <SelectValue placeholder="Select a brand..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  <span className="text-white/60">No Brand</span>
                </SelectItem>
                {availableBrands.length === 0 ? (
                  <SelectItem value="empty" disabled>
                    <span className="text-white/40">No brands available</span>
                  </SelectItem>
                ) : (
                  availableBrands.map((brand) => (
                    <SelectItem key={brand.id} value={brand.id}>
                      <div className="flex items-center gap-2">
                        {brand.logo_url && (
                          <img
                            src={brand.logo_url}
                            alt={brand.name}
                            className="h-4 w-4 object-contain"
                          />
                        )}
                        <span>{brand.name}</span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Info */}
          <div className="rounded-lg bg-white/[0.03] border border-white/10 p-3">
            <p className="text-sm text-white/60">
              This will update the brand association for all {itemCount} selected {itemType}
              {itemCount > 1 ? 's' : ''}.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedBrandId}
            className="bg-brand-500 hover:bg-brand-600"
          >
            Update Brand
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
