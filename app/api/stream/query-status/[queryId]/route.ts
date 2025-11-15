/**
 * Server-Sent Events (SSE) API Route for Real-time Query Status
 *
 * Streams live query status updates to connected clients.
 * Auto-closes when query completes or fails.
 */

import type { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { QueryStatus, type QueryStatusEvent } from '@/lib/hooks/useQueryStatus';

// ============================================================================
// Types
// ============================================================================

interface QueryRecord {
  id: string;
  query_text: string;
  status: string;
  created_at: string;
  responses: {
    id: string;
    provider: string;
    status: string;
    tokens_used: number;
  }[];
}

// ============================================================================
// SSE Route Handler
// ============================================================================

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ queryId: string }> }
) {
  const { queryId } = await params;

  // SECURITY: Authenticate user and get organization context
  let orgId: string;
  let userId: string;
  try {
    const { getUserOrgContext } = await import('@/lib/auth/get-user-org');
    const context = await getUserOrgContext();
    orgId = context.orgId;
    userId = context.userId;
  } catch (_error) {
    return new Response('Unauthorized. Please sign in to access this resource.', {
      status: 401
    });
  }

  // SECURITY: Rate limiting for SSE connections
  try {
    const { checkRateLimit, formatRateLimitError } = await import('@/lib/database/rate-limit');
    const rateLimitResult = await checkRateLimit(userId, 'sse_connection');

    if (!rateLimitResult.allowed) {
      const errorMessage = formatRateLimitError(rateLimitResult, 'sse_connection');
      return new Response(errorMessage, { status: 429 });
    }
  } catch (rateLimitError) {
    console.error('Rate limit check error:', rateLimitError);
    // Fail open - continue if rate limit check fails
  }

  // Validate queryId format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(queryId)) {
    return new Response('Invalid query ID format', { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const supabase = await createClient();

      // Helper to send query status
      const sendStatusUpdate = async (queryData: QueryRecord) => {
        const statusEvent = buildStatusEvent(queryData);
        const data = `data: ${JSON.stringify(statusEvent)}\n\n`;
        controller.enqueue(encoder.encode(data));

        // Close stream if query is in terminal state
        if (
          statusEvent.status === QueryStatus.COMPLETED ||
          statusEvent.status === QueryStatus.FAILED ||
          statusEvent.status === QueryStatus.CANCELLED
        ) {
          queryChannel?.unsubscribe();
          responseChannel?.unsubscribe();
          controller.close();
        }
      };

      // Fetch initial query status
      try {
        // SECURITY: Filter by org_id to prevent cross-tenant access
        const { data: query, error } = await supabase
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
          .eq('id', queryId)
          .eq('org_id', orgId)
          .single();

        if (error || !query) {
          const errorEvent: QueryStatusEvent = {
            queryId,
            status: QueryStatus.FAILED,
            message: 'Query not found or access denied',
            error: error?.message || 'Query not found or access denied',
          };
          const data = `data: ${JSON.stringify(errorEvent)}\n\n`;
          controller.enqueue(encoder.encode(data));
          controller.close();
          return;
        }

        // Send initial status
        await sendStatusUpdate(query as unknown as QueryRecord);
      } catch (err) {
        console.error('Error fetching initial query status:', err);
        const errorEvent: QueryStatusEvent = {
          queryId,
          status: QueryStatus.FAILED,
          message: 'Failed to fetch query status',
          error: err instanceof Error ? err.message : 'Unknown error',
        };
        const data = `data: ${JSON.stringify(errorEvent)}\n\n`;
        controller.enqueue(encoder.encode(data));
        controller.close();
        return;
      }

      // Subscribe to query table changes (status updates)
      const queryChannel = supabase
        .channel(`query-status-${queryId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'llm_queries',
            filter: `id=eq.${queryId}`,
          },
          async () => {
            // Fetch full query with responses on update
            // SECURITY: Filter by org_id
            const { data: query } = await supabase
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
              .eq('id', queryId)
              .eq('org_id', orgId)
              .single();

            if (query) {
              await sendStatusUpdate(query as unknown as QueryRecord);
            }
          }
        )
        .subscribe();

      // Subscribe to response table changes (provider completion)
      const responseChannel = supabase
        .channel(`query-responses-${queryId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'llm_responses',
            filter: `query_id=eq.${queryId}`,
          },
          async () => {
            // Fetch full query with responses on response update
            // SECURITY: Filter by org_id
            const { data: query } = await supabase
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
              .eq('id', queryId)
              .eq('org_id', orgId)
              .single();

            if (query) {
              await sendStatusUpdate(query as unknown as QueryRecord);
            }
          }
        )
        .subscribe();

      // Cleanup on client disconnect
      request.signal.addEventListener('abort', () => {
        queryChannel?.unsubscribe();
        responseChannel?.unsubscribe();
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

function buildStatusEvent(query: QueryRecord): QueryStatusEvent {
  const responses = query.responses || [];

  // Determine overall status
  let status: QueryStatus;
  let message: string;
  let progress: number | undefined;
  let error: string | undefined;

  // Map database status to QueryStatus enum
  switch (query.status) {
    case 'pending':
      status = QueryStatus.QUEUED;
      message = 'Query queued for execution';
      progress = 0;
      break;

    case 'processing':
      status = QueryStatus.PROCESSING;

      // Calculate progress based on completed responses
      const totalResponses = responses.length;
      const completedResponses = responses.filter(
        (r) => r.status === 'completed' || r.status === 'failed'
      ).length;

      if (totalResponses > 0) {
        progress = Math.round((completedResponses / totalResponses) * 100);
        message = `Processing (${completedResponses}/${totalResponses} providers completed)`;
      } else {
        progress = 10;
        message = 'Executing query...';
      }
      break;

    case 'completed':
      status = QueryStatus.COMPLETED;
      message = 'Query completed successfully';
      progress = 100;
      break;

    case 'failed':
      status = QueryStatus.FAILED;
      message = 'Query execution failed';
      error = 'One or more providers failed to execute';
      break;

    case 'cancelled':
      status = QueryStatus.CANCELLED;
      message = 'Query was cancelled';
      break;

    default:
      status = QueryStatus.QUEUED;
      message = 'Query status unknown';
      break;
  }

  // Build results summary for completed queries
  const results = responses
    .filter((r) => r.status === 'completed')
    .map((r) => ({
      responseId: r.id,
      provider: r.provider,
      tokensUsed: r.tokens_used || 0,
    }));

  // Build status event
  const event: QueryStatusEvent = {
    queryId: query.id,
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
