# ADR-001: Real-time Query Status Updates

**Date:** 2025-10-09
**Status:** Accepted - Requires Refactoring
**Deciders:** Development Team

## Context

The AEO GEO application needs to provide real-time updates to users during query execution, showing:
- Current execution status (queued, processing, completed, failed)
- Progress percentage (0-100%)
- Provider-by-provider completion
- Token usage and results

Users should see these updates with minimal latency (<1 second) without refreshing the page.

### Current Architecture
- **Database:** Supabase PostgreSQL
- **Backend:** Next.js 15 App Router
- **Frontend:** React 19 with TypeScript
- **Deployment:** Supabase + Vercel

## Decision Drivers

- Need sub-second latency for status updates
- Must scale to hundreds of concurrent queries
- Should minimize database load
- Must work in all modern browsers
- Should be maintainable and simple
- Should leverage existing infrastructure
- Battery efficiency on mobile devices

## Options Considered

### Option 1: SSE with Database Polling (CURRENT - Implemented)

**Description:** Server-Sent Events endpoint that polls Supabase database every 1 second.

**Implementation:**
```typescript
// API Route: Poll database every second
export async function GET(request: NextRequest) {
  const stream = new ReadableStream({
    start(controller) {
      const intervalId = setInterval(async () => {
        const { data } = await supabase
          .from('llm_queries')
          .select('*')
          .eq('id', queryId)
          .single();

        const statusEvent = buildStatusEvent(data);
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(statusEvent)}\n\n`));

        if (isTerminalState(statusEvent.status)) {
          clearInterval(intervalId);
          controller.close();
        }
      }, 1000);
    }
  });
}
```

**Pros:**
- ✅ Simple HTTP-based protocol
- ✅ Works in all modern browsers
- ✅ Easy to understand and debug
- ✅ No special server infrastructure
- ✅ Straightforward implementation

**Cons:**
- ❌ 1-second minimum latency (average 500ms delay)
- ❌ Constant database SELECT queries (60/min per connection)
- ❌ High database load: N connections = N×60 queries/min
- ❌ Doesn't scale well (100 users = 6,000 queries/min)
- ❌ Battery drain on mobile (constant polling)
- ❌ Wastes resources when nothing changes
- ❌ Ignores Supabase Realtime capabilities we're already paying for

**Complexity:** Low
**Stack Fit:** ⭐⭐ - Uses Supabase but ignores Realtime features

**Performance at scale:**
| Concurrent Users | DB Queries/min | Latency |
|-----------------|----------------|---------|
| 10 | 600 | 500ms avg |
| 100 | 6,000 | 500ms avg |
| 1,000 | 60,000 | 500ms avg + DB contention |

---

### Option 2: SSE + Supabase Realtime (BETTER - Recommended)

**Description:** SSE client endpoint with Supabase Realtime subscriptions on server side.

**Implementation:**
```typescript
// API Route: Subscribe to Realtime, forward via SSE
export async function GET(request: NextRequest) {
  const stream = new ReadableStream({
    start(controller) {
      // Subscribe to database changes
      const channel = supabase
        .channel(`query-${queryId}`)
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'llm_queries',
          filter: `id=eq.${queryId}`
        }, (payload) => {
          // Instant notification when row changes
          const statusEvent = buildStatusEvent(payload.new);
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(statusEvent)}\n\n`));

          if (isTerminalState(statusEvent.status)) {
            channel.unsubscribe();
            controller.close();
          }
        })
        .subscribe();

      // Cleanup on disconnect
      request.signal.addEventListener('abort', () => {
        channel.unsubscribe();
      });
    }
  });
}
```

**Pros:**
- ✅ <100ms latency (vs 1000ms) - **10x improvement**
- ✅ Zero polling overhead - only notified on actual changes
- ✅ Keeps SSE client interface (no frontend changes required)
- ✅ Leverages Supabase Realtime infrastructure we're already paying for
- ✅ Scales to thousands of connections efficiently
- ✅ Battery efficient - true push model, idle until update
- ✅ PostgreSQL WAL-based (reliable, ordered, ACID guarantees)
- ✅ Supabase handles connection pooling and scaling
- ✅ Works with existing RLS policies

**Cons:**
- ⚠️ Slightly more complex setup (Realtime subscription + SSE forwarding)
- ⚠️ Requires understanding of Supabase Realtime API
- ⚠️ One more layer (API route acts as proxy)

**Complexity:** Medium
**Stack Fit:** ⭐⭐⭐⭐⭐ - Perfectly leverages Supabase infrastructure

**Performance at scale:**
| Concurrent Users | DB Queries/min | Latency |
|-----------------|----------------|---------|
| 10 | 0 (push-based) | <100ms |
| 100 | 0 (push-based) | <100ms |
| 1,000 | 0 (push-based) | <100ms |

**Resource comparison:**
```
CURRENT (100 users):
- 6,000 DB queries/min
- ~100 req/sec to database
- Constant CPU load

BETTER (100 users):
- 0 DB queries (push-based)
- ~0 req/sec to database
- CPU idle until actual updates
```

---

### Option 3: Supabase Client Direct (BEST - Future)

**Description:** Frontend directly subscribes to Supabase Realtime via WebSocket.

**Implementation:**
```typescript
// Client Component: Direct subscription
'use client';

export function QueryStatusLive({ queryId }: { queryId: string }) {
  const [status, setStatus] = useState(null);

  useEffect(() => {
    const channel = supabase
      .channel(`query-${queryId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'llm_queries',
        filter: `id=eq.${queryId}`
      }, (payload) => {
        setStatus(payload.new); // Instant update
      })
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [queryId]);

  return <div>{/* Render status */}</div>;
}
```

**Pros:**
- ✅ Absolute minimum latency (<50ms)
- ✅ No middleware layer (Next.js API route removed)
- ✅ Simpler architecture (fewer moving parts)
- ✅ Supabase RLS policies enforced automatically
- ✅ Most efficient resource usage
- ✅ Standard Supabase pattern (well-documented)
- ✅ Direct WebSocket connection to database

**Cons:**
- ⚠️ Exposes database structure to client (mitigated by RLS)
- ⚠️ Requires client-side Supabase client configuration
- ⚠️ Less control over data transformation before client
- ⚠️ Slightly more client-side complexity

**Complexity:** Low (once Supabase client is configured)
**Stack Fit:** ⭐⭐⭐⭐⭐ - Canonical Supabase pattern

**Migration from Option 2:** Easy
- Remove API route
- Update client to subscribe directly
- ~30 minutes of work

---

## Decision

**Chosen:** Option 2 (SSE + Supabase Realtime) - **BETTER**

**Status:** Option 1 (CURRENT) was implemented in Phase 15. Refactoring to Option 2 is **REQUIRED**.

## Rationale

### Why Not Option 1 (CURRENT)?
The implemented approach was based on a plan written before full Supabase integration. It has critical flaws:

1. **Performance:** 10x worse latency (1000ms vs <100ms)
2. **Scalability:** 100 users = 6,000 DB queries/min (unsustainable)
3. **Resource waste:** Polling when we have push notifications
4. **Stack mismatch:** Ignores Supabase Realtime we're already paying for
5. **Battery impact:** Constant polling drains mobile batteries

### Why Option 2 Over Option 3?
While Option 3 (BEST) is simpler and more efficient, Option 2 provides a better migration path:

1. **No client changes:** Keep existing SSE client code
2. **Server-side transformation:** API route can massage data before sending
3. **Future flexibility:** Easy to add server-side logic if needed
4. **Gradual migration:** Can migrate to Option 3 later if needed

### Migration Strategy

**Phase 1: Refactor to Option 2 (Immediate)**
- Replace polling with Supabase Realtime subscriptions
- Keep SSE client interface unchanged
- Deploy and validate performance

**Phase 2: Evaluate Option 3 (Future)**
- Monitor API route resource usage
- If API route becomes bottleneck → migrate to Option 3
- If transformation logic is needed → stay with Option 2

**Estimated effort:** 2-4 hours
**Risk:** Low (backward compatible at client level)

## Consequences

### Positive Consequences

1. **Performance:** 10x latency improvement (1000ms → <100ms)
2. **Scalability:** Zero polling overhead, handles 1000s of users
3. **Cost:** Reduced database load = lower costs
4. **UX:** Near-instant status updates = better user experience
5. **Battery:** Push-based = mobile-friendly
6. **Architecture:** Aligns with Supabase best practices

### Negative Consequences

1. **Refactoring required:** Must update Phase 15 implementation
2. **Learning curve:** Team must understand Supabase Realtime
3. **Debugging:** Realtime subscriptions slightly harder to debug than polling

### Neutral Consequences

1. **Client code:** No changes to React components
2. **Testing:** Same test coverage, different implementation
3. **Deployment:** No infrastructure changes (Supabase already handles Realtime)

## Implementation Plan

### 1. Update API Route (2 hours)

**File:** `app/api/stream/query-status/[queryId]/route.ts`

**Changes:**
```typescript
// Remove: setInterval + database polling
// Add: Supabase Realtime subscription

const channel = supabase
  .channel(`query-status-${queryId}`)
  .on('postgres_changes', {
    event: '*', // UPDATE, INSERT
    schema: 'public',
    table: 'llm_queries',
    filter: `id=eq.${queryId}`
  }, handleDatabaseChange)
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'llm_responses',
    filter: `query_id=eq.${queryId}`
  }, handleResponseChange)
  .subscribe();
```

### 2. Update Batch Route (1 hour)

**File:** `app/api/stream/batch-status/[batchId]/route.ts`

**Changes:**
```typescript
// Subscribe to multiple queries
queryIds.forEach(id => {
  supabase.channel(`batch-${batchId}-${id}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'llm_queries',
      filter: `id=eq.${id}`
    }, handleQueryUpdate)
    .subscribe();
});
```

### 3. Testing (1 hour)

- [ ] Verify real-time updates work
- [ ] Test reconnection on network loss
- [ ] Validate RLS policies still apply
- [ ] Performance test with 10+ concurrent connections
- [ ] Measure actual latency (<100ms target)

### 4. Documentation (30 mins)

- [ ] Update Phase 15 docs with Realtime approach
- [ ] Add Supabase Realtime examples
- [ ] Document debugging techniques
- [ ] Update architecture diagrams

**Total effort:** 4-5 hours

## Validation Metrics

**Success criteria:**
- ✅ Latency: p95 < 100ms (currently ~1000ms)
- ✅ Database load: 0 polling queries (currently 60/min per connection)
- ✅ Resource usage: <10% CPU on API route (measure after)
- ✅ Reliability: Same or better than polling (99.9% uptime)

**Monitoring:**
- Track: SSE connection count
- Track: Realtime subscription count
- Track: Database query count (should drop to near-zero)
- Track: Latency distribution (p50, p95, p99)
- Alert: If latency > 200ms

## Future Review

**Review date:** After migration complete + 1 week
**Metrics to watch:**
- API route CPU/memory usage
- Realtime connection count vs limits
- Client-reported latency
- Database connection pool usage

**Triggers to consider Option 3:**
- API route CPU consistently >50%
- Need for <50ms latency
- >1,000 concurrent SSE connections
- Complex server-side transformation removed

**Upgrade path to Option 3:**
1. Add Supabase client to frontend
2. Replace SSE hook with Realtime subscription
3. Remove API routes
4. Validate RLS policies in browser
5. Deploy gradually (feature flag)

---

## Lessons Learned

### What Went Wrong

1. **Plan followed blindly:** Implemented SSE + polling without questioning whether it fit our stack
2. **Stack capabilities ignored:** Didn't check if Supabase provided real-time features
3. **No alternatives evaluated:** Jumped to implementation without considering options
4. **Architecture review skipped:** Didn't validate against our actual infrastructure

### How to Prevent

1. **Apply Current → Better → Best framework** (see `.claude/decision-framework.md`)
2. **Always check stack capabilities** before implementing custom solutions
3. **Document decision rationale** using ADR template
4. **Present options** to team before implementing

### New Process

For every technical decision:
1. ✅ Evaluate Current (what's proposed)
2. ✅ Research Better (stack-optimized approach)
3. ✅ Consider Best (ideal solution)
4. ✅ Present options with rationale
5. ✅ Document decision in ADR
6. ✅ Implement chosen approach

---

## References

- [Supabase Realtime Documentation](https://supabase.com/docs/guides/realtime)
- [PostgreSQL LISTEN/NOTIFY](https://www.postgresql.org/docs/current/sql-notify.html)
- [Server-Sent Events Spec](https://html.spec.whatwg.org/multipage/server-sent-events.html)
- [Next.js Streaming and Suspense](https://nextjs.org/docs/app/building-your-application/routing/loading-ui-and-streaming)
- `.claude/decision-framework.md` - Architectural decision framework

---

**Next steps:**
1. Review this ADR with team
2. Schedule refactoring session (4-5 hours)
3. Implement Option 2 (SSE + Supabase Realtime)
4. Validate performance improvements
5. Update Phase 15 documentation
6. Consider Option 3 after monitoring data
