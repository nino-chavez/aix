'use client';

/**
 * Query Collection Members Component
 * 
 * View and manage queries in a collection
 */

import { useState, useEffect } from 'react';
import {
  getCollectionWithQueries,
  addQueriesToCollection,
  removeQueriesFromCollection,
} from '@/app/actions/query-collections';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2, Plus, X } from 'lucide-react';

interface QueryCollectionMembersProps {
  collectionId: string;
}

export function QueryCollectionMembers({ collectionId }: QueryCollectionMembersProps) {
  const [collection, setCollection] = useState<any>(null);
  const [queries, setQueries] = useState<Array<{ query_id: string; query_text: string; added_at: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const { toast } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const result = await getCollectionWithQueries(collectionId);
      if (result.success && result.data) {
        setCollection(result.data);
        setQueries(result.data.queries || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load collection queries',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [collectionId]);

  const handleAddQueries = async (queryIds: string[]) => {
    try {
      const result = await addQueriesToCollection(collectionId, queryIds);
      if (result.success) {
        toast({
          title: 'Success',
          description: `Added ${result.data?.added || 0} query/queries to collection`,
        });
        setAddDialogOpen(false);
        await loadData();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to add queries',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error adding queries:', error);
      toast({
        title: 'Error',
        description: 'Failed to add queries',
        variant: 'destructive',
      });
    }
  };

  const handleRemoveQuery = async (queryId: string) => {
    try {
      const result = await removeQueriesFromCollection(collectionId, [queryId]);
      if (result.success) {
        toast({
          title: 'Success',
          description: 'Query removed from collection',
        });
        await loadData();
      } else {
        toast({
          title: 'Error',
          description: result.error || 'Failed to remove query',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error removing query:', error);
      toast({
        title: 'Error',
        description: 'Failed to remove query',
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

  if (!collection) {
    return <div>Collection not found</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">{collection.name}</h2>
          {collection.description && (
            <p className="text-muted-foreground">{collection.description}</p>
          )}
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Queries
        </Button>
      </div>

      {queries.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <p className="text-muted-foreground mb-4">No queries in this collection yet</p>
          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Queries
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {queries.map((query) => (
            <div
              key={query.query_id}
              className="flex items-center justify-between p-3 border rounded-lg"
            >
              <div className="flex-1">
                <p className="text-sm">{query.query_text}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveQuery(query.query_id)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <AddQueriesDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        onAdd={handleAddQueries}
      />
    </div>
  );
}

function AddQueriesDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (queryIds: string[]) => void;
}) {
  const [queryIds, setQueryIds] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const ids = queryIds
      .split('\n')
      .map((id) => id.trim())
      .filter((id) => id.length > 0);

    if (ids.length === 0) return;

    setLoading(true);
    try {
      await onAdd(ids);
      setQueryIds('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Queries to Collection</DialogTitle>
          <DialogDescription>
            Enter query IDs (one per line) to add to this collection
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea
            placeholder="Enter query IDs, one per line..."
            value={queryIds}
            onChange={(e) => setQueryIds(e.target.value)}
            rows={6}
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || !queryIds.trim()}
          >
            {loading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Add Queries
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

