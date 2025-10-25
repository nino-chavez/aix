# Mission & Strategy Compliance Instructions

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY
**Applies To:** All workflow modes (Direct, Selective, Thorough)

## Purpose

This document provides enforceable validation checklists to ensure all development work aligns with AIQ's strategic positioning, business model, and platform roadmap. Non-compliance will trigger auto-rollback.

---

## Core Strategic Documents (MUST READ)

Before implementing ANY feature, you MUST verify alignment with:

### 1. Strategic Overview (`docs/strategy/00_STRATEGIC_OVERVIEW.md`)

**What AIQ IS:**
- **Internal consulting platform** for Accenture Song consultants (NOT a client-facing SaaS product)
- **Service generation engine** creating $475k-$1.45M engagement opportunities per client
- **End-to-end delivery framework** (Assess → Strategize → Create → Implement → Optimize)

**What AIQ IS NOT:**
- ❌ NOT a SaaS product with subscription pricing
- ❌ NOT competing with Profound AI or market tools
- ❌ NOT a standalone tool for client self-service
- ❌ NOT designed for direct client access

**Core Value Proposition:**
> "We don't charge you for the visibility tracking tool—that's included in our AI Readiness Assessment. What you're investing in is expert interpretation, strategic roadmap, content production, technical implementation, and ongoing ROI tracking."

**The AEO Readiness Score Framework:**
- Single numeric score (0-100) modeled after Google Lighthouse
- Four weighted dimensions:
  - Visibility Score (30% weight)
  - Content Readiness (25% weight)
  - Data Quality (25% weight)
  - AI Optimization (20% weight)
- Color-coded status (critical/needs-improvement/good/excellent)
- Competitive benchmarking (#X of N brands)
- Before/after improvement tracking

### 2. Platform Roadmap (`docs/strategy/07_PLATFORM_ROADMAP.md`)

**Current Implementation Status:**
- 80-85% complete (Next.js 15 + TypeScript + Supabase)
- Multi-LLM execution working (Claude, GPT-4, Gemini, Perplexity)
- Citation tracking operational
- Cost management implemented
- Multi-tenant SaaS infrastructure complete

**Implementation Gaps (15-20% to MVP):**
1. AEO Readiness Score calculation engine
2. Competitive benchmarking service
3. Content library CRUD
4. Enhanced query generation (SemanticIQ approach)
5. White-label PDF reporting
6. Consultant multi-client dashboard
7. Content generation integration

**16-Week Roadmap:**
- **Phase 1** (Weeks 1-4): AEO Readiness Score MVP
- **Phase 2** (Weeks 5-8): Enhanced Query Generation
- **Phase 3** (Weeks 9-10): Content Library & Citation Intelligence
- **Phase 4** (Weeks 11-12): White-Label Reporting & Multi-Client Dashboard
- **Phase 5** (Weeks 13-16): Production Hardening & Pilot Launch

### 3. Service Framework (`docs/strategy/04_SERVICE_FRAMEWORK.md`)

**Three-Tier Service Model:**
1. **Starter** ($75k-$150k): 4-week assessment + roadmap
2. **Growth** ($250k-$500k): 8-week assessment + content + optimization
3. **Enterprise** ($750k-$1.45M): 12-week full transformation

**Consultant Workflow:**
1. Run AIQ assessment (2 hours)
2. Generate AEO Readiness Score
3. Create competitive benchmark (#X of N)
4. Identify service gaps → $100k-$300k opportunity
5. Present white-label report to client
6. Deliver services (content, technical, optimization)
7. Track before/after metrics to prove ROI

### 4. Technical Architecture (`docs/strategy/08_TECHNICAL_ARCHITECTURE.md`)

**Stack Requirements:**
- Next.js 15 (App Router, Server Components)
- TypeScript strict mode
- Supabase (PostgreSQL + RLS + Realtime)
- Multi-LLM API integrations
- Cost tracking per provider
- White-label PDF generation

**Key Architectural Principles:**
- Leverage Supabase built-in features (RLS, Realtime)
- Use Server Components before Client Components
- Use Server Actions before API routes for mutations
- Implement comprehensive error handling and logging
- Rate limiting for all external API calls

---

## Pre-Implementation Validation Checklist

**Before writing any code, you MUST verify:**

### Strategic Alignment

- [ ] Feature aligns with "Internal Consulting Platform" positioning
- [ ] Feature supports service generation workflow ($475k-$1.45M engagements)
- [ ] Feature designed for consultant users (NOT direct client access)
- [ ] Feature does NOT position AIQ as a SaaS product
- [ ] Feature does NOT compete with Profound AI or market tools

### Business Model Alignment

- [ ] Feature enhances AEO Readiness Score calculation/presentation
- [ ] Feature supports competitive benchmarking capability
- [ ] Feature enables white-label reporting for consultants
- [ ] Feature tracks metrics for before/after ROI proof
- [ ] Feature is NOT client self-service functionality

### Roadmap Alignment

- [ ] Task is part of current phase deliverables
- [ ] All dependencies from previous phases are complete
- [ ] Implementation follows specified workflow mode
- [ ] No future phase features implemented early

### Technical Architecture Alignment

- [ ] Uses Supabase built-in features (RLS, Realtime) when applicable
- [ ] Prefers Server Components over Client Components
- [ ] Uses Server Actions for mutations (not unnecessary API routes)
- [ ] Implements error handling and logging
- [ ] Includes rate limiting for external APIs

---

## During Implementation Checklist

### Code Quality

- [ ] TypeScript strict mode compliance
- [ ] No `any` types (use `unknown` or proper types)
- [ ] Non-null assertions only when provably safe
- [ ] Explicit return types for public APIs
- [ ] Zero compilation errors

### Security & Multi-Tenancy

- [ ] Row-Level Security (RLS) policies implemented
- [ ] Data properly isolated by organization
- [ ] API keys encrypted (AES-256-GCM)
- [ ] No hardcoded credentials
- [ ] Proper authentication checks

### Performance & Cost

- [ ] External API calls rate-limited
- [ ] Cost tracking implemented for LLM calls
- [ ] Budget enforcement with alerts
- [ ] Efficient database queries
- [ ] Proper caching strategies

---

## Post-Implementation Validation Checklist

### Documentation

- [ ] Commit message cites strategic positioning alignment
- [ ] Commit message references service framework support
- [ ] Commit message documents roadmap phase
- [ ] Feature added to phase completion tracker

### Testing

- [ ] Unit tests passing (Jest)
- [ ] Integration tests passing (when applicable)
- [ ] E2E tests for critical consultant workflows (Playwright)
- [ ] Cost tracking validated
- [ ] Multi-tenant data isolation verified

### Compliance Verification

- [ ] No features violating "What AIQ IS NOT" rules
- [ ] No regressions on strategic positioning
- [ ] Phase deliverable marked complete
- [ ] Next phase dependencies satisfied (if applicable)

---

## Auto-Rejection Triggers

**The following will trigger auto-rollback:**

### ❌ Strategic Positioning Violations

**Treating AIQ as SaaS Product:**
- Public subscription pricing pages
- Self-service client signup flows
- Customer support ticketing system
- Public marketing landing pages
- Freemium tier implementations

**Competing with Profound AI:**
- Positioning as "AI monitoring tool"
- Subscription-based pricing for platform access
- Marketing to marketing teams directly
- Feature parity comparisons with market tools

**Standalone Tool Anti-Patterns:**
- Client-facing dashboards without consultant mediation
- Self-service report generation by clients
- Direct client data ingestion workflows
- Public API for client integrations

### ❌ Business Model Violations

**Wrong User Focus:**
- Features designed for client direct use
- UX optimized for marketing team personas
- Self-explanatory interfaces that don't require consultant expertise
- Automated service recommendations without human review

**Wrong Value Proposition:**
- Features that commoditize the platform itself
- Selling tool access instead of service delivery
- ROI calculators for platform subscription (not service engagement)
- Pricing pages for SaaS tiers

### ❌ AEO Readiness Score Violations

**Score Integrity:**
- Score calculation not matching documented algorithm
- Weights not totaling 100% (Visibility 30% + Content 25% + Data 25% + AI Opt 20%)
- Score ranges not matching framework (0-25 critical, 26-50 needs-improvement, etc.)
- Missing competitive benchmarking context (#X of N)

**Lighthouse Model Deviations:**
- Not providing single numeric score (0-100)
- Missing color-coded status indicators
- No categorized sub-scores
- Missing actionable recommendations
- No before/after tracking capability

### ❌ Roadmap Scope Violations

**Phase Discipline:**
- Implementing Phase 2+ features during Phase 1
- Building features not in 16-week roadmap
- Adding "nice-to-have" features before MVP gaps closed
- Refactoring outside current phase scope

**Dependency Violations:**
- Starting Phase 2 work before Phase 1 acceptance criteria met
- Building white-label reporting before score calculation engine complete
- Implementing content library before query generation enhanced

---

## Strategic Principles (Quick Reference)

| Principle | Key Requirement | Anti-Pattern |
|-----------|----------------|--------------|
| **Internal Platform** | Consultant users only | Client self-service features |
| **Service Generation** | $475k-$1.45M opportunity creation | SaaS subscription pricing |
| **AEO Readiness Score** | 0-100 score with 4 dimensions | Vague maturity assessments |
| **Consultant-Mediated** | Expert interpretation required | Self-explanatory client dashboards |
| **Complete Solution** | Assess + strategize + create + implement | Monitoring-only features |

---

## Consultant Workflow (Core User Journey)

**This workflow MUST be supported by all features:**

```
1. Consultant logs into AIQ (internal access)
   ↓
2. Creates new client assessment
   ↓
3. Inputs client domain + competitors
   ↓
4. AIQ runs multi-LLM queries (Claude, GPT-4, Gemini, Perplexity)
   ↓
5. AIQ calculates AEO Readiness Score (0-100)
   - Visibility: 30% weight
   - Content Readiness: 25% weight
   - Data Quality: 25% weight
   - AI Optimization: 20% weight
   ↓
6. AIQ generates competitive benchmark (#X of N brands)
   ↓
7. AIQ identifies service gaps ($100k-$300k opportunity)
   ↓
8. Consultant reviews assessment results
   ↓
9. Consultant generates white-label PDF report
   ↓
10. Consultant presents to client stakeholders
    ↓
11. Client approves service engagement ($475k-$1.45M)
    ↓
12. Consultant delivers services using AIQ:
    - Content creation tracking
    - Technical implementation checklist
    - Performance monitoring
    ↓
13. AIQ tracks before/after metrics to prove ROI
    ↓
14. Client renews for ongoing optimization retainer
```

**Any feature that disrupts this flow is non-compliant.**

---

## Example: Compliant Commit Message

```
feat(Phase 1): Implement AEO Readiness Score calculation engine

Strategic Alignment:
- Internal platform: Score visible only to consultants, not clients
- Service generation: Identifies $100k-$300k gaps per client
- AEO framework: 0-100 score with 4 weighted dimensions (V 30%, CR 25%, DQ 25%, AIO 20%)

Business Model Alignment:
- Supports consultant-mediated assessment workflow
- Enables competitive benchmarking (#X of N brands)
- Foundation for white-label reporting (Phase 4)

Roadmap: Phase 1 (Weeks 1-4) - AEO Readiness Score MVP
Status: Core calculation engine complete

Technical Implementation:
- lib/services/aeo-score-service.ts (score algorithm)
- lib/services/visibility-score-service.ts (citation analysis)
- lib/services/content-readiness-service.ts (crawlability, gaps)
- lib/services/data-quality-service.ts (authority, diversity)
- lib/services/ai-optimization-service.ts (semantic markup, FAQ)

Testing:
- Unit tests: calculateAEOScore() with 5 sample orgs
- Validation: Weighted average = 100%, ranges correct
- Multi-tenant: RLS policies enforce org isolation

Next Phase Unblocked: Phase 1 Week 3 (Competitive Benchmarking) can now begin

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

---

## Example: Rejected Commit (Strategic Violation)

```
feat: Add client self-service signup flow
```

**Rejection Reason:**
- Violates "What AIQ IS NOT" rule (not a SaaS product)
- Violates strategic positioning (internal consulting platform)
- Violates business model (consultant-mediated, not client self-service)
- Not in roadmap (no client-facing features)

**Required Action:** Rollback and focus on consultant workflow features

---

## Quick Reference: What to Build vs What to Reject

### ✅ BUILD (Aligned Features)

**Consultant Workflow:**
- Multi-client dashboard for consultants
- Assessment creation and management
- AEO Readiness Score calculation
- Competitive benchmarking service
- White-label PDF report generation
- Before/after metrics tracking
- Service gap identification

**Internal Platform:**
- Consultant authentication (Supabase Auth)
- Organization management (consultant assigns clients)
- Cost tracking per assessment
- Internal admin dashboards
- Audit logs for compliance

**Service Generation:**
- AEO score algorithm (0-100 with 4 dimensions)
- Gap analysis highlighting $100k-$300k opportunities
- Competitive positioning (#X of N)
- ROI calculator for service justification
- Content recommendations based on gaps

### ❌ REJECT (Non-Aligned Features)

**Client-Facing:**
- Client self-service signup
- Client direct dashboard access
- Client API keys management
- Client payment processing
- Client support ticketing

**SaaS Product:**
- Public pricing pages
- Subscription tier management
- Freemium features
- Public marketing landing pages
- SEO for client acquisition

**Competing with Market Tools:**
- "AI monitoring dashboard" positioning
- Feature parity with Profound AI
- Subscription pricing for tool access
- Direct-to-marketing-team sales

**Standalone Tool:**
- Self-explanatory client interfaces
- Automated recommendations without consultant review
- Client data ingestion without consultant mediation
- Public API for client integrations

---

## Workflow Mode Guidance

### Direct Mode (70-80% token savings)

**Use for:**
- UI polish and styling
- Simple component updates
- Bug fixes with clear root cause
- Documentation updates
- Configuration changes

**Required validation:**
- Self-check against strategic positioning
- No SaaS anti-patterns introduced
- TypeScript compilation passes
- Tests pass

### Selective Mode (40-50% token savings) ⭐ DEFAULT

**Use for:**
- Feature implementations (assessment, scoring, reporting)
- Backend + frontend integration
- API route implementations
- Database schema updates
- LLM API integrations

**Required validation:**
- Strategic alignment verified
- Business model compliance checked
- Roadmap phase confirmed
- Comprehensive testing
- Security review for multi-tenant features

### Thorough Mode (Baseline speed)

**Use for:**
- Authentication and authorization
- AEO Readiness Score algorithm
- Multi-LLM query execution pipeline
- Cost tracking and budget enforcement
- White-label reporting engine
- Competitive benchmarking service

**Required validation:**
- Full compliance review
- Security audit (API keys, RLS, encryption)
- Performance testing
- Cost projection analysis
- Multi-consultant workflow testing

---

## Document History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-10-25 | Initial compliance framework for AIQ |

---

**Status:** Active Enforcement Document
**Next Review:** After Phase 1 completion (Week 4)
**Feedback:** Report compliance issues to `.agent-os/audit-logs/`
