# Feature 1: AEO Readiness Score Calculation

**Feature ID:** F001
**Phase:** 1 (AEO Score MVP)
**Timeline:** Week 1-2
**Priority:** CRITICAL
**Status:** Gate 1 Approved - Ready for Implementation

---

## Executive Summary

**What:** Calculate an AEO (Answer Engine Optimization) Readiness Score (0-100) for client brands using existing multi-LLM query data.

**Why:** Enable consultants to generate professional client assessments in < 2 hours, revealing $475k-$1.45M service opportunities.

**How:** Weighted average of 4 sub-scores (Visibility 30%, Content Readiness 25%, Data Quality 25%, AI Optimization 20%).

**Success Criteria:**
- Consultant can view AEO score in dashboard
- Score calculation completes in < 5 seconds
- Score is defensible, credible, actionable
- Reveals specific service opportunities

---

## Part 1: Gherkin Specifications (User-Facing Behavior)

### Feature: Calculate AEO Readiness Score

**As a** consultant
**I want to** generate an AEO Readiness Score for my client
**So that** I can identify $475k-$1.45M service opportunities and present data-driven recommendations

---

#### Scenario 1: Calculate AEO Score for Organization with Existing Query Data

**Given** I am logged in as a consultant
**And** my client organization has executed 50+ multi-LLM queries
**And** the queries have citation data
**When** I navigate to the client dashboard
**And** the system calculates the AEO score
**Then** I should see an overall score between 0-100
**And** I should see 4 sub-scores with percentages:
  - Visibility Score (30% weight)
  - Content Readiness Score (25% weight)
  - Data Quality Score (25% weight)
  - AI Optimization Score (20% weight)
**And** I should see a status badge (critical/needs improvement/good/excellent)
**And** the calculation should complete in < 5 seconds

---

#### Scenario 2: View Score Breakdown with Metrics

**Given** I am viewing the AEO score dashboard
**When** I click on the "Visibility Score" section
**Then** I should see detailed metrics:
  - Citation Rate (% of queries with citations)
  - Mention Frequency (avg citations per query)
  - Platform Coverage (# of LLMs citing brand)
**And** I should see which metrics are strong vs. weak
**And** I should see service recommendations based on gaps

---

#### Scenario 3: Score Status Determination

**Given** the system has calculated the overall AEO score
**When** the score is between 0-25
**Then** the status should be "critical"
**And** the badge should be red

**When** the score is between 26-50
**Then** the status should be "needs improvement"
**And** the badge should be orange

**When** the score is between 51-75
**Then** the status should be "good"
**And** the badge should be yellow

**When** the score is between 76-100
**Then** the status should be "excellent"
**And** the badge should be green

---

#### Scenario 4: Handle Organization with Insufficient Data

**Given** I am logged in as a consultant
**And** my client organization has executed < 10 queries
**When** I navigate to the client dashboard
**Then** I should see a message "Insufficient data for AEO score calculation"
**And** I should see a CTA "Run Initial Assessment" (50 queries minimum)
**And** the score display should be disabled

---

#### Scenario 5: Score Caching and Refresh

**Given** I am viewing the AEO score dashboard
**And** the score was calculated 1 hour ago
**When** I click "Refresh Score"
**Then** the system should recalculate using latest query data
**And** I should see a loading indicator
**And** the new score should display within < 5 seconds
**And** I should see a timestamp "Last updated: [timestamp]"

---

## Part 2: EARS Specifications (System Behavior)

### REQ-AEO-001: Score Calculation Service (Ubiquitous)
**Type:** Ubiquitous
**Specification:**
The AEO Score Service shall calculate a weighted average score (0-100) using 4 sub-scores with the following weights:
- Visibility Score: 30%
- Content Readiness Score: 25%
- Data Quality Score: 25%
- AI Optimization Score: 20%

---

### REQ-AEO-002: Visibility Score Calculation (Event-Driven)
**Type:** Event-Driven
**Specification:**
WHEN the calculateAEOScore() function is invoked, the Visibility Score Service shall:
1. Fetch all queries for the organization from the database
2. Calculate citation rate = (queries with citations / total queries) × 100
3. Calculate mention frequency = (total citations / total queries)
4. Calculate platform coverage = (unique LLM providers citing brand / 4) × 100
5. Return weighted visibility score = (citation_rate × 0.4) + (mention_frequency × 10 × 0.4) + (platform_coverage × 0.2)

**Constraints:**
- Minimum 10 queries required
- Maximum visibility score = 100
- Negative values shall be normalized to 0

---

### REQ-AEO-003: Content Readiness Score Calculation (State-Driven)
**Type:** State-Driven
**Specification:**
WHILE calculating Content Readiness Score in Week 1-2, the service shall:
1. Return a default score of 50 (neutral baseline)
2. Log a TODO for Week 5-7 implementation (requires crawler data)

WHERE content library data is available (Week 5+), the service shall:
1. Calculate structured data presence (Schema.org markup)
2. Calculate factual density (facts per 100 words)
3. Calculate crawlability score (robots.txt, sitemap.xml)
4. Return weighted content readiness score

---

### REQ-AEO-004: Data Quality Score Calculation (State-Driven)
**Type:** State-Driven
**Specification:**
WHILE calculating Data Quality Score in Week 1-2, the service shall:
1. Calculate citation diversity = (unique citation domains / total citations) × 100
2. Assume information accuracy = 100 (default, no validation yet)
3. Return weighted data quality score = (citation_diversity × 0.5) + (100 × 0.5)

WHERE source authority data is available (Week 8+), the service shall:
1. Integrate Moz/Ahrefs Domain Authority metrics
2. Calculate source authority = (avg DA of citing domains / 100) × 100
3. Update weighted calculation to include source authority

---

### REQ-AEO-005: AI Optimization Score Calculation (State-Driven)
**Type:** State-Driven
**Specification:**
WHILE calculating AI Optimization Score in Week 1-2, the service shall:
1. Return a default score of 50 (neutral baseline)
2. Log a TODO for Week 5-7 implementation (requires crawler data)

WHERE technical audit data is available (Week 5+), the service shall:
1. Calculate semantic markup score (Schema.org coverage)
2. Calculate FAQ coverage (FAQ page detected, FAQ schema)
3. Return weighted AI optimization score

---

### REQ-AEO-006: Status Determination (Ubiquitous)
**Type:** Ubiquitous
**Specification:**
The AEO Score Service shall determine status as follows:
- overall_score >= 76: status = "excellent"
- overall_score >= 51: status = "good"
- overall_score >= 26: status = "needsImprovement"
- overall_score >= 0: status = "critical"

---

### REQ-AEO-007: Performance Requirements (Unwanted Behavior)
**Type:** Unwanted Behavior
**Specification:**
The AEO Score Service shall NOT:
- Take longer than 5 seconds to calculate a score
- Block the UI thread during calculation
- Cache scores for longer than 24 hours without user awareness
- Calculate scores for organizations with < 10 queries (shall return error)

---

### REQ-AEO-008: API Route Requirements (Event-Driven)
**Type:** Event-Driven
**Specification:**
WHEN a POST request is made to /api/assessments/score, the API route shall:
1. Authenticate the user (Supabase auth)
2. Validate the organization_id parameter
3. Check user has access to the organization (RLS)
4. Invoke calculateAEOScore(organization_id)
5. Return JSON response with status 200:
   ```json
   {
     "overall": 68,
     "visibility": 72,
     "contentReadiness": 50,
     "dataQuality": 65,
     "aiOptimization": 50,
     "status": "good",
     "timestamp": "2025-10-25T10:30:00Z"
   }
   ```
6. Handle errors with appropriate status codes (401, 403, 500)

---

### REQ-AEO-009: Data Requirements (State-Driven)
**Type:** State-Driven
**Specification:**
WHERE organization query data exists, the service shall:
1. Require minimum 10 queries for score calculation
2. Use queries from last 90 days (configurable)
3. Filter out queries with status = "failed" or "cancelled"
4. Include only queries with completed executions across all LLM providers

---

### REQ-AEO-010: Caching and Refresh (Optional Feature)
**Type:** Optional Feature
**Specification:**
WHERE score caching is enabled, the service shall:
1. Cache calculated scores in Redis with 24-hour TTL
2. Return cached score if age < 1 hour
3. Provide refresh endpoint to force recalculation
4. Include cache metadata in response (calculated_at, expires_at)

---

## Part 3: Technical Implementation

### File Structure

```
lib/services/
├── aeo-score-service.ts          # Main service (calculateAEOScore)
├── visibility-score-service.ts   # Visibility sub-score
├── content-score-service.ts      # Content Readiness sub-score
├── data-quality-service.ts       # Data Quality sub-score
├── ai-optimization-service.ts    # AI Optimization sub-score

app/api/assessments/
├── score/
│   └── route.ts                  # POST /api/assessments/score

components/dashboard/
├── ScoreCard.tsx                 # Overall score display
├── ScoreBreakdown.tsx            # 4 sub-scores display
├── ScoreMetrics.tsx              # Detailed metrics
└── ScoreRefresh.tsx              # Refresh button

types/
└── aeo-score.ts                  # TypeScript interfaces
```

---

### TypeScript Interfaces

```typescript
// types/aeo-score.ts

export interface AEOScore {
  overall: number                // 0-100
  visibility: number             // 0-100
  contentReadiness: number       // 0-100
  dataQuality: number            // 0-100
  aiOptimization: number         // 0-100
  status: 'critical' | 'needsImprovement' | 'good' | 'excellent'
  timestamp: string              // ISO 8601
  metadata?: {
    queryCount: number
    dateRange: { from: string; to: string }
    cached: boolean
    calculatedAt: string
  }
}

export interface VisibilityMetrics {
  citationRate: number           // 0-100
  mentionFrequency: number       // avg citations per query
  platformCoverage: number       // 0-100
  competitivePosition?: number   // #X of N (Week 3)
}

export interface ContentMetrics {
  structuredData: number         // 0-100 (Week 5-7)
  factualDensity: number         // 0-100 (Week 5-7)
  crawlability: number           // 0-100 (Week 5-7)
  contentGaps: number            // 0-100 (Week 8-10)
}

export interface DataQualityMetrics {
  sourceAuthority: number        // 0-100 (Week 8)
  citationDiversity: number      // 0-100
  informationAccuracy: number    // 0-100 (default 100)
}

export interface AIOptimizationMetrics {
  semanticMarkup: number         // 0-100 (Week 5-7)
  faqCoverage: number            // 0-100 (Week 8-10)
  multimodalContent: number      // 0-100 (future)
  responseQuality: number        // 0-100 (Week 8-10)
}
```

---

### Database Schema (Existing Tables)

```sql
-- No new tables required for Week 1-2
-- Uses existing tables:
--   - queries (id, organization_id, query_text, status, created_at)
--   - query_executions (query_id, provider, status, completed_at)
--   - citations (query_execution_id, domain, position, text)
--   - organizations (id, name, domain)
```

---

### Service Implementation Pseudocode

```typescript
// lib/services/aeo-score-service.ts

export async function calculateAEOScore(
  organizationId: string
): Promise<AEOScore> {
  // 1. Validate data availability
  const queryCount = await getQueryCount(organizationId)
  if (queryCount < 10) {
    throw new InsufficientDataError('Minimum 10 queries required')
  }

  // 2. Fetch query data
  const queries = await getOrganizationQueries(organizationId, {
    dateRange: 90, // days
    status: ['completed']
  })

  // 3. Calculate sub-scores (parallel)
  const [visibility, contentReadiness, dataQuality, aiOptimization] =
    await Promise.all([
      calculateVisibilityScore(queries),
      calculateContentReadinessScore(queries), // returns 50 for Week 1-2
      calculateDataQualityScore(queries),
      calculateAIOptimizationScore(queries)   // returns 50 for Week 1-2
    ])

  // 4. Calculate weighted average
  const overall = Math.round(
    (visibility * 0.30) +
    (contentReadiness * 0.25) +
    (dataQuality * 0.25) +
    (aiOptimization * 0.20)
  )

  // 5. Determine status
  const status =
    overall >= 76 ? 'excellent' :
    overall >= 51 ? 'good' :
    overall >= 26 ? 'needsImprovement' :
    'critical'

  return {
    overall,
    visibility,
    contentReadiness,
    dataQuality,
    aiOptimization,
    status,
    timestamp: new Date().toISOString(),
    metadata: {
      queryCount: queries.length,
      dateRange: { from: '...', to: '...' },
      cached: false,
      calculatedAt: new Date().toISOString()
    }
  }
}
```

---

## Part 4: Testing Strategy (5 Layers)

### Layer 1: Unit Tests (Jest)

**Target Coverage:** 90%+

**Test Files:**
```
__tests__/unit/services/
├── aeo-score-service.test.ts
├── visibility-score-service.test.ts
├── data-quality-service.test.ts
```

**Test Cases:**
```typescript
describe('calculateAEOScore', () => {
  it('should calculate weighted average correctly', async () => {
    // Mock sub-scores: V=80, CR=50, DQ=60, AIO=50
    // Expected: (80*0.3)+(50*0.25)+(60*0.25)+(50*0.2) = 64
  })

  it('should return "excellent" status for score >= 76', async () => {
    // Mock sub-scores that produce overall >= 76
  })

  it('should throw InsufficientDataError if < 10 queries', async () => {
    // Mock query count = 5
  })

  it('should complete calculation in < 5 seconds', async () => {
    // Performance test with realistic data volume
  })
})

describe('calculateVisibilityScore', () => {
  it('should calculate citation rate correctly', () => {
    // 30 queries with citations / 50 total = 60% citation rate
  })

  it('should calculate platform coverage correctly', () => {
    // Citations from 3/4 providers = 75% coverage
  })

  it('should normalize negative scores to 0', () => {
    // Edge case: no citations = 0 score, not negative
  })
})
```

---

### Layer 2: Integration Tests (API Routes)

**Test Files:**
```
__tests__/integration/api/
└── assessments-score.test.ts
```

**Test Cases:**
```typescript
describe('POST /api/assessments/score', () => {
  it('should return 200 with valid AEO score', async () => {
    // Setup: organization with 50 queries
    const res = await POST('/api/assessments/score', {
      organization_id: 'org-123'
    })
    expect(res.status).toBe(200)
    expect(res.body.overall).toBeGreaterThanOrEqual(0)
    expect(res.body.overall).toBeLessThanOrEqual(100)
  })

  it('should return 401 if user not authenticated', async () => {
    // No auth token
  })

  it('should return 403 if user lacks organization access', async () => {
    // User A tries to access Organization B's score
  })

  it('should return 400 if < 10 queries', async () => {
    // Setup: organization with 5 queries
  })
})
```

---

### Layer 3: E2E Tests (Playwright)

**Test Files:**
```
__tests__/e2e/
└── aeo-score-dashboard.spec.ts
```

**Test Cases:**
```typescript
test('Consultant views AEO score in dashboard', async ({ page }) => {
  // 1. Login as consultant
  await page.goto('/login')
  await page.fill('[name="email"]', 'consultant@accenture.com')
  await page.fill('[name="password"]', 'password123')
  await page.click('button[type="submit"]')

  // 2. Navigate to client dashboard
  await page.goto('/dashboard/clients/org-123')

  // 3. Verify score display
  await expect(page.locator('[data-testid="aeo-score-overall"]'))
    .toHaveText(/\d{1,3}/)
  await expect(page.locator('[data-testid="aeo-score-status"]'))
    .toBeVisible()

  // 4. Verify sub-scores
  await expect(page.locator('[data-testid="visibility-score"]'))
    .toBeVisible()
  await expect(page.locator('[data-testid="content-score"]'))
    .toBeVisible()
})

test('Consultant refreshes AEO score', async ({ page }) => {
  // 1. View existing score
  await page.goto('/dashboard/clients/org-123')
  const initialScore = await page.locator('[data-testid="aeo-score-overall"]').textContent()

  // 2. Click refresh
  await page.click('[data-testid="refresh-score-button"]')

  // 3. Verify loading state
  await expect(page.locator('[data-testid="score-loading"]')).toBeVisible()

  // 4. Verify score updated
  await expect(page.locator('[data-testid="aeo-score-overall"]')).not.toHaveText(initialScore)
})
```

---

### Layer 4: Smoke Tests (Production Health)

**Test Files:**
```
__tests__/smoke/
└── aeo-score-health.test.ts
```

**Test Cases:**
```typescript
describe('AEO Score Service Health', () => {
  it('should calculate score for production organization', async () => {
    // Use known production org with stable data
    const score = await calculateAEOScore('prod-org-123')
    expect(score.overall).toBeGreaterThanOrEqual(0)
  })

  it('should respond within 5 seconds', async () => {
    const start = Date.now()
    await calculateAEOScore('prod-org-123')
    const duration = Date.now() - start
    expect(duration).toBeLessThan(5000)
  })
})
```

---

### Layer 5: Regression Tests (Change Detection)

**Test Files:**
```
__tests__/regression/
└── aeo-score-regression.test.ts
```

**Test Cases:**
```typescript
describe('AEO Score Regression', () => {
  it('should produce same score for identical input', async () => {
    // Baseline: known input → known output (captured on 2025-10-25)
    const baselineScore = 68
    const actualScore = await calculateAEOScore('regression-org-123')
    expect(actualScore.overall).toBe(baselineScore)
  })

  it('should maintain status thresholds', () => {
    // Verify status boundaries haven't changed
    expect(getStatus(76)).toBe('excellent')
    expect(getStatus(75)).toBe('good')
    expect(getStatus(51)).toBe('good')
    expect(getStatus(50)).toBe('needsImprovement')
  })
})
```

---

## Part 5: Agent Assignment (Role-Based Implementation)

### Agent 1: Database Engineer
**Responsibility:** Verify database schema and query optimization
**Tasks:**
- [ ] Verify `queries`, `query_executions`, `citations` tables have proper indexes
- [ ] Add index on `queries.organization_id` if missing
- [ ] Add index on `queries.created_at` for date filtering
- [ ] Add index on `citations.query_execution_id` for join performance
- [ ] Test query performance with 1000+ queries per organization

---

### Agent 2: API Engineer
**Responsibility:** Implement AEO Score Service and API route
**Tasks:**
- [ ] Implement `calculateAEOScore()` in `lib/services/aeo-score-service.ts`
- [ ] Implement `calculateVisibilityScore()` in `lib/services/visibility-score-service.ts`
- [ ] Implement `calculateDataQualityScore()` in `lib/services/data-quality-service.ts`
- [ ] Implement stub functions for Content/AI Optimization (return 50)
- [ ] Create API route `app/api/assessments/score/route.ts`
- [ ] Add authentication and RLS checks
- [ ] Add error handling (InsufficientDataError, AuthError)
- [ ] Add request/response logging

---

### Agent 3: UI Designer
**Responsibility:** Implement dashboard score components
**Tasks:**
- [ ] Create `ScoreCard.tsx` (overall score + status badge)
- [ ] Create `ScoreBreakdown.tsx` (4 sub-scores with weights)
- [ ] Create `ScoreMetrics.tsx` (detailed visibility metrics)
- [ ] Create `ScoreRefresh.tsx` (refresh button with loading state)
- [ ] Use shadcn/ui components (Card, Badge, Progress)
- [ ] Implement responsive design (mobile, tablet, desktop)
- [ ] Add color-coded status badges (red/orange/yellow/green)

---

### Agent 4: Testing Engineer
**Responsibility:** Implement 5-layer testing strategy
**Tasks:**
- [ ] Write unit tests for `aeo-score-service.ts` (90%+ coverage)
- [ ] Write unit tests for `visibility-score-service.ts` (90%+ coverage)
- [ ] Write integration tests for `/api/assessments/score` route
- [ ] Write E2E tests for dashboard score display (Playwright)
- [ ] Write smoke tests for production health checks
- [ ] Configure Jest coverage reporting
- [ ] Configure Playwright visual regression (optional)

---

### Agent 5: Backend Verifier
**Responsibility:** Verify backend implementation quality
**Tasks:**
- [ ] Review service implementations (code quality, patterns)
- [ ] Verify error handling (all edge cases covered)
- [ ] Verify performance (< 5 second calculation time)
- [ ] Verify RLS enforcement (multi-tenant isolation)
- [ ] Run type-check (0 errors)
- [ ] Run unit + integration tests (100% pass)

---

### Agent 6: Frontend Verifier
**Responsibility:** Verify UI implementation quality
**Tasks:**
- [ ] Review component implementations (React patterns, hooks)
- [ ] Verify accessibility (WCAG AA, keyboard navigation)
- [ ] Verify responsive design (mobile, tablet, desktop)
- [ ] Verify loading states (skeleton, spinner)
- [ ] Verify error states (user-friendly messages)
- [ ] Run E2E tests (100% pass)

---

## Part 6: Success Criteria

### Technical Success
- [ ] AEO score calculation completes in < 5 seconds
- [ ] Unit tests pass (90%+ coverage)
- [ ] Integration tests pass (API route)
- [ ] E2E tests pass (dashboard display)
- [ ] Type-check passes (0 TypeScript errors)
- [ ] Build succeeds (production build)
- [ ] No linting regressions

---

### Business Success
- [ ] Consultant can view AEO score in dashboard
- [ ] Score ranges make sense (0-100)
- [ ] Status badges are intuitive (critical/needs improvement/good/excellent)
- [ ] Sub-scores explain overall score
- [ ] Score is credible (consultant feedback positive)

---

### Strategic Success
- [ ] Validates Accenture internal platform positioning
- [ ] Identifies data gaps (what's missing for full score?)
- [ ] Enables first consultant assessment
- [ ] Unblocks Week 3 competitive benchmarking

---

## Part 7: Limitations and Future Work

### Week 1-2 Limitations (Acceptable)
- ⚠️ Content Readiness Score defaults to 50 (requires crawler in Week 5-7)
- ⚠️ AI Optimization Score defaults to 50 (requires crawler in Week 5-7)
- ⚠️ No competitive benchmarking yet (Week 3)
- ⚠️ No white-label report yet (Week 4)
- ⚠️ No historical trend tracking (future phase)

### Future Enhancements (Post-Week 2)
- Week 3: Competitive benchmarking (market position #X of N)
- Week 5-7: Content Readiness scoring (crawler-based)
- Week 5-7: AI Optimization scoring (Schema.org detection)
- Week 8: Source Authority scoring (Moz/Ahrefs integration)
- Week 11: Historical trend tracking (GA4 integration)

---

## Part 8: Deployment Checklist

### Pre-Deployment
- [ ] All tests passing (unit, integration, E2E)
- [ ] Type-check passes (0 errors)
- [ ] Build succeeds (production build)
- [ ] No console errors in development
- [ ] Performance validated (< 5 second calculation)

### Deployment
- [ ] Deploy to Vercel staging
- [ ] Run smoke tests in staging
- [ ] Validate with test organization (org-test-123)
- [ ] Deploy to production
- [ ] Run smoke tests in production

### Post-Deployment
- [ ] Monitor error rates (Vercel logs)
- [ ] Monitor API latency (< 5 seconds)
- [ ] Gather consultant feedback (first 3 assessments)
- [ ] Document issues in GitHub

---

**Specification Version:** 1.0.0
**Created:** 2025-10-25
**Status:** Gate 1 Approved - Ready for Gate 2 (Autonomous Execution)
**Estimated Effort:** 2 weeks (1 engineer week)
**Next Gate:** Gate 3 Validation Review
