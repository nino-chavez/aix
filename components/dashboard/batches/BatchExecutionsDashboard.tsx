'use client';

/**
 * Batch Executions Dashboard Component
 * Shows all batch executions with filtering, status tracking, and detailed views
 * Uses Supabase Realtime for live updates without polling
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getAllBatches,
  getBatchStatus,
  cancelBatchExecution,
} from '@/app/actions/queries';
import { BatchDetailView } from './BatchDetailView';
import {
  Loader2,
  Clock,
  Server,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RefreshCw,
  Play,
  Filter,
  Calendar,
  DollarSign,
} from 'lucide-react';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { createClient } from '@/lib/supabase/client';

interface BatchExecution {
  id: string;
  name: string | null;
  description: string | null;
  total_queries: number;
  completed_queries: number;
  failed_queries: number;
  total_cost: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface BatchExecutionsDashboardProps {
  selectedBatchId?: string;
  filterStatus?: string;
}

export function BatchExecutionsDashboard({
  selectedBatchId: initialSelectedBatchId,
  filterStatus,
}: BatchExecutionsDashboardProps) {
  const [allBatches, setAllBatches] = useState<BatchExecution[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>(filterStatus || 'all');
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(initialSelectedBatchId || null);
  const [cancellingBatch, setCancellingBatch] = useState<string | null>(null);
  const [selectedBatch, setSelectedBatch] = useState<BatchExecution | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const supabaseChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);

  // Fetch all batches (only sets loading on initial fetch)
  const fetchBatches = useCallback(async (showLoading = false) => {
    if (showLoading) {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }

    const params: { status?: 'pending' | 'running' | 'completed' | 'failed'; limit?: number } = {};
    if (statusFilter !== 'all') {
      params.status = statusFilter as 'pending' | 'running' | 'completed' | 'failed';
    }
    // Show more batches in the dashboard
    params.limit = 100;

    const response = await getAllBatches(params);
    if (response.success && response.data) {
      const batches = response.data as BatchExecution[];
      setAllBatches(batches);

      // If a specific batch is selected, fetch its details
      if (selectedBatchId) {
        const batch = batches.find((b) => b.id === selectedBatchId);
        if (batch) {
          setSelectedBatch(batch);
        } else {
          // Fetch specifically if not in filtered list
          const batchResponse = await getBatchStatus(selectedBatchId);
          if (batchResponse.success && batchResponse.data) {
            setSelectedBatch(batchResponse.data as BatchExecution);
          }
        }
      }
    }

    if (showLoading) {
      setIsLoading(false);
    } else {
      setIsRefreshing(false);
    }
    return response.success ? (response.data as BatchExecution[]) : [];
  }, [statusFilter, selectedBatchId]);

  // Initial fetch (show loading state)
  useEffect(() => {
    fetchBatches(true);
  }, [fetchBatches]);

  // Sync selectedBatchId from URL when it changes
  useEffect(() => {
    if (initialSelectedBatchId && initialSelectedBatchId !== selectedBatchId) {
      setSelectedBatchId(initialSelectedBatchId);
    }
  }, [initialSelectedBatchId, selectedBatchId]);

  // Supabase Realtime subscription for live updates
  useEffect(() => {
    const supabase = createClient();

    // Subscribe to changes on batch_executions table
    const channel = supabase
      .channel('batch_executions_changes')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'batch_executions',
        },
        (payload: any) => {
          console.log('[Batch Dashboard] Realtime update:', payload.eventType, payload.new);

          // Update the batches list based on the event
          setAllBatches((current) => {
            const newBatch = payload.new as BatchExecution;
            const oldBatch = payload.old as BatchExecution;

            if (payload.eventType === 'INSERT') {
              // Add new batch to the list
              return [newBatch, ...current];
            } else if (payload.eventType === 'UPDATE') {
              // Update existing batch
              return current.map((batch) =>
                batch.id === newBatch.id ? newBatch : batch
              );
            } else if (payload.eventType === 'DELETE') {
              // Remove deleted batch
              return current.filter((batch) => batch.id !== oldBatch.id);
            }
            return current;
          });

          // If the updated batch is the selected one, update selected batch too
          if (payload.eventType === 'UPDATE' && selectedBatchId === (payload.new as BatchExecution).id) {
            setSelectedBatch(payload.new as BatchExecution);
          }
        }
      )
      .subscribe();

    supabaseChannelRef.current = channel;

    // Cleanup on unmount
    return () => {
      if (supabaseChannelRef.current) {
        supabase.removeChannel(supabaseChannelRef.current);
      }
    };
  }, [selectedBatchId]);

  const handleCancelBatch = async (batchId: string) => {
    if (
      !confirm(
        'Are you sure you want to cancel this batch execution? This will mark it as failed.'
      )
    ) {
      return;
    }

    setCancellingBatch(batchId);
    try {
      const result = await cancelBatchExecution(batchId, 'Cancelled by user');
      if (result.success) {
        await fetchBatches();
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
        return (
          <Badge variant="outline" className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">
            Pending
          </Badge>
        );
      case 'running':
        return (
          <Badge variant="outline" className="bg-blue-500/20 text-blue-400 border-blue-500/50">
            Running
          </Badge>
        );
      case 'completed':
        return (
          <Badge variant="outline" className="bg-green-500/20 text-green-400 border-green-500/50">
            Completed
          </Badge>
        );
      case 'failed':
        return (
          <Badge variant="outline" className="bg-red-500/20 text-red-400 border-red-500/50">
            Failed
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatElapsedTime = (startedAt: string | null): string => {
    if (!startedAt) return 'Not started';
    const start = new Date(startedAt).getTime();
    const now = Date.now();
    const elapsedSeconds = Math.floor((now - start) / 1000);

    if (elapsedSeconds < 60) return `${elapsedSeconds}s`;
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = elapsedSeconds % 60;
    return `${minutes}m ${seconds}s`;
  };

  const formatDuration = (startedAt: string | null, completedAt: string | null): string => {
    if (!startedAt) return 'N/A';
    const start = new Date(startedAt).getTime();
    const end = completedAt ? new Date(completedAt).getTime() : Date.now();
    const durationSeconds = Math.floor((end - start) / 1000);

    if (durationSeconds < 60) return `${durationSeconds}s`;
    const minutes = Math.floor(durationSeconds / 60);
    const seconds = durationSeconds % 60;
    return `${minutes}m ${seconds}s`;
  };

  // Statistics
  const activeBatches = allBatches.filter((b) => b.status === 'pending' || b.status === 'running');
  const completedBatches = allBatches.filter((b) => b.status === 'completed');
  const failedBatches = allBatches.filter((b) => b.status === 'failed');
  const totalCost = allBatches.reduce((sum, b) => sum + (b.total_cost || 0), 0);

  // If a batch is selected, show detailed view
  if (selectedBatchId && selectedBatch) {
    return (
      <BatchDetailView
        batchId={selectedBatchId}
        batchName={selectedBatch.name || undefined}
        onBack={() => {
          setSelectedBatchId(null);
          setSelectedBatch(null);
          // Update URL without batchId
          const url = new URL(window.location.href);
          url.searchParams.delete('batchId');
          window.history.pushState({}, '', url.toString());
        }}
      />
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground mb-4" />
          <p className="text-sm text-muted-foreground">Loading batch executions...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Batches</p>
                <p className="text-2xl font-bold">{activeBatches.length}</p>
              </div>
              <Server className="h-8 w-8 text-blue-400/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-green-400">{completedBatches.length}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-400/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Failed</p>
                <p className="text-2xl font-bold text-red-400">{failedBatches.length}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-400/50" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Cost</p>
                <p className="text-2xl font-bold">${totalCost.toFixed(2)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-yellow-400/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Batch Executions</CardTitle>
              <CardDescription>
                {allBatches.length} total batch{allBatches.length !== 1 ? 'es' : ''}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="running">Running</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => fetchBatches(false)}
                disabled={isRefreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
              <Link href="/dashboard/execute">
                <Button size="sm">
                  <Play className="h-4 w-4 mr-2" />
                  New Batch
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {allBatches.length === 0 ? (
            <div className="text-center py-12">
              <Server className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground mb-2">No batch executions found</p>
              <Link href="/dashboard/execute">
                <Button variant="outline" size="sm">
                  Create Your First Batch
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {allBatches.map((batch) => {
                const progress =
                  batch.total_queries > 0
                    ? (batch.completed_queries / batch.total_queries) * 100
                    : 0;
                const hasFailures = batch.failed_queries > 0;
                const isActive = batch.status === 'pending' || batch.status === 'running';

                return (
                  <div
                    key={batch.id}
                    className={`border rounded-lg p-4 space-y-3 ${
                      selectedBatchId === batch.id
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-white/10 bg-black/20'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-white truncate">
                            {batch.name || 'Unnamed Batch'}
                          </h3>
                          {isActive && (
                            <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                          )}
                          {getStatusBadge(batch.status)}
                        </div>
                        {batch.description && (
                          <p className="text-xs text-white/50 mt-1">{batch.description}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-white/60">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>
                              {formatDistanceToNow(new Date(batch.created_at), { addSuffix: true })}
                            </span>
                          </div>
                          {batch.started_at && (
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span>
                                {isActive
                                  ? `Running: ${formatElapsedTime(batch.started_at)}`
                                  : `Duration: ${formatDuration(batch.started_at, batch.completed_at)}`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isActive && (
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
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          onClick={() => {
                            setSelectedBatchId(batch.id);
                            setSelectedBatch(batch);
                            // Update URL with batchId
                            const url = new URL(window.location.href);
                            url.searchParams.set('batchId', batch.id);
                            window.history.pushState({}, '', url.toString());
                          }}
                        >
                          View Details
                        </Button>
                      </div>
                    </div>

                    {/* Progress */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-white/70">
                        <span>
                          {batch.completed_queries} / {batch.total_queries} queries
                          {hasFailures && (
                            <span className="text-yellow-400 ml-2">
                              ({batch.failed_queries} failed)
                            </span>
                          )}
                        </span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} className="h-2" />
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-4 text-xs text-white/60">
                      <div className="flex items-center gap-1">
                        <DollarSign className="h-3 w-3" />
                        <span>${batch.total_cost.toFixed(4)}</span>
                      </div>
                      {batch.completed_queries > 0 && (
                        <div className="flex items-center gap-1 text-green-400">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>{batch.completed_queries} completed</span>
                        </div>
                      )}
                      {hasFailures && (
                        <div className="flex items-center gap-1 text-yellow-400">
                          <AlertCircle className="h-3 w-3" />
                          <span>{batch.failed_queries} failed</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

    </div>
  );
}

