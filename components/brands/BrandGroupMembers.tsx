'use client';

/**
 * Brand Group Members Component
 * 
 * View and manage brands in a group
 */

import { useState, useEffect } from 'react';
import {
  getBrandGroupWithMembers,
  addBrandsToGroup,
  removeBrandsFromGroup,
} from '@/app/actions/brand-groups';
import { getBrands } from '@/app/actions/brands';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2, Plus, X, Search } from 'lucide-react';
import type { Brand } from '@/types/brands';

interface BrandGroupMembersProps {
  groupId: string;
}

export function BrandGroupMembers({ groupId }: BrandGroupMembersProps) {
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<Array<{ brand_id: string; brand_name: string; added_at: string }>>([]);
  const [allBrands, setAllBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [groupResult, brandsResult] = await Promise.all([
        getBrandGroupWithMembers(groupId),
        getBrands(),
      ]);

      if (groupResult.success && groupResult.data) {
        setGroup(groupResult.data);
        setMembers(groupResult.data.members || []);
      }

      if (brandsResult.success && brandsResult.data) {
        setAllBrands(brandsResult.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load group members',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [groupId]);

  const handleAddBrands = async (brandIds: string[]) => {
    try {
      const result = await addBrandsToGroup(groupId, brandIds);
      if (result.success) {
        toast({
          title: 'Success',
          description: `Added ${result.data?.added || 0} brand(s) to group`,
        });
        setAddDialogOpen(false);
        await loadData();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to add brands',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error adding brands:', error);
      toast({
        title: 'Error',
        description: 'Failed to add brands',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveBrand = async (brandId: string) => {
    try {
      const result = await removeBrandsFromGroup(groupId, [brandId]);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Brand removed from group',
        });
        await loadData();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to remove brand',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error removing brand:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove brand',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!group) {
    return <div>Group not found</div>;
  }

  const memberBrandIds = new Set(members.map((m) => m.brand_id));
  const availableBrands = allBrands.filter((b) => !memberBrandIds.has(b.id));
  const filteredAvailableBrands = availableBrands.filter((b) =>
    b.brand_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{group.name}</h2>
          {group.description && (
            <p className="text-muted-foreground">{group.description}</p>
          )}
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Brands
        </Button>
      </div>

      {members.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <p className="text-muted-foreground mb-4">No brands in this group yet</p>
          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Brands
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {members.map((member) => {
            const brand = allBrands.find((b) => b.id === member.brand_id);
            return (
              <div
                key={member.brand_id}
                className="flex items-center justify-between p-3 border rounded-lg"
              >
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{brand?.brand_name || member.brand_name}</Badge>
                  {brand?.domain && (
                    <span className="text-sm text-muted-foreground">{brand.domain}</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveBrand(member.brand_id)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <AddBrandsDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        availableBrands={filteredAvailableBrands}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAdd={handleAddBrands}
      />
    </div>
  );
}

function AddBrandsDialog({
  open,
  onOpenChange,
  availableBrands,
  searchQuery,
  onSearchChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableBrands: Brand[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAdd: (brandIds: string[]) => void;
}) {
  const [selectedBrandIds, setSelectedBrandIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);

  const handleToggleBrand = (brandId: string) => {
    const newSet = new Set(selectedBrandIds);
    if (newSet.has(brandId)) {
      newSet.delete(brandId);
    } else {
      newSet.add(brandId);
    }
    setSelectedBrandIds(newSet);
  };

  const handleSubmit = async () => {
    if (selectedBrandIds.size === 0) return;

    setLoading(true);
    try {
      await onAdd(Array.from(selectedBrandIds));
      setSelectedBrandIds(new Set());
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Brands to Group</DialogTitle>
          <DialogDescription>
            Select brands to add to this group
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search brands..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="max-h-96 overflow-y-auto space-y-2">
            {availableBrands.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No available brands
              </p>
            ) : (
              availableBrands.map((brand) => (
                <div
                  key={brand.id}
                  className="flex items-center justify-between p-2 border rounded hover:bg-muted cursor-pointer"
                  onClick={() => handleToggleBrand(brand.id)}
                >
                  <div>
                    <div className="font-medium">{brand.brand_name}</div>
                    {brand.domain && (
                      <div className="text-sm text-muted-foreground">{brand.domain}</div>
                    )}
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedBrandIds.has(brand.id)}
                    onChange={() => handleToggleBrand(brand.id)}
                    className="h-4 w-4"
                  />
                </div>
              ))
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || selectedBrandIds.size === 0}
          >
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Add {selectedBrandIds.size > 0 ? `${selectedBrandIds.size} ` : ''}Brand
            {selectedBrandIds.size !== 1 ? 's' : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

