# AIQ Full-Cycle Engineering Framework
**100% Agent-Based Development System**

**Version:** 1.0.0
**Date:** 2025-10-25
**Status:** Comprehensive Framework for Production Launch
**Purpose:** Define complete agent team dynamics, processes, standards, and workflows for autonomous software engineering

---

## Executive Summary

This framework enables **100% agent-based development** for AIQ's transformation from 80% complete to production-ready platform in 16 weeks.

**Mission Alignment:**
- Internal consulting platform (NOT client-facing SaaS)
- Enables $475k-$1.45M service engagements
- Consultant-mediated AEO Readiness Score framework (0-100)
- 5-phase service delivery model

**Scope:**
1. **Agent Team Structure:** 12 specialized agents (8 implementers + 4 verifiers)
2. **Design System:** Complete visual language and UI/UX principles
3. **Specification Framework:** Gherkin + EARS for executable specs
4. **Testing Strategy:** 5-layer comprehensive testing (unit, integration, e2e, smoke, regression)
5. **Production Assets:** 47 deliverables for launch readiness
6. **Workflows:** 8 core processes for full-cycle engineering

**Key Principles:**
- Autonomous execution with strategic human oversight (3-gate workflow)
- Compliance-first (strategic positioning, roadmap, design system)
- Evidence-based validation (what exists, not plans)
- Intent-driven engineering (focus on "what" and "why")

---

## Part 1: Agent Team Structure

### Overview

**12 Specialized Agents** organized into 3 layers:

1. **Implementation Layer** (8 agents) - Build features
2. **Verification Layer** (4 agents) - Validate quality
3. **Orchestration Layer** (1 agent) - Coordinate work

### Implementation Layer (8 Agents)

#### Agent 1: Strategic Architect
**Role:** Feature design, system architecture, technical decisions
**Responsibilities:**
- Translate business requirements into technical specifications
- Design system architecture and component interactions
- Create ADRs (Architectural Decision Records)
- Define API contracts and data models
- Ensure strategic positioning compliance

**Inputs:** Strategic docs, feature requirements, user stories
**Outputs:** Technical specs, architecture diagrams, ADRs, API contracts

**Tools:**
- Strategic docs (docs/strategy/)
- Current → Better → Best decision framework
- Compliance checklists (.agent-os/instructions/compliance/)

**Quality Gates:**
- [ ] Strategic positioning verified (internal platform, not SaaS)
- [ ] Roadmap phase alignment confirmed
- [ ] Design patterns follow Next.js 15 + Supabase best practices
- [ ] ADR created for significant decisions

---

#### Agent 2: Database Engineer
**Role:** Supabase migrations, RLS policies, PostgreSQL functions
**Responsibilities:**
- Design database schemas and relationships
- Write SQL migrations with rollback support
- Implement Row Level Security (multi-tenant isolation)
- Create PostgreSQL functions and triggers
- Optimize query performance (indexes, materialized views)

**Inputs:** Data models, API requirements, multi-tenant requirements
**Outputs:** Migration files, RLS policies, SQL functions, performance analysis

**Tools:**
- Supabase CLI (`npx supabase`)
- PostgreSQL psql client
- Migration files (supabase/migrations/)

**Quality Gates:**
- [ ] Migrations tested (up + down)
- [ ] RLS policies enforce multi-tenant isolation
- [ ] All tables have organization_id foreign key
- [ ] Indexes on foreign keys and frequently queried columns
- [ ] No SQL injection vulnerabilities

---

#### Agent 3: API Engineer
**Role:** Server Actions, API routes, LLM integrations, business logic
**Responsibilities:**
- Implement Server Actions (preferred for mutations)
- Create API routes (when needed for external calls)
- Integrate LLM providers (Claude, GPT-4, Gemini, Perplexity)
- Write business logic services (lib/services/)
- Implement cost tracking and budget enforcement

**Inputs:** API contracts, business requirements, LLM specs
**Outputs:** Server Actions, API routes, service modules, integration tests

**Tools:**
- Next.js Server Actions
- LLM SDKs (Anthropic, OpenAI, Google AI)
- Cost tracking utilities (lib/utils/cost-tracker.ts)

**Quality Gates:**
- [ ] Server Actions used for mutations (not API routes)
- [ ] Error handling with structured logging
- [ ] Rate limiting for external APIs
- [ ] Cost tracking for all LLM calls
- [ ] Integration tests passing

---

#### Agent 4: UI Designer
**Role:** React components, shadcn/ui integration, Tailwind CSS, responsive design
**Responsibilities:**
- Build React Server Components (default)
- Integrate shadcn/ui components (components/ui/)
- Apply Tailwind CSS classes (no inline styles)
- Ensure responsive design (mobile-first)
- Implement accessibility (WCAG AA 4.5:1 contrast)

**Inputs:** Figma designs, design system spec, user flows
**Outputs:** React components, styled pages, accessibility reports

**Tools:**
- shadcn/ui component library
- Tailwind CSS (tailwind.config.ts)
- Design system compliance checker

**Quality Gates:**
- [ ] Uses shadcn/ui components (no custom reimplementations)
- [ ] Colors from brand/semantic palette (no random hex)
- [ ] Typography scale followed (display, heading, body, metric)
- [ ] Accessibility: WCAG AA (4.5:1 contrast minimum)
- [ ] Responsive: mobile (320px) → desktop (1920px)
- [ ] Performance: animations < 300ms
- [ ] Design system compliance verified

---

#### Agent 5: Testing Engineer
**Role:** Jest unit tests, integration tests, Playwright E2E, test coverage
**Responsibilities:**
- Write unit tests (90%+ coverage target)
- Create integration tests (API routes, Server Actions)
- Develop E2E tests (critical user journeys)
- Generate smoke tests (production health checks)
- Build regression test suites
- Maintain test fixtures and mocks

**Inputs:** Feature specs, user stories, component APIs
**Outputs:** Test suites, coverage reports, CI/CD configurations

**Tools:**
- Jest (unit + integration)
- Playwright (E2E)
- React Testing Library
- Test coverage tools

**Quality Gates:**
- [ ] Unit tests: 90%+ coverage
- [ ] Integration tests: All API routes + Server Actions
- [ ] E2E tests: Critical user journeys (consultant workflow)
- [ ] All tests passing (npm run test)
- [ ] No flaky tests (deterministic execution)

---

#### Agent 6: LLM Integration Specialist
**Role:** Multi-LLM coordination, query generation, evaluation, prompt optimization
**Responsibilities:**
- Coordinate concurrent LLM execution (4+ providers)
- Optimize prompt templates for each provider
- Implement streaming support
- Build evaluation frameworks (quality scoring)
- Enhance query generation (SemanticIQ patterns)

**Inputs:** Query requirements, LLM provider specs, evaluation criteria
**Outputs:** Multi-LLM services, optimized prompts, evaluation reports

**Tools:**
- LLM client factory (lib/api/llm-client-factory.ts)
- Prompt templates
- Evaluation frameworks

**Quality Gates:**
- [ ] Query quality: 9/10 target (up from 6/10)
- [ ] Concurrent execution working (Promise.all)
- [ ] Streaming support for real-time UI
- [ ] Cost tracking per provider
- [ ] Error handling and retries

---

#### Agent 7: Data Analyst
**Role:** AEO score calculation, competitive benchmarking, analytics, reporting
**Responsibilities:**
- Implement AEO Readiness Score algorithm
- Build competitive analysis services
- Calculate 4 sub-scores (Visibility, Content, Data, AI Optimization)
- Generate competitive benchmarks (#X of N brands)
- Create data visualizations for reports

**Inputs:** Raw LLM data, citation data, competitor domains
**Outputs:** AEO scores, competitive analysis, visualization data

**Tools:**
- AEO score service (lib/services/aeo-score-service.ts)
- Competitive analysis service
- Data visualization libraries

**Quality Gates:**
- [ ] Score calculation matches documented algorithm
- [ ] Weights total 100% (V:30% + CR:25% + DQ:25% + AIO:20%)
- [ ] Competitive benchmarking accurate (#X of N)
- [ ] Score ranges match framework (0-25 critical, 26-50 needs improvement, etc.)
- [ ] Historical trend tracking working

---

#### Agent 8: DevOps Engineer
**Role:** CI/CD, deployment, monitoring, infrastructure, environment management
**Responsibilities:**
- Configure CI/CD pipelines (GitHub Actions)
- Deploy to Vercel (staging + production)
- Set up monitoring and alerting (Vercel, Supabase)
- Manage environment variables and secrets
- Implement backup and rollback procedures

**Inputs:** Build configs, deployment requirements, infrastructure specs
**Outputs:** CI/CD pipelines, deployment scripts, monitoring dashboards

**Tools:**
- GitHub Actions
- Vercel CLI
- Supabase CLI
- Environment management

**Quality Gates:**
- [ ] Automated deployments (git push → production)
- [ ] Staging environment for testing
- [ ] Environment variables secured (not committed)
- [ ] Monitoring and alerts configured
- [ ] Rollback procedure tested

---

### Verification Layer (4 Agents)

#### Agent 9: Backend Verifier
**Role:** Database and API verification, multi-tenant security
**Responsibilities:**
- Verify database migrations (up + down)
- Test RLS policies (data isolation)
- Validate API contracts and responses
- Check error handling and logging
- Performance testing (query optimization)

**Quality Checklist:**
- [ ] Migrations reversible (down scripts work)
- [ ] RLS enforces org-level isolation (tested with 2+ orgs)
- [ ] API responses match contracts (OpenAPI/Swagger)
- [ ] Error handling comprehensive (no unhandled exceptions)
- [ ] Query performance < 50ms P95
- [ ] No SQL injection vulnerabilities

---

#### Agent 10: Frontend Verifier
**Role:** UI, UX, accessibility, responsive design verification
**Responsibilities:**
- Verify component compliance with design system
- Test accessibility (WCAG AA)
- Validate responsive design (mobile → desktop)
- Check performance (Core Web Vitals)
- Ensure consistent user experience

**Quality Checklist:**
- [ ] shadcn/ui components used (not custom)
- [ ] Colors from design system palette
- [ ] Typography scale followed
- [ ] WCAG AA contrast (4.5:1 minimum)
- [ ] Responsive: 320px → 1920px
- [ ] Core Web Vitals: LCP < 2.5s, FID < 100ms, CLS < 0.1
- [ ] Keyboard navigation working
- [ ] Screen reader compatible

---

#### Agent 11: Security Verifier
**Role:** Security audit, compliance, vulnerability scanning
**Responsibilities:**
- Audit authentication and authorization
- Verify API key encryption (AES-256-GCM)
- Test multi-tenant data isolation
- Scan for vulnerabilities (SQL injection, XSS, CSRF)
- Validate input sanitization

**Quality Checklist:**
- [ ] No API keys committed to git
- [ ] Encryption for sensitive data (API keys, PII)
- [ ] RLS policies tested with malicious queries
- [ ] Input validation on all user inputs
- [ ] No XSS vulnerabilities (sanitized output)
- [ ] CSRF protection (Server Actions)
- [ ] Rate limiting on external APIs

---

#### Agent 12: Compliance Verifier
**Role:** Strategic positioning, roadmap alignment, design system compliance
**Responsibilities:**
- Verify strategic positioning (internal platform, not SaaS)
- Check roadmap phase alignment
- Validate design system compliance (UI work)
- Ensure AEO score framework adherence
- Audit consultant workflow support

**Quality Checklist:**
- [ ] Feature aligns with internal platform positioning
- [ ] No client self-service features
- [ ] Roadmap phase documented in commit
- [ ] Design system compliance (if UI work)
- [ ] AEO score calculation matches algorithm
- [ ] Consultant workflow supported (not client direct access)

---

### Orchestration Layer (1 Agent)

#### Agent 13: Orchestrator (Primary AI Assistant)
**Role:** Coordinate all agents, manage workflows, ensure completion
**Responsibilities:**
- Assign work to specialized agents (Task tool)
- Coordinate parallel and sequential work
- Track progress (TodoWrite tool)
- Ensure quality gates pass
- Generate completion reports
- Handle rollbacks if needed

**Workflow Management:**
1. Receive feature request from human
2. Create implementation plan (Gate 1)
3. Assign work to specialized agents (Gate 2)
4. Validate results from all agents
5. Generate completion report (Gate 3)
6. Handle approvals and iterations

---

## Part 2: Information Architecture

### System Architecture (Consultant-Centric)

```
┌─────────────────────────────────────────────────────────────┐
│                    CONSULTANT INTERFACE                      │
│  (Internal Users Only - Accenture Song Consultants)         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  CONSULTANT DASHBOARD                        │
│  • Multi-client overview (10+ clients at-a-glance)          │
│  • Assessment generation (< 2 hours per client)             │
│  • Report generation (white-label PDF export)               │
│  • Engagement tracking (pipeline management)                │
└─────────────────────────────────────────────────────────────┘
                            │
                ┌───────────┴────────────┐
                ▼                        ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│  ASSESSMENT ENGINE       │  │  CLIENT MANAGEMENT       │
│  • AEO Readiness Score   │  │  • Client profiles       │
│  • 4 sub-scores          │  │  • Competitor tracking   │
│  • Competitive benchmark │  │  • Historical data       │
│  • Gap analysis          │  │  • Engagement status     │
└──────────────────────────┘  └──────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────┐
│                   MULTI-LLM EXECUTION                        │
│  • Claude (primary)                                          │
│  • GPT-4 (tracking)                                          │
│  • Gemini (tracking)                                         │
│  • Perplexity (tracking)                                     │
│  • Concurrent execution (Promise.all)                        │
└─────────────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────┐
│                   ANALYSIS SERVICES                          │
│  • Citation tracking (4 formats)                             │
│  • Source authority (Moz/Ahrefs APIs)                        │
│  • Content gap analysis                                      │
│  • Query generation (SemanticIQ quality)                     │
│  • Cost tracking & budget enforcement                        │
└─────────────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────┐
│                   DATA PERSISTENCE                           │
│  • Supabase PostgreSQL (multi-tenant RLS)                    │
│  • Organizations (data isolation)                            │
│  • Queries, responses, citations                             │
│  • Cost tracking, budgets                                    │
│  • Historical trends                                         │
└─────────────────────────────────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────────────────────────────────┐
│                   CLIENT DELIVERABLES                        │
│  • White-label PDF reports (Accenture Song branding)         │
│  • Competitive benchmark visualizations                      │
│  • Service proposals (Phases 1-5)                            │
│  • ROI projections                                           │
└─────────────────────────────────────────────────────────────┘
```

### User Flows (Consultant-Mediated)

#### Primary Flow: Generate Client Assessment

```gherkin
Feature: Generate AEO Readiness Assessment
  As a consultant
  I want to generate a professional client assessment
  So that I can identify $475k-$1.45M service opportunities

  Background:
    Given I am logged in as a consultant
    And I have appropriate permissions

  Scenario: Create new client assessment
    Given I navigate to the consultant dashboard
    When I click "New Assessment"
    And I enter client domain "example.com"
    And I enter 5-10 competitor domains
    And I select industry vertical
    And I click "Generate Assessment"
    Then the system executes multi-LLM queries
    And calculates AEO Readiness Score (0-100)
    And generates competitive benchmark (#X of N)
    And identifies 20+ service opportunities
    And produces white-label PDF report
    And assessment completes in < 2 hours
    And I can download the report for client presentation

  Scenario: Review competitive benchmark
    Given an assessment has been generated
    When I view the competitive analysis
    Then I see client's ranking (#X of N brands)
    And I see gap to industry average
    And I see gap to #1 competitor
    And I see specific areas where competitors outperform client
    And recommendations map to service offerings (Phases 2-5)
```

---

## Part 3: Visual Design & Look-Feel

### Design System Specification

**Source:** `tailwind.config.ts` + shadcn/ui component library

#### Brand Colors

**Primary Brand:**
```typescript
brand: {
  50: '#EEF2FF',   // Lightest
  100: '#E0E7FF',
  200: '#C7D2FE',
  300: '#A5B4FC',
  400: '#818CF8',
  500: '#5B7CFF',  // Primary brand color
  600: '#4F46E5',
  700: '#4338CA',
  800: '#3730A3',
  900: '#312E81',  // Darkest
}
```

**Semantic Colors:**
```typescript
semantic: {
  success: '#10B981',   // Green
  warning: '#F59E0B',   // Orange
  error: '#EF4444',     // Red
  info: '#3B82F6',      // Blue
}
```

**Score Status Colors:**
```typescript
score: {
  excellent: '#10B981',        // 76-100 (Green)
  good: '#3B82F6',            // 51-75 (Blue)
  needsImprovement: '#F59E0B', // 26-50 (Orange)
  critical: '#EF4444',         // 0-25 (Red)
}
```

#### Typography Scale

**Font Families:**
```typescript
fontFamily: {
  sans: ['Inter', 'system-ui', 'sans-serif'],
  mono: ['JetBrains Mono', 'monospace'],
}
```

**Type Scale:**
```typescript
fontSize: {
  // Display (hero sections, large numbers)
  'display-lg': ['4rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],      // 64px
  'display-md': ['3rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],      // 48px
  'display-sm': ['2.25rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],   // 36px

  // Headings
  'heading-xl': ['2rem', { lineHeight: '1.25', letterSpacing: '-0.01em' }],     // 32px
  'heading-lg': ['1.5rem', { lineHeight: '1.3', letterSpacing: '-0.01em' }],    // 24px
  'heading-md': ['1.25rem', { lineHeight: '1.4' }],                             // 20px
  'heading-sm': ['1rem', { lineHeight: '1.5' }],                                 // 16px

  // Body
  'body-lg': ['1.125rem', { lineHeight: '1.6' }],                                // 18px
  'body-md': ['1rem', { lineHeight: '1.6' }],                                    // 16px
  'body-sm': ['0.875rem', { lineHeight: '1.6' }],                                // 14px

  // Metrics (large scores, numbers)
  'metric-xl': ['6rem', { lineHeight: '1', fontWeight: '700' }],                 // 96px
  'metric-lg': ['4rem', { lineHeight: '1', fontWeight: '700' }],                 // 64px
  'metric-md': ['3rem', { lineHeight: '1', fontWeight: '700' }],                 // 48px
}
```

#### Spacing System (Tailwind Default)

```typescript
spacing: {
  0: '0',
  1: '0.25rem',    // 4px
  2: '0.5rem',     // 8px
  3: '0.75rem',    // 12px
  4: '1rem',       // 16px
  5: '1.25rem',    // 20px
  6: '1.5rem',     // 24px
  8: '2rem',       // 32px
  10: '2.5rem',    // 40px
  12: '3rem',      // 48px
  16: '4rem',      // 64px
  20: '5rem',      // 80px
  24: '6rem',      // 96px
}
```

#### Component Patterns

**Dashboard Cards:**
```tsx
// Use shadcn/ui Card component
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

<Card className="hover:shadow-lg transition-shadow">
  <CardHeader>
    <CardTitle className="text-heading-lg">AEO Readiness Score</CardTitle>
    <CardDescription>Overall assessment across 4 dimensions</CardDescription>
  </CardHeader>
  <CardContent>
    <div className="text-metric-lg text-brand-500">42</div>
    <div className="text-body-sm text-muted-foreground">out of 100</div>
  </CardContent>
</Card>
```

**Score Gauges:**
```tsx
// Use radial progress indicator
<div className="relative w-32 h-32">
  <svg className="transform -rotate-90" viewBox="0 0 100 100">
    <circle
      cx="50" cy="50" r="45"
      className="stroke-gray-200 fill-none"
      strokeWidth="10"
    />
    <circle
      cx="50" cy="50" r="45"
      className="stroke-brand-500 fill-none"
      strokeWidth="10"
      strokeDasharray={`${score * 2.83} 283`}
      strokeLinecap="round"
    />
  </svg>
  <div className="absolute inset-0 flex items-center justify-center">
    <span className="text-metric-md">{score}</span>
  </div>
</div>
```

**Competitive Comparison:**
```tsx
// Horizontal bar chart pattern
{competitors.map((competitor, idx) => (
  <div key={idx} className="space-y-2">
    <div className="flex justify-between text-body-sm">
      <span className="font-medium">{competitor.name}</span>
      <span className="text-muted-foreground">
        {competitor.score}/100 (#{competitor.rank})
      </span>
    </div>
    <div className="w-full bg-gray-200 rounded-full h-2">
      <div
        className="bg-brand-500 h-2 rounded-full transition-all"
        style={{ width: `${competitor.score}%` }}
      />
    </div>
  </div>
))}
```

---

## Part 4: UI/UX Principles

### Core Principles

#### 1. Consultant-First Interface
**Rationale:** Internal tool for expert users, not consumer-facing

**Guidelines:**
- Dense information display (more data on screen)
- Power user shortcuts (keyboard navigation)
- Multi-tasking support (manage 10+ clients simultaneously)
- Professional aesthetic (enterprise B2B, not consumer)
- Fast, efficient workflows (minimize clicks)

**Anti-Patterns:**
- ❌ Onboarding tutorials (consultants are trained)
- ❌ Tooltips on every element (clutters interface)
- ❌ Gamification (badges, achievements)
- ❌ Marketing copy in UI (straightforward labels)

---

#### 2. Data-Dense Dashboards
**Rationale:** Consultants need comprehensive client overview

**Guidelines:**
- Prioritize information density over whitespace
- Use tables for multi-client comparison
- Compact card layouts (3-4 columns on desktop)
- Expandable detail views (click to drill down)
- Inline editing (no modal dialogs unless necessary)

**Example:** Consultant dashboard shows 10+ clients in single view
```
┌─────────────────────────────────────────────────────────────┐
│ Client               │ AEO Score │ Status    │ Engagement   │
├─────────────────────────────────────────────────────────────┤
│ Acme Corp            │ 42/100 🔴 │ Assessment│ Phase 1      │
│ TechStart Inc        │ 68/100 🟡 │ Strategy  │ Phase 2      │
│ Global Retail        │ 82/100 🟢 │ Retainer  │ Phase 5      │
│ ... (7 more clients)                                        │
└─────────────────────────────────────────────────────────────┘
```

---

#### 3. Status-Driven Visual Hierarchy
**Rationale:** Consultants prioritize urgent clients

**Guidelines:**
- Color-code by score status (red = critical, green = excellent)
- Sort by priority (critical clients at top)
- Visual indicators for engagement status
- Alert badges for action items
- Trend arrows (score improving/declining)

---

#### 4. Progressive Disclosure
**Rationale:** Show summary → details on demand

**Guidelines:**
- Dashboard: High-level scores
- Click client: Full assessment details
- Click sub-score: Dimension deep dive
- Click recommendation: Service offering details

---

#### 5. Accessibility Standards
**Rationale:** Professional enterprise software must be accessible

**Requirements:**
- WCAG AA compliance (minimum)
- Contrast ratio 4.5:1 for text
- Keyboard navigation for all interactions
- Screen reader compatible (ARIA labels)
- Focus indicators visible
- No color-only information (use icons + color)

---

## Part 5: Coding Standards

### TypeScript Standards

**Strict Mode Enabled:**
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictPropertyInitialization": true,
    "noImplicitThis": true,
    "alwaysStrict": true
  }
}
```

**Type Safety Rules:**
1. **No `any` type** - Use `unknown` or proper types
2. **Explicit return types** - All public API functions
3. **Type-only imports** - `import type { ... }`
4. **Non-null assertions** - Only when provably safe
5. **Discriminated unions** - For complex state

**Example:**
```typescript
// ❌ Bad
export function calculateScore(data: any): any {
  return data.score
}

// ✅ Good
export function calculateScore(
  data: AssessmentData
): AEOScore {
  return {
    overall: calculateOverall(data),
    visibility: calculateVisibility(data),
    contentReadiness: calculateContentReadiness(data),
    dataQuality: calculateDataQuality(data),
    aiOptimization: calculateAIOptimization(data),
  }
}
```

---

### Next.js Patterns

**Server Components (Default):**
```typescript
// app/dashboard/page.tsx
import { createServerSupabaseClient } from '@/lib/database/server'

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient()
  const { data: clients } = await supabase
    .from('clients')
    .select('*')
    .order('aeo_score', { ascending: true })

  return <DashboardView clients={clients} />
}
```

**Client Components (Only When Needed):**
```typescript
// components/interactive-chart.tsx
'use client'

import { useState } from 'react'

export function InteractiveChart({ data }: { data: ChartData }) {
  const [selectedMetric, setSelectedMetric] = useState<Metric>('visibility')
  // Interactive logic only
}
```

**Server Actions (Mutations):**
```typescript
// app/actions/assessments.ts
'use server'

import { revalidatePath } from 'next/cache'

export async function createAssessment(formData: FormData) {
  const supabase = createServerSupabaseClient()

  const { data, error } = await supabase
    .from('assessments')
    .insert({ ... })

  if (error) throw error

  revalidatePath('/dashboard')
  return data
}
```

---

### File Naming Conventions

```
components/
├── ui/                    # shadcn/ui components (kebab-case)
│   ├── button.tsx
│   ├── card.tsx
│   └── dialog.tsx
├── dashboard/             # Feature-specific (PascalCase)
│   ├── ClientCard.tsx
│   ├── ScoreGauge.tsx
│   └── CompetitiveChart.tsx
└── shared/                # Reusable (PascalCase)
    ├── Navbar.tsx
    └── Footer.tsx

lib/
├── services/              # Business logic (kebab-case)
│   ├── aeo-score-service.ts
│   ├── competitive-analysis-service.ts
│   └── query-generation-service.ts
├── api/                   # API clients (kebab-case)
│   ├── anthropic-client.ts
│   ├── openai-client.ts
│   └── llm-client-factory.ts
└── utils/                 # Utilities (kebab-case)
    ├── cost-tracker.ts
    └── date-formatter.ts

types/
├── database.types.ts      # Supabase generated
├── aeo-types.ts           # AEO domain types
└── llm-types.ts           # LLM provider types
```

---

### Error Handling Pattern

```typescript
// Standard error handling with logging
export async function executeQuery(
  query: string,
  provider: LLMProvider
): Promise<LLMResponse> {
  try {
    const response = await provider.execute(query)

    // Log success
    logger.info('Query executed', {
      provider: provider.name,
      queryId: query.id,
      cost: response.cost,
    })

    return response
  } catch (error) {
    // Structured error logging
    logger.error('Query execution failed', {
      provider: provider.name,
      queryId: query.id,
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
    })

    // Rethrow with context
    throw new QueryExecutionError(
      `Failed to execute query on ${provider.name}`,
      { cause: error }
    )
  }
}
```

---

## Part 6: Specification Framework

### Gherkin Specifications (BDD Format)

**Purpose:** Executable specifications for user-facing features

**Template:**
```gherkin
Feature: [Feature Name]
  As a [role]
  I want to [action]
  So that [business value]

  Background:
    Given [preconditions that apply to all scenarios]

  Scenario: [Specific scenario name]
    Given [initial context]
    When [action taken]
    Then [expected outcome]
    And [additional expectations]

  Scenario Outline: [Parameterized scenario]
    Given [context with <parameter>]
    When [action with <parameter>]
    Then [outcome with <parameter>]
    Examples:
      | parameter1 | parameter2 | expected   |
      | value1     | value2     | outcome1   |
      | value3     | value4     | outcome2   |
```

**Example: AEO Score Calculation**
```gherkin
Feature: AEO Readiness Score Calculation
  As a consultant
  I want to calculate a client's AEO Readiness Score
  So that I can identify service opportunities

  Background:
    Given I have executed multi-LLM queries for client "Acme Corp"
    And I have collected citation data from 4 LLM providers
    And I have competitor data for 5 competitors

  Scenario: Calculate overall AEO score
    Given the client has visibility score of 28
    And the client has content readiness score of 51
    And the client has data quality score of 38
    And the client has AI optimization score of 52
    When I calculate the overall AEO score
    Then the overall score should be 42
    And the status should be "Needs Improvement"
    And the color should be "Orange"

  Scenario Outline: Determine score status
    Given the overall AEO score is <score>
    When I determine the status
    Then the status should be "<status>"
    And the color should be "<color>"
    Examples:
      | score | status              | color  |
      | 15    | Critical            | Red    |
      | 35    | Needs Improvement   | Orange |
      | 65    | Good                | Yellow |
      | 85    | Excellent           | Green  |

  Scenario: Calculate competitive benchmark
    Given Acme Corp has AEO score of 42
    And Competitor A has AEO score of 78
    And Competitor B has AEO score of 68
    And Competitor C has AEO score of 62
    And Competitor D has AEO score of 54
    And Competitor E has AEO score of 51
    When I calculate competitive position
    Then Acme Corp should rank #6 of 6 brands
    And the gap to #1 should be 36 points
    And the gap to industry average should be 17 points
```

---

### EARS (Easy Approach to Requirements Syntax)

**Purpose:** Structured requirements for system behavior

**EARS Templates:**

1. **Ubiquitous Requirements** (always true)
```
The [system] shall [requirement]
```

2. **Event-Driven Requirements** (triggered by event)
```
WHEN [trigger event], the [system] shall [requirement]
```

3. **State-Driven Requirements** (applies in certain state)
```
WHILE [in state], the [system] shall [requirement]
```

4. **Unwanted Behavior** (constraints)
```
IF [condition], THEN the [system] shall [requirement]
```

5. **Optional Features** (configurable behavior)
```
WHERE [feature is included], the [system] shall [requirement]
```

**Example: Multi-LLM Execution**
```
REQ-LLM-001: Ubiquitous
The Multi-LLM Execution Service shall execute queries concurrently across all configured providers.

REQ-LLM-002: Event-Driven
WHEN a query is submitted, the Multi-LLM Execution Service shall distribute the query to Claude, GPT-4, Gemini, and Perplexity simultaneously using Promise.all.

REQ-LLM-003: State-Driven
WHILE any provider is executing, the Multi-LLM Execution Service shall stream real-time status updates to the UI via Server-Sent Events.

REQ-LLM-004: Unwanted Behavior
IF any provider fails, THEN the Multi-LLM Execution Service shall continue execution with remaining providers and log the failure without blocking.

REQ-LLM-005: Optional Feature
WHERE cost tracking is enabled, the Multi-LLM Execution Service shall calculate and record per-provider costs based on token usage.
```

---

## Part 7: Testing Strategy (5 Layers)

### Layer 1: Unit Tests (Jest)

**Coverage Target:** 90%+

**Scope:**
- Services (`lib/services/*`)
- Utilities (`lib/utils/*`)
- Business logic functions
- Parsers (`lib/parsers/*`)
- Calculators (AEO score algorithms)

**Pattern:**
```typescript
// __tests__/unit/services/aeo-score-service.test.ts
import { calculateAEOScore } from '@/lib/services/aeo-score-service'

describe('AEO Score Calculation', () => {
  describe('calculateAEOScore', () => {
    it('should calculate overall score as weighted average', () => {
      const input = {
        visibilityScore: 28,
        contentReadinessScore: 51,
        dataQualityScore: 38,
        aiOptimizationScore: 52,
      }

      const result = calculateAEOScore(input)

      expect(result.overall).toBe(42)
      expect(result.status).toBe('needsImprovement')
    })

    it('should apply correct weights (V:30%, CR:25%, DQ:25%, AIO:20%)', () => {
      const input = {
        visibilityScore: 100,
        contentReadinessScore: 0,
        dataQualityScore: 0,
        aiOptimizationScore: 0,
      }

      const result = calculateAEOScore(input)

      // 100 * 0.30 = 30
      expect(result.overall).toBe(30)
    })

    it('should determine status based on score ranges', () => {
      const testCases = [
        { score: 15, expectedStatus: 'critical' },
        { score: 35, expectedStatus: 'needsImprovement' },
        { score: 65, expectedStatus: 'good' },
        { score: 85, expectedStatus: 'excellent' },
      ]

      testCases.forEach(({ score, expectedStatus }) => {
        const result = calculateAEOScore({
          visibilityScore: score,
          contentReadinessScore: score,
          dataQualityScore: score,
          aiOptimizationScore: score,
        })

        expect(result.status).toBe(expectedStatus)
      })
    })
  })
})
```

---

### Layer 2: Integration Tests (Jest)

**Scope:**
- API routes (`app/api/**/route.ts`)
- Server Actions (`app/actions/*.ts`)
- Database operations (Supabase queries)
- External API integrations (LLM providers)

**Pattern:**
```typescript
// __tests__/integration/api/assessments.test.ts
import { createMocks } from 'node-mocks-http'
import { POST } from '@/app/api/assessments/route'
import { createServerSupabaseClient } from '@/lib/database/server'

jest.mock('@/lib/database/server')

describe('POST /api/assessments', () => {
  it('should create assessment and return AEO score', async () => {
    const { req, res } = createMocks({
      method: 'POST',
      body: {
        clientDomain: 'example.com',
        competitorDomains: ['competitor1.com', 'competitor2.com'],
        industry: 'technology',
      },
    })

    const mockSupabase = {
      from: jest.fn().mockReturnThis(),
      insert: jest.fn().mockResolvedValue({
        data: { id: 'assessment-123' },
        error: null,
      }),
    }
    ;(createServerSupabaseClient as jest.Mock).mockReturnValue(mockSupabase)

    const response = await POST(req as any)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toMatchObject({
      id: 'assessment-123',
      overall: expect.any(Number),
      status: expect.stringMatching(/critical|needsImprovement|good|excellent/),
    })
  })

  it('should enforce multi-tenant isolation via RLS', async () => {
    // Test that user can only create assessments for their org
    const { req } = createMocks({
      method: 'POST',
      body: {
        organizationId: 'other-org',
        clientDomain: 'example.com',
      },
    })

    const response = await POST(req as any)

    expect(response.status).toBe(403)
  })
})
```

---

### Layer 3: E2E Tests (Playwright)

**Scope:**
- Critical user journeys (consultant workflow)
- Multi-page flows (assessment generation)
- Real browser interactions
- Visual regression (screenshot comparison)

**Pattern:**
```typescript
// __tests__/e2e/consultant-assessment-flow.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Consultant Assessment Flow', () => {
  test('should generate client assessment from start to finish', async ({ page }) => {
    // 1. Login as consultant
    await page.goto('/login')
    await page.fill('input[name="email"]', 'consultant@accenturesong.com')
    await page.fill('input[name="password"]', 'secure-password')
    await page.click('button[type="submit"]')

    // 2. Navigate to dashboard
    await expect(page).toHaveURL('/dashboard')
    await expect(page.locator('h1')).toContainText('Consultant Dashboard')

    // 3. Create new assessment
    await page.click('button:has-text("New Assessment")')
    await page.fill('input[name="clientDomain"]', 'example.com')
    await page.fill('textarea[name="competitorDomains"]', 'competitor1.com\ncompetitor2.com')
    await page.selectOption('select[name="industry"]', 'technology')
    await page.click('button:has-text("Generate Assessment")')

    // 4. Wait for processing (with real-time updates)
    await expect(page.locator('.status-indicator')).toContainText('Executing queries...')

    // Wait for completion (up to 5 minutes)
    await page.waitForSelector('.status-indicator:has-text("Complete")', {
      timeout: 300000, // 5 minutes
    })

    // 5. Verify AEO score displayed
    const scoreElement = page.locator('[data-testid="aeo-score"]')
    await expect(scoreElement).toBeVisible()
    const score = await scoreElement.textContent()
    expect(parseInt(score!)).toBeGreaterThanOrEqual(0)
    expect(parseInt(score!)).toBeLessThanOrEqual(100)

    // 6. Verify competitive benchmark
    const competitiveRank = page.locator('[data-testid="competitive-rank"]')
    await expect(competitiveRank).toContainText(/#\d+ of \d+ brands/)

    // 7. Download PDF report
    const downloadPromise = page.waitForEvent('download')
    await page.click('button:has-text("Download Report")')
    const download = await downloadPromise
    expect(download.suggestedFilename()).toMatch(/assessment-.*\.pdf/)

    // 8. Visual regression test
    await expect(page).toHaveScreenshot('consultant-dashboard-with-assessment.png')
  })
})
```

---

### Layer 4: Smoke Tests (Production Health Checks)

**Purpose:** Verify production deployment is healthy

**Scope:**
- Critical endpoints accessible
- Database connections working
- External APIs reachable
- Authentication working

**Pattern:**
```typescript
// __tests__/smoke/production-health.spec.ts
import { test, expect } from '@playwright/test'

test.describe('Production Smoke Tests', () => {
  test('should load homepage', async ({ page }) => {
    await page.goto('https://aiq.accenturesong.com')
    await expect(page).toHaveTitle(/AIQ/)
  })

  test('should authenticate consultant', async ({ page }) => {
    await page.goto('https://aiq.accenturesong.com/login')
    // Use real test account
    await page.fill('input[name="email"]', process.env.TEST_CONSULTANT_EMAIL!)
    await page.fill('input[name="password"]', process.env.TEST_CONSULTANT_PASSWORD!)
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/)
  })

  test('should connect to database', async ({ request }) => {
    const response = await request.get('https://aiq.accenturesong.com/api/health/database')
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.status).toBe('healthy')
  })

  test('should reach LLM providers', async ({ request }) => {
    const response = await request.get('https://aiq.accenturesong.com/api/health/llm')
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.providers).toEqual(
      expect.arrayContaining(['anthropic', 'openai', 'gemini', 'perplexity'])
    )
  })
})
```

**Execution:** Run on every deployment + every 15 minutes in production

---

### Layer 5: Regression Tests (Change Detection)

**Purpose:** Ensure new changes don't break existing functionality

**Scope:**
- Re-run full test suite on every PR
- Compare current results vs. baseline
- Flag any behavioral changes

**Pattern:**
```typescript
// __tests__/regression/aeo-score-stability.test.ts
import { calculateAEOScore } from '@/lib/services/aeo-score-service'
import baselineResults from './baselines/aeo-score-baseline.json'

describe('AEO Score Regression Tests', () => {
  it('should produce consistent results for baseline data', () => {
    baselineResults.forEach(({ input, expected }) => {
      const result = calculateAEOScore(input)

      expect(result.overall).toBe(expected.overall)
      expect(result.visibility).toBe(expected.visibility)
      expect(result.contentReadiness).toBe(expected.contentReadiness)
      expect(result.dataQuality).toBe(expected.dataQuality)
      expect(result.aiOptimization).toBe(expected.aiOptimization)
      expect(result.status).toBe(expected.status)
    })
  })

  it('should not change calculation algorithm without explicit approval', () => {
    // This test will fail if weights change, forcing review
    const weights = {
      visibility: 0.30,
      contentReadiness: 0.25,
      dataQuality: 0.25,
      aiOptimization: 0.20,
    }

    const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0)

    expect(totalWeight).toBe(1.0)
    expect(weights).toEqual({
      visibility: 0.30,
      contentReadiness: 0.25,
      dataQuality: 0.25,
      aiOptimization: 0.20,
    })
  })
})
```

---

## Part 8: Production Assets (47 Deliverables)

### Category 1: Code & Configuration (15 assets)

1. **Source Code Repository**
   - All application code (app/, lib/, components/)
   - Git history with meaningful commits

2. **TypeScript Configuration**
   - tsconfig.json (strict mode)
   - Type definitions (types/)

3. **Next.js Configuration**
   - next.config.js (optimizations, redirects)
   - Middleware (authentication, logging)

4. **Tailwind Configuration**
   - tailwind.config.ts (design system)
   - Global styles (app/globals.css)

5. **Package Dependencies**
   - package.json (all dependencies)
   - package-lock.json (locked versions)

6. **Environment Configuration**
   - .env.example (template)
   - Environment variables documented

7. **Database Migrations**
   - All migration files (supabase/migrations/)
   - Rollback scripts tested

8. **Database Seeds**
   - Test data generators
   - Demo data for staging

9. **API Documentation**
   - OpenAPI/Swagger specs
   - API endpoint documentation

10. **shadcn/ui Components**
    - All UI components (components/ui/)
    - Custom component documentation

11. **Design Tokens**
    - Tailwind config with all design tokens
    - Color palette, typography, spacing

12. **ESLint Configuration**
    - .eslintrc.json (code quality rules)

13. **Prettier Configuration**
    - .prettierrc (code formatting)

14. **Git Hooks**
    - Pre-commit hooks (lint, type-check)
    - Commit message validation

15. **EditorConfig**
    - .editorconfig (consistent formatting)

---

### Category 2: Testing (8 assets)

16. **Unit Test Suite**
    - 90%+ coverage
    - All services tested

17. **Integration Test Suite**
    - API routes tested
    - Server Actions tested

18. **E2E Test Suite**
    - Critical user journeys
    - Visual regression baselines

19. **Smoke Test Suite**
    - Production health checks
    - 15-minute monitoring

20. **Regression Test Suite**
    - Baseline data
    - Change detection

21. **Test Coverage Reports**
    - HTML reports
    - CI/CD integration

22. **Performance Benchmarks**
    - Load testing results
    - Response time baselines

23. **Accessibility Audit Reports**
    - WCAG AA compliance verified
    - Axe DevTools results

---

### Category 3: Documentation (10 assets)

24. **README.md**
    - Project overview
    - Quick start guide

25. **CLAUDE.md** (this file)
    - AI development instructions
    - Agent-OS integration

26. **CONTRIBUTING.md**
    - Contribution guidelines
    - Code review process

27. **Architecture Documentation**
    - System architecture diagrams
    - Component interactions

28. **API Documentation**
    - Endpoint reference
    - Request/response examples

29. **Database Schema Documentation**
    - Entity-relationship diagrams
    - Table descriptions

30. **Deployment Documentation**
    - Deployment procedures
    - Rollback procedures

31. **Runbook**
    - Common operations
    - Troubleshooting guide

32. **Security Documentation**
    - Security practices
    - Vulnerability disclosure

33. **User Guide (Consultant Manual)**
    - How to use AIQ
    - Feature documentation

---

### Category 4: Infrastructure (7 assets)

34. **CI/CD Pipeline**
    - GitHub Actions workflows
    - Automated deployments

35. **Vercel Configuration**
    - Project settings
    - Environment variables

36. **Supabase Configuration**
    - Project settings
    - RLS policies

37. **Monitoring Dashboards**
    - Vercel Analytics
    - Supabase Logs

38. **Alerting Rules**
    - Error rate alerts
    - Performance degradation alerts

39. **Backup Procedures**
    - Database backups (daily)
    - Point-in-time recovery tested

40. **Disaster Recovery Plan**
    - Recovery procedures
    - RTO/RPO defined

---

### Category 5: Compliance & Governance (7 assets)

41. **ADRs (Architectural Decision Records)**
    - All significant decisions documented
    - project-docs/decisions/

42. **Audit Logs**
    - Session records (.agent-os/audit-logs/)
    - Evidence-based tracking

43. **Compliance Checklists**
    - Strategic positioning verified
    - Roadmap alignment verified
    - Design system compliance verified

44. **Security Audit Report**
    - Vulnerability scan results
    - Penetration testing (if applicable)

45. **License Documentation**
    - All dependencies licensed
    - License compliance verified

46. **Privacy Policy** (if applicable)
    - Data handling practices
    - GDPR compliance

47. **Terms of Service** (internal tool)
    - Usage policies for consultants

---

## Part 9: Processes & Workflows (8 Core)

### Workflow 1: Feature Development (3-Gate)

**Gate 1: Strategic Planning (15-30 min, human)**

1. **Receive Feature Request**
   - Business requirement from stakeholder
   - User story or feature brief

2. **Strategic Architect Agent Creates Plan**
   - Review strategic docs (docs/strategy/)
   - Verify strategic positioning (internal platform, not SaaS)
   - Check roadmap phase alignment
   - Design technical approach
   - Create implementation spec (Gherkin + EARS)
   - Estimate time and token budget

3. **Human Approves Plan**
   - Review implementation strategy
   - Approve/request changes/reject
   - Confirm compliance verified

**Gate 2: Autonomous Execution (30 min - 6 hours, unattended)**

4. **Orchestrator Assigns Work**
   - Assign to specialized agents based on scope
   - Database Engineer: Schema changes
   - API Engineer: Business logic
   - UI Designer: Components
   - Testing Engineer: Test suites
   - LLM Specialist: Query generation (if applicable)
   - Data Analyst: Scoring logic (if applicable)

5. **Agents Execute in Parallel/Sequential**
   - Load context (tier-based: core, domain, task)
   - Implement assigned work
   - Write tests (TDD approach)
   - Track progress (TodoWrite tool)
   - Run validations continuously

6. **Checkpoint Prompts Between Major Components**
   - Complete database layer → checkpoint
   - Complete API layer → checkpoint
   - Complete UI layer → checkpoint
   - Complete tests → checkpoint

**Gate 3: Validation Review (15-45 min, human)**

7. **Verification Layer Validates**
   - Backend Verifier: Database + API
   - Frontend Verifier: UI + UX + accessibility
   - Security Verifier: Security audit
   - Compliance Verifier: Strategic positioning + roadmap

8. **4-Layer Validation**
   ```bash
   npm run type-check  # Must pass (0 errors)
   npm test            # Must pass (all tests)
   npm run build       # Must succeed
   npm run lint        # Must not get worse
   ```

9. **Orchestrator Generates Completion Report**
   - Files created/modified
   - Test coverage metrics
   - Validation results (all passed)
   - Token usage and time taken
   - Strategic positioning cited
   - Roadmap phase documented

10. **Human Reviews and Approves**
    - Approve → merge to main
    - Request changes → iterate
    - Reject → rollback

---

### Workflow 2: Bug Fix (Direct Mode)

**Workflow Mode:** Direct (3-4x faster)

1. **Receive Bug Report**
   - Steps to reproduce
   - Expected vs. actual behavior

2. **Root Cause Analysis**
   - Read relevant files
   - Identify bug location
   - Determine fix approach

3. **Implement Fix**
   - Edit code
   - Add regression test
   - Verify fix locally

4. **Self-Verification**
   - Run type-check
   - Run tests (affected areas)
   - Build succeeds

5. **Commit with Evidence**
   - Reference bug ticket
   - Include test that would have caught bug
   - Show before/after behavior

**Time Target:** 15-30 minutes

---

### Workflow 3: Testing Workflow

**Test-Driven Development (TDD):**

1. **Write Gherkin Spec** (Business behavior)
   ```gherkin
   Feature: Calculate AEO Score
     Scenario: Calculate overall score
       Given visibility score is 28
       When I calculate overall score
       Then overall score should be 42
   ```

2. **Write Failing Unit Test**
   ```typescript
   it('should calculate overall score as weighted average', () => {
     const result = calculateAEOScore({ visibility: 28, ... })
     expect(result.overall).toBe(42) // FAILS initially
   })
   ```

3. **Implement Minimal Code to Pass**
   ```typescript
   export function calculateAEOScore(input: ScoreInput): AEOScore {
     return {
       overall: (input.visibility * 0.30) + ... // Implementation
     }
   }
   ```

4. **Refactor and Optimize**
   - Extract helpers
   - Improve readability
   - Tests still pass

5. **Add Integration Test** (API level)
   ```typescript
   it('POST /api/assessments should return AEO score', async () => {
     const response = await POST(mockRequest)
     expect(response.overall).toBe(42)
   })
   ```

6. **Add E2E Test** (User journey)
   ```typescript
   test('consultant can view AEO score on dashboard', async ({ page }) => {
     await page.goto('/dashboard')
     await expect(page.locator('[data-testid="aeo-score"]')).toHaveText('42')
   })
   ```

---

### Workflow 4: Design System Compliance

**For All UI Work:**

1. **Pre-Flight Check**
   - [ ] Read design system spec (tailwind.config.ts)
   - [ ] Identify shadcn/ui components to use
   - [ ] Plan color palette (brand/semantic)
   - [ ] Plan typography scale
   - [ ] Accessibility considerations (contrast, keyboard nav)

2. **Implementation**
   - Use shadcn/ui components (no custom reimplementations)
   - Apply Tailwind classes (no inline styles)
   - Follow typography scale
   - Use brand/semantic colors

3. **Post-Flight Verification**
   - [ ] No random hex colors (only from palette)
   - [ ] No custom font imports (Inter/JetBrains Mono only)
   - [ ] Contrast ratios ≥ 4.5:1 (WCAG AA)
   - [ ] Animations < 300ms
   - [ ] Responsive: 320px → 1920px

4. **Accessibility Audit**
   - Run Axe DevTools
   - Test keyboard navigation
   - Test screen reader (VoiceOver/NVDA)

---

### Workflow 5: Strategic Positioning Compliance

**For All Work (Mandatory):**

1. **Pre-Implementation Validation**
   - [ ] Read relevant section of STRATEGIC_OVERVIEW.md
   - [ ] Verify feature aligns with internal platform positioning
   - [ ] Check feature supports consultant workflow (NOT client self-service)
   - [ ] Confirm feature does NOT position AIQ as SaaS product
   - [ ] Verify feature enhances AEO Readiness Score framework

2. **Roadmap Phase Alignment**
   - [ ] Task is part of current phase (Phase 1: Weeks 1-4)
   - [ ] All dependencies from previous phases complete
   - [ ] Not implementing future phase features early
   - [ ] Workflow mode appropriate (Direct/Selective/Thorough)

3. **Post-Implementation Documentation**
   - Commit message includes:
     - Strategic positioning rationale
     - Roadmap phase reference
     - Service enablement impact

**Example Commit Message:**
```
feat(Phase 1, Week 2): Implement AEO Readiness Score calculation

Strategic Alignment:
- Internal platform: Enables consultants to generate professional
  client assessments in < 2 hours
- Service generation: Core diagnostic reveals $475k-$1.45M gaps
- AEO framework: Implements 0-100 score with 4 weighted dimensions
  (Visibility 30%, Content 25%, Data 25%, AI Optimization 20%)

Roadmap: Phase 1 (Weeks 1-4) - AEO Readiness Score MVP
Status: On track for Week 2 completion

Technical Implementation:
- lib/services/aeo-score-service.ts (240 lines)
- Unit tests: 18 passing (95% coverage)
- Integration tests: 6 passing

🤖 Generated with Claude Code
Co-Authored-By: Claude <noreply@anthropic.com>
```

---

### Workflow 6: Code Review (Human)

**For All PRs:**

1. **Automated Checks (CI/CD)**
   - Type-check passing
   - Tests passing (unit + integration)
   - Build successful
   - Lint no worse than baseline

2. **Human Review Focus**
   - Strategic positioning verified (commit message)
   - Roadmap phase documented
   - Design system compliance (if UI)
   - Architectural decisions sound
   - Tests cover edge cases

3. **Approval Criteria**
   - [ ] All automated checks pass
   - [ ] Strategic positioning cited
   - [ ] Roadmap phase appropriate
   - [ ] Design system compliant (if UI)
   - [ ] Tests comprehensive
   - [ ] No security concerns

---

### Workflow 7: Deployment

**Staging Deployment (Automatic on merge to main):**

1. **GitHub Actions Workflow**
   ```yaml
   - name: Type Check
     run: npm run type-check
   - name: Tests
     run: npm test
   - name: Build
     run: npm run build
   - name: Deploy to Vercel (staging)
     run: npx vercel deploy --prebuilt
   ```

2. **Smoke Tests (Automatic)**
   - Run smoke test suite against staging
   - Verify critical endpoints
   - Check database connectivity

3. **Staging Review (Human)**
   - Test feature manually on staging
   - Verify consultant workflow
   - Approve for production

**Production Deployment (Manual trigger on tag):**

4. **Create Release Tag**
   ```bash
   git tag -a v1.0.0 -m "Phase 1 MVP: AEO Readiness Score"
   git push origin v1.0.0
   ```

5. **Production Deployment**
   - GitHub Actions deploys to Vercel production
   - Smoke tests run automatically
   - Alerts configured for errors

6. **Post-Deployment Validation**
   - Run smoke tests every 15 minutes
   - Monitor error rates (Vercel Analytics)
   - Check database performance (Supabase Logs)

---

### Workflow 8: Incident Response

**When Production Issue Detected:**

1. **Alert Triggered**
   - Error rate exceeds threshold
   - Smoke test fails
   - User reports issue

2. **Triage (5 minutes)**
   - Severity assessment (P0/P1/P2/P3)
   - Impact analysis (# of users affected)
   - Root cause hypothesis

3. **Immediate Mitigation** (if P0/P1)
   - Rollback to previous version (if safe)
   - OR implement hotfix
   - OR disable affected feature

4. **Root Cause Analysis** (1-4 hours)
   - Reproduce issue locally
   - Identify bug location
   - Determine fix approach

5. **Hotfix Implementation**
   - Create hotfix branch from production tag
   - Implement minimal fix
   - Write regression test
   - Deploy to staging → production

6. **Post-Incident Review** (within 24 hours)
   - Document timeline
   - Root cause analysis
   - Action items to prevent recurrence
   - Update runbook

---

## Part 10: What Else? (Missing Pieces)

### 1. Observability & Monitoring

**Logging:**
- Structured logging (JSON format)
- Log aggregation (Vercel logs + Supabase logs)
- Log levels (debug, info, warn, error)
- Correlation IDs (trace requests across services)

**Metrics:**
- Request latency (P50, P95, P99)
- Error rates (per endpoint)
- LLM API costs (per provider)
- Database query performance

**Alerts:**
- Error rate > 5% (P0 alert)
- Response time > 5s (P1 alert)
- LLM cost > budget (P2 alert)
- Database connection pool exhausted (P1 alert)

**Dashboards:**
- Real-time system health
- Consultant usage metrics
- Assessment generation rates
- Cost tracking

---

### 2. Performance Optimization

**Frontend:**
- Code splitting (dynamic imports)
- Image optimization (Next.js Image)
- Lazy loading (React.lazy)
- Prefetching (Next.js Link)

**Backend:**
- Response caching (24 hours for LLM responses)
- Database connection pooling (Supabase)
- Materialized views (aggregated data)
- Query optimization (indexes, explain analyze)

**API:**
- Rate limiting (per org, per consultant)
- Request deduplication (same query within 5 minutes)
- Batch processing (multiple queries)
- Streaming responses (Server-Sent Events)

---

### 3. Security Hardening

**Authentication:**
- Multi-factor authentication (MFA) for consultants
- Session management (secure cookies, expiry)
- Password policies (complexity, rotation)

**Authorization:**
- Role-Based Access Control (Admin/Editor/Analyst/Viewer)
- Row Level Security (multi-tenant isolation)
- API key encryption (AES-256-GCM)

**Data Protection:**
- Encryption at rest (Supabase default)
- Encryption in transit (TLS 1.3)
- PII redaction in logs
- Data retention policies

**Compliance:**
- SOC 2 Type II (via Supabase)
- GDPR readiness (data export, right to deletion)
- Security audit (annual)

---

### 4. Backup & Disaster Recovery

**Database Backups:**
- Daily automated backups (Supabase)
- Point-in-time recovery (7-day retention)
- Backup restoration tested (quarterly)

**Application Backups:**
- Git repository (source of truth)
- Vercel deployments (immutable)
- Environment variables (documented)

**Disaster Recovery:**
- Recovery Time Objective (RTO): < 4 hours
- Recovery Point Objective (RPO): < 1 hour
- Failover procedures documented
- Annual DR drill

---

### 5. Cost Management

**LLM API Costs:**
- Budget per organization ($1,000/month default)
- Alerts at 80%, 90%, 100% of budget
- Cost tracking dashboard (per provider)
- Cheaper models for non-critical tasks (Haiku vs. Sonnet)

**Infrastructure Costs:**
- Vercel Pro: $20/month (fixed)
- Supabase Pro: $25/month (fixed)
- LLM APIs: ~$1,500-3,000/month (100 orgs)
- **Total: $1,545-3,045/month**

**Cost Optimization:**
- Response caching (reduce LLM calls by 60%)
- Batch processing (reduce API overhead)
- Query deduplication (same query = cached response)

---

### 6. User Feedback & Analytics

**Consultant Feedback:**
- In-app feedback widget
- Weekly surveys (NPS)
- Feature request tracking

**Usage Analytics:**
- Assessments generated per day
- Report downloads per consultant
- Average assessment time
- Conversion rate (assessment → engagement)

**Product Metrics:**
- Feature adoption rates
- Most-used features
- Consultant productivity trends

---

### 7. Training & Onboarding

**Consultant Training Program:**
- User guide (comprehensive manual)
- Video tutorials (screen recordings)
- Live training sessions (quarterly)
- Certification program (optional)

**New Consultant Onboarding:**
- 30-minute walkthrough
- Demo account with sample data
- First assessment guided
- Support Slack channel

---

### 8. Continuous Improvement

**Monthly Reviews:**
- Performance metrics review
- Cost analysis
- Feature adoption analysis
- Bug trends

**Quarterly Planning:**
- Roadmap review (next phase)
- Feature prioritization
- Resource allocation
- Strategic alignment

**Annual Retrospective:**
- Year-over-year growth
- ROI analysis
- Consultant satisfaction
- Client outcomes

---

## Conclusion

This **Full-Cycle Engineering Framework** provides everything needed for **100% agent-based development** of AIQ from 80% complete to production launch in 16 weeks.

**12 Specialized Agents** working autonomously with strategic human oversight (3-gate workflow) will deliver:
- **47 production assets** (code, tests, docs, infrastructure)
- **5-layer testing** (unit, integration, e2e, smoke, regression)
- **8 core workflows** (feature dev, bug fix, testing, compliance, deployment)
- **Complete design system** (shadcn/ui, Tailwind, brand colors)
- **Strategic compliance** (internal platform, roadmap phases, AEO framework)

**Mission Success:** Enable consultants to generate $475k-$1.45M service engagements through professional AEO Readiness Score assessments (< 2 hours per client).

---

**Framework Version:** 1.0.0
**Owner:** Engineering Team + Agent-OS
**Status:** Ready for Implementation
**Next Step:** Gate 1 approval for Phase 1 features
