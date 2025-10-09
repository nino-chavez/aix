/**
 * Server-Sent Events (SSE) API Route for Batch Query Status
 *
 * Streams live status updates for a batch of queries.
 * Provides overall batch progress and individual query statuses.
 */

import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { QueryStatus } from '@/lib/hooks/useQueryStatus';
import type { QueryStatusEvent } from '@/lib/hooks/useQueryStatus';

// ============================================================================
// Types
// ============================================================================

interface BatchSummaryEvent {
  type: 'batch_summary';
  batchId: string;
  total: number;
  completed: number;
  failed: number;
  inProgress: number;
  queued: number;
  progress: number; // 0-100
}

interface QueryUpdateEvent extends QueryStatusEvent {
  type: 'query_update';
}

interface BatchCompleteEvent {
  type: 'batch_complete';
  batchId: string;
  total: number;
  completed: number;
  failed: number;
  totalTokens: number;
}

// ============================================================================
// SSE Route Handler
// ============================================================================

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ batchId: string }> }
) {
  const { batchId } = await params;

  const encoder = new TextEncoder();
  let intervalId: NodeJS.Timeout | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      // Function to fetch and send batch status
      const sendBatchStatus = async () => {
        try {
          const supabase = await createClient();

          // Fetch all queries in batch
          // Note: This assumes queries have a batch_id field or similar grouping
          // For now, we'll use a simple approach based on query IDs
          const queryIds = batchId.split(',').filter((id) => id.trim());

          if (queryIds.length === 0) {
            const errorEvent: BatchSummaryEvent = {
              type: 'batch_summary',
              batchId,
              total: 0,
              completed: 0,
              failed: 0,
              inProgress: 0,
              queued: 0,
              progress: 0,
            };
            const data = `data: ${JSON.stringify(errorEvent)}\n\n`;
            controller.enqueue(encoder.encode(data));
            controller.close();
            if (intervalId) clearInterval(intervalId);
            return;
          }

          // Fetch queries
          const { data: queries, error } = await supabase
            .from('llm_queries')
            .select(`
              id,
              query_text,
              status,
              created_at,
              llm_responses (
                id,
                provider,
                status,
                tokens_used
              )
            `)
            .in('id', queryIds);

          if (error) {
            console.error('Error fetching batch queries:', error);
            controller.close();
            if (intervalId) clearInterval(intervalId);
            return;
          }

          if (!queries || queries.length === 0) {
            const errorEvent: BatchSummaryEvent = {
              type: 'batch_summary',
              batchId,
              total: queryIds.length,
              completed: 0,
              failed: 0,
              inProgress: 0,
              queued: queryIds.length,
              progress: 0,
            };
            const data = `data: ${JSON.stringify(errorEvent)}\n\n`;
            controller.enqueue(encoder.encode(data));
            controller.close();
            if (intervalId) clearInterval(intervalId);
            return;
          }

          // Calculate batch summary
          const summary = {
            total: queries.length,
            completed: 0,
            failed: 0,
            inProgress: 0,
            queued: 0,
          };

          queries.forEach((query) => {
            switch (query.status) {
              case 'completed':
                summary.completed++;
                break;
              case 'failed':
                summary.failed++;
                break;
              case 'processing':
                summary.inProgress++;
                break;
              case 'pending':
                summary.queued++;
                break;
            }
          });

          const progress = Math.round((summary.completed / summary.total) * 100);

          // Send batch summary
          const summaryEvent: BatchSummaryEvent = {
            type: 'batch_summary',
            batchId,
            ...summary,
            progress,
          };
          const summaryData = `data: ${JSON.stringify(summaryEvent)}\n\n`;
          controller.enqueue(encoder.encode(summaryData));

          // Send individual query updates
          queries.forEach((query) => {
            const responses = query.llm_responses || [];
            const statusEvent = buildQueryStatusEvent(query.id, query, responses);
            const queryUpdateEvent: QueryUpdateEvent = {
              ...statusEvent,
              type: 'query_update',
            };
            const data = `data: ${JSON.stringify(queryUpdateEvent)}\n\n`;
            controller.enqueue(encoder.encode(data));
          });

          // Check if batch is complete
          if (summary.completed + summary.failed === summary.total) {
            const totalTokens = queries.reduce((sum, query) => {
              const tokens = (query.llm_responses || []).reduce(
                (s, r) => s + (r.tokens_used || 0),
                0
              );
              return sum + tokens;
            }, 0);

            const completeEvent: BatchCompleteEvent = {
              type: 'batch_complete',
              batchId,
              total: summary.total,
              completed: summary.completed,
              failed: summary.failed,
              totalTokens,
            };
            const data = `data: ${JSON.stringify(completeEvent)}\n\n`;
            controller.enqueue(encoder.encode(data));
            controller.close();
            if (intervalId) clearInterval(intervalId);
          }
        } catch (err) {
          console.error('Error fetching batch status:', err);
          controller.close();
          if (intervalId) clearInterval(intervalId);
        }
      };

      // Send initial status immediately
      await sendBatchStatus();

      // Poll every 2 seconds for updates
      intervalId = setInterval(sendBatchStatus, 2000);

      // Cleanup on client disconnect
      request.signal.addEventListener('abort', () => {
        if (intervalId) clearInterval(intervalId);
        try {
          controller.close();
        } catch {
          // Controller already closed
        }
      });
    },
  });

  // Return SSE response
  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable nginx buffering
    },
  });
}

// ============================================================================
// Helper Functions
// ============================================================================

function buildQueryStatusEvent(
  queryId: string,
  query: { status: string; created_at: string; query_text: string },
  responses: { id: string; provider: string; status: string; tokens_used: number }[]
): QueryStatusEvent {
  // Determine overall status
  let status: QueryStatus;
  let message: string;
  let progress: number | undefined;
  let error: string | undefined;

  // Map database status to QueryStatus enum
  switch (query.status) {
    case 'pending':
      status = QueryStatus.QUEUED;
      message = 'Queued';
      progress = 0;
      break;

    case 'processing':
      status = QueryStatus.PROCESSING;

      const totalResponses = responses.length;
      const completedResponses = responses.filter(
        (r) => r.status === 'completed' || r.status === 'failed'
      ).length;

      if (totalResponses > 0) {
        progress = Math.round((completedResponses / totalResponses) * 100);
        message = `Processing (${completedResponses}/${totalResponses})`;
      } else {
        progress = 10;
        message = 'Processing';
      }
      break;

    case 'completed':
      status = QueryStatus.COMPLETED;
      message = 'Completed';
      progress = 100;
      break;

    case 'failed':
      status = QueryStatus.FAILED;
      message = 'Failed';
      error = 'Execution failed';
      break;

    case 'cancelled':
      status = QueryStatus.CANCELLED;
      message = 'Cancelled';
      break;

    default:
      status = QueryStatus.QUEUED;
      message = 'Unknown';
      break;
  }

  // Build results summary
  const results = responses
    .filter((r) => r.status === 'completed')
    .map((r) => ({
      responseId: r.id,
      provider: r.provider,
      tokensUsed: r.tokens_used || 0,
    }));

  // Build status event
  const event: QueryStatusEvent = {
    queryId,
    status,
    message,
    progress,
    startedAt: query.created_at,
  };

  if (status === QueryStatus.COMPLETED) {
    event.completedAt = new Date().toISOString();
    event.results = results;
  }

  if (status === QueryStatus.FAILED && error) {
    event.error = error;
  }

  return event;
}

// ============================================================================
// Route Configuration
// ============================================================================

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
