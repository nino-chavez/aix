'use client';

/**
 * Query Tag Manager Component
 * 
 * Manages query tags: list, create, edit, delete
 */

import { useState, useEffect } from 'react';
import {
  getQueryTags,
  createQueryTag,
  updateQueryTag,
  deleteQueryTag,
} from '@/app/actions/query-tags';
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
import { Loader2, Plus, Edit, Trash2, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { QueryTag } from '@/types/query-generation';

export function QueryTagManager() {
  const [tags, setTags] = useState<QueryTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingTag, setEditingTag] = useState<QueryTag | null>(null);
  const [deletingTag, setDeletingTag] = useState<QueryTag | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const { toast } = useToast();

  const loadTags = async () => {
    setLoading(true);
    try {
      const result = await getQueryTags();
      if (result.success && result.data) {
        setTags(result.data);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load tags',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error loading tags:', error);
      toast({
        title: 'Error',
        description: 'Failed to load tags',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
  }, []);

  const handleCreate = async (formData: { name: string; color?: string; category?: string }) => {
    try {
      const result = await createQueryTag(formData);
      if (result.success) {
        toast({
          title: 'Success',
          description: `Tag "${formData.name}" created successfully`,
        });
        setCreateDialogOpen(false);
        await loadTags();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create tag',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating tag:', error);
      toast({
        title: 'Error',
        description: 'Failed to create tag',
        variant: 'destructive',
      });
    }
  };

  const handleUpdate = async (tagId: string, formData: { name?: string; color?: string; category?: string }) => {
    try {
      const result = await updateQueryTag(tagId, formData);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Tag updated successfully',
        });
        setEditDialogOpen(false);
        setEditingTag(null);
        await loadTags();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update tag',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error updating tag:', error);
      toast({
        title: 'Error',
        description: 'Failed to update tag',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (tagId: string) => {
    try {
      const result = await deleteQueryTag(tagId);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Tag deleted successfully',
        });
        setDeletingTag(null);
        await loadTags();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete tag',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error deleting tag:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete tag',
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
          <h2 className="text-2xl font-bold">Query Tags</h2>
          <p className="text-muted-foreground">
            Create and manage tags for organizing queries
          </p>
        </div>
        <CreateTagDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onSubmit={handleCreate}
        />
      </div>

      {tags.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <Tag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No tags yet</h3>
          <p className="text-muted-foreground mb-4">
            Create your first tag to start organizing queries
          </p>
          <CreateTagDialog
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
            onSubmit={handleCreate}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {tags.map((tag) => (
            <TagCard
              key={tag.id}
              tag={tag}
              onEdit={(t) => {
                setEditingTag(t);
                setEditDialogOpen(true);
              }}
              onDelete={(t) => setDeletingTag(t)}
            />
          ))}
        </div>
      )}

      {editingTag && (
        <EditTagDialog
          open={editDialogOpen}
          onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) setEditingTag(null);
          }}
          tag={editingTag}
          onSubmit={(formData) => handleUpdate(editingTag.id, formData)}
        />
      )}

      {deletingTag && (
        <AlertDialog open={!!deletingTag} onOpenChange={() => setDeletingTag(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Tag</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{deletingTag.name}"? This action cannot be undone.
                All query assignments will be removed.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => handleDelete(deletingTag.id)}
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

function TagCard({
  tag,
  onEdit,
  onDelete,
}: {
  tag: QueryTag;
  onEdit: (tag: QueryTag) => void;
  onDelete: (tag: QueryTag) => void;
}) {
  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Tag
            className="h-5 w-5"
            style={{ color: tag.color || '#5B7CFF' }}
          />
          <h3 className="font-semibold">{tag.name}</h3>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(tag)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(tag)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {tag.category && (
        <Badge variant="outline" className="text-xs">
          {tag.category}
        </Badge>
      )}
      <div className="pt-2 border-t">
        <span className="text-sm text-muted-foreground">
          {tag.query_count || 0} {tag.query_count === 1 ? 'query' : 'queries'}
        </span>
      </div>
    </div>
  );
}

function CreateTagDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { name: string; color?: string; category?: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    color: '#5B7CFF',
    category: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name.trim(),
        color: formData.color,
        category: formData.category.trim() || undefined,
      });
      setFormData({ name: '', color: '#5B7CFF', category: '' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Tag
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Query Tag</DialogTitle>
            <DialogDescription>
              Create a new tag for organizing queries
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., sales, service, location-based"
                required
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
            <div className="space-y-2">
              <Label htmlFor="category">Category (Optional)</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., business_function, industry, custom"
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

function EditTagDialog({
  open,
  onOpenChange,
  tag,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tag: QueryTag;
  onSubmit: (data: { name?: string; color?: string; category?: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: tag.name,
    color: tag.color || '#5B7CFF',
    category: tag.category || '',
  });

  useEffect(() => {
    setFormData({
      name: tag.name,
      color: tag.color || '#5B7CFF',
      category: tag.category || '',
    });
  }, [tag]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setLoading(true);
    try {
      await onSubmit({
        name: formData.name.trim(),
        color: formData.color,
        category: formData.category.trim() || undefined,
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
            <DialogTitle>Edit Query Tag</DialogTitle>
            <DialogDescription>
              Update the tag details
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
              <Label htmlFor="edit-color">Color</Label>
              <Input
                id="edit-color"
                type="color"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                className="h-10"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-category">Category (Optional)</Label>
              <Input
                id="edit-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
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

