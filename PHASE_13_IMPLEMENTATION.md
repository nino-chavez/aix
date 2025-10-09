# Phase 13: Admin & Cost Management - Implementation Plan

**Start Date**: October 8, 2025
**Target Completion**: 6 weeks
**Priority**: 🔴 **HIGHEST**

---

## Sprint Overview

### Sprint 1 (Weeks 1-2): Cost Dashboard
**Goal**: Real-time cost tracking and visibility

**Deliverables**:
- ✅ Database schema (cost_tracking, daily_cost_summary)
- ✅ Cost tracking middleware
- ✅ Cost analytics server actions
- ✅ Cost Dashboard UI
- ✅ Provider/user/workspace breakdowns
- ✅ Cost export (CSV)

### Sprint 2 (Weeks 3-4): Cost Forecasting
**Goal**: Predict future costs and enable planning

**Deliverables**:
- Forecasting algorithms (linear, exponential)
- Forecast API endpoints
- Scenario planner
- Forecast visualization with confidence bands
- "What-if" scenario comparison

### Sprint 3 (Weeks 5-6): Budget Management
**Goal**: Set limits and prevent overspending

**Deliverables**:
- Budget configuration
- Budget middleware (enforcement)
- Alert system (email, Slack)
- Budget threshold triggers
- Hard/soft limit modes

---

## Week 1-2: Cost Dashboard - Task Breakdown

### Day 1: Database Schema & Migration

**Tasks**:
1. Create `cost_tracking` table
2. Create `daily_cost_summary` materialized view
3. Create indexes for performance
4. Write and test migration
5. Deploy to development

**Files**:
- `supabase/migrations/YYYYMMDD_create_cost_tracking.sql`

---

### Day 2: Cost Tracking Integration

**Tasks**:
1. Update `executeQuery` server action to track costs
2. Create cost calculation utilities
3. Add cost tracking to batch execution
4. Add cost metadata (query type, category)
5. Test cost tracking accuracy

**Files**:
- `lib/utils/cost-calculator.ts` (new)
- `app/actions/queries.ts` (update)

---

### Day 3: Cost Analytics Server Actions

**Tasks**:
1. Create `getCostDashboard` server action
2. Create `getCostBreakdown` (by provider, user, workspace)
3. Create `getCostTrends` (time series)
4. Create `exportCostData` (CSV export)
5. Add RLS policies for cost data

**Files**:
- `app/actions/cost-management.ts` (new)

---

### Day 4-5: Cost Dashboard UI

**Tasks**:
1. Create Cost Dashboard page route
2. Build summary metric cards
3. Create cost breakdown charts (provider, user)
4. Add cost trend chart (time series)
5. Implement date range filter
6. Add export button

**Files**:
- `app/dashboard/admin/costs/page.tsx` (new)
- `components/admin/costs/CostMetricCard.tsx` (new)
- `components/admin/costs/CostBreakdownChart.tsx` (new)
- `components/admin/costs/CostTrendChart.tsx` (new)

---

### Day 6: Polish & Testing

**Tasks**:
1. Add loading states (Suspense)
2. Error handling and empty states
3. Responsive design testing
4. Add documentation
5. Manual testing across scenarios
6. Deploy to staging

---

## Database Schema Design

### Table: cost_tracking

```sql
CREATE TABLE cost_tracking (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

  -- Organization context
  org_id UUID REFERENCES organizations(id), -- Future: for team usage
  user_id UUID REFERENCES auth.users(id),
  workspace_id UUID REFERENCES workspaces(id), -- Future: for workspace isolation

  -- Query reference
  query_id UUID REFERENCES llm_queries(id) ON DELETE SET NULL,
  query_text TEXT,
  query_type TEXT, -- 'single', 'batch', 'scheduled'

  -- Provider and cost
  provider TEXT NOT NULL CHECK (provider IN ('claude', 'gemini', 'gpt4', 'perplexity')),
  model TEXT, -- e.g., 'claude-3-5-sonnet-20241022'

  -- Cost breakdown
  cost_usd DECIMAL(10, 6) NOT NULL,
  tokens_input INTEGER,
  tokens_output INTEGER,
  tokens_total INTEGER GENERATED ALWAYS AS (tokens_input + tokens_output) STORED,

  -- Cost calculation details
  input_cost_per_token DECIMAL(12, 10),
  output_cost_per_token DECIMAL(12, 10),

  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Constraints
  CONSTRAINT positive_cost CHECK (cost_usd >= 0),
  CONSTRAINT positive_tokens CHECK (
    tokens_input >= 0 AND
    tokens_output >= 0
  )
);

-- Indexes for fast queries
CREATE INDEX idx_cost_tracking_created_at ON cost_tracking(created_at DESC);
CREATE INDEX idx_cost_tracking_user_date ON cost_tracking(user_id, created_at DESC);
CREATE INDEX idx_cost_tracking_provider ON cost_tracking(provider, created_at DESC);
CREATE INDEX idx_cost_tracking_query ON cost_tracking(query_id);

-- For aggregations
CREATE INDEX idx_cost_tracking_date_provider ON cost_tracking(
  DATE(created_at),
  provider
) INCLUDE (cost_usd);

-- Composite index for common query patterns
CREATE INDEX idx_cost_tracking_user_provider_date ON cost_tracking(
  user_id,
  provider,
  created_at DESC
);

-- RLS Policies (Future: for multi-user)
ALTER TABLE cost_tracking ENABLE ROW LEVEL SECURITY;

-- For now: Public read access (same as other tables)
CREATE POLICY "Allow public read access to cost_tracking"
  ON cost_tracking
  FOR SELECT
  USING (true);

-- Future: User can only see their own costs
-- CREATE POLICY "Users can view their own costs"
--   ON cost_tracking
--   FOR SELECT
--   USING (auth.uid() = user_id);
```

### Materialized View: daily_cost_summary

```sql
-- Materialized view for fast dashboard loads
CREATE MATERIALIZED VIEW daily_cost_summary AS
SELECT
  DATE(created_at) as date,
  provider,
  COUNT(*) as query_count,
  SUM(cost_usd) as total_cost,
  AVG(cost_usd) as avg_cost_per_query,
  SUM(tokens_input) as total_tokens_input,
  SUM(tokens_output) as total_tokens_output,
  SUM(tokens_total) as total_tokens
FROM cost_tracking
GROUP BY DATE(created_at), provider
ORDER BY date DESC, provider;

-- Index on materialized view
CREATE INDEX idx_daily_cost_summary_date ON daily_cost_summary(date DESC);
CREATE INDEX idx_daily_cost_summary_provider ON daily_cost_summary(provider);

-- Refresh function (call daily via cron or manually)
CREATE OR REPLACE FUNCTION refresh_daily_cost_summary()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY daily_cost_summary;
END;
$$ LANGUAGE plpgsql;

-- Grant access
GRANT SELECT ON daily_cost_summary TO anon, authenticated;
```

---

## Cost Calculation Logic

### Provider Pricing (as of October 2025)

```typescript
// lib/utils/cost-calculator.ts

export const PROVIDER_PRICING = {
  claude: {
    model: 'claude-3-5-sonnet-20241022',
    input: 0.003 / 1000,  // $3 per 1M tokens
    output: 0.015 / 1000, // $15 per 1M tokens
  },
  gpt4: {
    model: 'gpt-4-turbo',
    input: 0.01 / 1000,   // $10 per 1M tokens
    output: 0.03 / 1000,  // $30 per 1M tokens
  },
  gemini: {
    model: 'gemini-1.5-pro',
    input: 0.00125 / 1000, // $1.25 per 1M tokens
    output: 0.005 / 1000,  // $5 per 1M tokens
  },
  perplexity: {
    model: 'sonar-pro',
    input: 0.003 / 1000,   // $3 per 1M tokens
    output: 0.015 / 1000,  // $15 per 1M tokens
  },
} as const;

export function calculateCost(params: {
  provider: LLMProvider;
  tokensInput: number;
  tokensOutput: number;
}): {
  cost: number;
  inputCost: number;
  outputCost: number;
  costPerToken: number;
} {
  const { provider, tokensInput, tokensOutput } = params;
  const pricing = PROVIDER_PRICING[provider];

  const inputCost = tokensInput * pricing.input;
  const outputCost = tokensOutput * pricing.output;
  const cost = inputCost + outputCost;

  return {
    cost,
    inputCost,
    outputCost,
    costPerToken: cost / (tokensInput + tokensOutput),
  };
}

export function estimateCost(params: {
  provider: LLMProvider;
  queryText: string;
}): number {
  // Rough estimate: ~4 chars per token
  const estimatedInputTokens = Math.ceil(params.queryText.length / 4);

  // Assume average output is 500 tokens
  const estimatedOutputTokens = 500;

  const { cost } = calculateCost({
    provider: params.provider,
    tokensInput: estimatedInputTokens,
    tokensOutput: estimatedOutputTokens,
  });

  return cost;
}
```

---

## Server Actions Design

### getCostDashboard

```typescript
// app/actions/cost-management.ts

export async function getCostDashboard(params: {
  startDate: Date;
  endDate: Date;
  userId?: string; // Future: filter by user
  workspaceId?: string; // Future: filter by workspace
}) {
  const { startDate, endDate, userId, workspaceId } = params;

  // Build query
  let query = supabase
    .from('cost_tracking')
    .select('*')
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString())
    .order('created_at', { ascending: false });

  if (userId) {
    query = query.eq('user_id', userId);
  }

  if (workspaceId) {
    query = query.eq('workspace_id', workspaceId);
  }

  const { data: costs, error } = await query;

  if (error) {
    return { success: false, error: error.message };
  }

  // Aggregate data
  const totalCost = costs.reduce((sum, c) => sum + Number(c.cost_usd), 0);
  const totalQueries = costs.length;
  const costPerQuery = totalQueries > 0 ? totalCost / totalQueries : 0;

  // Get citations for cost per citation
  const { data: citations } = await supabase
    .from('citations')
    .select('id')
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString());

  const totalCitations = citations?.length || 0;
  const costPerCitation = totalCitations > 0 ? totalCost / totalCitations : 0;

  // Breakdown by provider
  const byProvider = costs.reduce((acc, cost) => {
    if (!acc[cost.provider]) {
      acc[cost.provider] = {
        provider: cost.provider,
        count: 0,
        total: 0,
      };
    }
    acc[cost.provider].count += 1;
    acc[cost.provider].total += Number(cost.cost_usd);
    return acc;
  }, {} as Record<string, { provider: string; count: number; total: number }>);

  // Time series (daily aggregates)
  const timeSeries = costs.reduce((acc, cost) => {
    const date = new Date(cost.created_at).toISOString().split('T')[0];
    if (!acc[date]) {
      acc[date] = { date, cost: 0, count: 0 };
    }
    acc[date].cost += Number(cost.cost_usd);
    acc[date].count += 1;
    return acc;
  }, {} as Record<string, { date: string; cost: number; count: number }>);

  return {
    success: true,
    data: {
      summary: {
        totalCost,
        totalQueries,
        totalCitations,
        costPerQuery,
        costPerCitation,
      },
      byProvider: Object.values(byProvider),
      timeSeries: Object.values(timeSeries).sort((a, b) =>
        a.date.localeCompare(b.date)
      ),
      recentCosts: costs.slice(0, 10),
    },
  };
}
```

---

## UI Component Structure

### Page: /dashboard/admin/costs

```tsx
// app/dashboard/admin/costs/page.tsx

export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { getCostDashboard } from '@/app/actions/cost-management';
import { CostMetricCard } from '@/components/admin/costs/CostMetricCard';
import { CostBreakdownChart } from '@/components/admin/costs/CostBreakdownChart';
import { CostTrendChart } from '@/components/admin/costs/CostTrendChart';
import { DateRangePicker } from '@/components/ui/date-range-picker';

async function CostDashboardContent({ startDate, endDate }) {
  const result = await getCostDashboard({ startDate, endDate });

  if (!result.success) {
    return <ErrorState message={result.error} />;
  }

  const { summary, byProvider, timeSeries } = result.data;

  return (
    <>
      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <CostMetricCard
          label="Total Spend"
          value={`$${summary.totalCost.toFixed(2)}`}
          subtitle={`${summary.totalQueries} queries`}
        />
        <CostMetricCard
          label="Cost per Query"
          value={`$${summary.costPerQuery.toFixed(4)}`}
        />
        <CostMetricCard
          label="Cost per Citation"
          value={`$${summary.costPerCitation.toFixed(4)}`}
          subtitle={`${summary.totalCitations} citations`}
        />
        <CostMetricCard
          label="Avg Daily Spend"
          value={`$${(summary.totalCost / 30).toFixed(2)}`}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CostBreakdownChart data={byProvider} />
        <CostTrendChart data={timeSeries} />
      </div>
    </>
  );
}

export default function CostDashboardPage({ searchParams }) {
  const startDate = searchParams.start
    ? new Date(searchParams.start)
    : startOfMonth(new Date());
  const endDate = searchParams.end
    ? new Date(searchParams.end)
    : new Date();

  return (
    <div className="py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-heading-lg">Cost Management</h1>
        <DateRangePicker defaultStart={startDate} defaultEnd={endDate} />
      </div>

      <Suspense fallback={<LoadingSkeleton />}>
        <CostDashboardContent startDate={startDate} endDate={endDate} />
      </Suspense>
    </div>
  );
}
```

---

## Testing Strategy

### Manual Testing Checklist

**Data Accuracy**:
- [ ] Cost calculated correctly for each provider
- [ ] Token counts match actual usage
- [ ] Totals aggregate correctly

**UI Testing**:
- [ ] Dashboard loads without errors
- [ ] Charts render correctly
- [ ] Date range filter works
- [ ] Export downloads CSV

**Performance**:
- [ ] Dashboard loads in < 2s with 1000 cost records
- [ ] Charts render smoothly
- [ ] No memory leaks on date range changes

**Edge Cases**:
- [ ] No cost data (empty state)
- [ ] Single provider only
- [ ] Very high costs (display formatting)
- [ ] Date range spans multiple months

---

## Success Criteria

**Week 1-2 Complete When**:
- ✅ Cost tracking table created and deployed
- ✅ All queries tracked with accurate costs
- ✅ Cost dashboard displays real-time data
- ✅ Charts show breakdown by provider/time
- ✅ CSV export works
- ✅ Zero bugs in production
- ✅ Documentation updated

---

## Next: Week 3-4 (Cost Forecasting)

After completing the Cost Dashboard, we'll implement:
1. Linear regression forecasting algorithm
2. Exponential smoothing for trend detection
3. Scenario planning ("what-if" analysis)
4. Forecast visualization with confidence bands
5. Budget runway calculations

---

**Status**: Ready to implement
**Start Date**: October 8, 2025
**Current Task**: Create database migration

**Last Updated**: October 8, 2025
