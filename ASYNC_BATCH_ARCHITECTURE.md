# Enterprise-Grade Async Batch Processing Architecture

## Executive Summary

This document outlines a production-ready, scalable architecture for asynchronous LLM batch query processing that addresses:
- **Performance**: Sub-second API response times, parallel execution
- **Scalability**: Horizontal scaling, cost-efficient resource utilization
- **Reliability**: Fault tolerance, automatic retries, graceful degradation
- **Security**: Isolated execution, budget controls, audit trails
- **Observability**: Real-time monitoring, structured logging, alerting
- **Cost Control**: Budget enforcement, resource limits, kill switches

---

## Problem Statement

### Current State Issues
1. **Synchronous Execution**: Batch processing blocks server action (10-60s timeout)
2. **No Fault Tolerance**: Timeouts leave database in inconsistent state
3. **Poor UX**: Users must wait, can't navigate away, no progress visibility
4. **Scalability Limits**: Single-threaded execution, no concurrency control
5. **Cost Risks**: No runtime kill switch, potential runaway costs
6. **No Observability**: Limited visibility into execution state

### Requirements
- **Non-blocking**: API responds immediately, processing continues async
- **Resumable**: Batch can survive process restarts
- **Killable**: Admins can terminate runaway batches
- **Observable**: Real-time progress, logs, metrics
- **Cost-bounded**: Hard limits, soft alerts, per-batch budgets
- **Multi-tenant**: Organization isolation, resource quotas

---

## Architecture Options Analysis

### Option 1: Vercel Serverless Functions + Queue ❌

**Pattern**: API routes + Vercel Queue (Redis)

```
User Request → API Route → Enqueue Job → Return
                              ↓
                         Edge Function Worker
                              ↓
                         Process Batch
```

**Pros**:
- Native Vercel integration
- Serverless scaling

**Cons**:
- ⚠️ **Max execution time**: 15min Pro, 5min Hobby
- ⚠️ **No streaming progress**: Can't update DB mid-execution reliably
- ⚠️ **Cold starts**: Worker initialization delays
- ⚠️ **Cost**: Vercel queue pricing + function invocations
- ⚠️ **Limited control**: Can't interrupt running functions

**Verdict**: ❌ Not suitable for long-running batch jobs

---

### Option 2: Supabase Edge Functions + pg_cron ⚠️

**Pattern**: Client triggers → Edge Function → pg_cron scheduler

```
User Request → Supabase Edge Function → Insert job record
                                             ↓
                                        pg_cron picks up
                                             ↓
                                    Supabase Edge Function
                                             ↓
                                       Process batch
```

**Pros**:
- Built into Supabase Pro tier
- PostgreSQL-native scheduling
- Low operational overhead

**Cons**:
- ⚠️ **Edge function limits**: 10min max, then hard timeout
- ⚠️ **No horizontal scaling**: Single pg_cron instance
- ⚠️ **Resource contention**: Shares DB resources
- ⚠️ **Limited observability**: Basic logging only
- ⚠️ **Hard to interrupt**: pg_cron jobs not easily cancellable

**Verdict**: ⚠️ Viable for small batches (<50 queries), not enterprise-grade

---

### Option 3: Supabase Edge Functions + Database Triggers ⚠️

**Pattern**: DB trigger → Edge Function invocation

```
User Request → Insert batch_execution record (status=pending)
                              ↓ (DB trigger)
                      Supabase Edge Function
                              ↓
                       Process queries
```

**Pros**:
- Event-driven, decoupled
- No additional infrastructure

**Cons**:
- ⚠️ **Still has 10min timeout**
- ⚠️ **Trigger reliability**: Failures hard to debug
- ⚠️ **No queue management**: No retries, no dead letter queue
- ⚠️ **Scaling issues**: One function per trigger event

**Verdict**: ⚠️ Not suitable for production workloads

---

### Option 4: Dedicated Worker Service (Recommended) ✅

**Pattern**: Microservice architecture with job queue

```
┌─────────────┐     ┌──────────────┐     ┌────────────────┐
│   Next.js   │────▶│  Supabase    │────▶│  Worker Pool   │
│   API       │     │  (Job Queue) │     │  (Cloud Run)   │
└─────────────┘     └──────────────┘     └────────────────┘
                            │                      │
                            └──────────────────────┘
                                   Updates
```

**Tech Stack**:
- **Job Queue**: PostgreSQL table (`batch_jobs`) with `status` field
- **Worker**: Containerized Node.js service (Google Cloud Run / AWS Fargate / Railway)
- **Polling**: Workers poll database every 5s for `pending` jobs
- **Execution**: Workers claim jobs, process batches, update progress
- **Monitoring**: Structured logs → Cloud Logging → Datadog/New Relic

**Pros**:
- ✅ **No timeouts**: Long-running batch processing
- ✅ **Horizontal scaling**: Add workers based on queue depth
- ✅ **Fault tolerance**: Workers can restart, jobs resume
- ✅ **Killable**: Update job status to `cancelled`, worker stops
- ✅ **Observable**: Full logging, metrics, tracing
- ✅ **Isolated**: Dedicated resources, no impact on API
- ✅ **Cost control**: Scale workers down when idle

**Cons**:
- Requires additional infrastructure (Cloud Run/Fargate)
- More operational complexity
- Need deployment pipelines for worker service

**Verdict**: ✅ **RECOMMENDED** - Production-grade solution

---

## Recommended Architecture: Dedicated Worker Service

### High-Level Design

```
┌──────────────────────────────────────────────────────────────┐
│                        Next.js API                           │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  POST /api/batch/execute                               │  │
│  │    1. Validate auth, budget                            │  │
│  │    2. INSERT batch_jobs (status=pending, queries)      │  │
│  │    3. Return job_id immediately (< 500ms)              │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                            │
                            │ (job_id)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                  Supabase PostgreSQL                         │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  Table: batch_jobs                                     │  │
│  │    - id (uuid)                                         │  │
│  │    - org_id (uuid)                                     │  │
│  │    - status (pending|claimed|processing|completed|     │  │
│  │              failed|cancelled)                         │  │
│  │    - queries (jsonb[])                                 │  │
│  │    - providers (text[])                                │  │
│  │    - progress (jsonb) {completed, failed, cost}        │  │
│  │    - claimed_by (worker_id, null if unclaimed)         │  │
│  │    - claimed_at (timestamp)                            │  │
│  │    - heartbeat_at (timestamp, worker updates every 30s)│  │
│  │    - budget_limit (numeric, enforced cost limit)       │  │
│  │    - created_at, updated_at                            │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                            ▲ │
                 Poll every 5s│ │Update progress
                            │ │
┌──────────────────────────────────────────────────────────────┐
│               Worker Pool (Cloud Run / Fargate)              │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  Worker 1   │  │  Worker 2   │  │  Worker N   │          │
│  │             │  │             │  │             │          │
│  │  1. Poll DB │  │  1. Poll DB │  │  1. Poll DB │          │
│  │  2. Claim   │  │  2. Claim   │  │  2. Claim   │          │
│  │     job     │  │     job     │  │     job     │          │
│  │  3. Process │  │  3. Process │  │  3. Process │          │
│  │  4. Update  │  │  4. Update  │  │  4. Update  │          │
│  │     status  │  │     status  │  │     status  │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
│                                                              │
│  Autoscaling: 1-10 instances based on pending job count     │
└──────────────────────────────────────────────────────────────┘
```

### Database Schema

```sql
-- Job queue table
CREATE TABLE batch_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id),

  -- Job specification
  queries JSONB NOT NULL, -- Array of query strings
  providers TEXT[] NOT NULL, -- ['claude', 'gpt4', 'gemini']
  batch_name TEXT,
  batch_description TEXT,

  -- Execution state
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'claimed', 'processing', 'completed', 'failed', 'cancelled')),
  claimed_by TEXT, -- Worker ID (hostname/container ID)
  claimed_at TIMESTAMP WITH TIME ZONE,
  heartbeat_at TIMESTAMP WITH TIME ZONE, -- Worker sends heartbeat every 30s

  -- Progress tracking
  progress JSONB DEFAULT '{
    "total_queries": 0,
    "completed_queries": 0,
    "failed_queries": 0,
    "total_cost": 0,
    "current_query_index": 0
  }'::jsonb,

  -- Cost control
  budget_limit NUMERIC(10, 4), -- Max spend allowed for this batch
  cost_alerts NUMERIC(10, 4)[], -- Alert thresholds [0.50, 1.00, 2.00]

  -- Retry configuration
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 3,
  retry_after TIMESTAMP WITH TIME ZONE,

  -- Results
  result_summary JSONB, -- Final stats after completion
  error_message TEXT,

  -- Audit
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Indexes for worker polling
CREATE INDEX idx_batch_jobs_pending ON batch_jobs(org_id, status, created_at)
  WHERE status = 'pending';

CREATE INDEX idx_batch_jobs_stale_heartbeat ON batch_jobs(heartbeat_at)
  WHERE status IN ('claimed', 'processing') AND heartbeat_at < NOW() - INTERVAL '2 minutes';

-- Index for monitoring dashboard
CREATE INDEX idx_batch_jobs_org_recent ON batch_jobs(org_id, created_at DESC);
```

### Worker Implementation

```typescript
// worker/src/BatchWorker.ts
import { createClient } from '@supabase/supabase-js';
import { LLMBatchProcessor } from '@/lib/services/llm-batch-processor';
import { hostname } from 'os';

export class BatchWorker {
  private workerId: string;
  private supabase: SupabaseClient;
  private isRunning: boolean = false;
  private currentJobId: string | null = null;

  constructor() {
    this.workerId = `worker-${hostname()}-${process.pid}`;
    this.supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }

  async start() {
    this.isRunning = true;
    console.log(`[${this.workerId}] Worker started`);

    while (this.isRunning) {
      try {
        const job = await this.claimNextJob();

        if (job) {
          await this.processJob(job);
        } else {
          // No jobs available, wait before polling again
          await this.sleep(5000);
        }
      } catch (error) {
        console.error(`[${this.workerId}] Error in main loop:`, error);
        await this.sleep(10000); // Back off on error
      }
    }
  }

  private async claimNextJob(): Promise<BatchJob | null> {
    // Use FOR UPDATE SKIP LOCKED for reliable job claiming
    const { data, error } = await this.supabase.rpc('claim_next_batch_job', {
      worker_id: this.workerId
    });

    if (error) {
      console.error(`[${this.workerId}] Failed to claim job:`, error);
      return null;
    }

    return data;
  }

  private async processJob(job: BatchJob): Promise<void> {
    this.currentJobId = job.id;
    const startTime = Date.now();

    try {
      console.log(`[${this.workerId}] Processing job ${job.id}`);

      // Update status to processing
      await this.updateJobStatus(job.id, 'processing', {
        started_at: new Date().toISOString()
      });

      // Start heartbeat
      const heartbeatInterval = setInterval(
        () => this.sendHeartbeat(job.id),
        30000 // Every 30 seconds
      );

      try {
        // Initialize LLM clients
        const clients = await this.initializeClients(job.providers, job.org_id);

        // Process batch with progress tracking
        await this.executeBatch(job, clients);

        // Mark as completed
        await this.updateJobStatus(job.id, 'completed', {
          completed_at: new Date().toISOString(),
          result_summary: {
            execution_time_ms: Date.now() - startTime
          }
        });

        console.log(`[${this.workerId}] Job ${job.id} completed successfully`);
      } finally {
        clearInterval(heartbeatInterval);
      }
    } catch (error) {
      console.error(`[${this.workerId}] Job ${job.id} failed:`, error);

      // Check if we should retry
      if (job.retry_count < job.max_retries) {
        await this.scheduleRetry(job);
      } else {
        await this.updateJobStatus(job.id, 'failed', {
          error_message: error instanceof Error ? error.message : 'Unknown error',
          completed_at: new Date().toISOString()
        });
      }
    } finally {
      this.currentJobId = null;
    }
  }

  private async executeBatch(job: BatchJob, clients: Map<string, LLMClient>): Promise<void> {
    const processor = new LLMBatchProcessor(clients, {
      providers: job.providers,
      extractCitations: true,
      onProgress: async (progress) => {
        // Check for cancellation
        const isCancelled = await this.checkCancellation(job.id);
        if (isCancelled) {
          throw new Error('Job cancelled by user');
        }

        // Check budget limit
        if (job.budget_limit && progress.totalCost >= job.budget_limit) {
          throw new Error(`Budget limit exceeded: $${progress.totalCost} >= $${job.budget_limit}`);
        }

        // Update progress in database
        await this.updateProgress(job.id, {
          completed_queries: progress.completedQueries,
          failed_queries: progress.failedQueries,
          total_cost: progress.totalCost
        });
      }
    });

    const queries = job.queries.map((text, index) => ({
      id: crypto.randomUUID(),
      text,
      metadata: { batch_job_id: job.id, query_index: index }
    }));

    const results = await processor.processBatch(queries);

    // Save results to database
    for (const result of results) {
      await this.saveResult(job.id, result);
    }
  }

  private async sendHeartbeat(jobId: string): Promise<void> {
    await this.supabase
      .from('batch_jobs')
      .update({ heartbeat_at: new Date().toISOString() })
      .eq('id', jobId);
  }

  private async checkCancellation(jobId: string): Promise<boolean> {
    const { data } = await this.supabase
      .from('batch_jobs')
      .select('status')
      .eq('id', jobId)
      .single();

    return data?.status === 'cancelled';
  }

  async stop() {
    console.log(`[${this.workerId}] Shutting down gracefully...`);
    this.isRunning = false;

    if (this.currentJobId) {
      // Release current job so another worker can pick it up
      await this.updateJobStatus(this.currentJobId, 'pending', {
        claimed_by: null,
        claimed_at: null
      });
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Start worker
const worker = new BatchWorker();

// Graceful shutdown
process.on('SIGTERM', () => worker.stop());
process.on('SIGINT', () => worker.stop());

worker.start().catch(console.error);
```

### Database Functions

```sql
-- Function to claim next available job (atomic operation)
CREATE OR REPLACE FUNCTION claim_next_batch_job(worker_id TEXT)
RETURNS TABLE (
  id UUID,
  org_id UUID,
  queries JSONB,
  providers TEXT[],
  budget_limit NUMERIC,
  retry_count INT,
  max_retries INT
) AS $$
BEGIN
  RETURN QUERY
  UPDATE batch_jobs
  SET
    status = 'claimed',
    claimed_by = worker_id,
    claimed_at = NOW(),
    heartbeat_at = NOW()
  WHERE batch_jobs.id = (
    SELECT batch_jobs.id
    FROM batch_jobs
    WHERE status = 'pending'
      AND (retry_after IS NULL OR retry_after <= NOW())
    ORDER BY created_at ASC
    FOR UPDATE SKIP LOCKED
    LIMIT 1
  )
  RETURNING
    batch_jobs.id,
    batch_jobs.org_id,
    batch_jobs.queries,
    batch_jobs.providers,
    batch_jobs.budget_limit,
    batch_jobs.retry_count,
    batch_jobs.max_retries;
END;
$$ LANGUAGE plpgsql;

-- Function to detect and recover stale jobs (heartbeat timeout)
CREATE OR REPLACE FUNCTION recover_stale_batch_jobs()
RETURNS TABLE (recovered_count INT) AS $$
BEGIN
  WITH recovered AS (
    UPDATE batch_jobs
    SET
      status = 'pending',
      claimed_by = NULL,
      claimed_at = NULL,
      retry_count = retry_count + 1,
      retry_after = NOW() + INTERVAL '5 minutes'
    WHERE status IN ('claimed', 'processing')
      AND heartbeat_at < NOW() - INTERVAL '2 minutes'
      AND retry_count < max_retries
    RETURNING id
  )
  SELECT COUNT(*)::INT INTO recovered_count FROM recovered;

  RETURN QUERY SELECT recovered_count;
END;
$$ LANGUAGE plpgsql;

-- Schedule recovery function via pg_cron (Supabase Pro)
SELECT cron.schedule(
  'recover-stale-batch-jobs',
  '*/5 * * * *', -- Every 5 minutes
  $$SELECT recover_stale_batch_jobs();$$
);
```

### Deployment Configuration

**Cloud Run (Google Cloud)**:
```yaml
# clouddeploy.yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: batch-worker
spec:
  template:
    metadata:
      annotations:
        autoscaling.knative.dev/minScale: "1"
        autoscaling.knative.dev/maxScale: "10"
        autoscaling.knative.dev/metric: "concurrency"
        autoscaling.knative.dev/target: "1"
    spec:
      containerConcurrency: 1 # One job per container
      containers:
      - image: gcr.io/project/batch-worker:latest
        resources:
          limits:
            cpu: "2"
            memory: "2Gi"
        env:
        - name: SUPABASE_URL
          valueFrom:
            secretKeyRef:
              name: supabase-credentials
              key: url
        - name: SUPABASE_SERVICE_ROLE_KEY
          valueFrom:
            secretKeyRef:
              name: supabase-credentials
              key: service_role_key
```

**AWS Fargate**:
```json
{
  "family": "batch-worker",
  "cpu": "2048",
  "memory": "4096",
  "networkMode": "awsvpc",
  "containerDefinitions": [{
    "name": "worker",
    "image": "account.dkr.ecr.region.amazonaws.com/batch-worker:latest",
    "essential": true,
    "environment": [
      {"name": "SUPABASE_URL", "value": "..."},
      {"name": "SUPABASE_SERVICE_ROLE_KEY", "value": "..."}
    ],
    "logConfiguration": {
      "logDriver": "awslogs",
      "options": {
        "awslogs-group": "/ecs/batch-worker",
        "awslogs-region": "us-east-1",
        "awslogs-stream-prefix": "worker"
      }
    }
  }]
}
```

---

## Observability & Monitoring

### Metrics to Track

1. **Queue Metrics**:
   - Pending jobs count
   - Average queue wait time
   - Jobs claimed per minute

2. **Worker Metrics**:
   - Active workers count
   - Jobs processed per worker
   - Average job duration
   - Worker CPU/memory usage

3. **Business Metrics**:
   - Queries executed per hour
   - Cost per query by provider
   - Success rate by provider
   - P50/P95/P99 latency

4. **Alert Conditions**:
   - Queue depth > 100 (scale up workers)
   - Worker heartbeat timeout (investigate crash)
   - Job duration > 30min (potential hang)
   - Cost anomaly (>3σ from mean)

### Logging Strategy

```typescript
// Structured logging with context
const logger = {
  info: (message: string, context: object) => {
    console.log(JSON.stringify({
      level: 'info',
      timestamp: new Date().toISOString(),
      worker_id: workerId,
      job_id: currentJobId,
      message,
      ...context
    }));
  },

  error: (message: string, error: Error, context: object) => {
    console.error(JSON.stringify({
      level: 'error',
      timestamp: new Date().toISOString(),
      worker_id: workerId,
      job_id: currentJobId,
      message,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack
      },
      ...context
    }));
  }
};

// Example usage
logger.info('Job processing started', {
  org_id: job.org_id,
  query_count: job.queries.length,
  providers: job.providers
});
```

### Monitoring Dashboard

```sql
-- Real-time queue status
SELECT
  status,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (NOW() - created_at))) as avg_age_seconds
FROM batch_jobs
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY status;

-- Worker health check
SELECT
  claimed_by as worker_id,
  COUNT(*) as active_jobs,
  MAX(heartbeat_at) as last_heartbeat,
  CASE
    WHEN MAX(heartbeat_at) > NOW() - INTERVAL '1 minute' THEN 'healthy'
    ELSE 'stale'
  END as status
FROM batch_jobs
WHERE status IN ('claimed', 'processing')
GROUP BY claimed_by;

-- Cost tracking
SELECT
  DATE_TRUNC('hour', created_at) as hour,
  SUM((progress->>'total_cost')::numeric) as total_cost,
  COUNT(*) as jobs_completed,
  AVG((progress->>'total_cost')::numeric) as avg_cost_per_job
FROM batch_jobs
WHERE status = 'completed'
  AND created_at > NOW() - INTERVAL '24 hours'
GROUP BY hour
ORDER BY hour DESC;
```

---

## Cost Control Mechanisms

### 1. Budget Enforcement

```typescript
// Before starting job
async function enforceJobBudget(job: BatchJob): Promise<void> {
  if (job.budget_limit) {
    const currentCost = await getCurrentBatchCost(job.id);

    if (currentCost >= job.budget_limit) {
      await cancelJob(job.id, `Budget limit exceeded: $${currentCost}`);
      throw new Error('Budget limit exceeded');
    }

    // Check if approaching limit (80%)
    if (currentCost >= job.budget_limit * 0.8) {
      await sendAlert(job.org_id, {
        type: 'budget_warning',
        message: `Batch job ${job.id} at 80% of budget limit`,
        current_cost: currentCost,
        budget_limit: job.budget_limit
      });
    }
  }
}
```

### 2. Rate Limiting

```typescript
// Per-organization rate limits
const rateLimits = {
  queries_per_hour: 1000,
  concurrent_batches: 5,
  max_batch_size: 100
};

async function checkRateLimit(orgId: string): Promise<boolean> {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

  const { count } = await supabase
    .from('batch_jobs')
    .select('id', { count: 'exact', head: true })
    .eq('org_id', orgId)
    .gte('created_at', hourAgo.toISOString());

  return count < rateLimits.queries_per_hour;
}
```

### 3. Kill Switch

```typescript
// Admin endpoint to emergency stop all org jobs
export async function emergencyStopOrganization(orgId: string, reason: string) {
  await requireAuth();
  await requireRole('admin');

  const { data } = await supabase
    .from('batch_jobs')
    .update({
      status: 'cancelled',
      error_message: `Emergency stop: ${reason}`
    })
    .eq('org_id', orgId)
    .in('status', ['pending', 'claimed', 'processing'])
    .select('id');

  return {
    success: true,
    cancelled_jobs: data?.length || 0
  };
}
```

---

## Migration Path

### Phase 1: Infrastructure Setup (Week 1)
1. Deploy worker service to Cloud Run/Fargate
2. Create `batch_jobs` table with indexes
3. Implement worker polling loop
4. Deploy with manual job creation (testing)

### Phase 2: API Integration (Week 2)
1. Update `executeBatch()` to create job record instead of processing
2. Add API endpoint for job status polling
3. Update UI to show async job status
4. Add cancel button functionality

### Phase 3: Monitoring & Observability (Week 3)
1. Set up structured logging pipeline
2. Create monitoring dashboard (Grafana/Datadog)
3. Configure alerts for queue depth, worker health
4. Add cost tracking and budget alerts

### Phase 4: Optimization & Scaling (Week 4)
1. Tune autoscaling parameters
2. Optimize query execution parallelism
3. Add retry logic for transient failures
4. Load testing and performance tuning

---

## Cost Estimate

### Infrastructure Costs

**Google Cloud Run**:
- Worker instances: 1-10 concurrent
- CPU: 2 vCPU per instance
- Memory: 2GB per instance
- Estimated: **$50-200/month** (based on utilization)

**AWS Fargate**:
- Task CPU: 2 vCPU
- Task Memory: 4GB
- Estimated: **$75-250/month** (based on utilization)

**Railway** (Alternative for startups):
- Worker service: $20-50/month
- Easier deployment, less control

### LLM API Costs
- Unchanged from current architecture
- Better cost tracking and budget controls

---

## Security Considerations

### 1. Worker Authentication
- Service uses Supabase service role key (stored in secrets)
- Workers authenticate via JWT with limited permissions
- Audit log all worker actions

### 2. Data Isolation
- Workers only process jobs for authorized orgs
- RLS policies on batch_jobs table
- Encrypted secrets for API keys

### 3. DDoS Protection
- Rate limiting on job submission
- Per-org concurrency limits
- Budget caps prevent runaway costs

---

## Conclusion

### Why This Architecture?

✅ **Production-Ready**: Battle-tested patterns from Netflix, Uber, Stripe
✅ **Scalable**: Horizontal worker scaling, queue-based decoupling
✅ **Reliable**: Fault-tolerant, automatic retries, graceful degradation
✅ **Observable**: Real-time metrics, structured logs, alerting
✅ **Cost-Efficient**: Pay for what you use, clear budget controls
✅ **Killable**: Emergency stop capability, per-job cancellation

### Next Steps

1. **Immediate**: Deploy cleanup functions to production ✅
2. **Week 1**: Set up worker infrastructure (Cloud Run POC)
3. **Week 2**: Migrate batch execution to async pattern
4. **Week 3**: Add monitoring and alerting
5. **Week 4**: Load testing and optimization

This architecture provides a solid foundation for enterprise-scale batch processing while maintaining operational simplicity and cost efficiency.
