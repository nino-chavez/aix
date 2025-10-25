# Roadmap & Phase Compliance Instructions

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all development work
**Source:** `docs/strategy/07_PLATFORM_ROADMAP.md`

## Purpose

This document ensures all development work aligns with the 16-week implementation roadmap, respects phase dependencies, and updates progress appropriately. Out-of-scope work will trigger auto-rollback.

---

## 16-Week Roadmap Overview

**Goal:** Build internal platform enabling consultants to generate $475k-$1.45M AEO service engagements

**Timeline:** 16 weeks (5 phases) to production-ready platform
**Current Status:** Phase 1 (80-85% platform complete, 15-20% to MVP)

### Phase Overview

| Phase | Timeline | Focus | Priority |
|-------|----------|-------|----------|
| **Phase 1** | Weeks 1-4 | AEO Readiness Score MVP | ⭐⭐⭐ CRITICAL |
| **Phase 2** | Weeks 5-8 | Enhanced Query Generation | ⭐⭐ HIGH |
| **Phase 3** | Weeks 9-10 | Content Library & Citation Intelligence | ⭐⭐ HIGH |
| **Phase 4** | Weeks 11-12 | White-Label Reporting & Multi-Client Dashboard | ⭐ MEDIUM |
| **Phase 5** | Weeks 13-16 | Production Hardening & Pilot Launch | ⭐ MEDIUM |

---

## Phase 1: AEO Readiness Score MVP (Weeks 1-4) [CURRENT]

**Goal:** Generate first professional client assessment report in < 2 hours

**Status:** IN PROGRESS
**Priority:** ⭐⭐⭐ CRITICAL (enables Phase 1 service offering)

### Week 1-2: Score Calculation Engine
**Deliverables:**
- [ ] Overall AEO Score algorithm (`lib/services/aeo-score-service.ts`)
- [ ] Visibility Score calculation (citation rate, mention frequency)
- [ ] Content Readiness Score (structured data, crawlability)
- [ ] Data Quality Score (source authority, citation diversity)
- [ ] AI Optimization Score (semantic markup, FAQ coverage)

**Acceptance Criteria:**
- Calculate score for test organization
- Verify weighted average formula (V:30% + CR:25% + DQ:25% + AIO:20%)
- Confirm score ranges (0-25 critical, 26-50 needs improvement, 51-75 good, 76-100 excellent)
- Test with 5+ sample organizations

### Week 3: Competitive Benchmarking
**Deliverables:**
- [ ] Competitor Analysis Service (`lib/services/competitive-analysis-service.ts`)
- [ ] Market position calculation (#X of N)
- [ ] Gap analysis (points to leader, points to average)

### Week 4: Assessment Report Generation
**Deliverables:**
- [ ] Assessment Report UI (`app/assessment/[id]/report/page.tsx`)
- [ ] Score visualization components
- [ ] Competitive benchmark display
- [ ] Recommendations engine

**Phase 1 Complete When:**
- Consultant can generate full AEO assessment in < 2 hours
- Score calculation accurate and validated
- Competitive benchmarking working
- Professional report display complete

---

## Phase 2: Enhanced Query Generation (Weeks 5-8)

**Goal:** Adopt SemanticIQ's superior query generation approach (9/10 vs 6/10)

**Dependencies:**
- ✅ Phase 1: AEO Score calculation complete

**Deliverables:**
- Content Library CRUD
- Natural prompt transformation
- Journey stage classification
- Cross-stage query variation

---

## Phase 3: Content Library & Citation Intelligence (Weeks 9-10)

**Dependencies:**
- ✅ Phase 2: Enhanced query generation complete

**Deliverables:**
- Content library management
- Citation tracking dashboard
- Content gap analysis

---

## Phase 4: White-Label Reporting & Multi-Client Dashboard (Weeks 11-12)

**Dependencies:**
- ✅ Phase 1: Assessment generation complete
- ✅ Phase 3: Citation intelligence complete

**Deliverables:**
- PDF report generation
- Consultant multi-client dashboard
- Client comparison views

---

## Phase 5: Production Hardening & Pilot Launch (Weeks 13-16)

**Dependencies:**
- ✅ All previous phases complete

**Deliverables:**
- Performance optimization
- Security audit
- Pilot consultant onboarding
- Production deployment

---

## Pre-Implementation Validation (REQUIRED)

**Before writing ANY code:**

### Scope Verification
- [ ] Task is listed in current phase deliverables
- [ ] Task is NOT listed in future phases
- [ ] Task is NOT out of 16-week roadmap scope
- [ ] Current phase allows this work

### Dependency Verification
- [ ] All prerequisite phases complete
- [ ] Required services implemented
- [ ] Required types defined
- [ ] Required infrastructure exists

### Workflow Mode Selection
- [ ] Direct mode for UI polish/bug fixes
- [ ] Selective mode for feature implementation ⭐ DEFAULT
- [ ] Thorough mode for AEO score algorithm, security, cost tracking

---

## Post-Implementation Validation (REQUIRED)

**After completing deliverable:**

### Completion Verification
- [ ] All deliverable checklist items complete
- [ ] Acceptance criteria met
- [ ] No regressions in previous phases
- [ ] Tests passing

### Roadmap Update
- [ ] Mark deliverable as complete
- [ ] Update phase status
- [ ] Document any deviations
- [ ] Update dependency status for next phase

### Documentation
- [ ] Commit message cites phase
- [ ] Audit log documents deliverable completion
- [ ] Any scope changes documented
- [ ] Next phase unblocked (if applicable)

---

## Auto-Rejection Triggers

### ❌ Phase Scope Violations

**Working on Future Phases:**
- Phase 2 query generation before Phase 1 complete
- Phase 4 white-label reporting before Phase 1 + 3 complete
- Phase 5 production hardening before all phases complete

**Out of Roadmap Scope:**
- Features not in 16-week plan
- "Nice-to-have" features before MVP gaps closed
- Client-facing features (violates strategic positioning)
- SaaS product features (violates business model)

### ❌ Dependency Violations

**Starting Work Without Dependencies:**
- Building white-label reporting before score calculation exists
- Content library before query generation enhanced
- Multi-client dashboard before assessment generation complete

### ❌ Workflow Mode Violations

**Using Wrong Mode:**
- Using Direct mode for AEO score algorithm (needs Thorough)
- Using Thorough mode for UI polish (wastes tokens)
- Skipping mode selection for complex features

---

## Example: Compliant Commit Message

```
feat(Phase 1, Week 2): Implement AEO Visibility Score calculation

Phase: Phase 1 (Weeks 1-4) - AEO Readiness Score MVP
Week: Week 2 - Score Calculation Engine
Status: Visibility dimension complete (1 of 4)

Deliverable: Visibility Score calculation service
File: lib/services/visibility-score-service.ts

Implementation:
- Citation rate calculation (% of queries with mentions)
- Mention frequency (average per query)
- Competitive position (#X of N brands)
- Multi-platform coverage (# of LLMs)
- Weighted score (30% of overall AEO score)

Acceptance Criteria Met:
- ✅ Calculates score 0-100
- ✅ Weights correctly (30% of overall)
- ✅ Tested with 5 sample organizations
- ✅ Unit tests passing

Dependencies:
- Uses existing multi-LLM execution (Phase 0 - already built)
- Uses existing citation parser (Phase 0 - already built)

Next Steps:
- Week 2: Complete Content Readiness Score (2 of 4)
- Week 2: Complete Data Quality Score (3 of 4)
- Week 2: Complete AI Optimization Score (4 of 4)
- Week 2: Implement overall score aggregation

Roadmap Status: Phase 1 ~35% complete

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

---

## Example: Rejected Commit (Out of Phase)

```
feat: Add white-label PDF report generation
```

**Rejection Reason:**
- White-label reporting is Phase 4 (Weeks 11-12)
- Current phase is Phase 1 (Weeks 1-4)
- Dependencies not satisfied (needs Phase 1 + 3 complete)
- Violates roadmap discipline

**Required Action:** Rollback and focus on Phase 1 deliverables

---

## Quick Reference: Current Phase Checklist

### Phase 1: AEO Readiness Score MVP

**Week 1-2:**
- [ ] Overall AEO Score algorithm
- [ ] Visibility Score (30% weight)
- [ ] Content Readiness Score (25% weight)
- [ ] Data Quality Score (25% weight)
- [ ] AI Optimization Score (20% weight)

**Week 3:**
- [ ] Competitive benchmarking service
- [ ] Market position calculation
- [ ] Gap analysis engine

**Week 4:**
- [ ] Assessment report UI
- [ ] Score visualization
- [ ] Recommendations display

**Phase 1 Complete When:**
- Consultant can run assessment in < 2 hours
- AEO score accurate (0-100 with 4 dimensions)
- Competitive benchmark shows #X of N
- Professional report displayed

---

## Phase Dependencies Matrix

| Phase | Depends On | Unlocks |
|-------|-----------|---------|
| Phase 1 | None (foundational) | Phase 2, Phase 4 |
| Phase 2 | Phase 1 complete | Phase 3 |
| Phase 3 | Phase 2 complete | Phase 4 |
| Phase 4 | Phase 1 + Phase 3 | Phase 5 |
| Phase 5 | All phases complete | Production launch |

---

## Workflow Mode by Phase

| Phase | Default Mode | Thorough Mode For |
|-------|--------------|-------------------|
| **Phase 1** | Selective | AEO score algorithm, competitive benchmarking |
| **Phase 2** | Selective | Query generation logic, classification algorithm |
| **Phase 3** | Selective | Citation tracking, content gap analysis |
| **Phase 4** | Selective | PDF generation, multi-tenant dashboard |
| **Phase 5** | Direct/Selective | Security audit, performance optimization |

---

## Document History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-10-25 | Initial roadmap compliance for AIQ |

---

**Status:** Active Enforcement Document
**Source of Truth:** `docs/strategy/07_PLATFORM_ROADMAP.md`
**Update Frequency:** Check before starting any task
**Feedback:** Report scope violations to `.agent-os/audit-logs/`
