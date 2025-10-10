# Phase 13 Sprint 3: Budget Management & Alerts - Implementation Plan

**Start Date**: October 9, 2025
**Target Completion**: 2 weeks (Days 14-21)
**Status**: 🟡 **IN PROGRESS**

---

## Sprint Objective

Implement comprehensive budget management with real-time alerts and enforcement to prevent cost overruns and enable proactive financial planning.

---

## Sprint 3 Deliverables

### Day 14-15: Budget Configuration Schema
**Goal**: Database foundation for budget tracking

**Tasks**:
1. Create `budgets` table
   - Scope (organization, workspace, user, provider)
   - Time period (daily, weekly, monthly, quarterly, annual)
   - Amount and enforcement mode (hard/soft)
   - Alert thresholds (50%, 80%, 90%, 100%)

2. Create `budget_alerts` table
   - Alert history and status
   - Notification channels (email, Slack, in-app)
   - Alert metadata (threshold crossed, current spend, etc.)

3. Create `budget_consumption` materialized view
   - Real-time budget usage tracking
   - Current period spend calculation
   - Percentage consumed

**Files to Create**:
- `supabase/migrations/20251009_create_budget_system.sql`

---

### Day 16-17: Budget Server Actions
**Goal**: API layer for budget management

**Tasks**:
1. `createBudget()` - Set new budget limits
2. `updateBudget()` - Modify existing budgets
3. `deleteBudget()` - Remove budget
4. `getBudgets()` - List all budgets with consumption
5. `getBudgetStatus()` - Check if query will exceed budget
6. `sendBudgetAlert()` - Trigger alert notifications
7. `enforceBudget()` - Middleware to block/warn on limit

**Files to Create**:
- `app/actions/budget-management.ts`
- `lib/services/budget-enforcer.ts`
- `lib/services/alert-service.ts`

---

### Day 18-19: Budget UI Components
**Goal**: User interface for budget configuration

**Tasks**:
1. BudgetConfigForm
   - Scope selector (org/workspace/user/provider)
   - Period selector (daily/weekly/monthly/quarterly/annual)
   - Amount input with currency formatting
   - Enforcement mode toggle (hard/soft limits)
   - Threshold configuration (50%, 80%, 90%, 100%)

2. BudgetCard
   - Visual budget meter (progress bar)
   - Current spend vs limit
   - Days remaining in period
   - Alert status indicators
   - Quick actions (edit, delete, increase)

3. BudgetAlertList
   - Alert history timeline
   - Alert details (threshold, time, action taken)
   - Filter by severity/status

4. BudgetLimitWarning
   - Modal warning before exceeding budget
   - Cost preview for current query
   - Override option with reason tracking

**Files to Create**:
- `components/admin/budgets/BudgetConfigForm.tsx`
- `components/admin/budgets/BudgetCard.tsx`
- `components/admin/budgets/BudgetMeter.tsx`
- `components/admin/budgets/BudgetAlertList.tsx`
- `components/admin/budgets/BudgetLimitWarning.tsx`

---

### Day 20: Alert Integration
**Goal**: Real-time notifications

**Tasks**:
1. Email alert service
   - Resend integration
   - Alert email templates
   - Threshold-triggered emails

2. Slack webhook integration
   - Slack app setup
   - Budget alert formatting
   - Channel configuration

3. In-app notifications
   - Toast notifications on dashboard
   - Alert badge in navigation
   - Alert center UI

**Files to Create**:
- `lib/services/email-alert-service.ts`
- `lib/services/slack-alert-service.ts`
- `components/admin/budgets/AlertToast.tsx`
- `components/admin/budgets/AlertCenter.tsx`

---

### Day 21: Budget Enforcement & Testing
**Goal**: Enforce limits and test system

**Tasks**:
1. Budget enforcement middleware
   - Check budget before query execution
   - Block queries if hard limit exceeded
   - Show warning if soft limit exceeded
   - Track override attempts

2. Integration with query execution
   - Update `executeQuery` to check budget
   - Update `executeBatch` to check budget
   - Add budget metadata to cost tracking

3. Testing
   - Test budget creation/update/delete
   - Test alert triggering at thresholds
   - Test hard limit enforcement
   - Test soft limit warnings
   - Test alert delivery (email, Slack)
   - Edge cases (timezone boundaries, concurrent queries)

**Files to Update**:
- `app/actions/queries.ts`
- `lib/services/llm-batch-processor.ts`

---

## Database Schema Design

### Table: budgets

```sql
CREATE TABLE budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Scope
  scope TEXT NOT NULL CHECK (scope IN ('organization', 'workspace', 'user', 'provider')),
  scope_id UUID, -- org_id, workspace_id, user_id, or NULL for provider
  provider TEXT CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')), -- Only for provider scope

  -- Budget configuration
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'quarterly', 'annual')),
  amount_usd DECIMAL(10, 2) NOT NULL,
  enforcement_mode TEXT NOT NULL DEFAULT 'soft' CHECK (enforcement_mode IN ('hard', 'soft')),

  -- Alert thresholds (percentage)
  alert_at_50 BOOLEAN DEFAULT true,
  alert_at_80 BOOLEAN DEFAULT true,
  alert_at_90 BOOLEAN DEFAULT true,
  alert_at_100 BOOLEAN DEFAULT true,

  -- Alert channels
  email_alerts BOOLEAN DEFAULT true,
  slack_alerts BOOLEAN DEFAULT false,
  slack_webhook_url TEXT,

  -- Status
  is_active BOOLEAN DEFAULT true,

  -- Metadata
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT positive_amount CHECK (amount_usd > 0),
  CONSTRAINT provider_scope_check CHECK (
    (scope = 'provider' AND provider IS NOT NULL) OR
    (scope != 'provider' AND provider IS NULL)
  )
);
```

### Table: budget_alerts

```sql
CREATE TABLE budget_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Budget reference
  budget_id UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,

  -- Alert details
  threshold_percentage INTEGER NOT NULL, -- 50, 80, 90, 100
  current_spend DECIMAL(10, 2) NOT NULL,
  budget_amount DECIMAL(10, 2) NOT NULL,
  percentage_consumed DECIMAL(5, 2) NOT NULL,

  -- Period context
  period_start TIMESTAMP WITH TIME ZONE NOT NULL,
  period_end TIMESTAMP WITH TIME ZONE NOT NULL,

  -- Alert status
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  channels_sent JSONB DEFAULT '[]'::jsonb, -- ['email', 'slack']

  -- Notification details
  email_sent_at TIMESTAMP WITH TIME ZONE,
  slack_sent_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT,

  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Materialized View: budget_consumption

```sql
CREATE MATERIALIZED VIEW budget_consumption AS
SELECT
  b.id AS budget_id,
  b.scope,
  b.scope_id,
  b.provider,
  b.period,
  b.amount_usd AS budget_amount,
  b.enforcement_mode,

  -- Calculate period boundaries
  CASE b.period
    WHEN 'daily' THEN CURRENT_DATE
    WHEN 'weekly' THEN DATE_TRUNC('week', CURRENT_DATE)
    WHEN 'monthly' THEN DATE_TRUNC('month', CURRENT_DATE)
    WHEN 'quarterly' THEN DATE_TRUNC('quarter', CURRENT_DATE)
    WHEN 'annual' THEN DATE_TRUNC('year', CURRENT_DATE)
  END AS period_start,

  CASE b.period
    WHEN 'daily' THEN CURRENT_DATE + INTERVAL '1 day'
    WHEN 'weekly' THEN DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '1 week'
    WHEN 'monthly' THEN DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
    WHEN 'quarterly' THEN DATE_TRUNC('quarter', CURRENT_DATE) + INTERVAL '3 months'
    WHEN 'annual' THEN DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '1 year'
  END AS period_end,

  -- Calculate current spend
  COALESCE(SUM(ct.cost_usd), 0) AS current_spend,

  -- Calculate percentage
  CASE
    WHEN b.amount_usd > 0 THEN (COALESCE(SUM(ct.cost_usd), 0) / b.amount_usd) * 100
    ELSE 0
  END AS percentage_consumed,

  -- Status
  CASE
    WHEN COALESCE(SUM(ct.cost_usd), 0) >= b.amount_usd THEN 'exceeded'
    WHEN COALESCE(SUM(ct.cost_usd), 0) >= b.amount_usd * 0.9 THEN 'warning'
    WHEN COALESCE(SUM(ct.cost_usd), 0) >= b.amount_usd * 0.8 THEN 'caution'
    ELSE 'ok'
  END AS status

FROM budgets b
LEFT JOIN cost_tracking ct ON (
  ct.created_at >= CASE b.period
    WHEN 'daily' THEN CURRENT_DATE
    WHEN 'weekly' THEN DATE_TRUNC('week', CURRENT_DATE)
    WHEN 'monthly' THEN DATE_TRUNC('month', CURRENT_DATE)
    WHEN 'quarterly' THEN DATE_TRUNC('quarter', CURRENT_DATE)
    WHEN 'annual' THEN DATE_TRUNC('year', CURRENT_DATE)
  END
  AND ct.created_at < CASE b.period
    WHEN 'daily' THEN CURRENT_DATE + INTERVAL '1 day'
    WHEN 'weekly' THEN DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '1 week'
    WHEN 'monthly' THEN DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
    WHEN 'quarterly' THEN DATE_TRUNC('quarter', CURRENT_DATE) + INTERVAL '3 months'
    WHEN 'annual' THEN DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '1 year'
  END
  AND (
    (b.scope = 'organization' AND ct.org_id = b.scope_id) OR
    (b.scope = 'workspace' AND ct.workspace_id = b.scope_id) OR
    (b.scope = 'user' AND ct.user_id = b.scope_id) OR
    (b.scope = 'provider' AND ct.provider = b.provider)
  )
)
WHERE b.is_active = true
GROUP BY b.id, b.scope, b.scope_id, b.provider, b.period, b.amount_usd, b.enforcement_mode;
```

---

## API Design

### Server Actions

```typescript
// app/actions/budget-management.ts

interface CreateBudgetParams {
  scope: 'organization' | 'workspace' | 'user' | 'provider';
  scopeId?: string; // org_id, workspace_id, or user_id
  provider?: 'claude' | 'gemini' | 'gpt4' | 'perplexity';
  period: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annual';
  amountUsd: number;
  enforcementMode: 'hard' | 'soft';
  alertThresholds: {
    at50: boolean;
    at80: boolean;
    at90: boolean;
    at100: boolean;
  };
  emailAlerts: boolean;
  slackAlerts: boolean;
  slackWebhookUrl?: string;
}

export async function createBudget(params: CreateBudgetParams): Promise<{
  success: boolean;
  budgetId?: string;
  error?: string;
}>;

export async function getBudgets(params?: {
  scope?: string;
  scopeId?: string;
}): Promise<{
  success: boolean;
  budgets?: Array<Budget & { consumption: BudgetConsumption }>;
  error?: string;
}>;

export async function checkBudgetBeforeQuery(params: {
  estimatedCost: number;
  userId: string;
  provider: string;
}): Promise<{
  allowed: boolean;
  warning?: string;
  exceededBudgets?: Array<{
    budgetId: string;
    scope: string;
    currentSpend: number;
    limit: number;
  }>;
}>;

export async function sendBudgetAlert(params: {
  budgetId: string;
  threshold: 50 | 80 | 90 | 100;
}): Promise<{
  success: boolean;
  channelsSent: string[];
  error?: string;
}>;
```

---

## UI Components Design

### BudgetMeter Component

```tsx
<BudgetMeter>
  <div className="space-y-2">
    <div className="flex justify-between">
      <span>Monthly Budget</span>
      <span className="font-semibold">$450 / $500</span>
    </div>

    <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden">
      <div
        className="absolute h-full bg-gradient-to-r from-green-500 to-yellow-500"
        style={{ width: '90%' }}
      />
    </div>

    <div className="flex justify-between text-sm text-gray-600">
      <span>90% consumed</span>
      <span>8 days remaining</span>
    </div>

    {/* Alert indicators */}
    <div className="flex gap-1">
      <Badge variant="success">50%</Badge>
      <Badge variant="warning">80%</Badge>
      <Badge variant="danger">90%</Badge>
    </div>
  </div>
</BudgetMeter>
```

---

## Alert Workflows

### Threshold Alert Flow

1. **Query Executed** → Cost Tracked
2. **Budget Consumption View** → Refreshed
3. **Threshold Check** → 50%, 80%, 90%, 100%
4. **Alert Triggered** → If threshold crossed
5. **Multi-Channel Send** → Email + Slack + In-app
6. **Alert Logged** → budget_alerts table
7. **User Notified** → Dashboard badge/toast

### Hard Limit Enforcement Flow

1. **Query Requested** → Check budget before execution
2. **Budget Status** → Query `budget_consumption` view
3. **Hard Limit Reached?** → Block execution
4. **Return Error** → "Budget exceeded. Contact admin."
5. **Log Attempt** → Track blocked queries
6. **Alert Admin** → Immediate notification

### Soft Limit Warning Flow

1. **Query Requested** → Check budget
2. **Soft Limit Reached?** → Show warning modal
3. **User Decision** → Cancel or proceed with override
4. **Override Logged** → Track reason + timestamp
5. **Query Executed** → With overage flag
6. **Alert Sent** → Notify about override

---

## Testing Strategy

### Unit Tests
- Budget calculation logic
- Threshold detection
- Alert triggering conditions
- Enforcement mode behavior

### Integration Tests
- Budget creation flow
- Alert sending (email, Slack)
- Query blocking (hard limits)
- Warning display (soft limits)

### End-to-End Tests
- Set budget → Execute queries → Hit threshold → Receive alert
- Hard limit → Query blocked → Override request → Admin approval
- Multi-scope budgets (org + user) → Enforcement priority

---

## Success Criteria

Sprint 3 complete when:
- [ ] Budget configuration system working
- [ ] Real-time budget consumption tracking
- [ ] Email alerts sending at thresholds
- [ ] Slack integration functional
- [ ] Hard limit enforcement blocks queries
- [ ] Soft limit warnings display correctly
- [ ] Budget UI fully functional
- [ ] All tests passing
- [ ] Documentation complete

---

## Risks & Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Timezone handling for period boundaries | High | Use UTC consistently, display in user timezone |
| Concurrent queries exceeding budget | Medium | Use database transactions, check-then-set pattern |
| Alert spam (multiple threshold crossings) | Medium | Debounce alerts, once per threshold per period |
| Slack webhook reliability | Low | Retry logic, fallback to email |
| Email delivery delays | Low | Use reliable provider (Resend), log all attempts |

---

**Status**: 📋 Planned
**Created**: October 9, 2025
**Target Start**: After Sprint 2 completion
**Estimated Duration**: 7 days
**Blocking**: Production budget enforcement

**Last Updated**: October 9, 2025
