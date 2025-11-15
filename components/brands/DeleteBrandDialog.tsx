'use client';

/**
 * Delete Brand Dialog
 *
 * Confirmation dialog for deleting a brand.
 */

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { deleteBrand } from '@/app/actions/brands';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/lib/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface DeleteBrandDialogProps {
  brandId: string;
  brandName: string;
  children: React.ReactNode;
}

export function DeleteBrandDialog({
  brandId,
  brandName,
  children,
}: DeleteBrandDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleDelete = async () => {
    setLoading(true);

    try {
      const result = await deleteBrand(brandId);

      if (result.success) {
        toast({
          title: 'Brand deleted',
          description: `${brandName} has been removed from your watchlist.`,
        });
        setOpen(false);
        router.refresh();
      } else {
        toast({
          title: 'Failed to delete brand',
          description: result.error || 'An error occurred',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Failed to delete brand',
        description: error instanceof Error ? error.message : 'An error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete Brand</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to delete <strong>{brandName}</strong> from
            your watchlist? This will not delete historical mention data, but the
            brand will no longer be tracked in new responses.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault();
              handleDelete();
            }}
            disabled={loading}
            className="bg-destructive hover:bg-destructive/90"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Delete Brand
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
