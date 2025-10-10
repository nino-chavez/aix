# Admin Features Specification - Cost Management & Usage Analytics

**Priority**: 🔴 **PHASE 13 - IMMEDIATE** (Next 1-2 months)
**Date**: October 8, 2025

---

## Executive Summary

Admin-type features for cost prediction, forecasting, and review are the **highest priority** features for the platform. These address the primary pain point preventing team adoption: unpredictable and uncontrollable costs.

**Business Impact**:
- Unblocks team/enterprise usage (currently single-user)
- Enables budget planning and justification
- Prevents cost overruns
- Provides ROI visibility

---

## Feature 1: Cost Dashboard

### Overview
Real-time cost tracking and visualization dashboard giving admins complete visibility into spending.

### User Stories
1. "As an admin, I want to see exactly how much I'm spending on LLM API calls, broken down by provider, user, and query type."
2. "As a business owner, I want to know our cost per citation so I can calculate ROI."
3. "As a finance manager, I want to export cost data for budget reconciliation."

### Features

#### 1.1 Real-Time Cost Tracking
**Display**:
- Current month spend vs. budget
- Today's spend (running total)
- Cost velocity ($/hour, $/day trend)
- Projected month-end spend

**UI Component**:
```tsx
<CostDashboard>
  <MetricCard
    label="Month-to-Date Spend"
    value="$247.82"
    budget="$500.00"
    percentUsed={49.6}
    velocity="+$8.50/day"
    projected="$495.00"
  />
</CostDashboard>
```

#### 1.2 Cost Breakdown & Attribution
**Dimensions**:
- **By Provider**: Claude ($120), GPT-4 ($80), Gemini ($30), Perplexity ($18)
- **By User**: john@company.com ($150), sarah@company.com ($98)
- **By Query Type**: Competitive analysis ($100), Content research ($80), etc.
- **By Workspace**: Blog content ($120), Product pages ($80)
- **By Time**: Daily, weekly, monthly aggregates

**Visualization**:
- Stacked area chart (cost over time by provider)
- Pie chart (cost distribution)
- Bar chart (cost by user/workspace)

#### 1.3 Cost Efficiency Metrics
**Calculated KPIs**:
- **Cost per Query**: Total spend / total queries
- **Cost per Citation**: Total spend / total citations
- **Cost per Insight**: Total spend / actionable insights
- **Provider ROI**: Citations/$ for each provider

**Example Display**:
```
Claude:    $0.042/query, $0.28/citation, 6.7 citations/$ (Best)
GPT-4:     $0.038/query, $0.31/citation, 6.1 citations/$
Gemini:    $0.025/query, $0.35/citation, 5.2 citations/$
Perplexity: $0.030/query, $0.33/citation, 5.8 citations/$
```

#### 1.4 Cost Trends & Anomalies
**Features**:
- 30-day cost trend (smoothed moving average)
- Week-over-week change percentage
- Anomaly detection (e.g., "Spend 3x higher than usual on 10/5")
- Cost spike investigations (drill down to root cause)

### Technical Implementation

#### Database Schema
```sql
CREATE TABLE cost_tracking (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organizations(id),
  user_id UUID REFERENCES auth.users(id),
  workspace_id UUID REFERENCES workspaces(id),

  -- Query details
  query_id UUID REFERENCES llm_queries(id),
  provider TEXT NOT NULL,
  query_type TEXT, -- 'competitive', 'research', 'monitoring'

  -- Cost details
  cost_usd DECIMAL(10, 4) NOT NULL,
  tokens_input INTEGER,
  tokens_output INTEGER,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  metadata JSONB -- additional context
);

-- Indexes for fast queries
CREATE INDEX idx_cost_tracking_org_date ON cost_tracking(org_id, created_at DESC);
CREATE INDEX idx_cost_tracking_user ON cost_tracking(user_id, created_at DESC);
CREATE INDEX idx_cost_tracking_provider ON cost_tracking(provider, created_at DESC);

-- Materialized view for fast dashboard loads
CREATE MATERIALIZED VIEW daily_cost_summary AS
SELECT
  org_id,
  DATE(created_at) as date,
  provider,
  COUNT(*) as query_count,
  SUM(cost_usd) as total_cost,
  AVG(cost_usd) as avg_cost,
  SUM(tokens_input) as total_tokens_input,
  SUM(tokens_output) as total_tokens_output
FROM cost_tracking
GROUP BY org_id, DATE(created_at), provider;

-- Refresh daily
CREATE INDEX ON daily_cost_summary(org_id, date DESC);
```

#### Server Actions
```typescript
// app/actions/cost-management.ts

export async function getCostDashboard(params: {
  orgId: string;
  startDate: Date;
  endDate: Date;
}) {
  const { orgId, startDate, endDate } = params;

  // Get current period costs
  const currentCosts = await supabase
    .from('cost_tracking')
    .select('*')
    .eq('org_id', orgId)
    .gte('created_at', startDate.toISOString())
    .lte('created_at', endDate.toISOString());

  // Aggregate by provider
  const byProvider = aggregateCosts(currentCosts.data, 'provider');

  // Aggregate by user
  const byUser = aggregateCosts(currentCosts.data, 'user_id');

  // Calculate metrics
  const totalCost = sum(currentCosts.data, 'cost_usd');
  const totalQueries = currentCosts.data.length;
  const costPerQuery = totalCost / totalQueries;

  // Get citations for cost per citation
  const citations = await getCitationCount(orgId, startDate, endDate);
  const costPerCitation = totalCost / citations;

  // Detect anomalies
  const anomalies = await detectCostAnomalies(orgId, currentCosts.data);

  return {
    totalCost,
    costPerQuery,
    costPerCitation,
    byProvider,
    byUser,
    anomalies,
    trends: calculateTrends(currentCosts.data),
  };
}
```

#### UI Component
```tsx
// app/dashboard/admin/costs/page.tsx

export default async function CostDashboardPage() {
  const orgId = await getOrgId();
  const costData = await getCostDashboard({
    orgId,
    startDate: startOfMonth(new Date()),
    endDate: new Date(),
  });

  return (
    <div className="space-y-6">
      <h1>Cost Management</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          label="Total Spend (MTD)"
          value={formatCurrency(costData.totalCost)}
          trend={costData.trends.monthOverMonth}
        />
        <MetricCard
          label="Cost per Query"
          value={formatCurrency(costData.costPerQuery)}
        />
        <MetricCard
          label="Cost per Citation"
          value={formatCurrency(costData.costPerCitation)}
        />
        <MetricCard
          label="Projected Month-End"
          value={formatCurrency(costData.projected)}
        />
      </div>

      {/* Cost Breakdown Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Cost by Provider</CardTitle>
        </CardHeader>
        <CardContent>
          <CostTrendChart data={costData.byProvider} />
        </CardContent>
      </Card>

      {/* Anomalies */}
      {costData.anomalies.length > 0 && (
        <Alert variant="warning">
          <AlertTitle>Cost Anomalies Detected</AlertTitle>
          <AlertDescription>
            {costData.anomalies.map(a => (
              <div key={a.date}>{a.message}</div>
            ))}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
```

---

## Feature 2: Cost Forecasting & Prediction

### Overview
Predict future costs based on usage patterns to enable proactive budget planning.

### User Stories
1. "As an admin, I want to know how much we'll spend next month so I can budget appropriately."
2. "As a CFO, I want to see cost projections for Q4 to allocate budget across teams."
3. "As a product manager, I want to predict costs if we 10x our query volume."

### Features

#### 2.1 Time Series Forecasting
**Algorithm Options**:
1. **Linear Regression** (Simple, fast, good for steady growth)
2. **Exponential Smoothing** (Handles trends and seasonality)
3. **ARIMA** (Advanced, best for complex patterns)

**Forecast Periods**:
- Next 7 days
- Next 30 days
- Next 90 days
- Next 12 months (quarterly aggregates)

**Output**:
- Point estimate (expected value)
- Confidence intervals (80%, 95%)
- Trend direction and strength
- Seasonal factors (if detected)

#### 2.2 Scenario Planning
**"What-If" Scenarios**:
- "What if we double query volume?"
- "What if we switch all queries to cheaper provider?"
- "What if we add 5 more team members?"
- "What if we enable scheduled queries (10x volume)?"

**UI**:
```tsx
<ScenarioPlanner>
  <Scenario name="Current Trajectory">
    <Forecast
      baselineCost={500}
      projectedCost={520}
      confidence={[480, 560]}
    />
  </Scenario>

  <Scenario name="Double Volume">
    <Forecast
      baselineCost={500}
      projectedCost={1040}
      confidence={[960, 1120]}
      change="+108%"
    />
  </Scenario>
</ScenarioPlanner>
```

#### 2.3 Budget Runway
**Calculate**:
- Days until budget exhausted (at current burn rate)
- Weeks until next budget threshold
- Suggested budget for next month

**Example**:
```
Current burn rate: $18.50/day
Budget remaining: $252.18
Runway: 13.6 days

Recommendation: Increase monthly budget to $600 for safety margin
```

### Technical Implementation

#### Forecasting Algorithm
```typescript
// lib/forecasting/cost-forecast.ts

interface ForecastResult {
  date: Date;
  predicted_cost: number;
  confidence_lower: number;
  confidence_upper: number;
  model_type: 'linear' | 'exponential' | 'arima';
}

export async function forecastCosts(params: {
  orgId: string;
  lookbackDays: number;
  forecastDays: number;
  model?: 'auto' | 'linear' | 'exponential';
}): Promise<ForecastResult[]> {
  const { orgId, lookbackDays, forecastDays, model = 'auto' } = params;

  // Get historical data
  const history = await getDailyCosts(orgId, lookbackDays);

  // Choose best model if auto
  const selectedModel = model === 'auto'
    ? selectBestModel(history)
    : model;

  // Generate forecast
  switch (selectedModel) {
    case 'linear':
      return linearForecast(history, forecastDays);
    case 'exponential':
      return exponentialForecast(history, forecastDays);
    default:
      return linearForecast(history, forecastDays);
  }
}

function linearForecast(
  history: DailyCost[],
  forecastDays: number
): ForecastResult[] {
  // Simple linear regression
  const x = history.map((_, i) => i);
  const y = history.map(d => d.cost);

  const { slope, intercept } = linearRegression(x, y);
  const stdError = calculateStandardError(x, y, slope, intercept);

  // Generate predictions
  const results: ForecastResult[] = [];
  const n = history.length;

  for (let i = 0; i < forecastDays; i++) {
    const dayIndex = n + i;
    const predicted = slope * dayIndex + intercept;

    // Confidence interval (95% = 1.96 * std error)
    const margin = 1.96 * stdError;

    results.push({
      date: addDays(history[n-1].date, i + 1),
      predicted_cost: predicted,
      confidence_lower: Math.max(0, predicted - margin),
      confidence_upper: predicted + margin,
      model_type: 'linear',
    });
  }

  return results;
}

function exponentialForecast(
  history: DailyCost[],
  forecastDays: number
): ForecastResult[] {
  // Exponential smoothing (Holt's method for trend)
  const alpha = 0.3; // smoothing parameter
  const beta = 0.1;  // trend parameter

  let level = history[0].cost;
  let trend = 0;

  // Fit model to history
  for (let i = 1; i < history.length; i++) {
    const prevLevel = level;
    level = alpha * history[i].cost + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }

  // Generate forecast
  const results: ForecastResult[] = [];

  for (let i = 0; i < forecastDays; i++) {
    const predicted = level + (i + 1) * trend;

    // Confidence interval widens with forecast horizon
    const margin = 1.96 * calculateForecastError(history) * Math.sqrt(i + 1);

    results.push({
      date: addDays(history[history.length-1].date, i + 1),
      predicted_cost: predicted,
      confidence_lower: Math.max(0, predicted - margin),
      confidence_upper: predicted + margin,
      model_type: 'exponential',
    });
  }

  return results;
}
```

#### Scenario Simulation
```typescript
// lib/forecasting/scenario-planner.ts

interface Scenario {
  name: string;
  assumptions: {
    query_volume_multiplier?: number;
    provider_mix_change?: Record<LLMProvider, number>;
    new_users?: number;
    scheduled_queries_enabled?: boolean;
  };
}

export async function simulateScenario(
  orgId: string,
  baseline: ForecastResult[],
  scenario: Scenario
): Promise<ForecastResult[]> {
  const { assumptions } = scenario;

  // Apply multipliers to baseline forecast
  return baseline.map(forecast => {
    let adjustedCost = forecast.predicted_cost;

    // Volume multiplier
    if (assumptions.query_volume_multiplier) {
      adjustedCost *= assumptions.query_volume_multiplier;
    }

    // Provider mix change (if they switch to cheaper/expensive provider)
    if (assumptions.provider_mix_change) {
      const costChange = calculateProviderMixImpact(assumptions.provider_mix_change);
      adjustedCost *= (1 + costChange);
    }

    // New users (assume avg user cost)
    if (assumptions.new_users) {
      const avgUserCost = await getAvgUserCost(orgId);
      adjustedCost += assumptions.new_users * avgUserCost;
    }

    return {
      ...forecast,
      predicted_cost: adjustedCost,
      confidence_lower: adjustedCost * 0.85,
      confidence_upper: adjustedCost * 1.15,
    };
  });
}
```

---

## Feature 3: Budget Management & Alerts

### Overview
Set spending limits and get alerted before exceeding budget.

### User Stories
1. "As an admin, I want to set a $500/month budget cap and automatically pause queries if we exceed it."
2. "As a team lead, I want to allocate $100/month per team member and get alerts when they're at 80%."
3. "As a CFO, I want to be notified the moment we hit our quarterly budget."

### Features

#### 3.1 Budget Configuration
**Budget Types**:
- **Organization Budget**: Total spend cap for entire org
- **Workspace Budget**: Cap per workspace/project
- **User Budget**: Cap per individual user
- **Provider Budget**: Cap per LLM provider

**Time Periods**:
- Daily
- Weekly
- Monthly
- Quarterly
- Annual

**Example Config**:
```tsx
<BudgetConfig>
  <Budget
    scope="organization"
    period="monthly"
    amount={500}
    enforce={true}
  />

  <Budget
    scope="user"
    userId="john@company.com"
    period="monthly"
    amount={100}
    enforce={false}
  />
</BudgetConfig>
```

#### 3.2 Alert Thresholds
**Trigger Alerts At**:
- 50% of budget consumed
- 80% of budget consumed
- 90% of budget consumed
- 100% of budget consumed (hard limit)

**Alert Channels**:
- In-app notification
- Email
- Slack webhook
- SMS (premium feature)

**Alert Content**:
```
Subject: Budget Alert - 80% Consumed

You've used $400 of your $500 monthly budget (80%).
At your current burn rate ($18.50/day), you'll hit your limit in 5.4 days.

Actions:
- Review spend: [Link]
- Increase budget: [Link]
- Optimize costs: [Link]
```

#### 3.3 Budget Enforcement
**Hard Limit Mode**:
- When budget reached, **block** new query executions
- Display "Budget Exceeded" error
- Require admin action to increase budget or reset

**Soft Limit Mode**:
- When budget reached, **allow** queries but send alerts
- Track overage amount
- Show warning before each query

**UI Warning**:
```tsx
<Alert variant="warning">
  <AlertTitle>Budget Limit Reached</AlertTitle>
  <AlertDescription>
    You've reached your $500 monthly budget.
    This query will cost ~$0.05 and exceed your limit.
    Continue anyway?
  </AlertDescription>
  <AlertActions>
    <Button variant="outline">Cancel</Button>
    <Button>Proceed (+$0.05 overage)</Button>
  </AlertActions>
</Alert>
```

### Technical Implementation

#### Database Schema
```sql
CREATE TABLE budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL REFERENCES organizations(id),

  -- Scope
  scope TEXT NOT NULL CHECK (scope IN ('org', 'workspace', 'user', 'provider')),
  scope_id TEXT, -- workspace_id, user_id, or provider name

  -- Budget details
  period TEXT NOT NULL CHECK (period IN ('daily', 'weekly', 'monthly', 'quarterly', 'annual')),
  amount_usd DECIMAL(10, 2) NOT NULL,

  -- Enforcement
  enforce_hard_limit BOOLEAN DEFAULT false,
  alert_thresholds DECIMAL[] DEFAULT ARRAY[0.5, 0.8, 0.9, 1.0],
  alert_channels TEXT[] DEFAULT ARRAY['email'],

  -- Status
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_budgets_org ON budgets(org_id, is_active);
CREATE INDEX idx_budgets_scope ON budgets(scope, scope_id);

-- Track budget consumption
CREATE TABLE budget_consumption (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  budget_id UUID NOT NULL REFERENCES budgets(id),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  consumed_usd DECIMAL(10, 4) DEFAULT 0,
  last_alert_threshold DECIMAL,
  last_updated TIMESTAMP DEFAULT NOW()
);
```

#### Budget Check Middleware
```typescript
// lib/middleware/budget-check.ts

export async function checkBudgetBeforeQuery(params: {
  orgId: string;
  userId: string;
  workspaceId?: string;
  provider: LLMProvider;
  estimatedCost: number;
}): Promise<{ allowed: boolean; reason?: string; budget?: Budget }> {

  const { orgId, userId, workspaceId, provider, estimatedCost } = params;

  // Get all applicable budgets
  const budgets = await getActiveBudgets({
    orgId,
    scopes: [
      { type: 'org', id: orgId },
      { type: 'user', id: userId },
      { type: 'workspace', id: workspaceId },
      { type: 'provider', id: provider },
    ],
  });

  // Check each budget
  for (const budget of budgets) {
    const consumption = await getCurrentConsumption(budget);
    const remaining = budget.amount_usd - consumption.consumed_usd;

    // Check if this query would exceed budget
    if (estimatedCost > remaining) {
      if (budget.enforce_hard_limit) {
        return {
          allowed: false,
          reason: `Would exceed ${budget.scope} budget ($${budget.amount_usd}/month). $${remaining} remaining.`,
          budget,
        };
      } else {
        // Soft limit - allow but alert
        await sendBudgetAlert(budget, consumption, 'exceeded');
      }
    }

    // Check alert thresholds
    const percentUsed = consumption.consumed_usd / budget.amount_usd;
    const nextThreshold = budget.alert_thresholds.find(
      t => t > (consumption.last_alert_threshold || 0) && t <= percentUsed
    );

    if (nextThreshold) {
      await sendBudgetAlert(budget, consumption, nextThreshold);
      await updateLastAlertThreshold(budget.id, nextThreshold);
    }
  }

  return { allowed: true };
}
```

#### Alert System
```typescript
// lib/alerts/budget-alerts.ts

export async function sendBudgetAlert(
  budget: Budget,
  consumption: BudgetConsumption,
  threshold: number | 'exceeded'
) {
  const percentUsed = consumption.consumed_usd / budget.amount_usd;
  const remaining = budget.amount_usd - consumption.consumed_usd;

  const subject = threshold === 'exceeded'
    ? 'Budget Exceeded'
    : `Budget Alert - ${(threshold * 100).toFixed(0)}% Used`;

  const message = `
    You've used $${consumption.consumed_usd.toFixed(2)} of your $${budget.amount_usd} ${budget.period} budget (${(percentUsed * 100).toFixed(0)}%).
    ${threshold === 'exceeded' ? 'You have exceeded your budget.' : `$${remaining.toFixed(2)} remaining.`}

    At your current burn rate, you'll ${threshold === 'exceeded' ? 'continue to exceed' : 'hit your limit in'} ${calculateRunway(consumption)}.
  `;

  // Send via configured channels
  if (budget.alert_channels.includes('email')) {
    await sendEmail({ subject, message });
  }

  if (budget.alert_channels.includes('slack')) {
    await sendSlackNotification({ subject, message });
  }

  if (budget.alert_channels.includes('sms')) {
    await sendSMS({ message: `${subject}: ${message}` });
  }

  // Log alert
  await logBudgetAlert({
    budget_id: budget.id,
    threshold,
    consumed: consumption.consumed_usd,
    limit: budget.amount_usd,
  });
}
```

---

## Implementation Roadmap

### Week 1-2: Cost Dashboard
**Tasks**:
1. Create `cost_tracking` table and indexes
2. Implement cost tracking on query execution
3. Build server actions for cost analytics
4. Create Cost Dashboard UI
5. Add cost breakdown charts
6. Implement cost export (CSV)

**Deliverables**:
- `/dashboard/admin/costs` page
- Real-time cost tracking
- Provider/user/workspace breakdowns

---

### Week 3-4: Cost Forecasting
**Tasks**:
1. Implement linear regression forecasting
2. Implement exponential smoothing
3. Build scenario planner
4. Create forecast visualization
5. Add confidence intervals
6. Implement "what-if" scenarios

**Deliverables**:
- Forecast API
- Forecast charts with confidence bands
- Scenario comparison tool

---

### Week 5-6: Budget Management
**Tasks**:
1. Create `budgets` table
2. Implement budget middleware
3. Build budget configuration UI
4. Create alert system (email, Slack)
5. Implement hard/soft limit enforcement
6. Add budget threshold triggers

**Deliverables**:
- Budget configuration page
- Automated alerts
- Query blocking on budget exceeded

---

## Success Metrics

### Phase 13 KPIs

**Cost Management**:
- 90% of admins use cost dashboard weekly
- 80% of orgs set budgets within first month
- 50% reduction in surprise overage incidents

**User Satisfaction**:
- NPS +20 from admins
- "Cost visibility" rated 4.5+ / 5
- 0 churn due to cost concerns

**Business Impact**:
- 3x increase in team/enterprise signups
- 2x increase in average contract value
- 40% reduction in support tickets about costs

---

## Next Steps

1. ✅ **Validate with 5 Admins**: User interviews to validate priorities
2. ✅ **Create Mockups**: Design cost dashboard UI
3. ✅ **Spike Forecasting**: Prototype forecasting algorithm
4. ✅ **Plan Sprint 1**: Break down Week 1-2 into tasks
5. ✅ **Start Development**: Begin cost tracking implementation

---

**Status**: Ready to implement
**Priority**: 🔴 Highest - Blocks team adoption
**Estimated Completion**: 6 weeks (all 3 features)
**Next Review**: After mockups complete

**Last Updated**: October 8, 2025
