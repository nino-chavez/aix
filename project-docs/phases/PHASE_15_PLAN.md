# Phase 15 Implementation Plan: Automation & Real-time Refactor

**Date:** 2025-10-09
**Status:** Ready for Implementation
**Priority:** 🔴 CRITICAL (Addresses ADR-001 + New Features)

## Executive Summary

Phase 15 combines critical architectural refactoring (ADR-001) with new automation features from the roadmap:

1. **Sprint 1**: Real-time Refactor - Migrate from polling to Supabase Realtime (CRITICAL - ADR-001)
2. **Sprint 2**: Scheduled Query Execution - Cron-like automation
3. **Sprint 3**: Alert System - Event-based notifications
4. **Sprint 4**: Auto-Optimization - Cost/performance optimization

**Total Effort:** 12-15 days
**Impact:** High - 10x performance improvement + major automation features

---

## Sprint 1: Real-time Refactor (CRITICAL)

### Overview

**Problem:** Current SSE implementation polls database every 1 second (60 queries/min per connection)
**Solution:** Migrate to Supabase Realtime subscriptions (<100ms latency, 0 polling)
**Reference:** ADR-001 (docs/decisions/ADR-001-realtime-query-status-updates.md)

### Performance Impact

**Current (BAD)**:
- Latency: ~1000ms (p95)
- Database load: 60 queries/min per connection
- 100 users = 6,000 queries/min
- Constant CPU/battery drain

**After Refactor (GOOD)**:
- Latency: <100ms (p95) - **10x improvement**
- Database load: 0 polling queries - **100% reduction**
- 100 users = 0 polling overhead
- Push-based = idle until updates

### Files to Modify

#### 1. Query Status Stream
**File:** `app/api/stream/query-status/[queryId]/route.ts`

**Current Implementation (REMOVE):**
```typescript
// REMOVE: Database polling
const intervalId = setInterval(async () => {
  const { data } = await supabase
    .from('llm_queries')
    .select('*')
    .eq('id', queryId)
    .single();

  controller.enqueue(encoder.encode(`data: ${JSON.stringify(buildStatusEvent(data))}\n\n`));

  if (isTerminalState(data.status)) {
    clearInterval(intervalId);
    controller.close();
  }
}, 1000);
```

**New Implementation (ADD):**
```typescript
// ADD: Supabase Realtime subscription
const channel = supabase
  .channel(`query-status-${queryId}`)
  .on('postgres_changes', {
    event: '*', // UPDATE, INSERT
    schema: 'public',
    table: 'llm_queries',
    filter: `id=eq.${queryId}`
  }, (payload) => {
    const statusEvent = buildStatusEvent(payload.new);
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(statusEvent)}\n\n`));

    if (isTerminalState(statusEvent.status)) {
      channel.unsubscribe();
      controller.close();
    }
  })
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'llm_responses',
    filter: `query_id=eq.${queryId}`
  }, (payload) => {
    // Include response updates in status stream
    const statusEvent = buildResponseEvent(payload.new);
    controller.enqueue(encoder.encode(`data: ${JSON.stringify(statusEvent)}\n\n`));
  })
  .subscribe();

// Cleanup on disconnect
request.signal.addEventListener('abort', () => {
  channel.unsubscribe();
});
```

#### 2. Batch Status Stream
**File:** `app/api/stream/batch-status/[batchId]/route.ts`

**Current Implementation (REMOVE):**
```typescript
// REMOVE: Polling multiple queries
const intervalId = setInterval(async () => {
  const { data } = await supabase
    .from('llm_queries')
    .select('*')
    .in('id', queryIds);

  const batchEvent = buildBatchStatusEvent(data);
  controller.enqueue(encoder.encode(`data: ${JSON.stringify(batchEvent)}\n\n`));

  if (allComplete(data)) {
    clearInterval(intervalId);
    controller.close();
  }
}, 1000);
```

**New Implementation (ADD):**
```typescript
// ADD: Subscribe to all queries in batch
const channels: RealtimeChannel[] = [];

queryIds.forEach(id => {
  const channel = supabase
    .channel(`batch-${batchId}-query-${id}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'llm_queries',
      filter: `id=eq.${id}`
    }, (payload) => {
      // Aggregate status from all queries
      const batchEvent = buildBatchStatusEvent(payload.new);
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(batchEvent)}\n\n`));

      // Check if all queries complete
      if (isQueryComplete(payload.new)) {
        checkBatchComplete(queryIds, controller, channels);
      }
    })
    .subscribe();

  channels.push(channel);
});

// Cleanup
request.signal.addEventListener('abort', () => {
  channels.forEach(ch => ch.unsubscribe());
});
```

### Testing Checklist

- [ ] Single query status updates in <100ms
- [ ] Batch status updates work correctly
- [ ] Network disconnection/reconnection handling
- [ ] RLS policies still enforced
- [ ] No polling queries in database logs
- [ ] Performance test with 10+ concurrent connections
- [ ] Measure actual p95 latency (<100ms target)

### Validation Metrics

**Success Criteria:**
- ✅ p95 latency < 100ms (currently ~1000ms)
- ✅ Database polling queries = 0 (currently 60/min per connection)
- ✅ API route CPU < 10%
- ✅ 99.9% uptime (same or better than polling)

**Effort:** 4-5 hours
**Risk:** Low (backward compatible at client level)

---

## Sprint 2: Scheduled Query Execution

### Overview

Enable cron-like scheduling for automated query execution.

**User Story:** "As a content strategist, I want to run my top 50 queries every Monday morning automatically."

### Database Schema

```sql
-- Query execution schedules
CREATE TABLE query_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,

  -- What to execute
  query_set_id uuid REFERENCES query_sets(id) ON DELETE SET NULL,
  query_ids uuid[] DEFAULT '{}', -- Alternative: specific query IDs
  providers text[] NOT NULL, -- ['claude', 'gpt4', 'perplexity']

  -- Scheduling
  frequency text NOT NULL CHECK (frequency IN ('daily', 'weekly', 'monthly', 'custom')),
  cron_expression text, -- For custom schedules, e.g., "0 9 * * 1" (9am Mondays)
  timezone text DEFAULT 'UTC',

  -- State
  is_active boolean DEFAULT true,
  next_run timestamptz,
  last_run timestamptz,

  -- Notifications
  notify_on_complete boolean DEFAULT false,
  notify_recipients text[] DEFAULT '{}',

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

CREATE INDEX idx_query_schedules_org ON query_schedules(org_id);
CREATE INDEX idx_query_schedules_next_run ON query_schedules(next_run) WHERE is_active = true;

-- Execution history
CREATE TABLE schedule_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL REFERENCES query_schedules(id) ON DELETE CASCADE,

  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  status text NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'cancelled')),

  queries_executed integer DEFAULT 0,
  queries_succeeded integer DEFAULT 0,
  queries_failed integer DEFAULT 0,

  total_cost numeric(10, 4) DEFAULT 0,
  total_citations integer DEFAULT 0,

  error text,
  metadata jsonb DEFAULT '{}'::jsonb,

  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_schedule_executions_schedule ON schedule_executions(schedule_id);
CREATE INDEX idx_schedule_executions_status ON schedule_executions(status);

-- RLS Policies
ALTER TABLE query_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE schedule_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view org schedules" ON query_schedules
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins can manage schedules" ON query_schedules
  FOR ALL USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can view schedule executions" ON schedule_executions
  FOR SELECT USING (
    schedule_id IN (
      SELECT id FROM query_schedules WHERE org_id IN (
        SELECT org_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );
```

### Implementation Files

**Files to Create:**
- `lib/services/schedule-execution-service.ts` (~400 lines)
- `app/api/cron/execute-schedules/route.ts` (~100 lines)
- `app/actions/schedules.ts` (~150 lines)
- `components/schedules/ScheduleManager.tsx` (~200 lines)

**Key Features:**
- Daily/weekly/monthly scheduling
- Cron expression support
- Email notifications on completion
- Execution history tracking
- Pause/resume schedules

### vercel.json Configuration

```json
{
  "crons": [
    {
      "path": "/api/cron/execute-schedules",
      "schedule": "* * * * *"
    }
  ]
}
```

### Testing Checklist

- [ ] Create daily schedule
- [ ] Create weekly schedule
- [ ] Create monthly schedule
- [ ] Execute schedule manually
- [ ] Verify cron endpoint triggers execution
- [ ] Test notification delivery
- [ ] Validate execution history tracking

**Effort:** 3-4 days

---

## Sprint 3: Alert System

### Overview

Event-based notification system for proactive monitoring.

**User Story:** "As an SEO specialist, I want to be notified immediately when our top query loses citations."

### Database Schema

```sql
-- Alert definitions
CREATE TABLE alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,

  -- Alert type and conditions
  alert_type text NOT NULL CHECK (alert_type IN (
    'citation_change',
    'budget_threshold',
    'competitor_activity',
    'performance_anomaly'
  )),
  conditions jsonb NOT NULL, -- Flexible condition structure

  -- Delivery channels
  channels text[] NOT NULL, -- ['email', 'slack', 'webhook']
  email_recipients text[] DEFAULT '{}',
  slack_webhook_url text,
  webhook_url text,

  -- State
  is_active boolean DEFAULT true,
  last_triggered_at timestamptz,

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

CREATE INDEX idx_alerts_org ON alerts(org_id);
CREATE INDEX idx_alerts_type ON alerts(alert_type) WHERE is_active = true;

-- Alert events (history)
CREATE TABLE alert_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id uuid NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,

  triggered_at timestamptz DEFAULT now(),
  event_data jsonb NOT NULL,

  -- Delivery status
  channels_attempted text[] DEFAULT '{}',
  channels_succeeded text[] DEFAULT '{}',
  channels_failed text[] DEFAULT '{}',
  error text,

  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_alert_events_alert ON alert_events(alert_id);
CREATE INDEX idx_alert_events_triggered ON alert_events(triggered_at DESC);

-- RLS Policies
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view org alerts" ON alerts
  FOR SELECT USING (
    org_id IN (SELECT org_id FROM organization_members WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins can manage alerts" ON alerts
  FOR ALL USING (
    org_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin')
    )
  );

CREATE POLICY "Users can view alert events" ON alert_events
  FOR SELECT USING (
    alert_id IN (
      SELECT id FROM alerts WHERE org_id IN (
        SELECT org_id FROM organization_members WHERE user_id = auth.uid()
      )
    )
  );
```

### Condition Schema Examples

```typescript
// Citation Change Alert
{
  metric: 'citation_count',
  operator: 'decreases',
  threshold: 2, // Lost 2+ citations
  lookback_period: '24h',
  query_filter: {
    query_ids: ['uuid-1', 'uuid-2'], // Specific queries
    // OR
    tags: ['high-priority']
  }
}

// Budget Threshold Alert
{
  metric: 'total_cost',
  operator: 'exceeds',
  threshold: 100, // $100
  period: 'monthly'
}

// Competitor Activity Alert
{
  metric: 'competitor_citations',
  operator: 'increases',
  threshold: 5,
  competitors: ['competitor.com'],
  lookback_period: '7d'
}
```

### Implementation Files

**Files to Create:**
- `lib/services/alert-service.ts` (~500 lines)
- `app/actions/alerts.ts` (~150 lines)
- `components/alerts/AlertManager.tsx` (~250 lines)

**Key Features:**
- 4 alert types (citation, budget, competitor, anomaly)
- Multiple delivery channels (email, Slack, webhook)
- Flexible condition expressions
- Alert history tracking
- Enable/disable alerts

### Testing Checklist

- [ ] Create citation change alert
- [ ] Create budget threshold alert
- [ ] Trigger alert manually
- [ ] Verify email delivery
- [ ] Verify Slack webhook
- [ ] Verify custom webhook
- [ ] Test alert event history

**Effort:** 4-5 days

---

## Sprint 4: Auto-Optimization

### Overview

Automatically optimize query execution for cost and performance.

**User Story:** "As an admin, I want the system to automatically choose the cheapest provider for each query."

### Database Schema

```sql
-- Optimization rules
CREATE TABLE optimization_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,

  rule_type text NOT NULL CHECK (rule_type IN (
    'provider_selection',
    'query_caching',
    'batch_processing',
    'auto_pause'
  )),

  config jsonb NOT NULL,
  is_active boolean DEFAULT true,

  -- Metrics
  queries_optimized integer DEFAULT 0,
  estimated_savings numeric(10, 4) DEFAULT 0,

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);

CREATE INDEX idx_optimization_rules_org ON optimization_rules(org_id);
CREATE INDEX idx_optimization_rules_type ON optimization_rules(rule_type) WHERE is_active = true;

-- Query cache
CREATE TABLE query_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,

  query_hash text NOT NULL, -- Hash of query_text + providers
  query_text text NOT NULL,
  providers text[] NOT NULL,

  cached_result jsonb NOT NULL,

  created_at timestamptz DEFAULT now(),
  expires_at timestamptz NOT NULL,
  hits integer DEFAULT 0
);

CREATE INDEX idx_query_cache_hash ON query_cache(query_hash, org_id) WHERE expires_at > now();
CREATE INDEX idx_query_cache_expires ON query_cache(expires_at);

-- RLS Policies
ALTER TABLE optimization_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE query_cache ENABLE ROW LEVEL SECURITY;
```

### Implementation Files

**Files to Create:**
- `lib/services/optimization-service.ts` (~400 lines)
- `app/actions/optimization.ts` (~100 lines)
- `components/optimization/OptimizationSettings.tsx` (~200 lines)

**Key Features:**
- Provider selection (optimize for cost/speed/quality)
- Query caching with configurable TTL
- Cache hit tracking
- Savings estimation
- Enable/disable rules

### Testing Checklist

- [ ] Create provider selection rule (cost optimization)
- [ ] Create caching rule (1 hour TTL)
- [ ] Execute identical query twice (verify cache hit)
- [ ] Verify cheapest provider selected
- [ ] Test cache expiration
- [ ] Measure cost savings

**Effort:** 5-6 days

---

## Implementation Checklist

### Sprint 1: Real-time Refactor (CRITICAL) ✅ COMPLETE
- [x] Read current SSE route implementations
- [x] Update `app/api/stream/query-status/[queryId]/route.ts`
- [x] Update `app/api/stream/batch-status/[batchId]/route.ts`
- [x] Test build compiles successfully
- [ ] Test latency <100ms (requires runtime testing)
- [ ] Verify 0 polling queries (requires runtime testing)
- [ ] Deploy and monitor

**Completion Date**: 2025-10-09
**Status**: Refactored both SSE routes to use Supabase Realtime subscriptions
**Key Changes**:
- Removed `setInterval` polling (1000ms/2000ms)
- Added Supabase Realtime `postgres_changes` subscriptions
- Subscribe to both `llm_queries` and `llm_responses` table changes
- Fetch-on-change pattern replaces polling
- Proper channel cleanup on disconnect
- Build validates successfully

**Next**: Runtime validation to confirm <100ms latency and 0 polling queries

### Sprint 2: Scheduled Query Execution
- [ ] Create database migration for schedules
- [ ] Implement `schedule-execution-service.ts`
- [ ] Create Vercel cron endpoint
- [ ] Create server actions
- [ ] Build schedule manager UI
- [ ] Add to `vercel.json`
- [ ] Test cron execution

### Sprint 3: Alert System
- [ ] Create database migration for alerts
- [ ] Implement `alert-service.ts`
- [ ] Implement email delivery
- [ ] Implement Slack webhook
- [ ] Implement custom webhook
- [ ] Create server actions
- [ ] Build alert configuration UI
- [ ] Test alert triggers

### Sprint 4: Auto-Optimization
- [ ] Create database migration for optimization
- [ ] Implement `optimization-service.ts`
- [ ] Integrate with query execution
- [ ] Create provider selection logic
- [ ] Create caching logic
- [ ] Create server actions
- [ ] Build optimization settings UI
- [ ] Test optimizations

### Documentation
- [ ] Update Phase 15 docs with real-time approach
- [ ] Create scheduling user guide
- [ ] Create alerts user guide
- [ ] Create optimization user guide
- [ ] Update Docusaurus docs

### Testing & Deployment
- [ ] Run full test suite
- [ ] Performance testing
- [ ] Build validation
- [ ] Commit all changes
- [ ] Deploy to staging
- [ ] Production deployment

---

## Success Metrics

**Sprint 1 (Real-time)**:
- ✅ Latency p95 < 100ms (currently ~1000ms)
- ✅ Database polling queries = 0
- ✅ 10x performance improvement

**Sprint 2 (Schedules)**:
- ✅ Cron runs every minute
- ✅ Schedules execute on time
- ✅ Execution history tracked

**Sprint 3 (Alerts)**:
- ✅ Alert triggers within 1 minute
- ✅ 99% delivery success rate
- ✅ All channels working (email, Slack, webhook)

**Sprint 4 (Optimization)**:
- ✅ Cache hit rate >30%
- ✅ Cost savings >20%
- ✅ Provider selection working

---

## Timeline

- **Week 1**: Sprint 1 (Real-time Refactor) - CRITICAL
- **Week 2**: Sprint 2 (Scheduled Execution)
- **Week 3**: Sprint 3 (Alert System) + Sprint 4 (Optimization)
- **Week 4**: Testing, Documentation, Deployment

**Total:** 3-4 weeks

---

## Risk Mitigation

**Realtime Refactor Risks**:
- Risk: Breaking existing SSE clients
- Mitigation: Keep client interface unchanged

**Scheduling Risks**:
- Risk: Cron not triggering
- Mitigation: Add health check endpoint + monitoring

**Alert Risks**:
- Risk: Email delivery failures
- Mitigation: Retry logic + fallback channels

**Optimization Risks**:
- Risk: Cache serving stale data
- Mitigation: Configurable TTL + manual cache clear

---

**Next Step:** Begin Sprint 1 (Real-time Refactor)
