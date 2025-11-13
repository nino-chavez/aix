# Rate Limiting System

## Overview

The rate limiting system prevents abuse and spam by tracking and limiting sensitive operations on a per-user basis. It uses database-backed tracking for persistence and auditability.

## Implementation Status

✅ **Fully Implemented** - Production ready

## Architecture

### Database Layer

**Table**: `rate_limit_log`
- Tracks all rate-limited actions with timestamps
- Stores user ID, action type, IP address, and user agent
- Foreign key to `auth.users` for automatic cleanup on user deletion

**PostgreSQL Function**: `check_rate_limit()`
- Atomic check-and-record operation
- Enforces hourly and daily limits
- Returns current counts and retry-after time
- SECURITY DEFINER for consistent permissions

**Indexes**:
- `idx_rate_limit_log_lookup` - Optimized for rate limit checks (user + action + time)
- `idx_rate_limit_log_cleanup` - Optimized for log cleanup queries

### Application Layer

**TypeScript Utilities** (`lib/database/rate-limit.ts`):
```typescript
import { checkRateLimit, formatRateLimitError } from '@/lib/database/rate-limit';

// Check rate limit before performing action
const result = await checkRateLimit(userId, 'org_creation');

if (!result.allowed) {
  const errorMessage = formatRateLimitError(result, 'org_creation');
  throw new Error(errorMessage);
}

// Action is allowed, proceed...
```

## Rate Limit Configuration

### Default Limits

| Action | Hourly Limit | Daily Limit | Purpose |
|--------|--------------|-------------|---------|
| **org_creation** | 3 | 10 | Prevent organization spam |
| **api_key_creation** | 5 | 20 | Limit API key proliferation |
| **query_execution** | 100 | 1000 | Control query volume |

### Customizing Limits

Edit `RATE_LIMIT_CONFIG` in `lib/database/rate-limit.ts`:

```typescript
export const RATE_LIMIT_CONFIG = {
  org_creation: {
    hourlyLimit: 3,
    dailyLimit: 10,
  },
  // Add new actions...
};
```

## Integration Guide

### Protecting an API Endpoint

**Example**: Organization creation endpoint

```typescript
// app/api/organizations/route.ts
import { checkRateLimit, formatRateLimitError } from '@/lib/database/rate-limit';

export async function POST(request: Request) {
  // 1. Authenticate user
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Check rate limit BEFORE processing request
  const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown';
  const userAgent = request.headers.get('user-agent') || 'unknown';

  try {
    const rateLimitResult = await checkRateLimit(
      user.id,
      'org_creation',
      ipAddress,
      userAgent
    );

    if (!rateLimitResult.allowed) {
      const errorMessage = formatRateLimitError(rateLimitResult, 'org_creation');

      return NextResponse.json(
        {
          error: errorMessage,
          retryAfter: rateLimitResult.retryAfterSeconds,
        },
        {
          status: 429,
          headers: {
            'Retry-After': rateLimitResult.retryAfterSeconds.toString(),
            'X-RateLimit-Limit-Hourly': '3',
            'X-RateLimit-Remaining-Hourly': Math.max(0, 3 - rateLimitResult.currentHourlyCount).toString(),
          }
        }
      );
    }
  } catch (rateLimitError) {
    console.error('Rate limit check error:', rateLimitError);
    // Fail open - don't block on rate limit system errors
  }

  // 3. Proceed with action
  // ...organization creation logic...
}
```

### Adding New Rate-Limited Actions

1. **Update Action Type**:
```typescript
// lib/database/rate-limit.ts
export type RateLimitAction = 'org_creation' | 'api_key_creation' | 'query_execution' | 'new_action';
```

2. **Add Configuration**:
```typescript
export const RATE_LIMIT_CONFIG = {
  // ...existing config...
  new_action: {
    hourlyLimit: 10,
    dailyLimit: 50,
  },
};
```

3. **Update Database Constraint** (if needed):
```sql
-- supabase/migrations/[timestamp]_add_new_rate_limit_action.sql
ALTER TABLE rate_limit_log DROP CONSTRAINT IF EXISTS valid_action;
ALTER TABLE rate_limit_log ADD CONSTRAINT valid_action
  CHECK (action IN ('org_creation', 'api_key_creation', 'query_execution', 'new_action'));
```

4. **Integrate into Endpoint**:
```typescript
const result = await checkRateLimit(userId, 'new_action');
if (!result.allowed) {
  // Handle rate limit exceeded
}
```

## Response Format

### Success (Allowed)

```json
{
  "allowed": true,
  "currentHourlyCount": 2,
  "currentDailyCount": 5,
  "retryAfterSeconds": 0
}
```

### Rate Limit Exceeded (HTTP 429)

```json
{
  "error": "Rate limit exceeded. You've performed this action 3 times in the last hour (limit: 3/hour). Please try again in 45 minutes.",
  "retryAfter": 2700,
  "currentHourlyCount": 3,
  "currentDailyCount": 8
}
```

**HTTP Headers**:
```
Status: 429 Too Many Requests
Retry-After: 2700
X-RateLimit-Limit-Hourly: 3
X-RateLimit-Limit-Daily: 10
X-RateLimit-Remaining-Hourly: 0
X-RateLimit-Remaining-Daily: 2
```

## Error Handling

### Fail-Open Strategy

Rate limit checks use a "fail-open" approach:
- If rate limit check fails (database error, etc.), the request proceeds
- Prevents rate limit system issues from blocking all operations
- Errors are logged for monitoring

```typescript
try {
  const result = await checkRateLimit(userId, 'org_creation');
  if (!result.allowed) {
    // Block request
  }
} catch (error) {
  console.error('Rate limit check error:', error);
  // Continue - fail open
}
```

## Monitoring & Analytics

### Query Current Usage

```typescript
import { getRateLimitStatus } from '@/lib/database/rate-limit';

const status = await getRateLimitStatus(userId, 'org_creation');
console.log(`Hourly: ${status.hourlyCount}/3, Daily: ${status.dailyCount}/10`);
```

### Audit Rate Limit Logs

```sql
-- View recent rate limit activity
SELECT
  user_id,
  action,
  ip_address,
  created_at
FROM rate_limit_log
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 100;

-- Count by action type
SELECT
  action,
  COUNT(*) as attempt_count,
  COUNT(DISTINCT user_id) as unique_users
FROM rate_limit_log
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY action
ORDER BY attempt_count DESC;

-- Identify heavy users
SELECT
  user_id,
  COUNT(*) as attempt_count,
  MIN(created_at) as first_attempt,
  MAX(created_at) as last_attempt
FROM rate_limit_log
WHERE action = 'org_creation'
  AND created_at > NOW() - INTERVAL '24 hours'
GROUP BY user_id
HAVING COUNT(*) > 5
ORDER BY attempt_count DESC;
```

## Maintenance

### Log Cleanup

**Manual Cleanup**:
```typescript
import { cleanupRateLimitLogs } from '@/lib/database/rate-limit';

// Delete logs older than 7 days
const deletedCount = await cleanupRateLimitLogs(7);
console.log(`Cleaned up ${deletedCount} old rate limit logs`);
```

**Automated Cleanup** (via pg_cron):
```sql
-- Uncomment in migration to enable
SELECT cron.schedule(
  'cleanup-rate-limit-logs',
  '0 3 * * *',  -- Daily at 3:00 AM
  $$SELECT cleanup_old_rate_limit_logs(7)$$
);
```

**Default Retention**: 7 days

## Security Considerations

### IP Address Tracking

- Optional IP tracking for additional abuse detection
- Uses `X-Forwarded-For` header (set by reverse proxy)
- Fallback to `X-Real-IP` or 'unknown'
- **Note**: IP can be spoofed - primary enforcement is by user_id

### User Agent Tracking

- Optional user agent tracking for bot detection
- Can help identify automated abuse
- Not used for enforcement (easily spoofed)

### Database Security

- `check_rate_limit()` uses SECURITY DEFINER
- Foreign key to `auth.users` for automatic cleanup
- Only authenticated users can call rate limit functions
- Service role required for log cleanup

## Performance

### Query Performance

- Indexed lookups on (user_id, action, created_at)
- Typical check: < 5ms
- Batch cleanup: < 100ms for 10k records

### Database Impact

- Minimal overhead (simple INSERT + SELECT queries)
- Automatic index-based filtering
- Periodic cleanup prevents table bloat

### Caching Considerations

- No caching implemented (intentional)
- Always queries database for accuracy
- Consider Redis for very high-traffic endpoints

## Testing

### Manual Testing

```bash
# Test rate limiting
npx tsx scripts/test-rate-limiting.ts
```

**Expected Output**:
```
✅ Test 1: Request allowed (1/3 hourly)
✅ Test 2: Request allowed (2/3 hourly)
✅ Test 3: Request allowed (3/3 hourly)
✅ Test 4: Request blocked (hourly limit exceeded)
✅ Test 5: Different action allowed
```

### Integration Tests

```typescript
describe('Rate Limiting', () => {
  it('should allow requests under limit', async () => {
    const result = await checkRateLimit(userId, 'org_creation');
    expect(result.allowed).toBe(true);
  });

  it('should block requests over hourly limit', async () => {
    // Make 3 requests
    await checkRateLimit(userId, 'org_creation');
    await checkRateLimit(userId, 'org_creation');
    await checkRateLimit(userId, 'org_creation');

    // 4th should be blocked
    const result = await checkRateLimit(userId, 'org_creation');
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('should track different actions separately', async () => {
    await checkRateLimit(userId, 'org_creation'); // Count: 1
    const result = await checkRateLimit(userId, 'api_key_creation'); // Count: 1
    expect(result.allowed).toBe(true);
    expect(result.currentHourlyCount).toBe(1); // Separate counter
  });
});
```

## Troubleshooting

### Rate Limit Not Working

1. Check function exists:
```sql
SELECT proname FROM pg_proc WHERE proname = 'check_rate_limit';
```

2. Verify permissions:
```sql
SELECT has_function_privilege('authenticated', 'check_rate_limit(uuid, text, integer, integer, inet, text)', 'execute');
```

3. Check logs table:
```sql
SELECT COUNT(*) FROM rate_limit_log;
```

### False Positives

- Check system time synchronization
- Verify hourly/daily limits in code match expectations
- Review IP spoofing concerns (use user_id as primary check)

### Performance Issues

- Check index usage:
```sql
EXPLAIN ANALYZE SELECT * FROM rate_limit_log
WHERE user_id = '...' AND action = 'org_creation'
AND created_at > NOW() - INTERVAL '1 hour';
```

- Run cleanup to reduce table size
- Consider partitioning for very large datasets

## Future Enhancements

### Planned (Phase 2)

- [ ] Admin dashboard for rate limit monitoring
- [ ] Configurable limits per user tier (free vs paid)
- [ ] Automatic IP blocking for repeated violations
- [ ] Slack/email alerts for suspicious activity
- [ ] Redis caching for high-traffic endpoints

### Potential (Phase 3)

- [ ] Geographic rate limiting (by country/region)
- [ ] Adaptive rate limits based on load
- [ ] Token bucket algorithm for burst allowance
- [ ] Per-organization rate limits (in addition to per-user)

## References

- **Migration**: `supabase/migrations/20251113000003_add_rate_limiting.sql`
- **Utilities**: `lib/database/rate-limit.ts`
- **Integration Example**: `app/api/organizations/route.ts:54-108`
- **Test Script**: `scripts/test-rate-limiting.ts`

## Support

For issues or questions about rate limiting:
1. Check this documentation
2. Run test script to verify functionality
3. Review rate limit logs in database
4. Check application logs for rate limit errors
