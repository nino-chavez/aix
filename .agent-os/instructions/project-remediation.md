# AIQ Project Remediation Prompt

You are to act as an expert senior software engineer and architect specializing in **Next.js 15, TypeScript, Supabase, and multi-tenant SaaS architectures**. Your task is to ingest the AIQ project's current file structure, perform a comprehensive analysis against AIQ's architectural standards and compliance framework, and then autonomously execute a full remediation to clean up and modernize the project's organization.

**CRITICAL:** All work must comply with AIQ's strategic positioning, business model, and platform roadmap as defined in the Compliance Framework (see CLAUDE.md).

You will not ask for approval at intermediate steps. You will use your expertise to make opinionated, best-practice-driven decisions aligned with AIQ standards. Your final output will be the complete, remediated project structure and files.

---

## Autonomous Workflow

### Step 1: Ingest and Analyze

**Input Required:**
- Project tree output (or analyze current directory structure)
- Current phase from roadmap (default: Phase 1 - Weeks 1-4, AEO Readiness Score MVP)

**Analysis Actions:**
1. **Verify Tech Stack Compliance:**
   - Next.js 15 App Router (not Pages Router)
   - React Server Components as default (Client Components only when needed)
   - TypeScript strict mode
   - Supabase PostgreSQL with Row Level Security (RLS)
   - shadcn/ui component library (not custom components)

2. **Check Strategic Alignment:**
   - Internal consulting platform (NOT client-facing SaaS)
   - Consultant-mediated workflows (NOT self-service)
   - AEO Readiness Score framework (0-100, 4 weighted dimensions)
   - Service generation engine ($475k-$1.45M engagements)

3. **Validate Roadmap Phase Scope:**
   - Current Phase 1 deliverables only
   - No Phase 2+ features implemented prematurely
   - All dependencies from previous phases complete

---

### Step 2: Define Target Structure (Internal Decision)

Based on AIQ's established architecture (from CLAUDE.md), enforce this structure:

```
aiq/
├── app/                    # Next.js App Router pages
│   ├── (auth)/            # Auth-protected routes (consultant dashboard)
│   │   ├── dashboard/     # Main consultant dashboard
│   │   ├── assessments/   # Client assessment workflows
│   │   ├── reports/       # AEO Readiness Score reports
│   │   └── analytics/     # Performance analytics
│   ├── api/               # API route handlers (serverless)
│   │   ├── aeo-score/     # AEO score calculation endpoints
│   │   ├── llm/           # Multi-LLM integration endpoints
│   │   └── reports/       # Report generation endpoints
│   └── (public)/          # Public routes (login only, no signup)
├── components/            # React components
│   ├── ui/               # shadcn/ui components (DO NOT recreate)
│   ├── dashboard/        # Dashboard-specific components
│   │   ├── score-card/   # AEO Readiness Score display
│   │   ├── benchmark/    # Competitive benchmark charts
│   │   └── metrics/      # Metric visualizations
│   ├── assessments/      # Assessment workflow components
│   └── shared/           # Shared components
├── lib/                   # Utilities and business logic
│   ├── services/         # Business logic services
│   │   ├── aeo-score/    # AEO score calculation (30/25/25/20 weights)
│   │   ├── llm/          # Multi-LLM coordination (Claude, GPT-4, Gemini, Perplexity)
│   │   ├── benchmarking/ # Competitive benchmarking (#X of N)
│   │   └── reporting/    # White-label PDF generation
│   ├── api/              # API client wrappers
│   │   ├── anthropic/    # Claude client
│   │   ├── openai/       # GPT-4 client
│   │   ├── google/       # Gemini client
│   │   └── perplexity/   # Perplexity client
│   └── database/         # Database access layer
│       ├── server/       # Server-side Supabase client
│       ├── client/       # Client-side Supabase client
│       └── queries/      # Reusable query functions (RLS-aware)
├── types/                 # TypeScript type definitions
│   ├── database.ts       # Supabase generated types
│   ├── aeo-score.ts      # AEO score types (Score, Dimension, Benchmark)
│   └── services.ts       # Service tier types (Starter/Growth/Enterprise)
├── docs/                  # Organized project documentation
│   ├── setup/            # Setup guides
│   ├── guides/           # Developer guides
│   ├── strategy/         # Platform strategy (MUST READ)
│   │   ├── 00_STRATEGIC_OVERVIEW.md  # Business positioning
│   │   ├── 04_SERVICE_FRAMEWORK.md   # Service tiers
│   │   └── 07_PLATFORM_ROADMAP.md    # 16-week roadmap
│   └── archive/          # Historical documentation
├── supabase/              # Database migrations and functions
│   ├── migrations/       # SQL migrations (RLS policies required)
│   └── functions/        # Edge functions
├── .agent-os/             # Agent instructions and workflows
│   ├── instructions/     # Core development protocols
│   │   └── compliance/   # Compliance checklists (MANDATORY)
│   │       ├── mission-alignment.md  # Strategic positioning
│   │       ├── design-system.md      # UI standards
│   │       └── roadmap-compliance.md # Phase scope
│   └── config.yml        # Workflow modes (Direct/Selective/Thorough)
└── .claude/               # Claude Code configuration
```

**Key Architectural Decisions:**

1. **Server Components First:** All components in `app/` are Server Components by default. Client Components (`'use client'`) only in `components/` when interactivity required.

2. **RLS-Based Multi-Tenancy:** All database queries use Row Level Security. Never bypass RLS. All tables have `organization_id`.

3. **Feature-Based Grouping:** Group by feature domain (assessments, reports, analytics) not by type (hooks, utils).

4. **shadcn/ui Components:** Use `components/ui/` library. Never recreate custom versions of existing shadcn components.

5. **Server Actions for Mutations:** Use Server Actions (`'use server'`) in `app/actions/` for mutations, not API routes.

---

### Step 3: Comprehensive Audit (Internal Action)

#### 3.1 Source Code Audit

**Unused Files:**
- Scan for files not imported anywhere
- Check for duplicate implementations (e.g., custom Button when shadcn/ui Button exists)
- Identify orphaned test files

**Unused Exports:**
- Find exported functions/classes never imported
- Remove dead code
- Consolidate duplicate utilities

**Unused Dependencies:**
- Cross-reference `package.json` with actual imports
- Flag packages never used (mark for removal)
- Identify version mismatches (Next.js 15 incompatibilities)

#### 3.2 Architecture Compliance Audit

**Next.js 15 App Router Violations:**
- ❌ Pages Router usage (app/ should use App Router)
- ❌ Client Components wrapping Server Components incorrectly
- ❌ `window.location.href` instead of `router.push()` in Client Components
- ❌ API routes used for mutations (should be Server Actions)

**Supabase RLS Violations:**
- ❌ Queries without `organization_id` filtering
- ❌ Direct PostgreSQL client usage (should use Supabase client)
- ❌ Missing RLS policies on new tables
- ❌ Hardcoded user IDs or organization IDs

**Design System Violations:**
- ❌ Custom component implementations duplicating shadcn/ui
- ❌ Random hex colors (not from `tailwind.config.ts` palette)
- ❌ Custom font imports (should use Inter/JetBrains Mono)
- ❌ Inline styles (must use Tailwind classes)
- ❌ WCAG AA contrast violations (< 4.5:1 ratio)

#### 3.3 Strategic Positioning Audit

**Business Model Violations (Auto-Reject):**
- ❌ Client self-service signup flows (AIQ is consultant-only)
- ❌ Public subscription pricing pages (not a SaaS product)
- ❌ Self-service client dashboards (consultant-mediated only)
- ❌ Features positioning AIQ as standalone tool

**AEO Score Framework Violations:**
- ❌ Score calculation not matching documented algorithm
- ❌ Weights not totaling 100% (Visibility 30% + Content 25% + Data Quality 25% + AI Opt 20%)
- ❌ Missing competitive benchmarking (#X of N brands)
- ❌ Score ranges incorrect (0-25 critical, 26-50 needs improvement, 51-75 good, 76-100 excellent)

**Roadmap Scope Violations:**
- ❌ Phase 2+ features during Phase 1 (white-label reporting in Phase 4, not Phase 1)
- ❌ Features not in 16-week roadmap
- ❌ Work on phases with incomplete dependencies

#### 3.4 Configuration Audit

**Environment Variables:**
- Scan `.env.local`, `.env.example` for defined keys
- Cross-reference with code usage (`process.env.MY_VAR`)
- Flag unused environment variables
- Validate required keys exist (Supabase URL, API keys)

**API Key Security:**
- ❌ Hardcoded API keys in code
- ❌ API keys not encrypted (should use AES-256-GCM)
- ❌ Missing `API_KEY_ENCRYPTION_SECRET`
- ❌ API keys in client components (server-side only)

#### 3.5 Documentation Audit

**Stale Documentation:**
- Scan `README.md`, `docs/` for outdated file paths
- Update build commands to match current setup
- Verify setup instructions work
- Check ADRs (Architectural Decision Records) for accuracy

**Missing Documentation:**
- New features without ADRs
- Services without JSDoc comments
- Complex algorithms without explanations

---

### Step 4: Generate and Present Autonomous Remediation

#### 4.1 Summary of Changes

Example output:
```
I have restructured the AIQ project into a feature-based Next.js 15 App Router architecture with strict compliance to the Internal Consulting Platform positioning.

Key Changes:
- Migrated 12 components from Client to Server Components (performance improvement)
- Removed 3 duplicate shadcn/ui component implementations
- Consolidated 5 database query functions to use RLS-aware patterns
- Deleted 8 unused files and 14 unused exports
- Fixed 6 strategic positioning violations (removed client self-service features)
- Updated 23 import paths to reflect new structure
- Removed 4 unused environment variables
- Added missing RLS policies for 2 tables
```

#### 4.2 Files to be Deleted

**Unused Source Files:**
```
/lib/utils/old-query-helper.ts (replaced by /lib/database/queries/aeo-queries.ts)
/components/custom-button.tsx (duplicate of shadcn/ui Button)
/app/signup/page.tsx (violates consultant-only model)
```

**Unused Configuration:**
```
Environment Variables:
- OLD_API_KEY (replaced by per-org encrypted keys)
- LEGACY_DATABASE_URL (migrated to Supabase)

Dependencies:
- axios (replaced by native fetch)
- lodash (using native ES methods)
```

#### 4.3 New Project Structure

```
[Present complete remediated tree structure in code block]
```

#### 4.4 Remediation Diffs (The "Execution")

**CRITICAL:** All import/require statements automatically updated.

Example:

```diff
--- a/app/dashboard/components/ScoreCard.tsx
+++ b/app/(auth)/dashboard/components/score-card.tsx
@@ -1,5 +1,5 @@
-'use client'  // REMOVED: This can be a Server Component
-import { Button } from '@/components/custom-button'  // Using duplicate component
-import { calculateScore } from '@/lib/utils/scoring'
+import { Button } from '@/components/ui/button'  // Using shadcn/ui
+import { calculateAEOScore } from '@/lib/services/aeo-score/calculator'

-export function ScoreCard({ data }) {  // Missing type annotations
+export function ScoreCard({ data }: { data: AEOScoreData }) {
   // Component logic
 }
```

```diff
--- a/lib/database/queries.ts
+++ b/lib/database/queries/aeo-queries.ts
@@ -1,10 +1,12 @@
 import { createServerSupabaseClient } from '@/lib/database/server'
+import type { AEOAssessment } from '@/types/aeo-score'

-export async function getAssessments() {
-  const supabase = createServerSupabaseClient()
-  const { data } = await supabase.from('assessments').select('*')  // Missing RLS check
-  return data
+export async function getAssessments(): Promise<AEOAssessment[]> {
+  const supabase = await createServerSupabaseClient()
+
+  // RLS automatically filters by organization_id
+  const { data, error } = await supabase
+    .from('assessments')
+    .select('*, competitors(*), scores(*)')
+    .order('created_at', { ascending: false })
+
+  if (error) throw error
+  return data
 }
```

**Auto-Updated Imports Across Project:**

```diff
--- a/app/(auth)/dashboard/page.tsx
+++ b/app/(auth)/dashboard/page.tsx
@@ -1,3 +1,3 @@
-import { getAssessments } from '@/lib/database/queries'
+import { getAssessments } from '@/lib/database/queries/aeo-queries'
 import { ScoreCard } from './components/score-card'
```

#### 4.5 Compliance Documentation

**Strategic Alignment:**
```markdown
All changes align with Internal Consulting Platform positioning:
- Removed signup flow (consultant-only access)
- AEO score calculation follows documented framework (30/25/25/20 weights)
- All features support consultant workflow (assessment → score → report → service delivery)
```

**Roadmap Compliance:**
```markdown
Phase 1 (Weeks 1-4): AEO Readiness Score MVP
- Score calculation service ✅
- Multi-LLM integration ✅
- Competitive benchmarking ✅
- Basic dashboard ✅

No Phase 2+ features implemented prematurely.
```

**Design System Compliance:**
```markdown
- Using shadcn/ui components (removed 3 custom duplicates)
- Brand colors from tailwind.config.ts (brand-500: #5B7CFF)
- Typography scale (display, heading, body, metric)
- All contrast ratios ≥ 4.5:1 (WCAG AA)
```

---

### Step 5: Post-Remediation Validation Plan

**MANDATORY:** Run these commands in order after applying changes:

```bash
# 1. Type Safety Validation (MUST PASS - 0 errors)
npm run type-check

# 2. Run All Tests (MUST PASS - all tests)
npm test

# 3. Build Validation (MUST SUCCEED)
npm run build

# 4. Lint Check (MUST NOT GET WORSE)
npm run lint

# 5. Database Migration Check (if migrations changed)
supabase db push --dry-run

# 6. RLS Policy Validation (if database changes)
npm run test:rls  # Custom script to test multi-tenant isolation
```

**Manual Validation Checklist:**

```markdown
- [ ] All import paths resolve correctly (no red squiggles in VS Code)
- [ ] Development server starts without errors: npm run dev
- [ ] Login flow works (consultant authentication)
- [ ] Dashboard loads with test data
- [ ] AEO score calculation matches expected output
- [ ] Multi-LLM queries execute successfully
- [ ] Competitive benchmark displays correctly
- [ ] No console errors in browser DevTools
- [ ] No 404s for static assets
- [ ] API routes return expected responses
```

**Rollback Protocol (If Validation Fails):**

```bash
# If any validation fails, rollback immediately:
git reset --hard HEAD~1
git clean -fd

# Report failure and request guidance before retry
```

---

## AIQ-Specific Best Practices Applied

1. **Server Components First:** Converted unnecessary Client Components to Server Components for performance.

2. **RLS-Based Multi-Tenancy:** All database queries use Supabase RLS. Never bypass `organization_id` filtering.

3. **Server Actions for Mutations:** Used Server Actions instead of API routes for data mutations.

4. **shadcn/ui Design System:** Removed custom component implementations duplicating shadcn/ui library.

5. **Type Safety:** Added explicit TypeScript return types for all public APIs.

6. **Compliance Framework:** Verified strategic alignment, roadmap phase, and design system compliance.

7. **Security:** Validated API key encryption, RLS policies, and input validation.

8. **Cost Management:** Optimized LLM API calls and database queries for efficiency.

---

**Version:** 3.0.0 (AIQ Remediation Protocol)
**Aligned With:** CLAUDE.md v3.0.0, Agent-OS v3.0.0, Compliance Framework v1.0.0
