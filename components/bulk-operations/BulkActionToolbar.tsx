/**
 * BulkActionToolbar Component
 *
 * Toolbar shown when items are selected for bulk operations
 * Provides quick actions like delete, export, tag, etc.
 *
 * Part of Phase 22 Sprint 3: Bulk Operations
 */

'use client';

import { useState } from 'react';
import { Trash2, Download, X, Tag, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import {
  executeBulkDelete,
  executeBulkExport,
  type TargetTable,
} from '@/app/actions/bulk-operations';

interface BulkActionToolbarProps {
  selectedIds: string[];
  targetTable: TargetTable;
  onClearSelection: () => void;
  onOperationStarted?: (operationId: string) => void;
}

export function BulkActionToolbar({
  selectedIds,
  targetTable,
  onClearSelection,
  onOperationStarted,
}: BulkActionToolbarProps) {
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  async function handleDelete() {
    setLoading(true);
    try {
      const result = await executeBulkDelete({
        targetTable,
        itemIds: selectedIds,
      });

      if (result.success) {
        onOperationStarted?.(result.data.id);
        onClearSelection();
        setDeleteDialogOpen(false);
      }
    } catch (error) {
      console.error('Delete failed:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleExport(format: 'csv' | 'json') {
    setLoading(true);
    try {
      const result = await executeBulkExport({
        targetTable,
        itemIds: selectedIds,
        format,
      });

      if (result.success) {
        onOperationStarted?.(result.data.id);
      }
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setLoading(false);
    }
  }

  if (selectedIds.length === 0) {
    return null;
  }

  return (
    <>
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div className="bg-white dark:bg-gray-800 border shadow-lg rounded-lg px-4 py-3 flex items-center gap-3">
          <span className="text-sm font-medium">
            {selectedIds.length} selected
          </span>

          <div className="h-4 w-px bg-border" />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleExport('csv')}
            disabled={loading}
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleExport('json')}
            disabled={loading}
          >
            <Download className="h-4 w-4 mr-2" />
            Export JSON
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            disabled={loading}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>

          <div className="h-4 w-px bg-border" />

          <Button
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            disabled={loading}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedIds.length} items?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              selected items from the database.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={loading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {loading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
