# Phase 13 Sprint 2: Cost Forecasting - Implementation Plan

**Start Date**: October 9, 2025
**Target Completion**: 2 weeks (Days 7-14)
**Status**: 🟡 **IN PROGRESS**

---

## Sprint Objective

Build predictive cost forecasting capabilities using statistical algorithms, enabling proactive budget planning and "what-if" scenario analysis.

---

## Sprint 2 Deliverables

### Day 7-8: Forecasting Algorithms
**Goal**: Implement statistical forecasting methods

**Tasks**:
1. Linear regression forecasting
   - Calculate trend line from historical data
   - Project future costs based on linear trend
   - Calculate confidence intervals (95%)

2. Exponential smoothing
   - Implement single exponential smoothing
   - Calculate alpha parameter automatically
   - Handle seasonality detection

3. Simple moving average (baseline)
   - 7-day, 30-day moving averages
   - Use as comparison baseline

**Files to Create**:
- `lib/utils/cost-forecaster.ts` - Core forecasting algorithms
- `lib/utils/statistics.ts` - Statistical helper functions

---

### Day 9-10: Forecast API Endpoints
**Goal**: Create server actions for forecasting

**Tasks**:
1. `getForecast()` server action
   - Accept date range, forecast horizon, method
   - Return forecast data with confidence bands
   - Support multiple forecasting methods

2. `compareForecasts()` server action
   - Compare linear vs exponential vs moving average
   - Return accuracy metrics (MAPE, RMSE)

3. `getScenario()` server action
   - "What-if" scenario planning
   - Adjust query volume, provider mix, etc.
   - Return projected costs

**Files to Create**:
- `app/actions/cost-forecasting.ts` - Forecast server actions

---

### Day 11-12: Forecast Visualization
**Goal**: Build forecast UI components

**Tasks**:
1. ForecastChart component
   - Line chart with historical + forecast data
   - Confidence band shading
   - Interactive toggle (linear/exponential/moving avg)

2. ScenarioComparison component
   - Side-by-side scenario comparison
   - Adjustable parameters (query volume, provider mix)
   - Diff visualization (baseline vs scenario)

3. AccuracyMetrics component
   - Display MAPE, RMSE, R²
   - Forecast vs actual comparison
   - Method recommendation

**Files to Create**:
- `components/admin/costs/ForecastChart.tsx`
- `components/admin/costs/ScenarioComparison.tsx`
- `components/admin/costs/AccuracyMetrics.tsx`
- `components/admin/costs/ForecastMethodSelector.tsx`

---

### Day 13: Integration & Testing
**Goal**: Integrate forecasting into Cost Dashboard

**Tasks**:
1. Add "Forecast" tab to Cost Dashboard
2. Wire up forecast components to server actions
3. Test with various historical data scenarios
4. Handle edge cases (insufficient data, no trends)

**Files to Modify**:
- `app/dashboard/admin/costs/page.tsx`

---

### Day 14: Polish & Documentation
**Goal**: Finalize Sprint 2

**Tasks**:
1. Add loading states and error handling
2. Create forecast documentation
3. Manual QA testing
4. Update PHASE_13_SPRINT_2_COMPLETE.md

---

## Technical Design

### Forecasting Algorithms

#### 1. Linear Regression
```typescript
// Forecast using linear regression (trend line)
function linearRegression(data: { date: Date; cost: number }[]): {
  slope: number;
  intercept: number;
  r2: number;
  forecast: (days: number) => number;
}
```

**Formula**: `y = mx + b`
- m = slope (cost change per day)
- b = intercept (baseline cost)
- R² = coefficient of determination (fit quality)

**Use Case**: Stable, linear growth or decline

#### 2. Exponential Smoothing
```typescript
// Single exponential smoothing
function exponentialSmoothing(data: { date: Date; cost: number }[], alpha?: number): {
  alpha: number;
  forecast: (days: number) => number;
  fitted: number[];
}
```

**Formula**: `S[t] = α * Y[t] + (1-α) * S[t-1]`
- α = smoothing parameter (0-1)
- Auto-calculated to minimize error if not provided

**Use Case**: Data with random fluctuations, no strong trend

#### 3. Moving Average (Baseline)
```typescript
// Simple moving average
function movingAverage(data: { date: Date; cost: number }[], window: number): {
  avg: number;
  forecast: (days: number) => number;
}
```

**Use Case**: Baseline comparison, simple smoothing

### Confidence Intervals

**95% Confidence Band**:
```
Upper = Forecast + (1.96 * StandardError)
Lower = Forecast - (1.96 * StandardError)
```

Standard Error calculated from residuals of historical fit.

### Scenario Planning

**Parameters**:
- Query volume multiplier (0.5x - 3x)
- Provider mix changes (redistribute costs)
- Time horizon (7, 30, 90 days)

**Output**:
- Baseline forecast (current trajectory)
- Scenario forecast (adjusted)
- Cost difference (Δ)
- Percentage change

---

## API Design

### getForecast()

```typescript
export async function getForecast(params: {
  startDate: Date;
  endDate: Date;
  method: 'linear' | 'exponential' | 'moving_average';
  horizon: number; // days to forecast
}): Promise<{
  success: boolean;
  data?: {
    historical: { date: string; cost: number }[];
    forecast: { date: string; cost: number; upper: number; lower: number }[];
    metrics: {
      r2?: number;
      mape: number;
      rmse: number;
    };
  };
  error?: string;
}>;
```

### getScenario()

```typescript
export async function getScenario(params: {
  baseline: {
    startDate: Date;
    endDate: Date;
  };
  scenario: {
    queryVolumeMultiplier: number; // 0.5 to 3
    providerMix?: Record<LLMProvider, number>; // percentage distribution
  };
  horizon: number; // days
}): Promise<{
  success: boolean;
  data?: {
    baseline: { date: string; cost: number }[];
    scenario: { date: string; cost: number }[];
    difference: {
      totalCost: number;
      percentage: number;
    };
  };
  error?: string;
}>;
```

---

## UI Design

### Forecast Tab Layout

```
┌─────────────────────────────────────────────────┐
│  Method: [Linear ▼] [Exponential] [Moving Avg] │
│  Horizon: [7d] [30d] [90d]                      │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│           Forecast Chart                        │
│  ┌───────────────────────────────────────────┐  │
│  │  [Historical Data]──────[Forecast]·····   │  │
│  │                      ┌─ Confidence Band   │  │
│  │                      │   (95%)            │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│  Accuracy Metrics                               │
│  R²: 0.85  │  MAPE: 12.3%  │  RMSE: $0.0042   │
└─────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────┐
│  Scenario Planner                               │
│  Query Volume: [━━━●━━━━] 1.5x                 │
│  Provider Mix: [Adjust]                         │
│                                                 │
│  Baseline:  $45.00                              │
│  Scenario:  $67.50 (+50%)                       │
└─────────────────────────────────────────────────┘
```

---

## Testing Strategy

### Unit Tests
- Forecast algorithm accuracy with known data
- Confidence interval calculations
- Edge cases (empty data, single point)

### Integration Tests
- Server action responses
- Data fetching and formatting
- Error handling

### Manual Tests
- Upload various historical data patterns
- Verify forecast accuracy
- Test scenario planning adjustments

---

## Success Criteria

Sprint 2 complete when:
- [x] Linear regression forecasting working
- [x] Exponential smoothing implemented
- [x] Forecast API endpoints created
- [x] Forecast visualization rendering correctly
- [x] Confidence bands displayed
- [x] Scenario planner functional
- [x] Integrated into Cost Dashboard
- [x] Documentation complete

---

## Next Sprint Preview

**Sprint 3 (Weeks 5-6): Budget Management**
- Budget configuration UI
- Budget enforcement middleware
- Alert system (email, Slack webhooks)
- Threshold triggers (50%, 75%, 90%, 100%)
- Hard vs soft limit modes

---

**Status**: 🟡 IN PROGRESS
**Start Date**: October 9, 2025
**Current Task**: Implementing forecasting algorithms

**Last Updated**: October 9, 2025
