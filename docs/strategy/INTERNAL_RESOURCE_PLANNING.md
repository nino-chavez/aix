# AIQ Internal Resource Planning
**Complete SDLC Team Composition for Prototype → Production Launch**

**Version:** 1.0
**Date:** 2025-10-26
**Classification:** Internal - Resource Planning
**Purpose:** Define internal consulting resources needed across all software development disciplines

---

## Executive Summary

**Goal:** Take AIQ from AI-assisted solo development prototype to production-ready consultant platform

**Current State:** Functional multi-LLM platform with core infrastructure (Next.js, TypeScript, Supabase, RLS) developed by solo engineer using AI coding agents

**Critical Context:** AI-assisted development requires **comprehensive baseline audit** before professional team handoff to identify technical debt, usability gaps, and security vulnerabilities

**Revised Approach:**

- **Phase 0 (NEW):** Pre-Implementation Audit & Remediation (2-4 weeks, $20k-$70k)
- **Phase 1-5:** Feature Implementation (16 weeks, $108k)

**Gap to Production:** Unknown until audit complete (estimated 15-20% enhancement + unknown remediation work)

**Resource Requirement:** Cross-functional team spanning 7 SDLC disciplines + audit team for baseline assessment

---

## Part 1: SDLC Disciplines Required

### 1. **Software Engineering** (Core Development)
**Critical Path:** 100% required for all 16 weeks

**Responsibilities:**
- Backend services (scoring engine, competitive analysis, report generation)
- Frontend components (consultant dashboard, white-label PDF templates)
- API integrations (Moz, Ahrefs, GA4)
- Database schema enhancements (scoring tables, benchmarking views)
- Performance optimization (< 2 hour assessment generation)

**Current State:**
- Multi-LLM execution working (Claude, GPT-4, Gemini, Perplexity)
- Citation parsing functional (4 formats)
- Cost tracking operational
- Real-time SSE updates working
- Multi-tenant RLS implemented (40+ policies)

**Gaps:**
- AEO Readiness Score calculation engine
- Competitive benchmarking service layer
- White-label PDF generation
- Enhanced query generation (SemanticIQ-level quality)
- Consultant multi-client dashboard

---

### 2. **Product Management** (Requirements & Prioritization)
**Critical Path:** 40% allocation (8 hrs/week × 16 weeks = 128 hours)

**Responsibilities:**
- Define AEO Readiness Score calculation methodology
- Validate consultant workflow (assessment generation → report delivery)
- Prioritize feature backlog (16-week timeline constraints)
- User story definition with acceptance criteria
- Stakeholder communication (consultant feedback integration)
- Trade-off decisions (MVP scope vs. nice-to-have)

**Why Essential:**
- Prevents "developer building in isolation" syndrome
- Ensures consultant usability (internal users = less forgiving than external)
- Validates business logic (scoring algorithm must reflect AEO reality)
- Manages scope creep (consultant requests will be endless)

**Deliverables:**
- AEO Score calculation specification (4 dimensions, weighted averages, benchmarks)
- White-label PDF template requirements (Accenture Song branding guidelines)
- Consultant dashboard wireframes (multi-client management)
- Phase gate criteria (Week 4, Week 12, Week 16 success metrics)

---

### 3. **UX/UI Design** (User Experience & Visual Design)
**Critical Path:** Contract engagement (60 hours total, Weeks 3-4, 11-12)

**Responsibilities:**
- White-label PDF report template design (11-page structure)
- Consultant dashboard information architecture
- Data visualization design (gauge charts, competitive bar charts)
- Accenture Song brand guideline application
- Responsive design specifications

**Why Essential:**
- White-label PDFs presented to Fortune 500 clients must be executive-ready quality
- Consultant efficiency depends on intuitive multi-client dashboard
- Data visualization clarity = faster consultant interpretation

**Deliverables:**
- White-label PDF template (Figma → React-PDF conversion)
- Consultant dashboard wireframes (high-fidelity)
- Component design system (charts, tables, score visualizations)
- Brand guideline compliance checklist

---

### 4. **Quality Assurance** (Functional Testing & Validation)
**Critical Path:** Contract engagement (80 hours total, Weeks 13-16)

**Responsibilities:**
- Functional testing (AEO Score calculation accuracy)
- Multi-LLM edge case testing (timeouts, rate limits, parsing errors)
- PDF generation validation (chart rendering, brand compliance)
- Multi-tenant data isolation verification (RLS policy testing)
- Performance testing (< 2 hour assessment generation target)
- Regression testing (ensure existing features don't break)

**Why Essential:**
- AEO Score calculation errors = consultant credibility loss with clients
- Multi-tenant RLS bugs = data leakage between organizations (critical security risk)
- PDF generation bugs = unpresentable client reports

**Testing Scope:**
- Unit tests: 80%+ coverage (lib/services/*)
- Integration tests: End-to-end scoring workflow
- E2E tests: Consultant assessment generation flow (Playwright)
- Performance tests: 100-query batch generation under 2 hours

**Deliverables:**
- Test plan (functional, integration, E2E, performance)
- Test case library (200+ test cases)
- Bug reports with severity classification
- Regression test suite (automated)

---

### 5. **DevOps / Platform Engineering** (Infrastructure & Deployment)
**Critical Path:** 10% allocation (4 hrs/week × 16 weeks = 64 hours)

**Responsibilities:**
- CI/CD pipeline setup (GitHub Actions)
- Staging environment configuration
- Production deployment automation
- Monitoring and alerting setup (Vercel, Supabase)
- Database migration strategy
- Backup and disaster recovery plan

**Why Essential:**
- Consultant platform downtime = blocked revenue-generating work
- Database migrations need zero-downtime strategy
- Staging environment = safe testing before production

**Current State:**
- Vercel Pro deployment working ($20/mo)
- Supabase Pro database configured ($25/mo)
- Basic GitHub Actions (lint, type-check)

**Gaps:**
- Staging environment (separate Supabase project)
- Production deployment checklist
- Monitoring dashboards (Vercel Analytics + Supabase Logs)
- Database backup verification

**Deliverables:**
- CI/CD pipeline (automated deployments)
- Staging environment (mirrors production)
- Monitoring dashboards (uptime, errors, performance)
- Deployment runbook (rollback procedures)

---

### 6. **Data Engineering / Analytics** (NOT REQUIRED - Covered by Product Owner)
**Critical Path:** N/A

**Rationale for Exclusion:**
- AEO Score calculation = business logic, not data pipeline engineering
- Multi-LLM data aggregation = already implemented (working prototype)
- Competitive benchmarking = SQL queries, not ETL pipelines
- Product Owner can define calculation logic, engineer implements

**If Needed Later:**
- GA4 integration (ROI tracking) = 20 hours engineer time, not dedicated data role
- Historical trend analysis = materialized views, standard backend work

---

### 7. **Security / Compliance** (NOT REQUIRED - Existing Architecture Sufficient)
**Critical Path:** N/A

**Rationale for Exclusion:**
- Multi-tenant RLS already implemented (40+ policies)
- API key encryption operational (AES-256-GCM)
- Supabase provides SOC 2 Type II compliance
- Internal consulting tool = lower compliance requirements than client-facing SaaS

**Security Validation (Within QA Scope):**
- RLS policy testing (data isolation between orgs)
- API key encryption verification
- Auth boundary testing

---

## Part 2: Career Levels by Discipline

### Accenture Career Level Framework

| Level | Title | Years Experience | Salary Range | Loaded Cost/Hour | Typical Allocation |
|-------|-------|-----------------|--------------|------------------|-------------------|
| **Level 12** | Analyst | 0-2 years | $70k-$80k | $50-$60/hr | Junior tasks, support |
| **Level 11** | Consultant | 2-4 years | $95k-$115k | $65-$80/hr | Mid-level delivery |
| **Level 10** | Senior Consultant | 4-7 years | $110k-$130k | $75-$90/hr | Senior execution |
| **Level 9** | Manager | 7-10 years | $150k-$170k | $100-$115/hr | Team leadership |
| **Level 8** | Senior Manager | 10-15 years | $190k-$220k | $130-$150/hr | Strategic oversight |

**Loaded Cost Calculation:**
- Base Salary ÷ 2,080 hours (annual working hours)
- × 1.4 multiplier (benefits: health insurance, 401k match, PTO, payroll taxes, overhead)
- Example: $110k salary → $52.88/hr base → $74/hr loaded cost

---

### Discipline-Specific Level Requirements

#### 1. Software Engineering
**Optimal Level:** **Senior Consultant (Level 10)** or **Manager (Level 9)**

**Rationale:**
- Requires 4-7 years experience minimum
- Must architect multi-service integration (LLMs, Moz, Ahrefs, GA4)
- Complex scoring algorithm implementation (4 dimensions, weighted calculations)
- Multi-tenant database expertise (Supabase RLS)
- Full-stack capability (Next.js, React, TypeScript, PostgreSQL)

**NOT Junior/Analyst (Level 12):**
- Too complex for 0-2 years experience (multi-LLM orchestration, RLS, real-time SSE)
- Risk of architectural mistakes (hard to fix mid-project)

**NOT Senior Manager (Level 8):**
- Overqualified (not enough strategic complexity to justify $130-150/hr)
- Better utilized on client-facing architecture reviews

**Selected Level:** **Senior Consultant (Level 10)** at $75-90/hr loaded cost

---

#### 2. Product Management
**Optimal Level:** **Consultant (Level 11)** or **Senior Consultant (Level 10)**

**Rationale:**
- Requires 2-7 years product experience
- Must understand consultant workflows (internal user empathy)
- Business logic definition (AEO scoring methodology)
- Scope management (16-week timeline constraints)
- Part-time allocation (8 hrs/week = no need for Manager-level overhead)

**NOT Analyst (Level 12):**
- Insufficient experience to define scoring algorithm
- Risk of over-relying on engineer for product decisions

**NOT Manager (Level 9):**
- Overkill for part-time role (8 hrs/week)
- Better utilized on broader portfolio management

**Selected Level:** **Consultant (Level 11)** at $65-80/hr loaded cost

---

#### 3. UX/UI Design
**Optimal Level:** **Consultant (Level 11)** or **Contractor** ($40-60/hr)

**Rationale:**
- 60 hours total (contract engagement)
- White-label PDF template design (not simple wireframes)
- Accenture Song brand guideline application
- Data visualization expertise (gauge charts, competitive bar charts)

**Contract vs. Internal:**
- **Contract Specialist ($40-60/hr):** More cost-effective for 60-hour engagement
- **Internal Consultant ($65-80/hr):** Better if reusable design system needed

**Selected Level:** **Contract Specialist** at $40-50/hr (market rate for UX/UI contractor)

---

#### 4. Quality Assurance
**Optimal Level:** **Analyst (Level 12)** or **Contract QA** ($20-30/hr)

**Rationale:**
- 80 hours total (contract engagement)
- Functional testing (no complex automation architecture)
- Test case execution (manual + automated)
- Junior-level work appropriate (0-2 years experience)

**Contract vs. Internal:**
- **Contract QA ($20-30/hr):** Standard market rate for contract QA engineer
- **Internal Analyst ($50-60/hr):** Overpriced for functional testing

**Selected Level:** **Contract QA Specialist** at $20-25/hr

---

#### 5. DevOps / Platform Engineering
**Optimal Level:** **Senior Consultant (Level 10)** (Shared from Engineering Team)

**Rationale:**
- 64 hours total (10% of senior engineer's time)
- CI/CD pipeline setup (GitHub Actions, Vercel, Supabase)
- Infrastructure-as-code (deployment automation)
- Production monitoring (Vercel Analytics, Supabase Logs)

**Shared Resource:**
- Same senior engineer doing software development
- DevOps work integrated into engineering sprint (no separate headcount)

**Selected Level:** **Senior Consultant (Level 10)** at $75-90/hr loaded cost (shared)

---

## Part 3: Optimal Team Composition (16-Week Timeline)

### Full Team Breakdown

| Role | Level | Allocation | Hours | Loaded Rate | Cost | Rationale |
|------|-------|-----------|-------|-------------|------|-----------|
| **Senior Full-Stack Engineer** | Senior Consultant (L10) | 100% (16 weeks) | 640 hrs | $85/hr | **$54,400** | Core platform build + DevOps (10% time) |
| **Product Owner** | Consultant (L11) | 25% (8 hrs/week) | 128 hrs | $75/hr | **$9,600** | Requirements, prioritization, consultant workflow validation |
| **UX/UI Designer** | Contract Specialist | Contract (60 hrs) | 60 hrs | $45/hr | **$2,700** | White-label PDF templates, consultant dashboard wireframes |
| **QA Engineer** | Contract Specialist | Contract (80 hrs) | 80 hrs | $22/hr | **$1,760** | Functional testing, multi-tenant validation, performance testing |
| | | | **908 hrs** | | **$68,460** | **Total Team Cost (16 weeks)** |

### Phase-Specific Staffing

#### **Phase 1: Weeks 1-4 (AEO Score MVP)**
**Team:**
- Senior Engineer: 100% (160 hrs)
- Product Owner: 25% (32 hrs)
- **Subtotal:** 192 hrs, $17,000

**Deliverables:**
- AEO Readiness Score calculation engine
- Competitive benchmarking service
- White-label PDF reporting (basic)

---

#### **Phase 2: Weeks 5-7 (Source Intelligence)**
**Team:**
- Senior Engineer: 100% (120 hrs)
- Product Owner: 25% (24 hrs)
- **Subtotal:** 144 hrs, $12,600

**Deliverables:**
- Moz/Ahrefs API integration
- Citation source enrichment
- Structured data audit
- AI crawler analytics

---

#### **Phase 3: Weeks 8-10 (Gap Analysis & Discovery)**
**Team:**
- Senior Engineer: 100% (120 hrs)
- Product Owner: 25% (24 hrs)
- UX/UI Designer: 30 hrs (dashboard wireframes)
- **Subtotal:** 174 hrs, $14,250

**Deliverables:**
- Enhanced query generation (SemanticIQ-level)
- Content gap analysis
- Consultant dashboard design

---

#### **Phase 4: Weeks 11-12 (ROI Tracking & Consultant Tools)**
**Team:**
- Senior Engineer: 100% (80 hrs)
- Product Owner: 25% (16 hrs)
- UX/UI Designer: 30 hrs (PDF template finalization)
- **Subtotal:** 126 hrs, $11,010

**Deliverables:**
- GA4 integration
- Historical trend analysis
- Multi-client consultant dashboard
- White-label PDF template (production-ready)

---

#### **Phase 5: Weeks 13-16 (Testing, QA, Launch Prep)**
**Team:**
- Senior Engineer: 100% (160 hrs)
- Product Owner: 25% (32 hrs)
- QA Engineer: 80 hrs (full contract)
- **Subtotal:** 272 hrs, $13,600

**Deliverables:**
- Comprehensive testing (unit, integration, E2E)
- Bug fixes and performance optimization
- Documentation (consultant training guide)
- Production launch preparation

---

## Part 4: Total Investment Calculation

### Phase 0: Pre-Implementation Audit & Remediation

**See Part 8 below for complete audit framework and budget scenarios.**

**Quick Summary:**
- **Audit Team:** Senior Engineer, UX Designer, QA Engineer, Security Consultant
- **Cost Range:** $24.5k-$71.5k (depending on baseline quality)
- **Recommended Budget:** $45k (Likely Case: Good Baseline 70-89)
- **Timeline:** 2-3 weeks

---

### Phase 1-5: Implementation Team Costs (16 Weeks)

| Component | Hours | Rate | Cost | % of Budget |
|-----------|-------|------|------|-------------|
| **Senior Full-Stack Engineer** | 640 | $85/hr | $54,400 | 79.5% |
| **Product Owner (part-time)** | 128 | $75/hr | $9,600 | 14.0% |
| **UX/UI Designer (contract)** | 60 | $45/hr | $2,700 | 3.9% |
| **QA Engineer (contract)** | 80 | $22/hr | $1,760 | 2.6% |
| **TOTAL TEAM COST** | **908** | | **$68,460** | **100%** |

### Additional Costs (Year 1)

| Item | Cost | Frequency | Annual Total |
|------|------|-----------|--------------|
| **Vercel Pro** | $20/mo | 12 months | $240 |
| **Supabase Pro** | $25/mo | 12 months | $300 |
| **Moz API** | $599/mo | 12 months | $7,188 |
| **Ahrefs API** | $1,000/mo | 12 months | $12,000 |
| **Sales Enablement** | $200/hr | 100 hours | $20,000 |
| **TOTAL ADDITIONAL** | | | **$39,728** |

### **Grand Total Investment (Year 1) - WITH PHASE 0**

**See Part 8 for complete Phase 0 budget scenarios (Best/Likely/Worst Case).**

**Recommended Budget (Likely Case):**

| Phase | Component | Cost | Timeline |
|-------|----------|------|----------|
| **PHASE 0** | Audit & Remediation | $45,000 | 3 weeks |
| **PHASE 1-5** | Implementation Team | $68,460 | 16 weeks |
| **PHASE 1-5** | Infrastructure (12 months) | $540 | Year 1 |
| **PHASE 1-5** | APIs (12 months) | $19,188 | Year 1 |
| **PHASE 1-5** | Sales Enablement | $20,000 | 100 hours |
| | **PHASE 1-5 SUBTOTAL** | **$108,188** | 16 weeks |
| | **TOTAL YEAR 1** | **$153,188** | 19 weeks |

**Budget Range (by baseline quality):**

- **Best Case** (90-100 baseline): $132,688 (18 weeks)
- **Likely Case** (70-89 baseline): $153,188 (19 weeks) ← **RECOMMENDED**
- **Worst Case** (50-69 baseline): $179,688 (20 weeks)
- **Restart** (0-49 baseline): $108,188 (16 weeks fresh start)

**Revised ROI (Likely Case: $153k investment):**

| Scenario | Net Profit | ROI |
|----------|------------|-----|
| **Conservative** (50% conversion, $500k avg) | $647k | **4.2x** |
| **Base Case** (70% conversion, $750k avg) | $1.53M | **10.0x** |
| **Aggressive** (80% conversion, $1M avg) | $2.41M | **15.7x** |

---

## Part 5: Justification & Risk Analysis

### Why This Team Composition?

#### **1 Senior Engineer (Not Junior or Mid-Level Team)**
**Rationale:**
- Platform is 80% complete with complex architecture (multi-LLM, RLS, real-time SSE)
- Remaining 20% requires architectural judgment (scoring engine, competitive analysis)
- 1 senior engineer faster than 2-3 junior engineers (coordination overhead eliminated)
- 16-week timeline aggressive = need velocity

**Risk of Junior Team:**
- Architectural mistakes in scoring engine (hard to fix mid-project)
- Multi-tenant RLS bugs (critical security risk)
- Miss 16-week timeline due to learning curve

---

#### **Part-Time Product Owner (Not Full-Time)**
**Rationale:**
- Internal consulting platform (not client-facing SaaS) = lower UX bar
- Consultant users are forgiving (not consumer-grade expectations)
- Core framework already defined (AEO Readiness Score methodology documented)
- 8 hrs/week sufficient for requirements definition + consultant feedback integration

**Risk of No Product Owner:**
- Developer builds technically impressive tool that consultants find unusable
- Scope creep (consultant feature requests derail 16-week timeline)
- Business logic errors in scoring algorithm (undermines consultant credibility)

---

#### **Contract UX/UI (Not Full-Time Designer)**
**Rationale:**
- 60 hours total work (2 deliverables: PDF template + dashboard wireframes)
- White-label PDF is one-time design (not iterative product)
- Contract specialist at $45/hr vs. internal at $65-80/hr (32% cost savings)

**Risk of No Designer:**
- White-label PDFs presented to Fortune 500 clients look amateurish
- Consultant dashboard unusable (slow multi-client management)

---

#### **Contract QA (Not Internal QA Analyst)**
**Rationale:**
- 80 hours functional testing (Weeks 13-16 only)
- Test case execution = junior-level work
- Contract at $22/hr vs. internal analyst at $50-60/hr (56% cost savings)

**Risk of No QA:**
- AEO Score calculation bugs = consultant credibility loss with clients
- Multi-tenant data leakage (critical security breach)
- PDF generation errors = unpresentable reports

---

### Resource Risks & Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|-----------|------------|
| **Senior engineer leaves mid-project** | HIGH (project halted) | LOW (16 weeks short) | Document architecture decisions, daily git commits, pair programming with PO |
| **Product owner unclear on requirements** | MEDIUM (rework) | MEDIUM | Weekly alignment meetings, written specifications, consultant pilot feedback |
| **Designer misinterprets brand guidelines** | MEDIUM (PDF redesign) | LOW | Accenture Song brand kit provided upfront, 2 review cycles budgeted |
| **QA finds critical bugs late (Week 15-16)** | HIGH (launch delay) | MEDIUM | Continuous testing during development (not just Phase 5), daily builds |
| **Consultant adoption low despite quality platform** | HIGH (wasted $108k) | MEDIUM | Executive mandate, success stories, training program (100 hrs budgeted) |

---

## Part 6: Comparison to External Agency

### External Agency Estimate (Same Scope)

| Role | Agency Rate | Hours | Cost |
|------|-------------|-------|------|
| Senior Engineer | $150-200/hr | 640 | $96,000-$128,000 |
| Product Manager | $150-175/hr | 128 | $19,200-$22,400 |
| UX/UI Designer | $125-150/hr | 60 | $7,500-$9,000 |
| QA Engineer | $75-100/hr | 80 | $6,000-$8,000 |
| **TOTAL EXTERNAL** | | **908** | **$128,700-$167,400** |

### Internal vs. External Cost Comparison

| Approach | Team Cost | Infrastructure + APIs | Total Year 1 | Savings |
|----------|-----------|----------------------|--------------|---------|
| **Internal Team** | $68,460 | $39,728 | **$108,188** | Baseline |
| **External Agency** | $128,700-$167,400 | $39,728 | **$168,428-$207,128** | -$60k to -$99k |

**Internal Resource Advantage:** 36-48% cost savings vs. external agency

**Additional Benefits:**
- Institutional knowledge retained (not locked in agency)
- Faster iteration cycles (no agency coordination overhead)
- Ongoing support post-launch (internal team available)
- Strategic asset development (consulting IP, not vendor deliverable)

---

## Part 7: Recommended Resource Plan

### Option A: Lean Team (Recommended) — $108,188

**Team:**
- 1 Senior Full-Stack Engineer (Level 10, 100% × 16 weeks) = $54,400
- 1 Product Owner (Level 11, 25% × 16 weeks) = $9,600
- 1 UX/UI Designer (Contract, 60 hrs) = $2,700
- 1 QA Engineer (Contract, 80 hrs) = $1,760

**Total Team:** $68,460
**Total Year 1:** $108,188

**ROI:**
- Conservative (50% conversion, $500k avg): 5.0x
- Base Case (70% conversion, $750k avg): 11.7x
- Aggressive (80% conversion, $1M avg): 18.2x

**Advantages:**
- Lowest cost (36-48% below external agency)
- Critical oversight in place (PO, UX, QA)
- Realistic for 16-week timeline

**Risks:**
- Single engineer dependency (no redundancy)
- Part-time PO may bottleneck requirements (8 hrs/week tight)

---

### Option B: Enhanced Team — $145,260

**Team:**
- 1 Senior Full-Stack Engineer (Level 10, 100% × 16 weeks) = $54,400
- 1 Mid-Level Engineer (Level 11, 50% × 16 weeks) = $16,640
- 1 Product Owner (Level 10, 50% × 16 weeks) = $18,000
- 1 UX/UI Designer (Level 11, 120 hrs) = $8,400
- 1 QA Engineer (Level 12, 160 hrs) = $8,000
- 1 DevOps Engineer (Level 10, 25% × 16 weeks) = $13,600

**Total Team:** $119,040
**Total Year 1:** $158,768

**ROI:**
- Conservative: 3.4x
- Base Case: 8.0x
- Aggressive: 12.4x

**Advantages:**
- 2 engineers = redundancy, faster velocity
- 50% PO = no requirements bottleneck
- Dedicated DevOps = robust CI/CD, monitoring

**Risks:**
- 47% higher cost than Option A
- Coordination overhead (6 people vs. 4)
- May be over-engineered for internal tool

---

### Option C: Minimal Team (NOT Recommended) — $76,560

**Team:**
- 1 Senior Full-Stack Engineer (Level 10, 100% × 16 weeks) = $54,400
- 1 Product Owner (Level 11, 10% × 16 weeks) = $4,800
- No UX/UI Designer
- No QA Engineer

**Total Team:** $59,200
**Total Year 1:** $98,928

**ROI:**
- Conservative: 5.5x
- Base Case: 12.8x
- Aggressive: 19.9x

**Advantages:**
- Lowest possible cost (9% below Option A)
- Fastest decision-making (2 people)

**Risks:**
- **WHITE-LABEL PDFs UNPRESENTABLE** (no designer = amateurish Fortune 500 client reports)
- **CRITICAL BUGS IN PRODUCTION** (no QA = multi-tenant data leakage risk)
- **CONSULTANT ADOPTION LOW** (no UX validation = unusable dashboard)
- **FALSE ECONOMY:** Save $9k upfront, risk $108k investment failure

---

## Part 8: Pre-Implementation Audit (Phase 0)

### Context: AI-Assisted Solo Development Requires Baseline Validation

**Current Situation:** AIQ prototype developed by solo engineer using AI coding agents (Claude Code, Cursor, etc.)

**Risk:** AI-assisted development may introduce:
- Architectural inconsistencies (pattern mixing across AI sessions)
- UI/UX usability gaps (no human design oversight)
- Functional edge cases (AI agents miss real-world scenarios)
- Security vulnerabilities (multi-tenant RLS complexity)
- Technical debt (expedient solutions vs. maintainable code)

**Solution:** Comprehensive 4-layer audit before professional team handoff

---

### Audit Scope: 4 Dimensions

#### **1. Code Quality Audit**

**Assessment Areas:**
- Architectural consistency (App Router vs. Pages Router mixing, pattern duplication)
- TypeScript type safety (`any` usage, `@ts-ignore` suppressions, missing return types)
- Error handling (try/catch coverage, centralized logging, user-friendly messages)
- Code organization (circular dependencies, business logic isolation)
- Performance (N+1 queries, bundle size <500KB, caching strategy)
- Testing coverage (>80% unit tests, integration tests, E2E tests)

**Tools:** jscpd (duplication), madge (circular deps), npm audit, TypeScript compiler

**Scoring:** 0-100 (weighted across 6 sub-dimensions)

---

#### **2. UI/UX Audit**

**Assessment Areas:**
- Usability heuristics (Nielsen's 10: visibility, consistency, error prevention)
- Accessibility (WCAG 2.1 Level AA, axe-core automated + manual keyboard testing)
- Design system compliance (shadcn/ui, brand colors, no inline styles)
- Consultant workflow validation (task-based testing with 3-5 consultants, <2 hour assessment target)
- Data visualization quality (chart clarity, color blindness, mobile responsive)

**Tools:** Chrome DevTools Lighthouse, axe-core, Nielsen heuristic walkthrough, consultant usability testing

**Scoring:** 0-100 (weighted across 5 sub-dimensions)

---

#### **3. Functional Audit**

**Assessment Areas:**
- Feature completeness (gap analysis vs. 16-week roadmap Phase 1-5)
- Edge case handling (LLM failures, empty data, API timeouts, malformed responses)
- Data integrity (database constraints, orphaned records, audit logging)
- Real-world reliability (load testing 50 concurrent assessments, 7-day soak test)
- Integration quality (rate limiting, error handling, cost tracking accuracy)

**Tools:** k6/Artillery (load testing), PostgreSQL constraint analysis, manual edge case testing

**Scoring:** 0-100 (weighted across 5 sub-dimensions)

---

#### **4. Security Audit**

**Assessment Areas:**
- Multi-tenant RLS (penetration testing for cross-tenant data leakage, privilege escalation)
- Authentication (session management, CSRF protection, password security)
- API security (input validation, SQL injection prevention, XSS sanitization)
- Dependency vulnerabilities (npm audit for high/critical CVEs)
- Secrets management (.env gitignored, rotation, least privilege)

**Tools:** Manual penetration testing, npm audit, git history secret scanning

**Scoring:** 0-100 (weighted across 5 sub-dimensions)

---

### Audit Team & Budget

**Phase 0 Team (2-4 weeks):**

| Role | Hours | Rate | Cost | Responsibilities |
|------|-------|------|------|------------------|
| **Senior Engineer (L10)** | 40-120 | $85/hr | $3,400-$10,200 | Code quality audit, architectural remediation |
| **UX Designer (Contract)** | 40-80 | $45/hr | $1,800-$3,600 | UI/UX audit, usability testing (3-5 consultants), design fixes |
| **QA Engineer (Contract)** | 60-80 | $22/hr | $1,320-$1,760 | Functional audit, edge case testing, load testing |
| **Security Consultant** | 20-40 | $150/hr | $3,000-$6,000 | Security audit, penetration testing, RLS validation |
| **PHASE 0 TOTAL** | **160-320** | | **$9,520-$21,560** | 2-4 weeks baseline assessment + remediation |

---

### Remediation Budget Scenarios

**Based on Overall Baseline Quality Score (0-100):**

#### **Scenario A: Excellent Baseline (90-100)**
- **Remediation:** $15,000 (1-2 weeks)
- **Issues:** Minor refactoring, accessibility fixes, edge case handling
- **Total Phase 0:** $9.5k (audit) + $15k (remediation) = **$24,500**
- **Total Investment:** $108k + $24.5k = **$132,500**
- **ROI:** 5.2x-18.7x

#### **Scenario B: Good Baseline (70-89) — RECOMMENDED**
- **Remediation:** $30,000 (2-3 weeks)
- **Issues:** Architectural consistency fixes, usability improvements, RLS policy gaps
- **Total Phase 0:** $15k (audit) + $30k (remediation) = **$45,000**
- **Total Investment:** $108k + $45k = **$153,000**
- **ROI:** 4.3x-15.8x

**This is the likely scenario and budget recommendation.**

#### **Scenario C: Fair Baseline (50-69)**
- **Remediation:** $50,000 (3-4 weeks)
- **Issues:** Major refactoring, extensive testing, critical security fixes
- **Total Phase 0:** $21.5k (audit) + $50k (remediation) = **$71,500**
- **Total Investment:** $108k + $71.5k = **$179,500**
- **ROI:** 3.7x-13.7x

**Proceed with caution - may uncover more issues during implementation.**

#### **Scenario D: Poor Baseline (0-49) — RESTART RECOMMENDED**
- **Remediation:** $60,000-$80,000 (6-8 weeks) OR restart
- **Issues:** Complete architectural redesign, ground-up UX, security overhaul
- **Recommendation:** Scrap current codebase, restart Phase 1 with professional oversight
- **Total Investment:** $108k (fresh start, 16 weeks)
- **ROI:** 6.4x-22.7x (same as Option A, but clean build)

**Rationale:** Remediation cost ($60k-$80k) + risk of hidden issues > clean rebuild cost

---

### Audit Execution Timeline

#### **Week 0.1-0.2: Parallel Audits (Week 1-2)**
- **Code Quality:** Senior Engineer runs automated scans (jscpd, madge, npm audit, type-check)
- **UI/UX:** UX Designer performs heuristic walkthrough + accessibility scan (axe-core)
- **Functional:** QA Engineer begins edge case testing (LLM failures, empty data)
- **Security:** Security Consultant begins RLS penetration testing

#### **Week 0.3: Consolidation & Prioritization (Week 3)**
- Consolidate findings into master remediation backlog
- Calculate Overall Baseline Quality Score (0-100)
- Prioritize: Critical (P0) → High (P1) → Medium (P2) → Low (P3)
- Estimate remediation effort (hours per issue)

#### **Week 0.4+: Remediation Execution (Variable)**
- Execute P0 (security-critical) and P1 (usability blockers) fixes
- Re-audit fixed areas to verify quality improvements
- Make Go/No-Go decision (Proceed vs. Restart)

---

### Go/No-Go Decision Criteria

**PROCEED with Phase 1-5 IF:**
- Overall Baseline Quality >= 70 (Good or Excellent)
- Zero critical security vulnerabilities (RLS data leakage, auth bypass)
- Consultant usability testing >= 4/5 satisfaction
- Estimated remediation budget <= $50k

**RESTART from scratch IF:**
- Overall Baseline Quality < 50 (Poor)
- Remediation budget > $60k
- Critical architectural flaws requiring complete redesign
- Security audit fails (data leakage, privilege escalation possible)

**PROCEED WITH CAUTION IF:**
- Overall Baseline Quality 50-69 (Fair)
- Remediation budget $50k-$60k
- Risk: May discover more issues during implementation
- Mitigation: Add 2-week contingency buffer to Phase 1-5 timeline

---

### Revised Total Investment (with Phase 0)

**Two-Phase Approach:**

| Phase | Component | Best Case | Likely Case | Worst Case |
|-------|-----------|-----------|-------------|------------|
| **Phase 0** | Audit | $9.5k | $15k | $21.5k |
| **Phase 0** | Remediation | $15k | $30k | $50k |
| **Phase 0** | **Subtotal** | **$24.5k** | **$45k** | **$71.5k** |
| **Phase 1-5** | Implementation Team | $68.5k | $68.5k | $68.5k |
| **Phase 1-5** | APIs | $19.2k | $19.2k | $19.2k |
| **Phase 1-5** | Sales Enablement | $20k | $20k | $20k |
| **Phase 1-5** | Infrastructure | $0.5k | $0.5k | $0.5k |
| **Phase 1-5** | **Subtotal** | **$108.2k** | **$108.2k** | **$108.2k** |
| | **GRAND TOTAL** | **$132.7k** | **$153.2k** | **$179.7k** |
| | **Timeline** | 18 weeks | 19 weeks | 20 weeks |
| | **ROI** | 5.2x-18.7x | 4.3x-15.8x | 3.7x-13.7x |

**Budget Recommendation:** Approve **$153k** (Likely Case: Good Baseline scenario)

**Contingency:** Request additional $26.5k if audit reveals Fair Baseline (total $179.7k)

---

## Part 9: Implementation Recommendations

### Recommended Approach: **Phase 0 + Option A (Lean Team)**

**Total Investment:** $153,000 (Likely Case: Good Baseline)
- Phase 0 (Audit + Remediation): $45,000 (3 weeks)
- Phase 1-5 (Implementation): $108,188 (16 weeks)

**Team Size:**
- Phase 0: 4 specialists (Senior Engineer, UX Designer, QA Engineer, Security Consultant)
- Phase 1-5: 4 people (1 FTE, 3 part-time/contract)

**Timeline:** 19 weeks total (3 weeks audit + 16 weeks implementation)

---

### Hiring Plan (Internal Staffing)

#### **Week -2 to Week 0: Resource Assignment**

**Senior Full-Stack Engineer (Level 10):**
- Profile: 4-7 years experience, Next.js + TypeScript + Supabase expertise
- Availability: 100% allocated (16 weeks, no other client projects)
- Location: Any (remote-first acceptable)
- Reporting: Reports to Engineering Manager or CTO

**Product Owner (Level 11):**
- Profile: 2-4 years product management, consultant workflow understanding
- Availability: 25% allocated (8 hrs/week, can juggle 1 other client engagement)
- Location: Prefer same timezone as engineer (collaboration efficiency)
- Reporting: Reports to Product Director or Strategy Lead

**UX/UI Designer (Contract):**
- Profile: 3+ years UX/UI, white-label design experience, Figma proficiency
- Engagement: 60 hours (Weeks 3-4, 11-12)
- Deliverables: PDF template (Figma file + React-PDF components), dashboard wireframes
- Payment: $2,700 (net 30 payment terms)

**QA Engineer (Contract):**
- Profile: 1-3 years QA, functional testing, Playwright/Jest experience
- Engagement: 80 hours (Weeks 13-16)
- Deliverables: Test plan, 200+ test cases, bug reports, regression suite
- Payment: $1,760 (net 30 payment terms)

---

### Weekly Rhythm (16-Week Execution)

**Weekly Sprint Structure:**
- Monday 9am: Sprint planning (engineer + PO, 1 hour)
- Tuesday-Thursday: Development + testing
- Friday 3pm: Weekly demo (engineer shows progress to PO, 30 min)
- Friday 4pm: Retrospective + next week planning (30 min)

**Monthly Reviews:**
- Week 4: Phase 1 demo (AEO Score MVP) → Executive stakeholder review
- Week 7: Phase 2 demo (Source intelligence) → Pilot consultant feedback
- Week 10: Phase 3 demo (Gap analysis) → Sales team validation
- Week 12: Phase 4 demo (ROI tracking) → Go/no-go decision for Phase 5
- Week 16: Production launch → All-hands demo

---

### Success Metrics (By Phase)

**Phase 1 (Week 4):**
- [ ] AEO Readiness Score calculated for test organization
- [ ] 4 sub-scores (visibility, content readiness, data quality, AI optimization) accurate
- [ ] White-label PDF generated in < 30 seconds
- [ ] Consultant can complete full assessment in < 2 hours

**Phase 4 (Week 12):**
- [ ] Platform ready for pilot (3-5 consultants)
- [ ] All core features functional (assessment, benchmarking, reporting, dashboard)
- [ ] Test coverage >80%
- [ ] Performance: < 2 hour assessment generation for 100-query batch

**Phase 5 (Week 16):**
- [ ] All validations passing (type-check, tests, build, lint)
- [ ] Documentation complete (consultant training guide, troubleshooting)
- [ ] Staging environment validated (mirrors production)
- [ ] 10+ consultants trained and ready to generate assessments

**90 Days Post-Launch:**
- [ ] 50+ assessments generated
- [ ] 70%+ conversion to service engagements (35+ closed)
- [ ] $5.25M+ pipeline created (7 engagements × $750k average)
- [ ] Platform uptime >99.5%

---

## Conclusion

**Recommended Resource Plan: Option A (Lean Team)**

**Total Investment:** $108,188 (Year 1)

**Team Composition:**
- 1 Senior Full-Stack Engineer (640 hours, $54,400)
- 1 Product Owner part-time (128 hours, $9,600)
- 1 UX/UI Designer contract (60 hours, $2,700)
- 1 QA Engineer contract (80 hours, $1,760)

**ROI:** 5.0x-18.2x (Conservative to Aggressive scenarios)

**Key Advantages:**
- 36-48% cost savings vs. external agency
- Critical oversight in place (PO prevents "developer in isolation" risk)
- White-label PDFs executive-ready (UX Designer ensures quality)
- Production-grade quality (QA prevents multi-tenant data leakage)
- Institutional knowledge retained (not locked in vendor)

**Timeline:** 16 weeks from kickoff to production launch

**Risk Mitigation:**
- Single engineer dependency → Documented architecture, daily commits
- Part-time PO bottleneck → Weekly alignment meetings, written specs
- Consultant adoption → Training program ($20k budgeted), executive mandate

**Next Steps:**
1. Approve $108,188 Year 1 investment
2. Assign Senior Full-Stack Engineer (Level 10) + Product Owner (Level 11)
3. Engage UX/UI Designer contract (60 hours, Weeks 3-4, 11-12)
4. Engage QA Engineer contract (80 hours, Weeks 13-16)
5. Week 1 kickoff: AEO Readiness Score calculation engine development

---

**Document Status:** ✅ Internal resource planning complete
**Owner:** Strategy & Operations Team
**Related Documents:**
- [00_STRATEGY_KIT_ELEVATOR_PITCH.md](./00_STRATEGY_KIT_ELEVATOR_PITCH.md) - Elevator pitch with revised $108k financials
- [01_RED_TEAM_STRATEGIC_VALIDATION.md](./01_RED_TEAM_STRATEGIC_VALIDATION.md) - Red Team resource planning validation (Persona 5)
- [09_PLATFORM_ROADMAP.md](./09_PLATFORM_ROADMAP.md) - 16-week implementation plan
- [10_TECHNICAL_ARCHITECTURE.md](./10_TECHNICAL_ARCHITECTURE.md) - Platform capabilities
