/**
 * Create Tasks Button Component
 * Button to generate tasks for an opportunity
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Loader2 } from 'lucide-react';
import { createOpportunityTasks } from '@/app/actions/content-opportunities';
import { useToast } from '@/lib/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface CreateTasksButtonProps {
  opportunityId: string;
  onTasksCreated?: () => void;
}

export function CreateTasksButton({ opportunityId, onTasksCreated }: CreateTasksButtonProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleCreateTasks = async () => {
    setLoading(true);
    try {
      const result = await createOpportunityTasks(opportunityId);
      if (result.success && result.data) {
        toast({
          title: 'Tasks created',
          description: `${result.data.length} tasks have been generated`,
        });
        onTasksCreated?.();
        // Refresh the page to show new tasks
        router.refresh();
      } else {
        toast({
          title: 'Failed to create tasks',
          description: result.error || 'Failed to create tasks',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Failed to create tasks',
        description: 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleCreateTasks} disabled={loading} variant="outline">
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Creating...
        </>
      ) : (
        <>
          <Plus className="h-4 w-4 mr-2" />
          Generate Tasks
        </>
      )}
    </Button>
  );
}

