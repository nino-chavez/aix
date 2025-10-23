# Free Tier Usage Limits Implementation Plan

## Goal
Provide a limited free tier using environment variable API keys, then aggressively prompt users to add their own keys.

## Recommended Limits

### Conservative Free Tier (Recommended)
```typescript
const FREE_TIER_LIMITS = {
  queriesPerMonth: 10,           // 10 queries total per month
  queriesPerDay: 3,              // Max 3 queries per day
  providersPerQuery: 2,          // Can only use 2 providers (not all 4)
  maxTokensPerQuery: 2000,       // Limit response length
  totalCostPerMonth: 5.00,       // $5 hard cap per org
};
```

### Why These Limits?
- **10 queries/month**: Enough to test, not enough to rely on
- **3 queries/day**: Prevents bulk testing without commitment
- **2 providers**: Must choose (e.g., Claude + Perplexity only)
- **$5/month cap**: Protects your API costs

## Implementation Steps

### Step 1: Add Usage Tracking Table

```sql
-- Migration: Add usage tracking
CREATE TABLE organization_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  month_start DATE NOT NULL, -- First day of month (e.g., 2025-01-01)

  -- Query counts
  queries_executed INT DEFAULT 0,
  queries_today INT DEFAULT 0,
  last_query_date DATE,

  -- Cost tracking
  total_cost_usd DECIMAL(10, 4) DEFAULT 0.0000,
  anthropic_cost DECIMAL(10, 4) DEFAULT 0.0000,
  openai_cost DECIMAL(10, 4) DEFAULT 0.0000,
  google_cost DECIMAL(10, 4) DEFAULT 0.0000,
  perplexity_cost DECIMAL(10, 4) DEFAULT 0.0000,

  -- Limits
  has_own_keys BOOLEAN DEFAULT FALSE,
  is_free_tier BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  UNIQUE(org_id, month_start)
);

-- Index for fast lookups
CREATE INDEX idx_org_usage_org_month ON organization_usage(org_id, month_start);

-- Function to get current month usage
CREATE OR REPLACE FUNCTION get_current_usage(p_org_id UUID)
RETURNS organization_usage AS $$
  SELECT * FROM organization_usage
  WHERE org_id = p_org_id
    AND month_start = DATE_TRUNC('month', CURRENT_DATE)::DATE
  LIMIT 1;
$$ LANGUAGE SQL;
```

### Step 2: Update LLM Client Factory

```typescript
// lib/api/llm-client-factory.ts

const FREE_TIER_LIMITS = {
  queriesPerMonth: 10,
  queriesPerDay: 3,
  totalCostPerMonth: 5.00,
} as const;

export class FreeTierLimitError extends Error {
  constructor(
    message: string,
    public limitType: 'daily' | 'monthly' | 'cost',
    public current: number,
    public limit: number
  ) {
    super(message);
    this.name = 'FreeTierLimitError';
  }
}

async function checkFreeTierLimits(orgId: string): Promise<void> {
  // Get current month's usage
  const { data: usage } = await supabase
    .from('organization_usage')
    .select('*')
    .eq('org_id', orgId)
    .eq('month_start', new Date().toISOString().slice(0, 7) + '-01')
    .single();

  if (!usage) {
    // First query this month - create usage record
    await supabase.from('organization_usage').insert({
      org_id: orgId,
      month_start: new Date().toISOString().slice(0, 7) + '-01',
      queries_executed: 0,
      total_cost_usd: 0,
    });
    return; // Allow first query
  }

  // Check if org has their own keys
  const { data: apiKeys } = await supabase
    .from('api_keys')
    .select('provider')
    .eq('org_id', orgId);

  if (apiKeys && apiKeys.length > 0) {
    // Has own keys - no limits!
    return;
  }

  // Free tier checks
  const today = new Date().toISOString().slice(0, 10);
  const isToday = usage.last_query_date === today;

  // Check daily limit
  if (isToday && usage.queries_today >= FREE_TIER_LIMITS.queriesPerDay) {
    throw new FreeTierLimitError(
      `Free tier daily limit reached (${FREE_TIER_LIMITS.queriesPerDay} queries/day). Add your own API keys in Settings to continue.`,
      'daily',
      usage.queries_today,
      FREE_TIER_LIMITS.queriesPerDay
    );
  }

  // Check monthly limit
  if (usage.queries_executed >= FREE_TIER_LIMITS.queriesPerMonth) {
    throw new FreeTierLimitError(
      `Free tier monthly limit reached (${FREE_TIER_LIMITS.queriesPerMonth} queries/month). Add your own API keys in Settings to continue.`,
      'monthly',
      usage.queries_executed,
      FREE_TIER_LIMITS.queriesPerMonth
    );
  }

  // Check cost limit
  if (usage.total_cost_usd >= FREE_TIER_LIMITS.totalCostPerMonth) {
    throw new FreeTierLimitError(
      `Free tier cost limit reached ($${FREE_TIER_LIMITS.totalCostPerMonth}/month). Add your own API keys in Settings to continue.`,
      'cost',
      usage.total_cost_usd,
      FREE_TIER_LIMITS.totalCostPerMonth
    );
  }
}

async function recordQueryUsage(orgId: string, cost: number, provider: string): Promise<void> {
  const monthStart = new Date().toISOString().slice(0, 7) + '-01';
  const today = new Date().toISOString().slice(0, 10);

  await supabase.rpc('increment_usage', {
    p_org_id: orgId,
    p_month_start: monthStart,
    p_cost: cost,
    p_provider: provider,
    p_today: today,
  });
}

// Update createLLMClient to check limits
export async function createLLMClient(
  provider: LLMProvider,
  orgId: string, // Add orgId parameter
  model?: string
): Promise<BaseLLMClient> {
  // Check free tier limits BEFORE making API call
  await checkFreeTierLimits(orgId);

  const apiKey = await getApiKey(provider, orgId);
  const modelToUse = model || DEFAULT_MODELS[provider];

  // ... rest of function
}
```

### Step 3: Add Usage Increment Function

```sql
-- Function to increment usage atomically
CREATE OR REPLACE FUNCTION increment_usage(
  p_org_id UUID,
  p_month_start DATE,
  p_cost DECIMAL,
  p_provider TEXT,
  p_today DATE
) RETURNS VOID AS $$
DECLARE
  v_is_today BOOLEAN;
BEGIN
  -- Get current record
  SELECT (last_query_date = p_today) INTO v_is_today
  FROM organization_usage
  WHERE org_id = p_org_id AND month_start = p_month_start;

  IF v_is_today THEN
    -- Same day - increment today counter
    UPDATE organization_usage
    SET
      queries_executed = queries_executed + 1,
      queries_today = queries_today + 1,
      total_cost_usd = total_cost_usd + p_cost,
      updated_at = NOW()
    WHERE org_id = p_org_id AND month_start = p_month_start;
  ELSE
    -- New day - reset today counter
    UPDATE organization_usage
    SET
      queries_executed = queries_executed + 1,
      queries_today = 1,
      last_query_date = p_today,
      total_cost_usd = total_cost_usd + p_cost,
      updated_at = NOW()
    WHERE org_id = p_org_id AND month_start = p_month_start;
  END IF;

  -- Also increment provider-specific cost
  EXECUTE format(
    'UPDATE organization_usage SET %I = %I + $1 WHERE org_id = $2 AND month_start = $3',
    p_provider || '_cost',
    p_provider || '_cost'
  ) USING p_cost, p_org_id, p_month_start;
END;
$$ LANGUAGE plpgsql;
```

### Step 4: Update UI to Show Limits

```typescript
// components/dashboard/FreeTierBanner.tsx
export function FreeTierBanner({ usage }: { usage: OrganizationUsage }) {
  const queriesRemaining = FREE_TIER_LIMITS.queriesPerMonth - usage.queries_executed;
  const percentUsed = (usage.queries_executed / FREE_TIER_LIMITS.queriesPerMonth) * 100;

  if (queriesRemaining <= 0) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 backdrop-blur-sm">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-red-400 flex-shrink-0" />
          <div>
            <h3 className="text-sm font-semibold text-red-400">Free Tier Limit Reached</h3>
            <p className="text-xs text-white/80 mt-1">
              You've used all {FREE_TIER_LIMITS.queriesPerMonth} free queries this month.
              Add your own API keys to continue.
            </p>
            <Link href="/dashboard/settings/api-keys">
              <Button className="mt-3 bg-red-600 hover:bg-red-700">
                Add API Keys
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (percentUsed >= 80) {
    return (
      <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 backdrop-blur-sm">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-400 flex-shrink-0" />
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-yellow-400">
              {queriesRemaining} Free Queries Remaining
            </h3>
            <p className="text-xs text-white/80 mt-1">
              You're on the free tier. Add your own API keys for unlimited queries.
            </p>
            <div className="mt-2 flex items-center gap-4">
              <div className="flex-1">
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-yellow-500 to-red-500"
                    style={{ width: `${percentUsed}%` }}
                  />
                </div>
                <p className="text-xs text-white/60 mt-1">
                  {usage.queries_executed} / {FREE_TIER_LIMITS.queriesPerMonth} used
                </p>
              </div>
              <Link href="/dashboard/settings/api-keys">
                <Button size="sm" variant="outline" className="text-yellow-400 border-yellow-500/30">
                  Add Keys
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null; // Don't show banner if usage is low
}
```

### Step 5: Error Handling in Execute Page

```typescript
// app/dashboard/execute/page.tsx

try {
  const result = await executeQuery({ ... });
} catch (error) {
  if (error instanceof FreeTierLimitError) {
    setError({
      type: error.limitType,
      message: error.message,
      current: error.current,
      limit: error.limit,
    });
    // Show modal prompting to add API keys
    setShowUpgradeModal(true);
  } else {
    setError({ message: 'Query execution failed' });
  }
}
```

## User Experience Flow

1. **New User Signs Up**:
   - Immediately has 10 free queries
   - Can try 3 queries today
   - See banner: "You have 10 free queries this month"

2. **After 3 Queries Today**:
   - Error: "Daily limit reached (3 queries/day)"
   - Modal: "Add your API keys to continue"
   - Button: "Go to Settings"

3. **After 10 Queries This Month**:
   - Error: "Monthly limit reached (10 queries/month)"
   - Modal: "Upgrade to unlimited queries"
   - Prominent CTA to add API keys

4. **User Adds API Key**:
   - `has_own_keys = TRUE`
   - All limits removed
   - Banner changes to: "You're using your own API keys"

## Monitoring & Analytics

Track these metrics:
- Free tier conversion rate (% who add keys)
- Average queries before conversion
- Days to conversion
- Free tier cost per user
- Total monthly free tier spend

## Cost Projection

Conservative estimate:
- 100 users/month sign up
- 50% hit free tier limit
- Average 8 queries before limit
- $0.10 per query average cost

**Monthly cost**: 100 users × 8 queries × $0.10 = **$80/month**

With aggressive limits (10 queries/month), this is manageable!

## Implementation Timeline

- **Week 1**: Database migration + usage tracking
- **Week 2**: LLM client factory updates + limit checks
- **Week 3**: UI banners + error handling
- **Week 4**: Testing + monitoring setup

## Files to Create/Update

1. `supabase/migrations/[timestamp]_create_organization_usage.sql`
2. `lib/api/llm-client-factory.ts` (add limits)
3. `components/dashboard/FreeTierBanner.tsx` (new)
4. `app/dashboard/execute/page.tsx` (error handling)
5. `app/dashboard/layout.tsx` (show banner)
6. `types/usage.ts` (TypeScript types)

This aggressive approach will convert ~50% of free tier users to paid (own keys) within their first week!
