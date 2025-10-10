# Phase 13 Sprint 1: Cost Dashboard & Tracking

**Sprint Goal**: Implement comprehensive cost tracking and visualization for LLM API usage

**Duration**: 3 days

**Part of**: Phase 13 - Admin & Cost Management

---

## Overview

Enable admins to track, analyze, and understand their LLM API spending across all providers, users, and query types. This is the foundation for cost forecasting and budget management in future sprints.

---

## Features

### 1. Cost Tracking Infrastructure

**Database Schema**:
```sql
-- Cost tracking table
CREATE TABLE cost_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  query_id UUID REFERENCES llm_queries(id),
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  cost_usd DECIMAL(10, 6) NOT NULL,
  tokens_input INTEGER NOT NULL,
  tokens_output INTEGER NOT NULL,
  tokens_total INTEGER NOT NULL,
  query_type TEXT, -- 'stream', 'batch', 'single'
  query_category TEXT, -- 'brand_analysis', 'competitive_intel', etc.
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_cost_tracking_org ON cost_tracking(organization_id);
CREATE INDEX idx_cost_tracking_user ON cost_tracking(user_id);
CREATE INDEX idx_cost_tracking_provider ON cost_tracking(provider);
CREATE INDEX idx_cost_tracking_created ON cost_tracking(created_at);
CREATE INDEX idx_cost_tracking_query ON cost_tracking(query_id);

-- Cost aggregates table (for performance)
CREATE TABLE cost_aggregates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  period_type TEXT NOT NULL, -- 'hour', 'day', 'week', 'month'
  period_start TIMESTAMP NOT NULL,
  period_end TIMESTAMP NOT NULL,
  provider TEXT NOT NULL,
  total_cost_usd DECIMAL(10, 2) NOT NULL,
  total_queries INTEGER NOT NULL,
  total_tokens INTEGER NOT NULL,
  avg_cost_per_query DECIMAL(10, 6),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(organization_id, period_type, period_start, provider)
);

CREATE INDEX idx_cost_aggregates_org_period ON cost_aggregates(organization_id, period_type, period_start);
```

**RLS Policies**:
```sql
-- Cost tracking RLS
ALTER TABLE cost_tracking ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their org's cost data"
  ON cost_tracking FOR SELECT
  USING (
    organization_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert cost data"
  ON cost_tracking FOR INSERT
  WITH CHECK (true); -- Server-side only

-- Cost aggregates RLS
ALTER TABLE cost_aggregates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their org's aggregates"
  ON cost_aggregates FOR SELECT
  USING (
    organization_id IN (
      SELECT org_id FROM organization_members
      WHERE user_id = auth.uid()
    )
  );
```

**Database Functions**:
```sql
-- Get cost analytics
CREATE OR REPLACE FUNCTION get_cost_analytics(
  p_organization_id UUID,
  p_start_date TIMESTAMP,
  p_end_date TIMESTAMP,
  p_group_by TEXT DEFAULT 'day'
) RETURNS TABLE (
  period_start TIMESTAMP,
  provider TEXT,
  total_cost DECIMAL,
  total_queries INTEGER,
  total_tokens BIGINT,
  avg_cost_per_query DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    DATE_TRUNC(p_group_by, created_at) as period_start,
    provider,
    SUM(cost_usd) as total_cost,
    COUNT(*)::INTEGER as total_queries,
    SUM(tokens_total)::BIGINT as total_tokens,
    AVG(cost_usd) as avg_cost_per_query
  FROM cost_tracking
  WHERE organization_id = p_organization_id
    AND created_at BETWEEN p_start_date AND p_end_date
  GROUP BY DATE_TRUNC(p_group_by, created_at), provider
  ORDER BY period_start, provider;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get cost by user
CREATE OR REPLACE FUNCTION get_cost_by_user(
  p_organization_id UUID,
  p_start_date TIMESTAMP,
  p_end_date TIMESTAMP
) RETURNS TABLE (
  user_id UUID,
  user_email TEXT,
  total_cost DECIMAL,
  total_queries INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ct.user_id,
    u.email,
    SUM(ct.cost_usd) as total_cost,
    COUNT(*)::INTEGER as total_queries
  FROM cost_tracking ct
  JOIN auth.users u ON ct.user_id = u.id
  WHERE ct.organization_id = p_organization_id
    AND ct.created_at BETWEEN p_start_date AND p_end_date
  GROUP BY ct.user_id, u.email
  ORDER BY total_cost DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get cost by provider
CREATE OR REPLACE FUNCTION get_cost_by_provider(
  p_organization_id UUID,
  p_start_date TIMESTAMP,
  p_end_date TIMESTAMP
) RETURNS TABLE (
  provider TEXT,
  model TEXT,
  total_cost DECIMAL,
  total_queries INTEGER,
  avg_cost_per_query DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    provider,
    model,
    SUM(cost_usd) as total_cost,
    COUNT(*)::INTEGER as total_queries,
    AVG(cost_usd) as avg_cost_per_query
  FROM cost_tracking
  WHERE organization_id = p_organization_id
    AND created_at BETWEEN p_start_date AND p_end_date
  GROUP BY provider, model
  ORDER BY total_cost DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 2. Cost Calculation Service

**File**: `lib/services/cost-calculator.ts`

**Features**:
- Calculate cost based on provider pricing
- Token counting
- Cost estimation before execution
- Real-time cost tracking

### 3. Cost Tracking Service

**File**: `lib/services/cost-tracker.ts`

**Features**:
- Record costs after each query
- Aggregate costs periodically
- Query cost analytics
- Export cost data

### 4. Cost Dashboard UI

**File**: `app/dashboard/admin/costs/page.tsx`

**Components**:
- `CostOverviewCards` - Total spend, avg per query, trend
- `CostTrendsChart` - Line chart over time
- `CostBreakdownChart` - Pie/bar by provider
- `CostByUserTable` - User spending table
- `CostFilters` - Date range, provider, user filters

### 5. Server Actions

**File**: `app/actions/cost-analytics.ts`

**Actions**:
- `getCostOverview()` - Summary stats
- `getCostTrends()` - Time series data
- `getCostByProvider()` - Provider breakdown
- `getCostByUser()` - User breakdown
- `exportCostData()` - CSV export

---

## Implementation Order

### Day 1: Infrastructure
1. ✅ Create database migration
2. ✅ Create cost calculator service
3. ✅ Create cost tracker service
4. ✅ Write unit tests

### Day 2: Analytics & API
1. ✅ Create cost analytics server actions
2. ✅ Write database functions
3. ✅ Create cost export service
4. ✅ Write integration tests

### Day 3: Dashboard UI
1. ✅ Create cost dashboard page
2. ✅ Build overview cards component
3. ✅ Build cost trends chart
4. ✅ Build cost breakdown charts
5. ✅ Build cost by user table
6. ✅ Add filters and date ranges

---

## Technical Approach

### Cost Calculation

Provider pricing (as of Oct 2025):

```typescript
const PROVIDER_PRICING = {
  anthropic: {
    'claude-3-5-sonnet-20241022': {
      input: 3.00 / 1_000_000,  // $3 per 1M tokens
      output: 15.00 / 1_000_000, // $15 per 1M tokens
    },
    'claude-3-5-haiku-20241022': {
      input: 0.80 / 1_000_000,
      output: 4.00 / 1_000_000,
    },
  },
  openai: {
    'gpt-4o': {
      input: 2.50 / 1_000_000,
      output: 10.00 / 1_000_000,
    },
    'gpt-4o-mini': {
      input: 0.15 / 1_000_000,
      output: 0.60 / 1_000_000,
    },
  },
  google: {
    'gemini-2.0-flash-exp': {
      input: 0.00 / 1_000_000, // Free tier
      output: 0.00 / 1_000_000,
    },
  },
};
```

### Integration Points

**Existing Query Execution**:
```typescript
// In streaming service, batch service, etc.
async function executeQuery(query: string) {
  const result = await llmClient.query(query);

  // Track cost after execution
  await costTracker.recordCost({
    organizationId: org.id,
    userId: user.id,
    queryId: result.id,
    provider: 'anthropic',
    model: 'claude-3-5-sonnet-20241022',
    tokensInput: result.usage.input_tokens,
    tokensOutput: result.usage.output_tokens,
    tokensTotal: result.usage.input_tokens + result.usage.output_tokens,
  });

  return result;
}
```

---

## Success Criteria

- ✅ All query executions tracked with costs
- ✅ Real-time cost visibility in dashboard
- ✅ Cost breakdowns by provider, user, time period
- ✅ Accurate cost calculations matching provider pricing
- ✅ Performance: Dashboard loads in <2s
- ✅ 90%+ test coverage for cost services

---

## Files to Create

**Database**:
- `supabase/migrations/20251009000000_cost_tracking.sql`

**Services**:
- `lib/services/cost-calculator.ts`
- `lib/services/cost-tracker.ts`

**Server Actions**:
- `app/actions/cost-analytics.ts`

**UI Components**:
- `app/dashboard/admin/costs/page.tsx`
- `components/admin/costs/CostOverviewCards.tsx`
- `components/admin/costs/CostTrendsChart.tsx`
- `components/admin/costs/CostBreakdownChart.tsx`
- `components/admin/costs/CostByUserTable.tsx`
- `components/admin/costs/CostFilters.tsx`

**Tests**:
- `__tests__/services/cost-calculator.test.ts`
- `__tests__/services/cost-tracker.test.ts`
- `__tests__/actions/cost-analytics.test.ts`

---

## Next Sprints

**Sprint 2**: Cost Forecasting (3 days)
**Sprint 3**: Budget Management (2 days)
**Sprint 4**: User Management & Roles (7 days)
**Sprint 5**: Activity Audit Log (2 days)

---

**Status**: Ready to implement
**Estimated LOC**: ~1,800 lines
**Estimated Effort**: 3 days
