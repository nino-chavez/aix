'use client';

/**
 * Running Batches Component
 * Shows currently executing batch jobs with real-time progress updates
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { getRunningBatches, getBatchStatus, cancelBatchExecution } from '@/app/actions/queries';
import { Loader2, Clock, Server, CheckCircle2, AlertCircle, XCircle, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface BatchExecution {
  id: string;
  name: string | null;
  description: string | null;
  total_queries: number;
  completed_queries: number;
  failed_queries: number;
  total_cost: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string;
  completed_at: string | null;
}

interface RunningBatchesProps {
  /** Optional: Track a specific batch ID (e.g., just created) */
  trackBatchId?: string;
  /** Optional: Show link to batch dashboard */
  showDashboardLink?: boolean;
}

export function RunningBatches({ trackBatchId, showDashboardLink = true }: RunningBatchesProps) {
  const [runningBatches, setRunningBatches] = useState<BatchExecution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingBatch, setCancellingBatch] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isPollingRef = useRef(false);

  // Fetch batches function
  const fetchBatches = useCallback(async () => {
    const response = await getRunningBatches();
    if (response.success && response.data) {
      const batches = response.data as BatchExecution[];
      
      // If tracking a specific batch, make sure it's included even if it's not in the list
      if (trackBatchId) {
        const trackedBatch = batches.find(b => b.id === trackBatchId);
        if (!trackedBatch) {
          // Fetch the specific batch status
          const batchResponse = await getBatchStatus(trackBatchId);
          if (batchResponse.success && batchResponse.data) {
            const batch = batchResponse.data as BatchExecution;
            // Include if it's pending or running
            if (batch.status === 'pending' || batch.status === 'running') {
              batches.unshift(batch);
            }
          }
        }
      }
      
      setRunningBatches(batches);
      setIsLoading(false);
      return batches;
    }
    setIsLoading(false);
    return [];
  }, [trackBatchId]);

  // Initial fetch
  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  // Poll for updates every 3 seconds
  useEffect(() => {
    // Clear existing interval
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
    }

    // Only poll if we have batches or are tracking a specific batch
    if (runningBatches.length === 0 && !trackBatchId) return;

    // Prevent multiple polling loops
    if (isPollingRef.current) return;
    isPollingRef.current = true;

    pollingIntervalRef.current = setInterval(async () => {
      // Fetch fresh list from server
      const updatedBatches = await fetchBatches();
      
      // Stop polling if no active batches
      if (updatedBatches.length === 0) {
        isPollingRef.current = false;
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
      }
    }, 10000); // Poll every 10 seconds - less jarring than 3 seconds

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      isPollingRef.current = false;
    };
  }, [runningBatches.length, trackBatchId, fetchBatches]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">Checking for running batches...</p>
        </CardContent>
      </Card>
    );
  }

  if (runningBatches.length === 0) {
    return null; // Don't show anything if no batches are running
  }

  const formatElapsedTime = (startedAt: string): string => {
    const start = new Date(startedAt).getTime();
    const now = Date.now();
    const elapsedSeconds = Math.floor((now - start) / 1000);

    if (elapsedSeconds < 60) return `${elapsedSeconds}s`;
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    return `${minutes}m ${seconds}s`;
  };

  const handleCancelBatch = async (batchId: string) => {
    if (!confirm('Are you sure you want to cancel this batch execution? This will mark it as failed.')) {
      return;
    }

    setCancellingBatch(batchId);
    try {
      const result = await cancelBatchExecution(batchId, 'Cancelled by user');
      if (result.success) {
        // Remove from running batches list
        setRunningBatches((prev) => prev.filter((b) => b.id !== batchId));
      } else {
        alert(`Failed to cancel batch: ${result.error}`);
      }
    } catch (error) {
      alert(`Error cancelling batch: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setCancellingBatch(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">Pending</Badge>;
      case 'running':
        return <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/50">Running</Badge>;
      case 'completed':
        return <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50">Completed</Badge>;
      case 'failed':
        return <Badge variant="outline" className="bg-red-500/20 text-red-400 border-red-500/50">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <Card className="border-orange-500/30 bg-gradient-to-br from-orange-500/10 to-yellow-600/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Server className="h-5 w-5 text-orange-400" />
              Active Batch Executions
              <Badge variant="outline" className="ml-2">
                {runningBatches.length} active
              </Badge>
            </CardTitle>
            <CardDescription className="mt-1">
              You can leave this page - executions will continue in the background
            </CardDescription>
          </div>
          {showDashboardLink && (
            <Link href="/dashboard/batches">
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-2" />
                View All Batches
              </Button>
            </Link>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {runningBatches.map((batch) => {
          const progress = (batch.completed_queries / batch.total_queries) * 100;
          const hasFailures = batch.failed_queries > 0;

          return (
            <div
              key={batch.id}
              className="border border-white/10 rounded-lg p-4 space-y-3 bg-black/20"
            >
              {/* Batch Name */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white truncate">
                    {batch.name || 'Unnamed Batch'}
                  </p>
                  {batch.description && (
                    <p className="text-xs text-white/50 mt-1">{batch.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCancelBatch(batch.id)}
                    disabled={cancellingBatch === batch.id}
                    className="h-7 px-2 text-xs text-white/60 hover:text-red-400 hover:bg-red-500/10"
                  >
                    {cancellingBatch === batch.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <XCircle className="h-3 w-3" />
                    )}
                    <span className="ml-1">Cancel</span>
                  </Button>
                  {batch.status === 'pending' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-yellow-400" />
                  ) : batch.status === 'running' ? (
                    <Loader2 className="h-4 w-4 animate-spin text-orange-400" />
                  ) : null}
                  {getStatusBadge(batch.status)}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-white/70">
                  <span>
                    {batch.completed_queries} / {batch.total_queries} queries
                    {batch.failed_queries > 0 && (
                      <span className="text-yellow-400 ml-2">
                        ({batch.failed_queries} failed)
                      </span>
                    )}
                  </span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>

              {/* Stats Row */}
              <div className="flex items-center gap-4 text-xs text-white/60">
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span>Running: {formatElapsedTime(batch.started_at)}</span>
                </div>
                {hasFailures && (
                  <div className="flex items-center gap-1 text-yellow-400">
                    <AlertCircle className="h-3 w-3" />
                    <span>{batch.failed_queries} failed</span>
                  </div>
                )}
                {batch.completed_queries > 0 && (
                  <div className="flex items-center gap-1 text-green-400">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>${batch.total_cost.toFixed(4)} spent</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Info Message */}
        <div className="pt-2 border-t border-white/10">
          <p className="text-xs text-white/40 italic">
            These executions are running on the server. You can safely navigate away and check
            back later - progress updates automatically every 10 seconds.
          </p>
          {showDashboardLink && (
            <div className="mt-2">
              <Link href="/dashboard/batches">
                <Button variant="ghost" size="sm" className="text-xs h-7 text-white/60 hover:text-white">
                  View detailed batch dashboard →
                </Button>
              </Link>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
