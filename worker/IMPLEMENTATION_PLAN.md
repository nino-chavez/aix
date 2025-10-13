# Worker LLM Processing Implementation Plan

## Current Status

### ✅ What's Working
1. **Job Queue Architecture**: pg-boss queue operational
2. **Worker Infrastructure**: Railway deployment successful
3. **API Integration**: Next.js enqueueing jobs correctly
4. **Database Layer**: Batch tracking in Supabase working
5. **Progress Updates**: Worker updates status every 5 queries

### ⚠️ What's Missing
**Worker is simulating query processing** instead of calling actual LLMs.

**Location**: `worker/src/index.ts` line 175-177:
```typescript
// TODO: Call actual LLM processing here
// const results = await this.processQuery(query, providers, orgId);
await new Promise(resolve => setTimeout(resolve, 1000)); // Simulation
```

---

## Implementation Requirements

### What We Need to Integrate

**Existing Code to Leverage:**
1. `lib/api/llm-client-factory.ts` - Creates LLM clients with API keys
2. `lib/services/llm-batch-processor.ts` - Processes queries across LLMs
3. `lib/services/llm-database-service.ts` - Saves results to database
4. `lib/parsers/citation-parser.ts` - Extracts citations from responses

**Worker Needs:**
1. Initialize LLM clients for selected providers
2. Process each query across all providers
3. Extract citations from responses
4. Save query_executions and citations to database
5. Aggregate costs and track progress
6. Handle errors gracefully

---

## Architecture Flow

### Current Flow (Simulated)
```
User clicks "Execute Batch"
  → API creates batch_execution (status='pending')
  → API enqueues job to pg-boss
  → API returns immediately
  → Worker picks up job
  → Worker updates status to 'processing'
  → Worker simulates delay (1s per query)  ❌ FAKE
  → Worker updates progress
  → Worker marks complete
```

### Target Flow (Real LLM Processing)
```
User clicks "Execute Batch"
  → API creates batch_execution (status='pending')
  → API enqueues job with: { batchId, orgId, queries[], providers[], budgetLimit }
  → API returns immediately
  
  → Worker picks up job
  → Worker updates status to 'processing'
  
  FOR EACH QUERY:
    → Worker creates LLM clients for providers ✅ NEW
    → Worker executes query across all providers ✅ NEW
    → Worker extracts citations from responses ✅ NEW
    → Worker saves query_execution records ✅ NEW
    → Worker saves citation records ✅ NEW
    → Worker aggregates cost
    → Worker checks budget limit
    → Worker updates progress every 5 queries
  
  → Worker marks complete
```

---

## Implementation Steps

### Step 1: Add LLM Client Dependencies to Worker

**File**: `worker/package.json`

**Add:**
```json
{
  "dependencies": {
    "@anthropic-ai/sdk": "^0.38.1",
    "@google/generative-ai": "^0.21.0",
    "openai": "^4.75.0",
    "axios": "^1.7.9"
  }
}
```

**Why**: Worker needs direct access to LLM SDKs (can't import from main app).

---

### Step 2: Copy Shared Code to Worker

**Create these files in `worker/src/lib/`:**

1. `llm-client-base.ts` - Base types and interfaces
2. `llm-client-factory.ts` - Client initialization logic
3. `claude-client.ts` - Claude SDK wrapper
4. `gemini-llm-client.ts` - Gemini SDK wrapper  
5. `gpt4-client.ts` - GPT-4 SDK wrapper
6. `perplexity-client.ts` - Perplexity API wrapper
7. `citation-parser.ts` - Citation extraction logic
8. `llm-batch-processor.ts` - Batch processing orchestration

**Why**: Worker is a standalone service that can't import from main Next.js app. Code must be self-contained.

**Alternative Approach** (cleaner but more work):
- Create shared NPM package for LLM clients
- Install in both main app and worker
- Better long-term maintainability

---

### Step 3: Implement Query Processing in Worker

**File**: `worker/src/index.ts`

**Replace simulation (lines 175-177) with:**

```typescript
// Initialize LLM clients for this batch (once per batch)
const clients = await createMultiProviderClients(
  job.data.providers,
  { orgId: job.data.orgId }
);

// Create batch processor
const batchProcessor = new LLMBatchProcessor(clients, {
  providers: job.data.providers,
  extractCitations: true,
  onProgress: (progress) => {
    // Already handled by outer loop progress tracking
  }
});

// Process single query
const batchQueries = [{
  id: `query-${i}`,
  text: query,
  metadata: { batchId, queryIndex: i }
}];

const results = await batchProcessor.processBatch(batchQueries);
const result = results[0]; // Single query result

// Save to database
for (const [provider, response] of result.responses.entries()) {
  // Save query_execution record
  const executionId = await dbService.saveQueryExecution({
    query: query,
    provider,
    response: response.text,
    cost: response.cost,
    latency_ms: response.latencyMs,
    model: response.model,
    org_id: orgId,
    batch_execution_id: batchId
  });

  // Save citations
  const providerCitations = result.citations.get(provider) || [];
  for (const citation of providerCitations) {
    await dbService.saveCitation({
      query_execution_id: executionId,
      url: citation.url,
      domain: citation.domain,
      title: citation.title,
      snippet: citation.snippet,
      position: citation.position
    });
  }

  totalCost += response.cost;
}
```

---

### Step 4: Add Environment-Based API Keys

**Worker already has API keys in Railway environment:**
```
ANTHROPIC_API_KEY
OPENAI_API_KEY
GOOGLE_AI_API_KEY
PERPLEXITY_API_KEY
```

**Factory will use these if no org-specific keys exist.**

**Priority**:
1. Try to get org-specific encrypted key from database
2. Fall back to environment variable

---

### Step 5: Error Handling

**Add to worker:**
```typescript
try {
  const results = await batchProcessor.processBatch(batchQueries);
  // ... save results ...
} catch (error) {
  logger.error('Query processing failed', error as Error, {
    batch_id: batchId,
    query_index: i + 1
  });
  
  failedQueries++;
  
  // Continue processing other queries
  continue;
}
```

**Budget enforcement:**
```typescript
// Check budget before processing each query
if (totalCost >= job.data.budgetLimit) {
  logger.error('Budget limit exceeded', undefined, {
    batch_id: batchId,
    current_cost: totalCost,
    budget_limit: job.data.budgetLimit
  });
  
  // Mark batch as failed
  await supabase
    .from('batch_executions')
    .update({
      status: 'failed',
      error_message: `Budget limit exceeded: $${totalCost.toFixed(4)} >= $${job.data.budgetLimit.toFixed(4)}`
    })
    .eq('id', batchId);
    
  return; // Stop processing
}
```

---

## Testing Plan

### Phase 1: Local Testing
1. Start local worker: `cd worker && npm run dev`
2. Trigger batch from dev UI (3 queries, 1 provider)
3. Monitor worker logs for real LLM calls
4. Verify results saved to database
5. Check cost tracking accuracy

### Phase 2: Railway Testing  
1. Deploy worker to Railway
2. Trigger batch from production UI
3. Monitor Railway logs: `railway logs --follow`
4. Verify end-to-end flow
5. Test error handling (invalid API key, budget exceeded)

### Phase 3: Load Testing
1. Execute batch with 50+ queries
2. Verify all queries process
3. Check progress updates
4. Validate cost aggregation
5. Test cancellation mid-batch

---

## Estimated Implementation Time

- **Step 1** (Dependencies): 5 minutes
- **Step 2** (Copy code): 30 minutes
- **Step 3** (Integration): 1 hour
- **Step 4** (Testing): 30 minutes
- **Step 5** (Debugging): 30 minutes

**Total**: ~2.5 hours

---

## Risk Mitigation

### Risk: Worker OOMs with large batches
**Mitigation**: Process queries sequentially (already doing this)

### Risk: API rate limits hit
**Mitigation**: Built into LLM clients (retry logic, backoff)

### Risk: Database connection pool exhausted
**Mitigation**: Using Supabase pooler URL (6543 port)

### Risk: Worker crashes mid-batch
**Mitigation**: pg-boss retries failed jobs automatically

### Risk: Stale API keys
**Mitigation**: Already have cleanup functions, key validation

---

## Success Criteria

✅ Worker processes real LLM queries (not simulated)
✅ Query results saved to `query_executions` table
✅ Citations extracted and saved to `citations` table
✅ Cost tracking accurate (matches actual LLM usage)
✅ Progress updates in real-time
✅ Budget enforcement works
✅ Error handling graceful (logs errors, continues batch)
✅ End-to-end test passes (batch completes successfully)

---

## Next Actions

1. **Review this plan** - Confirm approach makes sense
2. **Copy LLM client code** - Decide: copy files or create shared package?
3. **Implement processing logic** - Replace simulation with real calls
4. **Test locally** - Verify with small batch
5. **Deploy to Railway** - Test in production
6. **Mark todo complete** - Update handoff document

---

**Ready to proceed?**
