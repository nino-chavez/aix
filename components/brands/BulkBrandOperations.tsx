'use client';

/**
 * Bulk Brand Operations Component
 * 
 * Perform bulk operations on multiple brands (add to group, remove from group, etc.)
 */

import { useState } from 'react';
import { getBrands } from '@/app/actions/brands';
import { getBrandGroups, addBrandsToGroup, removeBrandsFromGroup } from '@/app/actions/brand-groups';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2, Plus, Minus, Search } from 'lucide-react';
import type { Brand, BrandGroup } from '@/types/brands';

interface BulkBrandOperationsProps {
  onComplete?: () => void;
}

export function BulkBrandOperations({ onComplete }: BulkBrandOperationsProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [groups, setGroups] = useState<BrandGroup[]>([]);
  const [selectedBrandIds, setSelectedBrandIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [operation, setOperation] = useState<'add' | 'remove' | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [brandsResult, groupsResult] = await Promise.all([
        getBrands(),
        getBrandGroups(),
      ]);

      if (brandsResult.success && brandsResult.data) {
        setBrands(brandsResult.data);
      }
      if (groupsResult.success && groupsResult.data) {
        setGroups(groupsResult.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load brands or groups',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (op: 'add' | 'remove') => {
    setOperation(op);
    setOpen(true);
    loadData();
  };

  const handleToggleBrand = (brandId: string) => {
    const newSet = new Set(selectedBrandIds);
    if (newSet.has(brandId)) {
      newSet.delete(brandId);
    } else {
      newSet.add(brandId);
    }
    setSelectedBrandIds(newSet);
  };

  const handleSelectAll = () => {
    const filtered = getFilteredBrands();
    setSelectedBrandIds(new Set(filtered.map((b) => b.id)));
  };

  const handleDeselectAll = () => {
    setSelectedBrandIds(new Set());
  };

  const handleExecute = async () => {
    if (selectedBrandIds.size === 0 || !selectedGroupId) return;

    setLoading(true);
    try {
      const brandIds = Array.from(selectedBrandIds);
      const result =
        operation === 'add'
          ? await addBrandsToGroup(selectedGroupId, brandIds)
          : await removeBrandsFromGroup(selectedGroupId, brandIds);

      if (result.success) {
        const data = result.data as { added?: number; skipped?: number; removed?: number };
        toast({
          title: 'Success',
          description:
            operation === 'add'
              ? `Added ${data?.added || 0} brand(s) to group`
              : `Removed ${data?.removed || 0} brand(s) from group`,
        });
        setOpen(false);
        setSelectedBrandIds(new Set());
        setSelectedGroupId('');
        setOperation(null);
        if (onComplete) {
          onComplete();
        }
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to perform operation',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error executing operation:', error);
      toast({
        title: 'Error',
        description: 'Failed to perform operation',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getFilteredBrands = () => {
    return brands.filter((b) =>
      b.brand_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const filteredBrands = getFilteredBrands();

  return (
    <div className="flex gap-2">
      <Dialog open={open && operation === 'add'} onOpenChange={(open) => !open && setOpen(false)}>
        <DialogTrigger asChild>
          <Button variant="outline" onClick={() => handleOpen('add')}>
            <Plus className="h-4 w-4 mr-2" />
            Bulk Add to Group
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Bulk Add Brands to Group</DialogTitle>
            <DialogDescription>
              Select multiple brands to add to a group
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Group</Label>
              <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a group" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select Brands</Label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={handleSelectAll}>
                    Select All
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDeselectAll}>
                    Deselect All
                  </Button>
                </div>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search brands..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="max-h-96 overflow-y-auto border rounded-lg">
                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <div className="divide-y">
                    {filteredBrands.map((brand) => (
                      <div
                        key={brand.id}
                        className="flex items-center gap-2 p-2 hover:bg-muted cursor-pointer"
                        onClick={() => handleToggleBrand(brand.id)}
                      >
                        <Checkbox
                          checked={selectedBrandIds.has(brand.id)}
                          onCheckedChange={() => handleToggleBrand(brand.id)}
                        />
                        <div className="flex-1">
                          <div className="font-medium">{brand.brand_name}</div>
                          {brand.domain && (
                            <div className="text-sm text-muted-foreground">{brand.domain}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {selectedBrandIds.size} of {filteredBrands.length} brands selected
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleExecute}
              disabled={loading || selectedBrandIds.size === 0 || !selectedGroupId}
            >
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Add {selectedBrandIds.size} Brand{selectedBrandIds.size !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={open && operation === 'remove'} onOpenChange={(open) => !open && setOpen(false)}>
        <DialogTrigger asChild>
          <Button variant="outline" onClick={() => handleOpen('remove')}>
            <Minus className="h-4 w-4 mr-2" />
            Bulk Remove from Group
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Bulk Remove Brands from Group</DialogTitle>
            <DialogDescription>
              Select multiple brands to remove from a group
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Select Group</Label>
              <Select value={selectedGroupId} onValueChange={setSelectedGroupId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a group" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select Brands</Label>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={handleSelectAll}>
                    Select All
                  </Button>
                  <Button variant="ghost" size="sm" onClick={handleDeselectAll}>
                    Deselect All
                  </Button>
                </div>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search brands..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="max-h-96 overflow-y-auto border rounded-lg">
                {loading ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (
                  <div className="divide-y">
                    {filteredBrands.map((brand) => (
                      <div
                        key={brand.id}
                        className="flex items-center gap-2 p-2 hover:bg-muted cursor-pointer"
                        onClick={() => handleToggleBrand(brand.id)}
                      >
                        <Checkbox
                          checked={selectedBrandIds.has(brand.id)}
                          onCheckedChange={() => handleToggleBrand(brand.id)}
                        />
                        <div className="flex-1">
                          <div className="font-medium">{brand.brand_name}</div>
                          {brand.domain && (
                            <div className="text-sm text-muted-foreground">{brand.domain}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-sm text-muted-foreground">
                {selectedBrandIds.size} of {filteredBrands.length} brands selected
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleExecute}
              disabled={loading || selectedBrandIds.size === 0 || !selectedGroupId}
              variant="destructive"
            >
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Remove {selectedBrandIds.size} Brand{selectedBrandIds.size !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

