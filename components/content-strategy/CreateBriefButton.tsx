/**
 * Create Brief Button Component
 * Button to create a content brief from an opportunity
 */

'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { FileText, Loader2 } from 'lucide-react';
import { createOpportunityBrief } from '@/app/actions/content-opportunities';
import { useToast } from '@/lib/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface CreateBriefButtonProps {
  opportunityId: string;
}

export function CreateBriefButton({ opportunityId }: CreateBriefButtonProps) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  const handleCreateBrief = async () => {
    setLoading(true);
    try {
      const result = await createOpportunityBrief(opportunityId);
      if (result.success && result.data) {
        toast({
          title: 'Brief created',
          description: 'Content brief has been created',
        });
        // Navigate to content briefs page
        router.push(`/content-briefs/${result.data}`);
      } else {
        toast({
          title: 'Failed to create brief',
          description: result.error || 'Failed to create brief',
          variant: 'destructive',
        });
      }
    } catch (_error) {
      toast({
        title: 'Failed to create brief',
        description: 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={handleCreateBrief} disabled={loading}>
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          Creating...
        </>
      ) : (
        <>
          <FileText className="h-4 w-4 mr-2" />
          Create Brief
        </>
      )}
    </Button>
  );
}

