/**
 * React Hook for Real-time Query Status Updates
 * Uses Server-Sent Events (SSE) for live status streaming
 */

'use client';

import { useState, useEffect, useRef } from 'react';

// ============================================================================
// Types
// ============================================================================

export enum QueryStatus {
  QUEUED = 'queued',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export interface QueryStatusEvent {
  queryId: string;
  status: QueryStatus;
  message: string;
  progress?: number; // 0-100
  startedAt?: string;
  completedAt?: string;
  error?: string;
  results?: {
    responseId: string;
    provider: string;
    tokensUsed: number;
  }[];
}

// ============================================================================
// Hook
// ============================================================================

export function useQueryStatus(queryId: string | null, options?: {
  enabled?: boolean;
  onComplete?: (event: QueryStatusEvent) => void;
  onError?: (error: Error) => void;
}) {
  const [status, setStatus] = useState<QueryStatusEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    // Don't connect if no queryId or disabled
    if (!queryId || options?.enabled === false) {
      return;
    }

    // Create SSE connection
    const eventSource = new EventSource(`/api/stream/query-status/${queryId}`);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      setIsConnected(true);
      setError(null);
    };

    eventSource.onmessage = (event) => {
      try {
        const data: QueryStatusEvent = JSON.parse(event.data);
        setStatus(data);

        // Call completion callback if provided
        if (data.status === QueryStatus.COMPLETED && options?.onComplete) {
          options.onComplete(data);
        }

        // Auto-close connection when completed or failed
        if (data.status === QueryStatus.COMPLETED || data.status === QueryStatus.FAILED) {
          eventSource.close();
          setIsConnected(false);
        }
      } catch (err) {
        console.error('Failed to parse SSE message:', err);
      }
    };

    eventSource.onerror = () => {
      const errorMessage = 'Connection lost';
      setError(errorMessage);
      setIsConnected(false);

      // Call error callback if provided
      if (options?.onError) {
        options.onError(new Error(errorMessage));
      }

      eventSource.close();
    };

    // Cleanup on unmount
    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [queryId, options?.enabled]);

  // Manual disconnect
  const disconnect = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      setIsConnected(false);
    }
  };

  return {
    status,
    error,
    isConnected,
    disconnect,
  };
}

// ============================================================================
// Batch Query Status Hook
// ============================================================================

export function useBatchQueryStatus(batchId: string | null) {
  const [batchStatus, setBatchStatus] = useState<{
    total: number;
    completed: number;
    failed: number;
    inProgress: number;
    statuses: Map<string, QueryStatusEvent>;
  }>({
    total: 0,
    completed: 0,
    failed: 0,
    inProgress: 0,
    statuses: new Map(),
  });

  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!batchId) return;

    const eventSource = new EventSource(`/api/stream/batch-status/${batchId}`);

    eventSource.onopen = () => {
      setIsConnected(true);
      setError(null);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'batch_summary') {
          setBatchStatus({
            total: data.total,
            completed: data.completed,
            failed: data.failed,
            inProgress: data.inProgress,
            statuses: new Map(),
          });
        } else if (data.type === 'query_update') {
          setBatchStatus((prev) => {
            const newStatuses = new Map(prev.statuses);
            newStatuses.set(data.queryId, data);

            // Recalculate counts
            let completed = 0;
            let failed = 0;
            let inProgress = 0;

            newStatuses.forEach((status) => {
              if (status.status === QueryStatus.COMPLETED) completed++;
              else if (status.status === QueryStatus.FAILED) failed++;
              else if (status.status === QueryStatus.PROCESSING) inProgress++;
            });

            return {
              ...prev,
              completed,
              failed,
              inProgress,
              statuses: newStatuses,
            };
          });
        }

        // Auto-close when batch is complete
        if (data.type === 'batch_complete') {
          eventSource.close();
          setIsConnected(false);
        }
      } catch (err) {
        console.error('Failed to parse batch SSE message:', err);
      }
    };

    eventSource.onerror = () => {
      setError('Connection lost');
      setIsConnected(false);
      eventSource.close();
    };

    return () => {
      eventSource.close();
      setIsConnected(false);
    };
  }, [batchId]);

  return {
    batchStatus,
    error,
    isConnected,
  };
}
