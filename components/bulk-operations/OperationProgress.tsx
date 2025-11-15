/**
 * OperationProgress Component
 *
 * Shows real-time progress of bulk operations
 * Displays current operation status, progress bar, and results
 *
 * Part of Phase 22 Sprint 3: Bulk Operations
 */

'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Loader2, AlertCircle, X } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  getBulkOperation,
  getOperationSummary,
  type BulkOperation,
  type OperationSummary,
} from '@/app/actions/bulk-operations';

interface OperationProgressProps {
  operationId: string;
  onClose?: () => void;
  autoRefresh?: boolean;
}

export function OperationProgress({
  operationId,
  onClose,
  autoRefresh = true,
}: OperationProgressProps) {
  const [operation, setOperation] = useState<BulkOperation | null>(null);
  const [summary, setSummary] = useState<OperationSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOperation();

    if (autoRefresh && operation?.status !== 'completed' && operation?.status !== 'failed') {
      const interval = setInterval(loadOperation, 2000);
      return () => clearInterval(interval);
    }
    return undefined;
  }, [operationId, autoRefresh, operation?.status]);

  async function loadOperation() {
    try {
      const [opResult, summaryResult] = await Promise.all([
        getBulkOperation(operationId),
        getOperationSummary(operationId),
      ]);

      if (opResult.success && opResult.data) {
        setOperation(opResult.data);
      }

      if (summaryResult.success && summaryResult.data) {
        setSummary(summaryResult.data);
      }
    } catch (error) {
      console.error('Failed to load operation:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading || !operation) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Loading operation...</span>
        </div>
      </Card>
    );
  }

  const progress =
    operation.progress_total > 0
      ? (operation.progress_current / operation.progress_total) * 100
      : 0;

  const isComplete = operation.status === 'completed' || operation.status === 'failed';

  function getStatusIcon() {
    if (!operation) return null;
    switch (operation.status) {
      case 'completed':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'cancelled':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      default:
        return <Loader2 className="h-5 w-5 animate-spin text-brand-500" />;
    }
  }

  function getStatusText() {
    if (!operation) return '';
    switch (operation.status) {
      case 'completed':
        return 'Completed';
      case 'failed':
        return 'Failed';
      case 'cancelled':
        return 'Cancelled';
      case 'processing':
        return 'Processing';
      default:
        return 'Pending';
    }
  }

  return (
    <Card className="p-4">
      <div className="space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2">
            {getStatusIcon()}
            <div>
              <h4 className="font-medium">{operation.operation_name}</h4>
              <p className="text-xs text-muted-foreground">
                {getStatusText()} • {operation.progress_current} of {operation.progress_total}
              </p>
            </div>
          </div>
          {onClose && isComplete && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Progress Bar */}
        {!isComplete && (
          <Progress value={progress} className="h-2" />
        )}

        {/* Results */}
        {summary && (
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center p-2 bg-green-50 dark:bg-green-950/20 rounded">
              <div className="font-bold text-green-700 dark:text-green-300">
                {summary.completed_items}
              </div>
              <div className="text-muted-foreground">Completed</div>
            </div>
            <div className="text-center p-2 bg-red-50 dark:bg-red-950/20 rounded">
              <div className="font-bold text-red-700 dark:text-red-300">
                {summary.failed_items}
              </div>
              <div className="text-muted-foreground">Failed</div>
            </div>
            <div className="text-center p-2 bg-gray-50 dark:bg-gray-950/20 rounded">
              <div className="font-bold">
                {summary.pending_items}
              </div>
              <div className="text-muted-foreground">Pending</div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {operation.error_message && (
          <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/20 p-2 rounded">
            {operation.error_message}
          </div>
        )}

        {/* Duration */}
        {summary && summary.duration_seconds > 0 && (
          <div className="text-xs text-muted-foreground text-center">
            Completed in {Math.round(summary.duration_seconds)}s
          </div>
        )}
      </div>
    </Card>
  );
}
