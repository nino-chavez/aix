# Worker Performance Configuration

## Parallel Query Processing

The worker now processes queries in parallel for significantly faster batch execution.

### Performance Metrics

**Before (Serial Processing):**
- 96 queries × ~29 seconds per query = **~46 minutes**
- Queries processed one at a time

**After (Parallel Processing):**
| Concurrency | Total Time | Speedup | Use Case |
|------------|------------|---------|----------|
| 3 (default) | ~15 min | 3x | Conservative, good for API rate limits |
| 5 | ~9 min | 5x | Balanced, recommended |
| 10 | ~5 min | 9x | Aggressive, maximum speed |

### Configuration

Set the `WORKER_CONCURRENCY` environment variable:

**Railway (Production):**
```bash
# Via Railway Dashboard:
# Variables → Add Variable
WORKER_CONCURRENCY=10

# Or via Railway CLI:
railway variables --set WORKER_CONCURRENCY=10
```

**Local Development:**
```bash
# In worker/.env
WORKER_CONCURRENCY=5
```

### Recommended Settings

**Production (Railway):**
- **WORKER_CONCURRENCY=10** - Maximum speed for production workloads
- Assumes 4+ LLM providers configured
- Monitor API rate limits in logs

**Development:**
- **WORKER_CONCURRENCY=3** - Gentler on API rate limits during testing
- Good for debugging individual queries

### How It Works

1. **Concurrency Control:** Uses `p-limit` to control how many queries run simultaneously
2. **Per-Provider Parallelism:** Each query runs across all providers in parallel (unchanged)
3. **Progress Updates:** Updates database every 5 queries OR every 10 seconds
4. **Budget & Cancellation:** Checks before processing each query (safe to cancel mid-batch)

### Monitoring

Watch Railway logs for:
```json
{
  "message": "Starting parallel query processing",
  "total_queries": 96,
  "concurrency": 10
}
```

Progress updates show percentage complete:
```json
{
  "message": "Progress update",
  "completed": 45,
  "total": 96,
  "percent": 47
}
```

### API Rate Limits

If you see rate limit errors:
1. Reduce `WORKER_CONCURRENCY` (try 5 or 3)
2. Check provider-specific rate limits:
   - Claude: 50 requests/minute (tier 1)
   - GPT-4: Varies by account
   - Gemini: 60 requests/minute
   - Perplexity: Varies by plan

### Next Optimizations

**Phase 2: Provider-Level Batching** (planned)
- Process queries independently per provider
- Potential 2-4x additional speedup
- Would reduce 5 minutes → ~2 minutes

**Phase 3: Batch Database Writes** (planned)
- Buffer results and batch INSERT operations
- ~10-20% additional speedup
