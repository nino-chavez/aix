# Budget Enforcement Flow

Complete documentation of how budget constraints are enforced during query execution.

## Table of Contents

- [Overview](#overview)
- [Enforcement Flow](#enforcement-flow)
- [Budget Check Logic](#budget-check-logic)
- [Alert Triggering](#alert-triggering)
- [Hard vs Soft Enforcement](#hard-vs-soft-enforcement)
- [Testing Budget Enforcement](#testing-budget-enforcement)
- [Troubleshooting](#troubleshooting)

---

## Overview

The budget enforcement system prevents or warns about query execution when spending limits are approached or exceeded. It operates in two modes:

- **Hard Enforcement**: Blocks queries when budget is exceeded
- **Soft Enforcement**: Warns but allows queries to proceed

### Key Components

1. **Budget Configuration** (`/dashboard/admin/budgets`)
   - Define spending limits by scope (organization, workspace, user, provider)
   - Set enforcement mode (hard/soft)
   - Configure alert thresholds (50%, 80%, 90%, 100%)

2. **Pre-Execution Check** (`checkBudgetBeforeQuery`)
   - Estimates query cost
   - Checks applicable budgets
   - Returns allow/block decision

3. **Query Execution** (`executeQuery`, `executeBatch`)
   - Checks budget before executing
   - Blocks or warns based on enforcement mode
   - Tracks actual costs after execution

4. **Alert System** (`checkAllBudgetsForAlerts`)
   - Monitors budget consumption
   - Triggers email/Slack alerts at thresholds
   - Provides early warning of overspending

---

## Enforcement Flow

### Single Query Execution

```
User submits query
    ↓
Authenticate user
    ↓
Estimate query cost (baseline: ~1000 input + 500 output tokens)
    ↓
For each provider:
    ↓
    Check applicable budgets (user → workspace → org → provider)
    ↓
    Calculate: currentSpend + estimatedCost
    ↓
    Budget exceeded?
        Yes → Hard enforcement? → ❌ BLOCK QUERY
              Soft enforcement? → ⚠️  WARN, CONTINUE
        No → ✅ PROCEED
    ↓
Execute query across providers
    ↓
Calculate actual costs
    ↓
Track costs in database
    ↓
Trigger alert checks (fire-and-forget)
    ↓
Return results to user
```

### Batch Execution

Same flow as single query, but:
- Estimate total cost for all queries in batch
- Check budget before starting batch
- Track costs for each query individually
- Trigger alerts after batch completion

---

## Budget Check Logic

### Applicable Budgets

When checking budgets for a query, the system looks for active budgets matching:

1. **User Budget**: `scope = 'user' AND scope_id = userId`
2. **Workspace Budget**: `scope = 'workspace' AND scope_id = workspaceId`
3. **Organization Budget**: `scope = 'organization' AND scope_id = orgId`
4. **Provider Budget**: `scope = 'provider' AND provider = queryProvider`

**Multiple budgets can apply simultaneously.** If any budget with hard enforcement is exceeded, the query is blocked.

### Budget Period Calculation

Budgets reset based on their configured period:

- **Daily**: Midnight to midnight (UTC)
- **Weekly**: Monday 00:00 to Sunday 23:59 (UTC)
- **Monthly**: 1st 00:00 to last day 23:59 (UTC)
- **Quarterly**: Q1-Q4 boundaries (UTC)
- **Annual**: January 1 to December 31 (UTC)

Period boundaries are calculated using PostgreSQL's `DATE_TRUNC` function in `get_period_boundaries()`.

### Cost Estimation

**Pre-execution estimate** (used for budget checks):
```typescript
const estimatedCost = calculateCost({
  provider: 'claude', // Baseline
  tokensInput: 1000,
  tokensOutput: 500,
}).cost;
```

This is intentionally conservative to avoid false positives.

**Actual cost** (tracked after execution):
```typescript
const actualCost = calculateCost({
  provider: actualProvider,
  tokensInput: response.tokensUsed.input,
  tokensOutput: response.tokensUsed.output,
}).cost;
```

### Budget Check Algorithm

```typescript
function checkBudgetBeforeQuery(params) {
  // 1. Get all active budgets
  const budgets = getActiveBudgets();

  // 2. Filter applicable budgets
  const applicable = budgets.filter(budget =>
    budgetApplies(budget, params)
  );

  // 3. Check each budget
  for (const budget of applicable) {
    // Get current spend in period
    const currentSpend = calculateSpend(budget);

    // Project total with this query
    const projectedTotal = currentSpend + params.estimatedCost;

    // Check if exceeded
    if (projectedTotal > budget.amount) {
      if (budget.enforcement === 'hard') {
        // Hard limit: block query
        return { allowed: false, exceededBudgets: [...] };
      } else {
        // Soft limit: warn but allow
        return { allowed: true, warning: '...' };
      }
    }
  }

  // No budgets exceeded
  return { allowed: true };
}
```

### Fail-Open Policy

If budget checking encounters an error (database unavailable, etc.), the system **fails open** (allows the query) to prevent blocking legitimate usage:

```typescript
try {
  return checkBudgets(...);
} catch (error) {
  console.error('Budget check failed:', error);
  return { allowed: true }; // Fail open
}
```

This prevents budget system issues from taking down query execution.

---

## Alert Triggering

### When Alerts Trigger

Alerts are checked **after** each query execution and batch completion:

```typescript
// In executeQuery() and executeBatch()
await trackCosts(...);

// Fire-and-forget (don't block response)
checkAllBudgetsForAlerts().catch(err => console.error(err));
```

The alert check is **non-blocking** - it runs in the background without delaying query results.

### Alert Check Process

```
For each active budget:
    ↓
Calculate current spend in period
    ↓
Calculate percentage consumed
    ↓
For each enabled threshold (50%, 80%, 90%, 100%):
    ↓
    Threshold crossed?
        Yes → Alert already sent for this threshold in this period?
                Yes → Skip (deduplication)
                No  → Send alert via configured channels
        No → Skip
```

### Alert Deduplication

Alerts are sent **once per threshold per period**:

```sql
SELECT * FROM budget_alerts
WHERE budget_id = $1
  AND threshold_percentage = $2
  AND period_start = $3
  AND status = 'sent'
```

If a matching alert exists, skip sending.

### Multi-Channel Delivery

Alerts can be sent via multiple channels simultaneously:

- **Email** (via Resend API)
- **Slack** (via webhook)
- **In-app** (future)

Each channel is attempted independently. If one fails, others still succeed.

---

## Hard vs Soft Enforcement

### Hard Enforcement

**Behavior:**
- Query is **blocked** when budget exceeded
- User receives error message
- No queries execute
- No costs incurred

**Use Cases:**
- Strict cost control
- Production environments
- High-risk budgets
- Team-wide limits

**Error Message:**
```
Budget limit exceeded for claude.
Exceeded budgets: user budget (limit: $100.00).
Cannot execute query with hard enforcement.
```

**Configuration:**
```typescript
{
  scope: 'user',
  amount: 100,
  enforcementMode: 'hard', // ← Hard enforcement
  period: 'monthly',
}
```

### Soft Enforcement

**Behavior:**
- Query **proceeds** with warning
- Warning logged to console
- Costs still tracked
- User notified via alerts

**Use Cases:**
- Development environments
- Flexible budgets
- Monitoring-only mode
- Grace periods

**Warning Message:**
```
⚠️ Budget warning for claude:
User budget (limit: $100.00) will be exceeded.
Current: $98.50, Estimated total: $103.75
```

**Configuration:**
```typescript
{
  scope: 'user',
  amount: 100,
  enforcementMode: 'soft', // ← Soft enforcement
  period: 'monthly',
}
```

### Enforcement Decision Logic

```typescript
if (budgetExceeded) {
  if (enforcementMode === 'hard') {
    // Block query
    return {
      success: false,
      error: 'Budget limit exceeded'
    };
  } else {
    // Warn and continue
    console.warn('Budget warning:', details);
    // Query proceeds...
  }
}
```

---

## Testing Budget Enforcement

### Manual Testing Steps

#### Test Hard Enforcement

1. **Create a budget with hard enforcement:**
   ```typescript
   // Dashboard → Budgets → Create Budget
   {
     scope: 'organization',
     amount: 1.00, // Very low for testing
     enforcementMode: 'hard',
     period: 'daily',
     alertAt50: true,
     emailAlerts: true,
   }
   ```

2. **Execute a test query:**
   ```bash
   # Should succeed (under budget)
   curl -X POST /api/execute-query \
     -d '{"queryText": "test", "providers": ["claude"]}'
   ```

3. **Execute multiple queries:**
   ```bash
   # Execute 5-10 queries to exceed $1 budget
   for i in {1..10}; do
     curl -X POST /api/execute-query \
       -d '{"queryText": "test query '$i'", "providers": ["claude"]}'
   done
   ```

4. **Verify blocking:**
   ```bash
   # Should fail with budget exceeded error
   curl -X POST /api/execute-query \
     -d '{"queryText": "blocked query", "providers": ["claude"]}'
   ```

Expected response:
```json
{
  "success": false,
  "error": "Budget limit exceeded for claude. Exceeded budgets: organization budget (limit: $1.00). Cannot execute query with hard enforcement."
}
```

#### Test Soft Enforcement

1. **Create soft budget:**
   ```typescript
   {
     scope: 'user',
     amount: 5.00,
     enforcementMode: 'soft', // ← Soft
     period: 'daily',
   }
   ```

2. **Execute queries to exceed:**
   ```bash
   # Execute until over $5
   for i in {1..50}; do
     curl -X POST /api/execute-query \
       -d '{"queryText": "test '$i'", "providers": ["claude"]}'
   done
   ```

3. **Check console logs:**
   ```
   ⚠️ Budget warning for claude:
   User budget (limit: $5.00) will be exceeded...
   ```

4. **Verify queries still execute:**
   - All queries should succeed
   - Warnings logged but not blocking
   - Costs still tracked

#### Test Alert Delivery

1. **Create budget at 50% threshold:**
   ```bash
   # Create budget with $10 limit
   # Execute $5 worth of queries
   ```

2. **Check for alert:**
   - Email: Check inbox for 50% threshold alert
   - Slack: Check configured channel
   - Database: `SELECT * FROM budget_alerts;`

3. **Verify deduplication:**
   - Execute more queries (but stay between 50-80%)
   - No additional 50% alerts should be sent
   - Only one alert per threshold per period

### Automated Testing

Create a test script:

```typescript
// scripts/test-budget-enforcement.ts
import { executeQuery } from '@/app/actions/queries';
import { createBudget } from '@/app/actions/budget-management';

async function testEnforcement() {
  // 1. Create hard budget
  const budget = await createBudget({
    scope: 'user',
    amount: 0.50,
    enforcementMode: 'hard',
    period: 'daily',
  });

  // 2. Execute queries until blocked
  let blocked = false;
  let count = 0;

  while (!blocked && count < 100) {
    const result = await executeQuery({
      queryText: 'test query',
      providers: ['claude'],
    });

    if (!result.success) {
      blocked = true;
      console.log('✅ Query blocked after', count, 'queries');
      console.log('Error:', result.error);
    }

    count++;
  }

  // 3. Clean up
  await deleteBudget(budget.id);
}

testEnforcement();
```

Run: `npx tsx scripts/test-budget-enforcement.ts`

---

## Troubleshooting

### Queries Not Being Blocked

**Issue:** Budget is exceeded but queries still execute

**Causes & Solutions:**

1. **Check enforcement mode:**
   ```sql
   SELECT scope, amount_usd, enforcement_mode
   FROM budgets
   WHERE id = 'budget-id';
   ```
   - If `enforcement_mode = 'soft'`, queries will proceed with warnings
   - Change to `'hard'` for blocking

2. **Check budget scope:**
   ```typescript
   // Budget must apply to the query
   // User budget requires userId match
   // Workspace budget requires workspaceId match
   // etc.
   ```

3. **Check budget is active:**
   ```sql
   SELECT is_active FROM budgets WHERE id = 'budget-id';
   ```
   - Inactive budgets are not enforced

4. **Check period boundaries:**
   ```sql
   SELECT * FROM get_period_boundaries('monthly', NOW());
   ```
   - Budget may have reset for new period

5. **Check actual spend:**
   ```sql
   SELECT SUM(cost_usd)
   FROM cost_tracking
   WHERE created_at >= [period_start]
     AND created_at < [period_end];
   ```
   - Verify actual spend vs budget amount

### False Positives (Blocked Incorrectly)

**Issue:** Queries blocked even though budget not exceeded

**Causes & Solutions:**

1. **Cost estimation too high:**
   - Pre-execution estimate is conservative
   - Actual cost may be lower
   - Increase budget slightly for buffer

2. **Multiple budgets applying:**
   - User + workspace + org budgets all checked
   - One hard budget can block entire query
   - Review all applicable budgets

3. **Period calculation error:**
   - Check period boundaries are correct
   - Verify timezone handling (UTC)

### Alerts Not Sending

**Issue:** Budget threshold crossed but no alerts received

**Causes & Solutions:**

See [BUDGET_ALERTS_SETUP.md](./BUDGET_ALERTS_SETUP.md) troubleshooting section.

Quick checks:
1. Alert thresholds enabled in budget config
2. Email/Slack channels enabled
3. Alert not already sent for this threshold in this period
4. Check `budget_alerts` table for status

---

## Best Practices

### Budget Configuration

✅ **Do:**
- Start with soft enforcement to test
- Set multiple thresholds (50%, 80%, 90%, 100%)
- Use organization-wide budgets for top-level control
- Add user/workspace budgets for granular limits
- Enable both email and Slack alerts

❌ **Don't:**
- Set budgets too low (causes false positives)
- Use only hard enforcement without testing
- Disable all alert thresholds
- Forget to monitor alert history

### Enforcement Strategy

**Development:**
- Soft enforcement only
- High budget limits
- Email alerts to team channel

**Staging:**
- Soft enforcement
- Production-like limits
- Email + Slack alerts
- Test hard enforcement periodically

**Production:**
- Hard enforcement for critical budgets
- Soft enforcement for flexible budgets
- Multi-channel alerts
- Regular budget reviews

### Cost Estimation

The pre-execution estimate is intentionally conservative:

```typescript
// Conservative estimate
tokensInput: 1000
tokensOutput: 500

// Actual usage might be:
tokensInput: 100-500
tokensOutput: 50-200
```

This prevents false negatives (allowing queries that should be blocked) but may cause false positives (blocking queries that would be under budget).

**Adjustment:**
- If too many false positives, increase budget by 10-20%
- Monitor actual vs estimated costs in cost tracking
- Adjust budget amounts based on real usage patterns

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                       User Query Request                     │
└───────────────┬─────────────────────────────────────────────┘
                │
                ▼
┌───────────────────────────────────────────────────────────────┐
│                    executeQuery() / executeBatch()            │
│  1. Authenticate                                              │
│  2. Estimate cost                                             │
│  3. Check budgets ───────────┐                               │
│  4. Execute or block         │                               │
│  5. Track actual costs       │                               │
│  6. Trigger alerts (async) ──┼────────┐                      │
└──────────────────────────────┼────────┼──────────────────────┘
                               │        │
                ┌──────────────┘        │
                ▼                       ▼
┌───────────────────────────┐  ┌────────────────────────────┐
│ checkBudgetBeforeQuery()  │  │ checkAllBudgetsForAlerts()│
│                           │  │                            │
│ • Get applicable budgets  │  │ • Calculate consumption   │
│ • Calculate spend         │  │ • Check thresholds        │
│ • Project total           │  │ • Trigger alerts          │
│ • Return allow/block      │  │ • Record in database      │
└───────────┬───────────────┘  └────────┬───────────────────┘
            │                           │
            ▼                           ▼
┌───────────────────────┐      ┌──────────────────────────┐
│   Database: budgets   │      │  Alert Service           │
│   - Configuration     │      │  • Email (Resend)        │
│   - Periods           │      │  • Slack (Webhook)       │
│   - Enforcement       │      │  • Deduplication         │
└───────────────────────┘      └──────────────────────────┘
```

---

## Summary

The budget enforcement system provides:

✅ **Pre-execution checking** - Prevents overspending before queries run
✅ **Multi-scope support** - Organization, workspace, user, provider budgets
✅ **Flexible enforcement** - Hard blocking or soft warnings
✅ **Real-time alerts** - Email and Slack notifications at thresholds
✅ **Fail-open policy** - System errors don't block legitimate usage
✅ **Cost tracking** - Complete audit trail of all spending
✅ **Alert deduplication** - One alert per threshold per period

For setup instructions, see:
- [BUDGET_ALERTS_SETUP.md](./BUDGET_ALERTS_SETUP.md) - Email and Slack configuration
- [PHASE_13_SPRINT_3_PLAN.md](../PHASE_13_SPRINT_3_PLAN.md) - Full implementation plan
