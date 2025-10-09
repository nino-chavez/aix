# Phase 15: Real-time Features & Live Updates

**Duration:** 2 days (focused implementation)
**Status:** 🚧 In Progress

---

## Overview

Phase 15 adds real-time capabilities to the AEO GEO application using Server-Sent Events (SSE) for live query status updates, progress tracking, and instant notifications.

### Key Features

1. **Real-time Query Status** - Live updates during query execution
2. **Progress Tracking** - Real-time progress bars for batch operations
3. **Live Notifications** - Instant alerts for important events
4. **Status Broadcasting** - Server-sent events for UI updates

### Why SSE Instead of WebSockets?

- **Simpler**: Built on standard HTTP, no special server required
- **Uni-directional**: Perfect for server-to-client updates
- **Auto-reconnect**: Built-in browser reconnection
- **Better for Next.js**: Works seamlessly with App Router
- **Lower overhead**: No full-duplex connection needed

---

## Implementation Plan

### Day 1: Real-time Infrastructure

**Goal:** Set up SSE infrastructure and query status updates

**Deliverables:**
- SSE endpoint for query status
- Real-time query execution hooks
- Client-side event subscription
- Progress tracking utilities

**Files:**
- `app/api/stream/query-status/[queryId]/route.ts` - SSE endpoint
- `lib/hooks/useQueryStatus.ts` - React hook for SSE
- `lib/services/query-status-broadcaster.ts` - Server-side broadcaster

**Implementation:**

```typescript
// SSE Route (app/api/stream/query-status/[queryId]/route.ts)
export async function GET(
  request: Request,
  { params }: { params: { queryId: string } }
) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Subscribe to query status updates
      const interval = setInterval(async () => {
        const status = await getQueryStatus(params.queryId);
        const data = `data: ${JSON.stringify(status)}\n\n`;
        controller.enqueue(encoder.encode(data));

        if (status.completed) {
          clearInterval(interval);
          controller.close();
        }
      }, 1000); // Poll every second

      // Cleanup on disconnect
      request.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}

// React Hook (lib/hooks/useQueryStatus.ts)
export function useQueryStatus(queryId: string) {
  const [status, setStatus] = useState<QueryStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const eventSource = new EventSource(`/api/stream/query-status/${queryId}`);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      setStatus(data);
    };

    eventSource.onerror = () => {
      setError('Connection lost');
      eventSource.close();
    };

    return () => {
      eventSource.close();
    };
  }, [queryId]);

  return { status, error };
}
```

### Day 2: Live UI Components & Integration

**Goal:** Build real-time UI components and integrate with existing features

**Deliverables:**
- Real-time query status component
- Live progress bars
- Instant notification system
- Integration with query execution

**Files:**
- `components/realtime/QueryStatusLive.tsx` - Live status display
- `components/realtime/ProgressBar.tsx` - Real-time progress
- `components/realtime/NotificationToast.tsx` - Instant notifications

**Components:**

```typescript
// QueryStatusLive Component
export function QueryStatusLive({ queryId }: { queryId: string }) {
  const { status, error } = useQueryStatus(queryId);

  if (error) {
    return <div className="text-red-600">{error}</div>;
  }

  if (!status) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      <div className="flex items-center gap-2">
        <StatusIcon status={status.state} />
        <span>{status.message}</span>
      </div>
      {status.progress !== undefined && (
        <ProgressBar value={status.progress} max={100} />
      )}
    </div>
  );
}
```

---

## Query Status Events

### Status States

```typescript
enum QueryStatus {
  QUEUED = 'queued',           // Waiting to execute
  PROCESSING = 'processing',   // Currently executing
  COMPLETED = 'completed',     // Finished successfully
  FAILED = 'failed',           // Error occurred
  CANCELLED = 'cancelled',     // User cancelled
}

interface QueryStatusEvent {
  queryId: string;
  status: QueryStatus;
  message: string;
  progress?: number; // 0-100
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
  results?: {
    responseId: string;
    provider: string;
    tokensUsed: number;
  }[];
}
```

### Event Flow

1. **Query Submitted** → `{ status: 'queued', message: 'Query queued for execution' }`
2. **Execution Starts** → `{ status: 'processing', message: 'Executing query with Claude', progress: 10 }`
3. **Provider Complete** → `{ status: 'processing', message: 'Claude complete, executing Perplexity', progress: 50 }`
4. **All Complete** → `{ status: 'completed', message: 'All providers completed', progress: 100 }`

---

## Implementation Details

### Server-Side Broadcasting

```typescript
// lib/services/query-status-broadcaster.ts
class QueryStatusBroadcaster {
  private static instance: QueryStatusBroadcaster;
  private subscribers = new Map<string, Set<(status: QueryStatusEvent) => void>>();

  static getInstance() {
    if (!this.instance) {
      this.instance = new QueryStatusBroadcaster();
    }
    return this.instance;
  }

  subscribe(queryId: string, callback: (status: QueryStatusEvent) => void) {
    if (!this.subscribers.has(queryId)) {
      this.subscribers.set(queryId, new Set());
    }
    this.subscribers.get(queryId)!.add(callback);

    return () => {
      this.subscribers.get(queryId)?.delete(callback);
    };
  }

  broadcast(queryId: string, status: QueryStatusEvent) {
    this.subscribers.get(queryId)?.forEach((callback) => {
      callback(status);
    });
  }
}
```

### Integration with Query Execution

```typescript
// In app/actions/queries.ts
export async function executeQuery(params: ExecuteQueryParams) {
  const queryId = generateQueryId();

  // Broadcast queued status
  QueryStatusBroadcaster.getInstance().broadcast(queryId, {
    queryId,
    status: QueryStatus.QUEUED,
    message: 'Query queued for execution',
  });

  try {
    // Broadcast processing status
    QueryStatusBroadcaster.getInstance().broadcast(queryId, {
      queryId,
      status: QueryStatus.PROCESSING,
      message: 'Executing query...',
      progress: 0,
    });

    // Execute and broadcast progress
    const results = [];
    for (let i = 0; i < providers.length; i++) {
      const provider = providers[i];
      const result = await executeForProvider(provider);
      results.push(result);

      // Update progress
      const progress = ((i + 1) / providers.length) * 100;
      QueryStatusBroadcaster.getInstance().broadcast(queryId, {
        queryId,
        status: QueryStatus.PROCESSING,
        message: `Completed ${i + 1}/${providers.length} providers`,
        progress,
      });
    }

    // Broadcast completion
    QueryStatusBroadcaster.getInstance().broadcast(queryId, {
      queryId,
      status: QueryStatus.COMPLETED,
      message: 'Query completed successfully',
      progress: 100,
      results,
    });

    return { success: true, queryId, results };
  } catch (error) {
    // Broadcast error
    QueryStatusBroadcaster.getInstance().broadcast(queryId, {
      queryId,
      status: QueryStatus.FAILED,
      message: 'Query failed',
      error: error.message,
    });

    throw error;
  }
}
```

---

## Live Notifications

### Notification Types

```typescript
enum NotificationType {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
}

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  autoClose?: number; // milliseconds
  action?: {
    label: string;
    onClick: () => void;
  };
}
```

### Notification Component

```typescript
export function NotificationToast({ notification }: { notification: Notification }) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (notification.autoClose) {
      const timer = setTimeout(() => {
        setVisible(false);
      }, notification.autoClose);

      return () => clearTimeout(timer);
    }
  }, [notification.autoClose]);

  if (!visible) return null;

  return (
    <div className={`notification notification-${notification.type}`}>
      <h4>{notification.title}</h4>
      <p>{notification.message}</p>
      {notification.action && (
        <button onClick={notification.action.onClick}>
          {notification.action.label}
        </button>
      )}
    </div>
  );
}
```

---

## Features Enabled by Real-time

### Query Execution
- ✅ Live query status (queued, processing, completed)
- ✅ Real-time progress bars
- ✅ Provider-by-provider updates
- ✅ Instant completion notifications

### Batch Operations
- ✅ Overall batch progress
- ✅ Individual query progress
- ✅ Failed query alerts
- ✅ Completion summaries

### Budget Alerts
- ✅ Instant budget threshold alerts
- ✅ Real-time spending updates
- ✅ Budget exceeded notifications

### Citation Changes
- ✅ Live citation change alerts
- ✅ Instant volatility updates
- ✅ New competitor notifications

---

## Technical Considerations

### Performance
- **Polling interval**: 1 second (configurable)
- **Connection limit**: Browser max 6 concurrent SSE per domain
- **Memory**: Clean up completed query subscriptions
- **Reconnection**: Automatic browser reconnection on disconnect

### Error Handling
- Network errors: Auto-reconnect
- Server errors: Display error message
- Timeout: Close connection after 5 minutes of inactivity

### Browser Support
- ✅ Chrome/Edge (full support)
- ✅ Firefox (full support)
- ✅ Safari (full support)
- ⚠️ IE (not supported - fallback to polling)

---

## Success Metrics

- ✅ SSE endpoints working
- ✅ Real-time query updates
- ✅ Progress tracking functional
- ✅ Notifications displaying
- ✅ Auto-reconnection working
- ✅ Clean connection cleanup

---

## Optional Enhancements

### Future Additions
- Live dashboard metrics (queries/minute, cost/hour)
- Real-time collaborative query editing
- Multi-user presence indicators
- Live chat support
- Real-time analytics charts

---

**Phase 15 Duration:** 2 days
**Estimated LOC:** ~800 lines
**Complexity:** Medium
