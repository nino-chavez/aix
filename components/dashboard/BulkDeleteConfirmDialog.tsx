/**
 * Bulk Delete Confirmation Dialog
 * Confirms bulk delete operations with item count and warning
 */

'use client';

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
import { AlertTriangle } from 'lucide-react';

interface BulkDeleteConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemCount: number;
  itemType: 'query set' | 'template' | 'query';
  onConfirm: () => void;
}

export function BulkDeleteConfirmDialog({
  open,
  onOpenChange,
  itemCount,
  itemType,
  onConfirm,
}: BulkDeleteConfirmDialogProps) {
  const handleConfirm = () => {
    onConfirm();
    onOpenChange(false);
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-full bg-red-500/10 flex items-center justify-center">
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </div>
            <AlertDialogTitle>Delete {itemCount} {itemType}{itemCount > 1 ? 's' : ''}?</AlertDialogTitle>
          </div>
          <AlertDialogDescription className="text-base">
            This action cannot be undone. This will permanently delete{' '}
            <span className="font-semibold text-white">
              {itemCount} {itemType}{itemCount > 1 ? 's' : ''}
            </span>
            {itemType === 'query set' && ' and all associated data.'}
            {itemType === 'query' && ' and all associated responses and citations.'}
            {itemType === 'template' && ' from your library.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            Delete {itemCount} {itemType}{itemCount > 1 ? 's' : ''}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
