# AIQ UAT Framework
**Testing and Validation Approach**

**Version:** 1.0
**Date:** 2025-10-25
**Classification:** Internal - Quality Assurance
**Purpose:** Define testing strategy for AIQ platform before production launch

---

## Executive Summary

**UAT (User Acceptance Testing) validates that AIQ delivers:**
1. **Accurate AEO Readiness Scores** (< 2% error rate)
2. **Fast Assessment Generation** (< 2 hours from kickoff to report)
3. **Reliable Platform Performance** (99.5%+ uptime)
4. **Consultant-Ready Workflows** (intuitive, no training required)

**Validation Approach:** 4-layer testing + pilot program with 3-5 friendly clients

---

## 4-Layer Validation

### Layer 1: Type Safety (TypeScript)

**Purpose:** Catch type errors before runtime

**Command:**
```bash
npm run type-check
```

**Success Criteria:**
- Zero TypeScript compilation errors
- All database types match Supabase schema
- No `any` types in production code
- All API responses properly typed

**When to Run:**
- Before every commit
- In CI/CD pipeline (automated)
- After schema migrations

---

### Layer 2: Unit Tests (Jest)

**Purpose:** Validate individual functions and services

**Command:**
```bash
npm test
```

**Coverage Requirements:**
- Overall: 90%+ coverage
- Services: 95%+ coverage
- Business logic: 100% coverage
- Utilities: 90%+ coverage

**Critical Test Areas:**
```typescript
// AEO Score Calculation
describe('calculateAEOScore', () => {
  it('should calculate overall score from sub-scores', () => {
    const score = calculateAEOScore({
      visibility: 60,
      contentReadiness: 70,
      dataQuality: 50,
      aiOptimization: 80
    })
    expect(score.overall).toBe(64) // Weighted average
  })
})

// Citation Parsing
describe('parseCitations', () => {
  it('should extract citations from LLM response', () => {
    const response = "According to [1], the best practice is..."
    const citations = parseCitations(response)
    expect(citations).toHaveLength(1)
    expect(citations[0].number).toBe(1)
  })
})

// Competitive Ranking
describe('calculateCompetitiveRank', () => {
  it('should rank brands by citation frequency', () => {
    const citations = [
      { brand: 'ClientCo', count: 10 },
      { brand: 'Competitor1', count: 15 },
      { brand: 'Competitor2', count: 8 }
    ]
    const rank = calculateCompetitiveRank('ClientCo', citations)
    expect(rank).toBe(2) // 2nd place
  })
})
```

**Test Organization:**
```
__tests__/
├── unit/
│   ├── services/
│   │   ├── aeo-score.test.ts
│   │   ├── citation-parser.test.ts
│   │   └── competitive-analysis.test.ts
│   ├── lib/
│   │   ├── api-client.test.ts
│   │   └── cost-tracker.test.ts
│   └── utils/
│       ├── formatting.test.ts
│       └── validation.test.ts
```

---

### Layer 3: Integration Tests (API + Database)

**Purpose:** Validate end-to-end workflows

**Critical Integration Tests:**

**Test 1: Query Execution Flow**
```typescript
describe('Query Execution Integration', () => {
  it('should execute query across multiple LLMs and store results', async () => {
    // 1. Create organization and user
    const org = await createTestOrg()
    const user = await createTestUser(org.id)

    // 2. Create query
    const query = await createQuery({
      organizationId: org.id,
      prompt: 'What are the best CRM platforms?',
      llmProviders: ['anthropic', 'openai']
    })

    // 3. Execute query
    await executeQuery(query.id)

    // 4. Verify results stored
    const results = await getQueryResults(query.id)
    expect(results).toHaveLength(2)
    expect(results[0].status).toBe('completed')
    expect(results[1].status).toBe('completed')

    // 5. Verify citations extracted
    const citations = await getCitations(query.id)
    expect(citations.length).toBeGreaterThan(0)
  })
})
```

**Test 2: Assessment Generation Flow**
```typescript
describe('Assessment Generation Integration', () => {
  it('should generate complete AEO Readiness Score report', async () => {
    // 1. Create test client
    const client = await createTestClient({
      name: 'Acme Corp',
      industry: 'B2B SaaS',
      competitors: ['Competitor1', 'Competitor2']
    })

    // 2. Run visibility assessment (10+ queries)
    const assessment = await runAssessment(client.id)

    // 3. Verify AEO score calculated
    expect(assessment.score.overall).toBeGreaterThan(0)
    expect(assessment.score.visibility).toBeGreaterThan(0)
    expect(assessment.score.contentReadiness).toBeGreaterThan(0)

    // 4. Verify competitive benchmarking
    expect(assessment.competitiveRank).toBeGreaterThan(0)
    expect(assessment.competitors).toHaveLength(2)

    // 5. Verify PDF report generated
    const report = await generatePDFReport(assessment.id)
    expect(report.url).toMatch(/\.pdf$/)
  })
})
```

**Test 3: Multi-Tenant Data Isolation**
```typescript
describe('Multi-Tenant Security', () => {
  it('should enforce RLS policies across organizations', async () => {
    // 1. Create two organizations
    const org1 = await createTestOrg({ name: 'Org1' })
    const org2 = await createTestOrg({ name: 'Org2' })

    // 2. Create queries for each org
    const query1 = await createQuery({ organizationId: org1.id })
    const query2 = await createQuery({ organizationId: org2.id })

    // 3. Verify org1 user cannot see org2 data
    const user1 = await createTestUser(org1.id)
    const org1Queries = await getQueries(user1.id)
    expect(org1Queries).toHaveLength(1)
    expect(org1Queries[0].id).toBe(query1.id)

    // 4. Verify org2 user cannot see org1 data
    const user2 = await createTestUser(org2.id)
    const org2Queries = await getQueries(user2.id)
    expect(org2Queries).toHaveLength(1)
    expect(org2Queries[0].id).toBe(query2.id)
  })
})
```

---

### Layer 4: E2E Tests (Playwright)

**Purpose:** Validate user-facing workflows in real browser

**Critical User Journeys:**

**Journey 1: First Assessment (Consultant Onboarding)**
```typescript
test('consultant can generate first assessment in < 2 hours', async ({ page }) => {
  // 1. Sign in as consultant
  await page.goto('/sign-in')
  await page.fill('[name="email"]', 'consultant@accenture.com')
  await page.fill('[name="password"]', 'password')
  await page.click('button[type="submit"]')

  // 2. Create new client
  await page.goto('/clients/new')
  await page.fill('[name="name"]', 'Test Client')
  await page.fill('[name="industry"]', 'Healthcare')
  await page.click('button[type="submit"]')

  // 3. Start assessment
  await page.click('text=Start Assessment')
  await page.fill('[name="competitors"]', 'Competitor1, Competitor2')
  await page.click('button:has-text("Run Assessment")')

  // 4. Wait for completion (< 2 hours in production, < 5 min in test)
  await page.waitForSelector('text=Assessment Complete', { timeout: 300000 })

  // 5. Verify AEO score displayed
  const score = await page.textContent('[data-testid="aeo-score"]')
  expect(parseInt(score)).toBeGreaterThan(0)

  // 6. Download PDF report
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Download Report")')
  ])
  expect(download.suggestedFilename()).toMatch(/\.pdf$/)
})
```

**Journey 2: Competitive Benchmarking**
```typescript
test('consultant can view competitive rankings', async ({ page }) => {
  // 1. Navigate to client dashboard
  await page.goto('/clients/123')

  // 2. View competitive analysis tab
  await page.click('text=Competitive Analysis')

  // 3. Verify competitor rankings displayed
  const rankings = page.locator('[data-testid="competitor-rank"]')
  await expect(rankings).toHaveCount(3) // Client + 2 competitors

  // 4. Verify citation counts
  const citations = page.locator('[data-testid="citation-count"]')
  await expect(citations.first()).toHaveText(/\d+/) // Non-zero citations

  // 5. Export competitive data
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.click('button:has-text("Export CSV")')
  ])
  expect(download.suggestedFilename()).toMatch(/\.csv$/)
})
```

**Journey 3: ROI Tracking (Before/After)**
```typescript
test('consultant can track AEO score improvements', async ({ page }) => {
  // 1. Navigate to client with historical data
  await page.goto('/clients/123/analytics')

  // 2. View score trend chart
  await page.click('text=Score History')

  // 3. Verify baseline score recorded
  const baseline = await page.textContent('[data-testid="baseline-score"]')
  expect(parseInt(baseline)).toBeGreaterThan(0)

  // 4. Verify current score recorded
  const current = await page.textContent('[data-testid="current-score"]')
  expect(parseInt(current)).toBeGreaterThan(parseInt(baseline))

  // 5. Verify improvement percentage calculated
  const improvement = await page.textContent('[data-testid="improvement"]')
  expect(improvement).toMatch(/\+\d+%/)

  // 6. Generate ROI report
  await page.click('button:has-text("Generate ROI Report")')
  await page.waitForSelector('text=ROI Report Generated')
})
```

**Visual Regression Tests:**
```typescript
test('assessment report maintains consistent design', async ({ page }) => {
  // 1. Navigate to completed assessment
  await page.goto('/assessments/123')

  // 2. Take screenshot of report preview
  await expect(page).toHaveScreenshot('assessment-report-preview.png')

  // 3. Verify no layout shifts or design regressions
})
```

---

## Platform Performance Testing

### Load Testing

**Tool:** k6 or Artillery

**Scenarios:**

**Scenario 1: Concurrent Assessments**
```javascript
// 10 consultants running 5 assessments each simultaneously
export default function() {
  // Create assessment
  const assessment = http.post('/api/assessments', {
    clientId: __VU,
    competitors: ['Comp1', 'Comp2']
  })

  // Execute queries (10+ per assessment)
  for (let i = 0; i < 10; i++) {
    http.post(`/api/queries`, {
      assessmentId: assessment.id,
      prompt: `Query ${i}`
    })
  }

  // Check response times
  check(assessment, {
    'assessment created in < 500ms': (r) => r.timings.duration < 500,
    'status is 201': (r) => r.status === 201
  })
}
```

**Performance Targets:**
- API response time: < 100ms (P95, excluding LLM calls)
- Database query time: < 50ms (P95)
- Report generation: < 30 seconds (P95)
- Concurrent users: 100+ without degradation

---

### Security Testing

**Database Security (RLS Policies)**
```sql
-- Test: User from Org1 cannot access Org2 data
SELECT * FROM queries WHERE organization_id = 'org2-id';
-- Expected: 0 rows (RLS policy enforces isolation)

-- Test: Admin can only manage their own org's users
DELETE FROM user_profiles WHERE organization_id = 'org2-id';
-- Expected: 0 rows deleted (RLS policy prevents cross-org modifications)
```

**API Security**
- [ ] All API routes require authentication
- [ ] API keys encrypted at rest (AES-256-GCM)
- [ ] Rate limiting enforced (per-org and per-user)
- [ ] Input validation prevents SQL injection
- [ ] CORS policies configured correctly
- [ ] No sensitive data in error messages

**Authentication Security**
- [ ] Password hashing (bcrypt or Argon2)
- [ ] Session tokens expire after 24 hours
- [ ] Refresh token rotation implemented
- [ ] MFA available for admin users
- [ ] Account lockout after 5 failed attempts

---

## UAT Acceptance Criteria

### Phase 1 (Week 4): Assessment MVP

**Functional Criteria:**
- [ ] Consultant can create new client profile in < 5 minutes
- [ ] Platform executes 10+ queries across 4 LLMs in < 15 minutes
- [ ] AEO Readiness Score calculated with < 2% error rate (spot-check 10 assessments)
- [ ] Competitive benchmarking ranks brands correctly (manual verification)
- [ ] PDF report generated in < 30 seconds
- [ ] Report includes all required sections (Executive Summary, Scores, Competitive Analysis, Recommendations)

**Non-Functional Criteria:**
- [ ] Zero critical bugs (no crashes, data corruption)
- [ ] Page load time < 2 seconds (P95)
- [ ] Mobile-responsive design (iOS Safari, Chrome Android)
- [ ] Accessibility: WCAG 2.1 AA compliance

**Consultant Experience:**
- [ ] 90%+ consultant satisfaction ("very satisfied" with quality)
- [ ] Report generation time < 30 min (manual review + edits)
- [ ] No more than 2 support requests per assessment

---

### Phase 4 (Week 12): Pilot Launch

**Platform Reliability:**
- [ ] Uptime: 99.5%+ (< 4 hours downtime/month)
- [ ] API response time: < 100ms (P95, excluding LLM calls)
- [ ] Report generation: < 30 seconds (P95)
- [ ] No data integrity issues (zero corruption incidents)

**Feature Completeness:**
- [ ] All Tier 1 features working (Assessment Core)
- [ ] All Tier 2 features working (Diagnostic Depth)
- [ ] Tier 3-4 features: 80%+ complete

**Data Quality:**
- [ ] < 2% error rate on citations/sources
- [ ] Competitive scores within 5% of actual (manual verification)
- [ ] No missing data in reports (100% completeness)

---

### Phase 5 (Week 16): Production Launch

**Platform Maturity:**
- [ ] All tests passing (type-check, unit, integration, E2E)
- [ ] Test coverage: 90%+ overall, 95%+ services
- [ ] Documentation complete (consultant guide, API docs, troubleshooting)
- [ ] Monitoring and alerting configured (Sentry, Vercel Analytics)
- [ ] Backup and rollback plan tested

**Scalability:**
- [ ] Load tested to 100+ concurrent users
- [ ] Database query performance < 50ms (P95)
- [ ] LLM API costs < $5 per assessment
- [ ] Infrastructure costs: $45/month (Vercel + Supabase)

**Security Audit:**
- [ ] All RLS policies tested (multi-tenant isolation)
- [ ] API key encryption verified
- [ ] Rate limiting enforced
- [ ] Input validation prevents injection
- [ ] OWASP Top 10 vulnerabilities addressed

---

## Pilot Testing Strategy

### Pilot Selection Criteria

**3-5 Friendly Clients:**
- Existing Accenture Song relationship
- Willing to provide honest feedback
- Diverse industries (B2B SaaS, Healthcare, Financial Services)
- Different company sizes (mid-market to enterprise)

**Consultant Selection:**
- 1 senior consultant (experienced, can identify issues)
- 2 mid-level consultants (typical users)
- 1 junior consultant (stress-test onboarding)

---

### Pilot Objectives

**Week 1-2: Beta Testing (3 Assessments)**
- Validate assessment generation workflow
- Identify usability issues
- Collect feedback on report quality
- Measure time-to-completion (target: < 2 hours)

**Week 3-4: Iteration (5 Assessments)**
- Fix critical bugs and usability issues
- Improve report templates based on feedback
- Optimize performance bottlenecks
- Re-test with refined platform

**Week 5-6: Validation (7 Assessments)**
- Validate improvements work
- Measure consultant satisfaction (NPS survey)
- Collect client testimonials (case studies)
- Prepare for full launch

---

### Feedback Collection

**Consultant Feedback (After Each Assessment):**
```markdown
## Assessment Feedback Form

**Consultant:** [Name]
**Client:** [Client Name]
**Date:** [YYYY-MM-DD]

### Time Tracking
- Client profile creation: ___ minutes
- Query generation: ___ minutes
- Report review and editing: ___ minutes
- **Total time:** ___ hours

### Quality Assessment (1-5 scale)
- AEO score accuracy: [ ]
- Competitive benchmarking accuracy: [ ]
- Report professionalism: [ ]
- Actionable recommendations: [ ]

### Usability (1-5 scale)
- Platform ease of use: [ ]
- Report editing workflow: [ ]
- PDF export quality: [ ]

### Issues Encountered
- Critical bugs: [List]
- Minor issues: [List]
- Feature requests: [List]

### Overall Satisfaction
- Would you use AIQ for your next assessment? [Yes/No]
- Would you recommend AIQ to other consultants? [Yes/No]
- NPS Score (0-10): [ ]
```

**Client Feedback (After Proposal Delivered):**
```markdown
## Client Feedback Form

**Client:** [Company Name]
**Industry:** [Industry]
**Date:** [YYYY-MM-DD]

### Report Quality (1-5 scale)
- Executive summary clarity: [ ]
- Data credibility: [ ]
- Competitive analysis usefulness: [ ]
- Recommendations actionability: [ ]

### Business Impact
- Did the report reveal new insights? [Yes/No]
- Do you plan to proceed with Phase 2 (Strategy)? [Yes/No]
- If yes, estimated budget: $___

### Testimonial
- Would you be willing to provide a case study? [Yes/No]
- Quote: [Optional testimonial for marketing]
```

---

## Bug Severity Classification

### Critical (P0) - Fix Immediately
- Data corruption or loss
- Platform crashes or unavailable
- Security vulnerabilities
- Incorrect AEO score calculations (> 10% error)
- Multi-tenant data leaks

**Action:** Stop all new development, rollback if necessary, fix within 24 hours

---

### High (P1) - Fix This Sprint
- Report generation failures
- Slow performance (> 2x target)
- Missing required data in reports
- Incorrect competitive rankings

**Action:** Prioritize fix in current sprint, deploy within 1 week

---

### Medium (P2) - Fix Next Sprint
- UI/UX issues (not blocking)
- Minor data inaccuracies (< 5% error)
- Performance optimization opportunities
- Feature enhancements

**Action:** Schedule for next sprint, deploy within 2 weeks

---

### Low (P3) - Backlog
- Cosmetic issues
- Nice-to-have features
- Documentation improvements

**Action:** Add to backlog, prioritize based on user impact

---

## Regression Testing

### When to Run Full Regression Suite

**Before Every Production Deploy:**
- All unit tests pass
- All integration tests pass
- All E2E tests pass (critical paths)
- Type-check passes
- Build succeeds
- Lint passes (no new errors)

**After Major Changes:**
- Database schema migrations
- LLM provider changes
- Authentication/authorization changes
- Scoring algorithm changes

**Regression Test Checklist:**
```markdown
- [ ] Create new client profile
- [ ] Execute assessment (10+ queries)
- [ ] View AEO Readiness Score
- [ ] View competitive benchmarking
- [ ] Download PDF report
- [ ] Create new query manually
- [ ] View query results and citations
- [ ] Edit organization settings
- [ ] Invite new team member
- [ ] Switch between organizations (if multi-org user)
```

---

## Test Data Management

### Test Organizations

**Org 1: Acme Corp (B2B SaaS)**
- Industry: B2B SaaS
- Competitors: Salesforce, HubSpot, Zoho
- Expected AEO Score: 45-55 (needs improvement)

**Org 2: HealthTech Co (Healthcare)**
- Industry: Healthcare Technology
- Competitors: Epic, Cerner, Athenahealth
- Expected AEO Score: 30-40 (low visibility)

**Org 3: FinServe Inc (Financial Services)**
- Industry: Fintech
- Competitors: Stripe, Square, PayPal
- Expected AEO Score: 70-80 (strong visibility)

### Test Queries

**Healthcare Industry:**
- "What are the best EHR systems for small practices?"
- "How do I choose a medical billing platform?"
- "What is the most secure patient portal software?"

**B2B SaaS Industry:**
- "What are the best CRM platforms for startups?"
- "How do I choose marketing automation software?"
- "What is the most affordable sales engagement tool?"

---

## Monitoring and Alerting

### Production Monitoring

**Platform Health:**
- Uptime monitoring (Vercel, UptimeRobot)
- API response times (Vercel Analytics)
- Error tracking (Sentry)
- Database performance (Supabase Dashboard)

**Business Metrics:**
- Assessments completed per day
- Average assessment generation time
- Consultant active users
- Client satisfaction scores

**Cost Tracking:**
- LLM API costs per assessment
- Infrastructure costs (Vercel + Supabase)
- Cost per client engagement

### Alert Thresholds

**Critical Alerts (Page On-Call):**
- Platform down (> 5 min)
- API error rate > 5%
- Database connection failures
- Data corruption detected

**High Priority Alerts (Slack Notification):**
- API response time > 500ms (P95)
- LLM API costs > $100/day
- Failed assessment generation
- Security events (unauthorized access attempts)

---

## UAT Sign-Off Checklist

### Phase 1 (Week 4): Assessment MVP

**Product Owner:** [ ] Approved
**Engineering Lead:** [ ] Approved
**QA Lead:** [ ] Approved
**Pilot Consultant:** [ ] Approved

**Sign-Off Criteria:**
- [ ] All P0 and P1 bugs fixed
- [ ] Functional acceptance criteria met
- [ ] Performance targets met
- [ ] Security audit passed

---

### Phase 4 (Week 12): Pilot Launch

**Product Owner:** [ ] Approved
**Engineering Lead:** [ ] Approved
**QA Lead:** [ ] Approved
**Service Design Lead:** [ ] Approved

**Sign-Off Criteria:**
- [ ] All pilot assessments completed successfully
- [ ] Consultant NPS > 50
- [ ] Client satisfaction > 85%
- [ ] Platform reliability > 99%

---

### Phase 5 (Week 16): Production Launch

**Executive Sponsor:** [ ] Approved
**Product Owner:** [ ] Approved
**Engineering Lead:** [ ] Approved
**QA Lead:** [ ] Approved
**Security Lead:** [ ] Approved

**Sign-Off Criteria:**
- [ ] All acceptance criteria met
- [ ] Full regression suite passes
- [ ] Documentation complete
- [ ] Monitoring and alerting configured
- [ ] Rollback plan tested

---

## Conclusion

**UAT Framework validates that AIQ is:**
1. **Accurate** (< 2% error rate on AEO scores)
2. **Fast** (< 2 hour assessments)
3. **Reliable** (99.5%+ uptime)
4. **Consultant-Ready** (90%+ satisfaction)

**Validation Approach:** 4 layers (type-check, unit, integration, E2E) + 3-5 client pilot program

**Timeline:** 16 weeks from development kickoff to production launch

---

**Document Status:** ✅ UAT framework complete
**Owner:** QA Lead + Product Management
**Related Documents:**
- [10_SUCCESS_CRITERIA.md](./10_SUCCESS_CRITERIA.md) - Metrics and KPIs
- [07_PLATFORM_ROADMAP.md](./07_PLATFORM_ROADMAP.md) - Implementation timeline
- [12_PILOT_PLAN.md](./12_PILOT_PLAN.md) - Beta rollout strategy
