'use client';

/**
 * Brand Group Manager Component
 * 
 * Manages brand groups: list, create, edit, delete
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  getBrandGroups,
  createBrandGroup,
  updateBrandGroup,
  deleteBrandGroup,
} from '@/app/actions/brand-groups';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2, Plus, Edit, Trash2, Users } from 'lucide-react';
import type { BrandGroup } from '@/types/brands';

export function BrandGroupManager() {
  const [groups, setGroups] = useState<BrandGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingGroup, setEditingGroup] = useState<BrandGroup | null>(null);
  const [deletingGroup, setDeletingGroup] = useState<BrandGroup | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const loadGroups = async () => {
    setLoading(true);
    try {
      const result = await getBrandGroups();
      if (result.success && result.data) {
        setGroups(result.data);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load brand groups',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error loading groups:', error);
      toast({
        title: 'Error',
        description: 'Failed to load brand groups',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleCreate = async (formData: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
  }) => {
    try {
      const result = await createBrandGroup(formData);
      if (result.success) {
        toast({
          title: 'Success',
          description: `Brand group "${formData.name}" created successfully`,
        });
        setCreateDialogOpen(false);
        await loadGroups();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create brand group',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating group:', error);
      toast({
        title: 'Error',
        description: 'Failed to create brand group',
        variant: 'destructive',
      });
    }
  };

  const handleUpdate = async (groupId: string, formData: {
    name?: string;
    description?: string;
    color?: string;
    icon?: string;
  }) => {
    try {
      const result = await updateBrandGroup(groupId, formData);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Brand group updated successfully',
        });
        setEditDialogOpen(false);
        setEditingGroup(null);
        await loadGroups();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update brand group',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error updating group:', error);
      toast({
        title: 'Error',
        description: 'Failed to update brand group',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (groupId: string) => {
    try {
      const result = await deleteBrandGroup(groupId);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Brand group deleted successfully',
        });
        setDeletingGroup(null);
        await loadGroups();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete brand group',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error deleting group:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete brand group',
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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Brand Groups</h2>
          <p className="text-muted-foreground">
            Organize brands into groups for easier management and aggregation
          </p>
        </div>
        <CreateGroupDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onSubmit={handleCreate}
        />
      </div>

      {groups.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No brand groups yet</h3>
          <p className="text-muted-foreground mb-4">
            Create your first brand group to organize brands
          </p>
          <CreateGroupDialog
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
            onSubmit={handleCreate}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <GroupCard
              key={group.id}
              group={group}
              onEdit={(g) => {
                setEditingGroup(g);
                setEditDialogOpen(true);
              }}
              onDelete={(g) => setDeletingGroup(g)}
              onViewMembers={() => router.push(`/dashboard/brands/groups/${group.id}`)}
            />
          ))}
        </div>
      )}

      {editingGroup && (
        <EditGroupDialog
          open={editDialogOpen}
          onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) setEditingGroup(null);
          }}
          group={editingGroup}
          onSubmit={(formData) => handleUpdate(editingGroup.id, formData)}
        />
      )}

      {deletingGroup && (
        <AlertDialog open={!!deletingGroup} onOpenChange={() => setDeletingGroup(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Brand Group</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{deletingGroup.name}"? This action cannot be undone.
                All brands will be removed from this group.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => handleDelete(deletingGroup.id)}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function GroupCard({
  group,
  onEdit,
  onDelete,
  onViewMembers,
}: {
  group: BrandGroup & { member_count?: number };
  onEdit: (group: BrandGroup) => void;
  onDelete: (group: BrandGroup) => void;
  onViewMembers: () => void;
}) {
  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Users
            className="h-5 w-5"
            style={{ color: group.color || '#5B7CFF' }}
          />
          <h3 className="font-semibold">{group.name}</h3>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(group)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(group)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {group.description && (
        <p className="text-sm text-muted-foreground">{group.description}</p>
      )}
      <div className="flex items-center justify-between pt-2 border-t">
        <span className="text-sm text-muted-foreground">
          {group.member_count || 0} {group.member_count === 1 ? 'brand' : 'brands'}
        </span>
        <Button variant="outline" size="sm" onClick={onViewMembers}>
          View Members
        </Button>
      </div>
    </div>
  );
}

function CreateGroupDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { name: string; description?: string; color?: string; icon?: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    color: '#5B7CFF',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        color: formData.color,
      });
      setFormData({ name: '', description: '', color: '#5B7CFF' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Group
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Brand Group</DialogTitle>
            <DialogDescription>
              Organize brands into groups for easier management
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Midwest Dealers"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <Input
                id="color"
                type="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="h-10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !formData.name.trim()}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditGroupDialog({
  open,
  onOpenChange,
  group,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  group: BrandGroup;
  onSubmit: (data: { name?: string; description?: string; color?: string; icon?: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: group.name,
    description: group.description || '',
    color: group.color || '#5B7CFF',
  });

  useEffect(() => {
    setFormData({
      name: group.name,
      description: group.description || '',
      color: group.color || '#5B7CFF',
    });
  }, [group]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name.trim(),
        description: formData.description.trim() || undefined,
        color: formData.color,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Edit Brand Group</DialogTitle>
            <DialogDescription>
              Update the brand group details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-color">Color</Label>
              <Input
                id="edit-color"
                type="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="h-10"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !formData.name.trim()}>
              {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

