# AIX Development Instructions

**AI Answer Intelligence Platform**
**Stack:** Next.js 15, TypeScript, Supabase, Tailwind CSS

This document provides development instructions for AI coding assistants working on the AIX platform.

## Project Overview

AIX (Answer Intelligence Experience) is an AI visibility measurement platform that helps brands understand how they appear in AI-generated answers across multiple LLMs (Claude, GPT-4, Gemini, Perplexity).

**Current Status:** Phase 22+ (Platform Unification - Implementation Ready)
**Strategic Decision:** Enhance AIX with SemanticIQ's superior query generation logic (see docs/strategy/README.md)

## Agent Operating System

**Version:** 3.0.0
**Framework:** Multi-Mode Workflow System + Intent-Driven Engineering

AIX uses a unified Agent-OS for token-optimized, autonomous development with light human supervision.

### Workflow Modes

**Three-Mode System for Token Efficiency:**

| Mode | Speed | Token Savings | Use For |
|------|-------|---------------|---------|
| **Direct** | 3-4x faster | 70-80% | UI styling, bug fixes, docs |
| **Selective** ⭐ | 2x faster | 40-50% | Features, integrations (Default) |
| **Thorough** | Baseline | 0% | Security, mission-critical |

**Auto-Selection Enabled:** Agent automatically chooses optimal mode based on task complexity.

**See:** `.agent-os/README.md` for complete guide

### 3-Gate Workflow

**Gate 1: Strategic Approval** (15-30 min, human)
- Review implementation plan
- Approve/reject/request changes

**Gate 2: Autonomous Execution** (30 min - 6 hours, unattended)
- Role-based implementation
- Tier-based context loading (90k token budget)
- Continuous validation with checkpoints

**Gate 3: Validation Review** (15-45 min, human)
- Review completion report
- Verify all validations passed
- Approve or iterate

### Role-Based Implementation

**5 Implementer Roles:**
- `database-engineer` - Supabase migrations, RLS, PostgreSQL functions
- `api-engineer` - API routes, Server Actions, LLM integrations
- `ui-designer` - React components, Tailwind CSS, responsive design
- `testing-engineer` - Jest, Playwright, coverage
- `llm-integration-specialist` - Multi-LLM coordination, evaluation

**3 Verifier Roles:**
- `backend-verifier` - Database and API verification
- `frontend-verifier` - UI, UX, accessibility
- `security-verifier` - Security, compliance, multi-tenancy

**See:** `.agent-os/roles/` for detailed role definitions

### Quick Reference

```yaml
# Default Configuration (.agent-os/config.yml)
workflow:
  default_mode: "selective"
  auto_select: true

context:
  total_budget: 90000  # 45% of 200k window
  tiers:
    core: 40000     # Load once per session
    domain: 30000   # Load per feature area
    task: 20000     # Load per operation
```

**For detailed Agent-OS documentation:** See `.agent-os/README.md`

## Compliance Framework (MANDATORY)

**Version:** 1.0.0
**Status:** ENFORCED - All work must comply

### Overview

ALL development work must align with AIX's strategic positioning, business model, and platform roadmap. Non-compliance triggers auto-rollback.

### Strategic Documents (MUST READ Before Starting Work)

**Business Strategy:**
1. **Strategic Overview** (`docs/strategy/00_STRATEGIC_OVERVIEW.md`)
   - AIX is an **internal consulting platform** (NOT client-facing SaaS)
   - Service generation engine ($475k-$1.45M engagements per client)
   - AEO Readiness Score framework (0-100 with 4 weighted dimensions)
   - Consultant-mediated (NOT client self-service)

2. **Platform Roadmap** (`docs/strategy/07_PLATFORM_ROADMAP.md`)
   - Current Phase: Phase 1 (Weeks 1-4) - AEO Readiness Score MVP
   - 16-week implementation plan (5 phases to production)
   - Phase-specific deliverables and dependencies

3. **Service Framework** (`docs/strategy/04_SERVICE_FRAMEWORK.md`)
   - Three-tier service model (Starter $75k-$150k, Growth $250k-$500k, Enterprise $750k-$1.45M)
   - Consultant workflow (assessment → score → benchmark → report → service delivery)

**Technical Standards:**
4. **Design System** (`tailwind.config.ts`, `components/ui/`)
   - shadcn/ui component library
   - Brand colors (brand-500: #5B7CFF)
   - Typography scale (display, heading, body, metric)
   - Dark mode-first design

### Compliance Instructions (Detailed Checklists)

**For ALL work, consult:**
- `.agent-os/instructions/compliance/mission-alignment.md` - Strategic positioning & business model
- `.agent-os/instructions/compliance/design-system.md` - Design system enforcement (UI work)
- `.agent-os/instructions/compliance/roadmap-compliance.md` - Phase scope & dependencies

### Pre-Implementation Validation (REQUIRED)

**Before writing ANY code:**

#### Strategic & Business Model Alignment
- [ ] Read relevant section of STRATEGIC_OVERVIEW.md
- [ ] Verify feature aligns with "Internal Consulting Platform" positioning
- [ ] Check feature supports consultant workflow (NOT client self-service)
- [ ] Confirm feature does NOT position AIX as SaaS product
- [ ] Verify feature enhances AEO Readiness Score framework

#### Roadmap & Phase Scope
- [ ] Task is part of current phase (Phase 1: Weeks 1-4)
- [ ] All dependencies from previous phases complete
- [ ] Not implementing future phase features early
- [ ] Workflow mode appropriate (Direct/Selective/Thorough)

#### Design System (For UI Work)
- [ ] Reviewed tailwind.config.ts color/typography system
- [ ] Identified shadcn/ui components to use (components/ui/)
- [ ] Planned accessibility (WCAG AA 4.5:1 contrast)
- [ ] Selected brand/semantic colors appropriately

### Post-Implementation Validation (REQUIRED)

**After completing work:**

#### Documentation in Commit Message
```
feat(Phase 1, Week 2): [Feature description]

Strategic Alignment:
- Internal platform: [How feature supports consultant workflow]
- Service generation: [How feature enables $100k-$300k opportunities]
- AEO framework: [How feature relates to 0-100 score/4 dimensions]

Roadmap: Phase [X] (Weeks [Y-Z]) - [Phase Name]
Status: [Deliverable status]

Technical Implementation:
- [Key files/services created]
- [Testing coverage]
- [Performance metrics]

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

#### Validation Checklist
- [ ] Strategic positioning cited in commit
- [ ] Roadmap phase documented
- [ ] Design system compliance verified (if UI)
- [ ] Tests passing
- [ ] TypeScript compilation successful

### Auto-Rejection Triggers (Will Cause Rollback)

#### ❌ Strategic Positioning Violations
- Client self-service signup flows
- Public subscription pricing pages
- Self-service client dashboards
- Features positioning AIX as SaaS product
- Competing with Profound AI positioning
- Standalone tool without consultant mediation

#### ❌ Business Model Violations
- Features designed for client direct use
- Selling tool access instead of service delivery
- Marketing to marketing teams directly
- Freemium tier implementations

#### ❌ AEO Score Framework Violations
- Score calculation not matching documented algorithm
- Weights not totaling 100% (Visibility 30% + Content 25% + Data Quality 25% + AI Opt 20%)
- Missing competitive benchmarking (#X of N brands)
- Score ranges not matching framework (0-25 critical, 26-50 needs improvement, 51-75 good, 76-100 excellent)

#### ❌ Roadmap Scope Violations
- Phase 2+ features during Phase 1
- White-label reporting before Phase 4
- Features not in 16-week roadmap
- Work on phases with incomplete dependencies

#### ❌ Design System Violations (UI Work)
- Not using shadcn/ui components (reimplementing custom)
- Random hex colors (not from brand/semantic palette)
- Custom font imports (use Inter/JetBrains Mono only)
- Contrast ratios < 4.5:1 (WCAG AA)
- Inline styles (must use Tailwind classes)

### Core Principles (Quick Reference)

| Principle | Key Requirement | Anti-Pattern |
|-----------|----------------|--------------|
| **Internal Platform** | Consultant users only | Client self-service features |
| **Service Generation** | $475k-$1.45M opportunity creation | SaaS subscription pricing |
| **AEO Readiness Score** | 0-100 score with 4 weighted dimensions | Vague maturity assessments |
| **Consultant-Mediated** | Expert interpretation required | Self-explanatory client dashboards |
| **shadcn/ui Design** | Use components/ui/ library | Custom reimplementations |

### Consultant Workflow (Core User Journey)

**This workflow MUST be supported by all features:**

```
1. Consultant logs into AIX
2. Creates new client assessment
3. Inputs client domain + competitors
4. AIX runs multi-LLM queries (Claude, GPT-4, Gemini, Perplexity)
5. AIX calculates AEO Readiness Score (0-100)
   - Visibility: 30%
   - Content Readiness: 25%
   - Data Quality: 25%
   - AI Optimization: 20%
6. AIX generates competitive benchmark (#X of N)
7. AIX identifies service gaps ($100k-$300k opportunity)
8. Consultant reviews results
9. Consultant generates white-label PDF report
10. Consultant presents to client
11. Client approves service engagement
12. Consultant delivers services using AIX
13. AIX tracks before/after metrics to prove ROI
```

### Compliance Enforcement

**Direct Mode:**
- Self-check using compliance checklists
- Document positioning/phase in commit
- Auto-rollback on violations

**Selective Mode:** ⭐ DEFAULT
- Targeted compliance review
- Strategic alignment verified
- Comprehensive testing

**Thorough Mode:**
- Full compliance review required
- Security audit (API keys, RLS, encryption)
- Performance testing
- Cost projection analysis

**See:** `.agent-os/config.yml` compliance section for full auto-rejection trigger list

---

## Tech Stack

**Frontend:**
- Next.js 15 (App Router, React Server Components)
- React 19
- TypeScript (strict mode)
- Tailwind CSS (design system with shadcn/ui)

**Backend:**
- Next.js API Routes (serverless functions)
- Server Actions for mutations
- Edge and Serverless runtimes

**Database:**
- Supabase PostgreSQL
- Row Level Security (RLS) for multi-tenancy
- Realtime subscriptions (WebSocket)
- PostgreSQL functions and triggers

**External APIs:**
- Anthropic (Claude)
- OpenAI (GPT-4, embeddings)
- Google AI (Gemini)
- Perplexity

**Testing:**
- Jest (unit and integration tests)
- Playwright (E2E tests)

**Deployment:**
- Vercel (main application)
- Supabase (managed database and auth)

## Core Development Standards

### 1. Pattern Verification Protocol

**CRITICAL:** Never replicate existing patterns without verification.

- Always check official documentation (Next.js, React, TypeScript)
- If a pattern is wrong, fix ALL instances, not just new code
- Never rationalize shortcuts as "acceptable for this case"
- Client components: Use `router.push()` (never `window.location.href`)
- Type assertions are last resort; investigate root cause first

### 2. Type Safety Standards

- TypeScript strict mode enabled
- Never use `any` type; use `unknown` or proper types
- Non-null assertions only when provably safe
- Use `import type` for type-only imports
- All functions must have explicit return types for public APIs

### 3. Code Quality Non-Negotiables

- All services must have unit tests (Jest)
- All user flows must have E2E tests (Playwright)
- No hardcoded credentials (use environment variables)
- Structured error handling with logging
- Rate limiting for all external API calls

### 4. Architecture Principles

**Leverage Built-In Features First:**
- Use Supabase Realtime before building custom WebSockets
- Use Next.js Server Components before Client Components
- Use Server Actions before API routes for mutations
- Use Supabase RLS before application-layer authorization

**Decision Framework:**
- Apply Current → Better → Best rubric (see .claude/decision-framework.md)
- Document significant decisions as ADRs in project-docs/decisions/
- Present options when Better/Best differ significantly from Current

## Project Structure

```
aiq/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Auth-protected routes
│   ├── api/               # API route handlers
│   └── (public)/          # Public routes
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── dashboard/        # Dashboard-specific components
│   └── shared/           # Shared components
├── lib/                   # Utilities and business logic
│   ├── services/         # Business logic services
│   ├── api/              # API client wrappers
│   └── database/         # Database access layer
├── types/                 # TypeScript type definitions
├── docs/                  # Organized project documentation
│   ├── setup/            # Setup guides
│   ├── guides/           # Developer guides
│   └── archive/          # Historical documentation
├── documentation/         # Docusaurus documentation site
├── project-docs/          # Legacy project documentation (being consolidated)
├── worker/                # Background worker (Railway deployment)
├── supabase/              # Database migrations and functions
│   ├── migrations/       # SQL migrations
│   └── functions/        # Edge functions
├── .agent-os/             # Agent instructions and workflows
│   ├── instructions/     # Core development protocols
│   ├── audit-logs/       # Historical audit logs
│   └── logs/             # Conversation logs
└── .claude/               # Claude Code configuration
    ├── AGENTS.md         # Agent configuration
    ├── README.md         # Config overview
    ├── context.md        # Project context
    └── decision-framework.md  # Decision rubric
```

## File Organization Standards

### Essential Root Files
- README.md (project overview)
- CLAUDE.md (this file - AI instructions)
- CONTRIBUTING.md (contribution guidelines)
- package.json, tsconfig.json (configuration)

### Documentation Organization
- **docs/setup/** - Setup and configuration guides
- **docs/guides/** - Developer and architecture guides
- **docs/strategy/** - Platform unification strategy and feature analysis
- **docs/archive/** - Completed/historical documentation organized by category

### Strategy Documentation
- **docs/strategy/README.md** - Master unification strategy (feature-driven approach)
- **docs/strategy/FEATURE_INTENT_MAPPING.md** - Feature overlap analysis
- **docs/strategy/IMPLEMENTATION_QUALITY_COMPARISON.md** - Implementation quality scores
- **docs/strategy/COMPLETE_FEATURE_COMPARISON.md** - Complete feature inventory
- **docs/strategy/archive/** - Historical/outdated analysis (for reference only)

## Development Workflow

### Before Implementation

1. **Read Decision Framework:** .claude/decision-framework.md
2. **Check Existing Patterns:** Search codebase for similar implementations
3. **Verify Against Official Docs:** Ensure approach follows best practices
4. **Consider Built-In Features:** Can Supabase/Next.js do this natively?

### During Implementation

1. **Load Context Efficiently:**
   - Tier 1: Core architecture (~40k tokens)
   - Tier 2: Domain context (~30k tokens)
   - Tier 3: Task-specific files (~20k tokens)

2. **Write Intent-Based Code:**
   - Focus on "what" and "why", not "how"
   - Clear, descriptive function/variable names
   - Self-documenting code structure

3. **Test As You Go:**
   - Unit tests for services and utilities
   - Integration tests for API routes
   - E2E tests for critical user flows

### After Implementation

1. **Validation (4-Layer):**
   ```bash
   npm run type-check  # Must pass (0 errors)
   npm test            # Must pass (all tests)
   npm run build       # Must succeed
   npm run lint        # Must not get worse
   ```

2. **Document Changes:**
   - Update README.md if public API changed
   - Create ADR if architectural decision made
   - Update relevant docs in docs/ directory

## Multi-Tenant Architecture

### Data Isolation
- All tables have `organization_id` foreign key
- Row Level Security (RLS) enforces data isolation at database level
- Never bypass RLS in application code
- Test multi-tenant isolation for all new features

### User Roles
- **Admin:** Full control (team, API keys, settings, queries, analytics)
- **Editor:** Content management (API keys, queries, analytics)
- **Analyst:** Query execution and analytics
- **Viewer:** Read-only access

### API Key Management
- Per-organization encrypted API keys (AES-256-GCM)
- Fallback to environment variables if no org-specific key
- Never log or expose decrypted keys
- Validate API key presence before LLM calls

## Common Patterns

### Server Components (Default)
```typescript
// app/dashboard/page.tsx
import { createServerSupabaseClient } from '@/lib/database/server'

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient()
  const { data } = await supabase.from('queries').select('*')

  return <Dashboard data={data} />
}
```

### Client Components (When Needed)
```typescript
// components/interactive-chart.tsx
'use client'

import { useState } from 'react'

export function InteractiveChart() {
  const [selected, setSelected] = useState(null)
  // Interactive logic
}
```

### Server Actions (Mutations)
```typescript
// app/actions/queries.ts
'use server'

import { revalidatePath } from 'next/cache'

export async function createQuery(formData: FormData) {
  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase
    .from('queries')
    .insert({ ... })

  if (error) throw error

  revalidatePath('/dashboard/queries')
  return data
}
```

### Realtime Subscriptions
```typescript
// Use Supabase Realtime for live updates
const subscription = supabase
  .channel('query-status')
  .on('postgres_changes',
    { event: 'UPDATE', schema: 'public', table: 'queries' },
    (payload) => {
      // Handle real-time update
    }
  )
  .subscribe()
```

## Emergency Controls

### Auto-Stop Triggers
- TypeScript compilation errors
- Test failures
- Build failures
- Security concerns detected (exposed credentials)

### Rollback Protocol
If validation fails:
1. Revert all changes
2. Restore baseline state
3. Report failure reason
4. Request guidance before retry

## Specialized Agents

Use Task tool to invoke specialized agents for:

- **typescript-schema-debugger:** Database type errors, SelectQueryError
- **coding-standards-reviewer:** Code standards compliance
- **ux-ui-auditor:** UI/UX review
- **technical-writer:** Documentation generation
- **feature-architecture-analyst:** Feature analysis and test planning

## Testing Requirements

### Unit Tests (Jest)
- All services and utilities
- All business logic functions
- Mock external dependencies
- Target: 90%+ coverage

### E2E Tests (Playwright)
- Critical user flows
- Multi-step workflows
- Cross-browser testing
- Visual regression tests (when needed)

### Test Organization
```
__tests__/
├── unit/           # Unit tests
├── integration/    # Integration tests
└── e2e/            # Playwright E2E tests
```

## Documentation Standards

### Code Comments
- Minimal, helpful comments explaining complex logic sections
- No decorative or transient comments
- No comments about recent changes (use git history)
- Evergreen information only

### API Documentation
- JSDoc for public APIs
- Clear parameter descriptions
- Usage examples for complex functions

### ADRs (Architectural Decision Records)
```markdown
# ADR-NNN: [Title]

## Status
[Proposed | Accepted | Deprecated]

## Context
[Why this decision is needed]

## Decision
[What we decided]

## Consequences
[Trade-offs and implications]
```

## Security Best Practices

### API Keys
- Never commit API keys to git
- Use environment variables (.env.local)
- Encrypt per-organization keys (API_KEY_ENCRYPTION_SECRET)
- Rotate keys periodically

### Input Validation
- Validate all user input server-side
- Use allowlists over blocklists
- Sanitize input to prevent injection
- Check types, formats, ranges, required fields

### Rate Limiting
- Implement for all external API calls
- Per-provider rate limits
- Exponential backoff for retries
- Cost tracking and budget enforcement

## Cost Management

### LLM API Costs
- Track all API calls (provider, model, tokens)
- Implement budget alerts
- Use cheaper models when appropriate (Haiku vs Sonnet)
- Batch processing to reduce overhead

### Database Costs
- Optimize queries (indexes, proper joins)
- Use RLS efficiently
- Leverage Supabase connection pooling
- Monitor query performance

## Current Focus Areas

### Platform Unification (Phase 22+)
**Status:** ✅ Strategy Complete, Ready for Implementation

**Decision:** Keep AIX (Next.js/TypeScript) and enhance with SemanticIQ's superior features
**Timeline:** 12 weeks to production-ready unified platform
**See:** docs/strategy/README.md for complete strategy

**Enhancement Roadmap:**
- Phase 1 (Weeks 1-4): Query Quality - Adopt SemanticIQ's superior query generation
- Phase 2 (Weeks 5-7): Content Foundation - Add content library and taxonomy
- Phase 3 (Weeks 8-10): Content Features - Full content intelligence capabilities
- Phase 4 (Weeks 11-12): Polish & Launch - Testing, documentation, beta launch

### Active Features
- Multi-LLM query execution (Claude, GPT-4, Gemini, Perplexity)
- Real-time status updates (Server-Sent Events)
- Citation tracking and analysis
- Cost management and budget enforcement
- Multi-tenant SaaS architecture with RLS

## Key References

### Documentation
- .claude/README.md - Configuration overview
- .claude/decision-framework.md - Technical decision rubric
- .claude/context.md - Project context
- .agent-os/instructions/core/development-protocol.md - Detailed protocol

### Deployment
- Main app: https://clear-cite.vercel.app
- Docs site: https://clear-cite-docs.vercel.app

### Environment
- Development port: 3300
- Node.js: 18+
- Package manager: npm

## Philosophy

**Intent-Driven Engineering:**
- Strategic planning (human-defined goals)
- Autonomous implementation (AI execution)
- Quality assurance (automated validation)
- Continuous iteration (rapid cycles)

**Quality Over Speed:**
- All validations must pass
- No shortcuts on type safety
- Comprehensive testing required
- Security is non-negotiable

**Built-In Features First:**
- Leverage Supabase capabilities
- Use Next.js patterns correctly
- Avoid reinventing wheels
- Check official docs before building

## Related Documentation

### Agent-OS (Workflow System)
- `.agent-os/README.md` - Agent Operating System overview
- `.agent-os/config.yml` - Workflow modes and configuration
- `.agent-os/workflows/implementation-modes.md` - Mode selection guide
- `.agent-os/roles/implementers.yml` - Implementation roles
- `.agent-os/roles/verifiers.yml` - Verification roles
- `.agent-os/audit-logs/` - Session records and evidence

### Claude Code Configuration
- `.claude/AGENTS.md` - Specialized agent catalog
- `.claude/decision-framework.md` - Current → Better → Best rubric
- `.claude/context.md` - Project context
- `.claude/README.md` - Configuration overview

### Project Documentation
- `README.md` - Project overview
- `CONTRIBUTING.md` - Contribution guidelines
- `docs/strategy/README.md` - Platform unification strategy (feature-driven)
- `docs/` - Organized project documentation
- `project-docs/decisions/` - Architectural Decision Records

---

**Version:** 3.0.0 (Agent-OS integrated)
**Last Updated:** 2025-10-22
**Status:** Active
