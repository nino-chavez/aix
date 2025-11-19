'use client';

/**
 * Query Collection Manager Component
 * 
 * Manages query collections: list, create, edit, delete
 */

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  getQueryCollections,
  createQueryCollection,
  updateQueryCollection,
  deleteQueryCollection,
} from '@/app/actions/query-collections';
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
import { Loader2, Plus, Edit, Trash2, Folder } from 'lucide-react';
import { CollectionTemplateSelector } from './CollectionTemplateSelector';
import type { QueryCollection } from '@/types/query-generation';

export function QueryCollectionManager() {
  const [collections, setCollections] = useState<QueryCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCollection, setEditingCollection] = useState<QueryCollection | null>(null);
  const [deletingCollection, setDeletingCollection] = useState<QueryCollection | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const loadCollections = async () => {
    setLoading(true);
    try {
      const result = await getQueryCollections();
      if (result.success && result.data) {
        setCollections(result.data);
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to load collections',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error loading collections:', error);
      toast({
        title: 'Error',
        description: 'Failed to load collections',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCollections();
  }, []);

  const handleCreate = async (formData: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
  }) => {
    try {
      const result = await createQueryCollection(formData);
      if (result.success) {
        toast({
          title: 'Success',
          description: `Collection "${formData.name}" created successfully`,
        });
        setCreateDialogOpen(false);
        await loadCollections();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to create collection',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error creating collection:', error);
      toast({
        title: 'Error',
        description: 'Failed to create collection',
        variant: 'destructive',
      });
    }
  };

  const handleUpdate = async (collectionId: string, formData: {
    name?: string;
    description?: string;
    color?: string;
    icon?: string;
  }) => {
    try {
      const result = await updateQueryCollection(collectionId, formData);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Collection updated successfully',
        });
        setEditDialogOpen(false);
        setEditingCollection(null);
        await loadCollections();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to update collection',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error updating collection:', error);
      toast({
        title: 'Error',
        description: 'Failed to update collection',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (collectionId: string) => {
    try {
      const result = await deleteQueryCollection(collectionId);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Collection deleted successfully',
        });
        setDeletingCollection(null);
        await loadCollections();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to delete collection',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error deleting collection:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete collection',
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
          <h2 className="text-2xl font-bold">Query Collections</h2>
          <p className="text-muted-foreground">
            Organize queries into collections for easier management
          </p>
        </div>
        <div className="flex gap-2">
          <CollectionTemplateSelector onCollectionCreated={loadCollections} />
          <CreateCollectionDialog
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
            onSubmit={handleCreate}
          />
        </div>
      </div>

      {collections.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <Folder className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No collections yet</h3>
          <p className="text-muted-foreground mb-4">
            Create your first collection to organize queries
          </p>
          <CreateCollectionDialog
            open={createDialogOpen}
            onOpenChange={setCreateDialogOpen}
            onSubmit={handleCreate}
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {collections.map((collection) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              onEdit={(c) => {
                setEditingCollection(c);
                setEditDialogOpen(true);
              }}
              onDelete={(c) => setDeletingCollection(c)}
              onViewQueries={() => router.push(`/dashboard/queries/collections/${collection.id}`)}
            />
          ))}
        </div>
      )}

      {editingCollection && (
        <EditCollectionDialog
          open={editDialogOpen}
          onOpenChange={(open) => {
            setEditDialogOpen(open);
            if (!open) setEditingCollection(null);
          }}
          collection={editingCollection}
          onSubmit={(formData) => handleUpdate(editingCollection.id, formData)}
        />
      )}

      {deletingCollection && (
        <AlertDialog open={!!deletingCollection} onOpenChange={() => setDeletingCollection(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Collection</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{deletingCollection.name}"? This action cannot be undone.
                All queries will be removed from this collection.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => handleDelete(deletingCollection.id)}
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

function CollectionCard({
  collection,
  onEdit,
  onDelete,
  onViewQueries,
}: {
  collection: QueryCollection;
  onEdit: (collection: QueryCollection) => void;
  onDelete: (collection: QueryCollection) => void;
  onViewQueries: () => void;
}) {
  return (
    <div className="border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <Folder
            className="h-5 w-5"
            style={{ color: collection.color || '#5B7CFF' }}
          />
          <h3 className="font-semibold">{collection.name}</h3>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(collection)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(collection)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      {collection.description && (
        <p className="text-sm text-muted-foreground">{collection.description}</p>
      )}
      <div className="flex items-center justify-between pt-2 border-t">
        <span className="text-sm text-muted-foreground">
          {collection.query_count || 0} {collection.query_count === 1 ? 'query' : 'queries'}
        </span>
        <Button variant="outline" size="sm" onClick={onViewQueries}>
          View Queries
        </Button>
      </div>
    </div>
  );
}

function CreateCollectionDialog({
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
          Create Collection
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Create Query Collection</DialogTitle>
            <DialogDescription>
              Organize queries into collections for easier management
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Sales Queries"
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

function EditCollectionDialog({
  open,
  onOpenChange,
  collection,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collection: QueryCollection;
  onSubmit: (data: { name?: string; description?: string; color?: string; icon?: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: collection.name,
    description: collection.description || '',
    color: collection.color || '#5B7CFF',
  });

  useEffect(() => {
    setFormData({
      name: collection.name,
      description: collection.description || '',
      color: collection.color || '#5B7CFF',
    });
  }, [collection]);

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
            <DialogTitle>Edit Query Collection</DialogTitle>
            <DialogDescription>
              Update the collection details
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

