# Information Architecture Principles

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all feature development
**Applies to:** Product managers, designers, engineers working on AIQ

## Purpose

This document defines how information is organized, structured, and presented in the AIQ platform to support consultant workflows and decision-making. Information Architecture (IA) is the foundation of usability—without clear IA, even the best visual design will fail.

---

## Core IA Principles

### 1. Task-Oriented Structure

**Principle:** Organize content around what consultants need to accomplish, not around data structures.

**Implementation:**
```
❌ WRONG (database-driven):
- Queries
- Results
- Domains
- Providers

✅ RIGHT (task-driven):
- Run Assessment (create queries + execute)
- View Results (analyze scores + benchmarks)
- Generate Report (white-label PDF)
- Track Performance (before/after metrics)
```

**Why:** Consultants think in workflows ("I need to assess a client"), not entities ("I need to see queries").

---

### 2. Content Hierarchy (Pyramid Model)

**Principle:** Present information in order of importance and frequency of use.

#### Level 1: Primary KPIs (Above the Fold)
**What:** The single most important metric users need to answer "How are we doing?"

**For AIQ:**
- **AEO Readiness Score (0-100)** with color-coded status
- **Competitive Rank** (#X of N brands)
- **Primary Action** ("Run New Assessment")

**Visual Treatment:**
- Typography: `text-metric-2xl` (48px) with `font-mono`
- Position: Top center of dashboard
- Color: Semantic color based on score range
- Space: Minimum 48px padding around score

#### Level 2: Secondary Metrics (First Scroll)
**What:** Supporting metrics that provide context for the primary KPI

**For AIQ:**
- **Four Dimension Scores** (Visibility 30%, Content 25%, Data Quality 25%, AI Opt 20%)
- **Trend indicators** (+/- % change from last assessment)
- **Top cited domain** (competitive intelligence)

**Visual Treatment:**
- Typography: `text-metric-xl` (36px) for dimension scores
- Layout: 2x2 grid on desktop, stacked on mobile
- Color: Dimension-specific semantic colors
- Space: `gap-6` between cards

#### Level 3: Tertiary Details (Progressive Disclosure)
**What:** Granular data revealed on demand (click to expand, modal, detail page)

**For AIQ:**
- Individual query results
- Citation-by-citation breakdown
- Cost per query analysis
- Historical trend charts

**Visual Treatment:**
- Typography: `text-body-md` (16px) for detail tables
- Interaction: Click card → modal or detail page
- Color: Neutral foreground colors
- Space: Compact spacing (`gap-4`)

---

### 3. Mental Model Alignment

**Principle:** Navigation labels and page structure must match how consultants think about their work.

#### Consultant Mental Model for AEO Assessment:

```
1. CLIENT INTAKE
   → "I have a new client who needs AEO help"

2. DIAGNOSTIC
   → "What's their current AEO visibility?"
   → "How do they compare to competitors?"

3. GAP ANALYSIS
   → "Where are the opportunities?"
   → "Which dimensions need improvement?"

4. PRESENTATION
   → "Generate report to show client"

5. SERVICE DELIVERY
   → "Run follow-up assessments"
   → "Track improvement over time"
```

#### AIQ Navigation Structure (Aligned):

```
Dashboard
├── Assessments (CLIENT INTAKE + DIAGNOSTIC)
│   ├── New Assessment
│   ├── Recent Assessments
│   └── Assessment History
│
├── Benchmarks (GAP ANALYSIS)
│   ├── Competitive Analysis
│   ├── Industry Standards
│   └── Dimension Deep Dives
│
├── Reports (PRESENTATION)
│   ├── Generate Report
│   ├── Report Templates
│   └── Report History
│
└── Analytics (SERVICE DELIVERY)
    ├── Client Progress
    ├── Before/After Comparison
    └── ROI Tracking
```

**Anti-Pattern Example:**
```
❌ WRONG:
- Queries (too technical, consultant doesn't think this way)
- Execution Logs (internal implementation detail)
- API Keys (should be in Settings, not primary nav)
```

---

### 4. Progressive Disclosure

**Principle:** Show only what users need to see right now. Reveal complexity on demand.

#### Three-Tier Disclosure Strategy:

**Tier 1: Summary View (Default)**
- Show: Overall AEO score, status badge, primary action
- Hide: Dimension breakdowns, historical data
- Why: Fast decision-making ("Is this client in good shape?")

**Tier 2: Expanded View (Click to Reveal)**
- Show: Four dimension scores, trend charts, competitive rank
- Hide: Individual query results, cost details
- Why: Diagnostic context ("Which dimensions need work?")

**Tier 3: Detail View (Modal/Page)**
- Show: Full query results, citation-by-citation, cost breakdown
- Why: Deep investigation ("Why is visibility score low?")

#### Implementation Pattern:

```tsx
// Summary Card (Tier 1)
<Card>
  <CardHeader>
    <CardTitle>Client: Acme Corp</CardTitle>
    <Badge variant="warning">Score: 42/100</Badge>
  </CardHeader>
  <CardContent>
    <Button onClick={expandCard}>View Details</Button>
  </CardContent>
</Card>

// Expanded Card (Tier 2)
<Card expanded={isExpanded}>
  <DimensionScores />
  <TrendChart />
  <Button onClick={openModal}>Full Analysis</Button>
</Card>

// Detail Modal (Tier 3)
<Dialog>
  <QueryResults />
  <CitationBreakdown />
  <CostAnalysis />
</Dialog>
```

---

### 5. Consistent Navigation Patterns

**Principle:** Users should always know where they are and how to get back.

#### Navigation Components Required:

**1. Global Navigation (Always Visible)**
- Logo (clickable, returns to dashboard)
- Primary sections (Assessments, Benchmarks, Reports, Analytics)
- User menu (Settings, Team, Logout)

**2. Breadcrumbs (Context Pages)**
```tsx
// Assessment Detail Page
<Breadcrumb>
  <BreadcrumbItem href="/dashboard">Dashboard</BreadcrumbItem>
  <BreadcrumbItem href="/assessments">Assessments</BreadcrumbItem>
  <BreadcrumbItem>Acme Corp - Oct 2025</BreadcrumbItem>
</Breadcrumb>
```

**3. Back Button (Detail Pages)**
- Always provide "Back to [Parent]" button
- Use browser back (history API) for SPA navigation

**4. Exit Paths (Modals)**
- X button (top-right)
- Cancel button (bottom-left)
- Click outside modal (optional, use sparingly)

---

### 6. Search & Findability

**Principle:** Users should be able to find any content within 3 clicks or 10 seconds of searching.

#### Search Strategy:

**Global Search (⌘K or Ctrl+K)**
```tsx
<CommandPalette>
  {/* Search across: */}
  - Assessments (by client name, date, score range)
  - Queries (by text, provider, status)
  - Reports (by client, date)
  - Settings (by keyword)
</CommandPalette>
```

**Scoped Search (Per-Page)**
- Assessments page: Filter by client, date range, score range, status
- Benchmarks page: Filter by industry, competitor, dimension
- Reports page: Filter by client, date, format

**Findability Heuristics:**
- **3-click rule:** Any content reachable in ≤3 clicks from dashboard
- **10-second rule:** Search results appear in <10s
- **Zero results:** Always provide "Create new [item]" option

---

### 7. Content Density Guidelines

**Principle:** Balance information density with cognitive load based on user expertise and task urgency.

#### Data-Dense Dashboards (Consultant Primary View)

**High Density Appropriate:**
- Multiple metrics visible simultaneously (6-8 cards)
- Small typography for secondary info (`text-body-sm`)
- Compact spacing (`gap-4`)
- Why: Consultants are expert users who scan quickly

**Example:**
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* 8 metric cards visible on large screens */}
  <MetricCard label="Total Assessments" value="142" />
  <MetricCard label="Avg Score" value="68/100" />
  <MetricCard label="Active Clients" value="23" />
  <MetricCard label="Reports Generated" value="87" />
  {/* ... 4 more cards */}
</div>
```

#### Low Density (Client-Facing Reports)

**Low Density Appropriate:**
- Single focus per page/section
- Large typography (`text-display-lg`)
- Generous spacing (`gap-12`)
- Why: Clients are novice users who need guidance

**Example:**
```tsx
<section className="py-12 px-6 max-w-4xl mx-auto">
  <h1 className="text-display-lg mb-12">Your AEO Readiness Score</h1>
  <div className="text-center mb-12">
    <span className="text-metric-2xl font-mono">68/100</span>
    <Badge variant="good">Good Standing</Badge>
  </div>
  <p className="text-body-lg text-center">
    Your organization is well-positioned for AI-driven search visibility.
  </p>
</section>
```

---

### 8. Grouping & Chunking

**Principle:** Use visual grouping to reduce cognitive load and support working memory limits (7±2 items).

#### Grouping Strategies:

**1. Proximity (Gestalt Law)**
- Related items: `gap-2` to `gap-4` (8-16px)
- Unrelated sections: `gap-8` to `gap-12` (32-48px)

**Example:**
```tsx
{/* Related: Client name + score */}
<div className="flex items-center gap-2">
  <h2>Acme Corp</h2>
  <Badge>42/100</Badge>
</div>

{/* Space between unrelated sections */}
<div className="mt-12">
  <h3>Competitive Benchmarks</h3>
  {/* ... */}
</div>
```

**2. Visual Containers**
- Cards: Group related metrics/content
- Borders: Separate sections without heavy visual weight
- Background colors: Subtle hierarchy (card bg vs. page bg)

**3. Semantic Grouping**
- Group by workflow stage (Intake → Diagnostic → Presentation)
- Group by data type (Scores → Trends → Competitors)
- Group by urgency (Critical issues → Warnings → Info)

**4. Chunking Large Lists**
- Pagination: 10-25 items per page (default: 25)
- Infinite scroll: For exploratory browsing (not recommended for data tables)
- Load more: For partial lists (show first 5, "Load 20 more")

---

### 9. Empty States

**Principle:** Empty states are not failures—they're opportunities to guide users.

#### Empty State Patterns:

**1. First-Time Use (Zero State)**
```tsx
<EmptyState
  icon={<Sparkles />}
  title="Welcome to AIQ"
  description="Let's run your first AEO assessment. It takes about 2 minutes."
  primaryAction={{
    label: "Run First Assessment",
    href: "/assessments/new"
  }}
  secondaryAction={{
    label: "Watch Tutorial",
    href: "/docs/getting-started"
  }}
/>
```

**2. User-Cleared State**
```tsx
<EmptyState
  icon={<CheckCircle />}
  title="All caught up!"
  description="You've reviewed all pending assessments. Great work!"
  primaryAction={{
    label: "Run New Assessment",
    href: "/assessments/new"
  }}
/>
```

**3. Error State**
```tsx
<EmptyState
  icon={<AlertTriangle />}
  title="Couldn't load assessments"
  description="We're having trouble connecting to the server. Please try again."
  primaryAction={{
    label: "Retry",
    onClick: refetch
  }}
  secondaryAction={{
    label: "Contact Support",
    href: "/support"
  }}
/>
```

**4. No Results (Search/Filter)**
```tsx
<EmptyState
  icon={<Search />}
  title="No results for 'robotics'"
  description="Try adjusting your filters or search terms."
  primaryAction={{
    label: "Clear Filters",
    onClick: clearFilters
  }}
/>
```

---

## Page-Specific IA Guidelines

### Dashboard (Home)

**Purpose:** At-a-glance overview of consultant's current workload and client health.

**Content Hierarchy:**
1. **Hero KPI** (center top): Total active clients + total assessments run
2. **Action Row** (prominent): "Run New Assessment" + "Generate Report"
3. **Recent Activity** (left column): Last 5 assessments with quick actions
4. **Alerts** (right column): Clients with declining scores, budget alerts
5. **Aggregate Metrics** (bottom): Charts showing trends across all clients

**Layout:**
```
┌─────────────────────────────────────┐
│  HERO: 23 Active Clients            │
│        142 Assessments Run          │
│  [Run Assessment] [Generate Report] │
├──────────────────┬──────────────────┤
│ RECENT           │ ALERTS           │
│ - Client A (68)  │ ⚠ Client B down  │
│ - Client B (42↓) │ ⚠ Budget: 80%    │
│ - Client C (89)  │                  │
├──────────────────┴──────────────────┤
│ TRENDS (Charts)                     │
│ [Avg Score Over Time]               │
└─────────────────────────────────────┘
```

---

### Assessments (Core Workflow)

**Purpose:** Create, view, and manage client AEO assessments.

**Content Hierarchy:**
1. **Action Bar** (top): "New Assessment" button + search/filter controls
2. **Assessment List** (main): Cards or table rows with key info
3. **Quick Filters** (left sidebar): By status, score range, date
4. **Assessment Detail** (modal or page): Full breakdown with 4 dimensions

**List View Columns:**
- Client Name (primary, bold)
- Assessment Date (secondary)
- Overall Score (large, color-coded)
- Status (badge: Complete, In Progress, Failed)
- Actions (View, Re-run, Generate Report)

---

### Benchmarks (Competitive Intelligence)

**Purpose:** Compare client performance to competitors and industry standards.

**Content Hierarchy:**
1. **Client Selector** (top): Dropdown to choose client
2. **Competitive Landscape** (main): Chart showing all competitors + client position
3. **Dimension Comparison** (tabs): View by Visibility, Content, Data Quality, AI Opt
4. **Leader Analysis** (right panel): Deep dive on #1 competitor (what are they doing right?)

**Visual Pattern:**
- Horizontal bar chart with client highlighted
- Color-coded by score range (red/yellow/green)
- Sortable by score, citations, trend

---

### Reports (Client Deliverables)

**Purpose:** Generate white-label PDF reports for client presentations.

**Content Hierarchy:**
1. **Template Selector** (top): Choose report style (Executive, Technical, Full)
2. **Customization** (left panel): Logo, branding, sections to include
3. **Preview** (center): Live preview of PDF
4. **Action Bar** (bottom): Generate PDF, Email to Client, Download

**Report Sections (Default Order):**
1. Executive Summary (1 page)
2. AEO Readiness Score (1 page, large visual)
3. Dimension Breakdown (4 pages, 1 per dimension)
4. Competitive Analysis (2 pages)
5. Recommendations (2-3 pages)
6. Appendix (query details, methodology)

---

### Analytics (Performance Tracking)

**Purpose:** Track client progress over time, measure ROI, prove value.

**Content Hierarchy:**
1. **Client Selector** (top): Choose client or "All Clients"
2. **Time Range** (filter): Last 30 days, 90 days, 1 year, custom
3. **Before/After Comparison** (main): Initial score → current score
4. **Trend Charts** (center): Score over time, dimension improvements
5. **ROI Metrics** (bottom): Cost per assessment, value delivered, client satisfaction

**Key Visualizations:**
- Line chart: Score trend over time
- Bar chart: Dimension improvements (stacked before/after)
- Table: Assessment history with deltas

---

## Information Scent & Navigation Cues

**Principle:** Users should always have a clear "scent" of where information lives.

### Visual Cues for Navigation:

**1. Active State**
```tsx
<NavLink
  href="/assessments"
  className={cn(
    "text-body-md transition-colors",
    isActive
      ? "text-brand-500 font-semibold border-b-2 border-brand-500"
      : "text-muted-foreground hover:text-foreground"
  )}
>
  Assessments
</NavLink>
```

**2. Disabled State**
```tsx
<NavLink
  disabled
  className="text-muted-foreground cursor-not-allowed opacity-50"
  title="Coming soon"
>
  White-Label Branding
</NavLink>
```

**3. External Links**
```tsx
<a
  href="https://docs.aiq.com"
  target="_blank"
  className="flex items-center gap-1"
>
  Documentation
  <ExternalLink className="h-3 w-3" />
</a>
```

**4. Action Indicators**
```tsx
{/* Primary action (button styling) */}
<Button>Run Assessment</Button>

{/* Secondary action (link styling) */}
<Link className="text-brand-500 hover:underline">View Details</Link>

{/* Tertiary action (icon only) */}
<button aria-label="Delete">
  <Trash2 className="h-4 w-4" />
</button>
```

---

## Mobile IA Considerations

**Principle:** Mobile IA requires ruthless prioritization and simplified navigation.

### Mobile-Specific Patterns:

**1. Hamburger Menu (Navigation)**
- Primary nav moves to slide-out menu
- Only 5-7 top-level items visible
- Sub-navigation revealed on tap

**2. Bottom Tab Bar (High-Frequency Actions)**
```tsx
<TabBar>
  <Tab icon={<Home />} label="Dashboard" />
  <Tab icon={<FileText />} label="Assessments" />
  <Tab icon={<TrendingUp />} label="Analytics" />
  <Tab icon={<Settings />} label="Settings" />
</TabBar>
```

**3. Progressive Disclosure (Accordions)**
- Dimension scores hidden by default
- Tap card to expand
- Only 1 card expanded at a time

**4. Swipe Actions (Lists)**
- Swipe left: Delete, Archive
- Swipe right: Mark as reviewed, Star

---

## IA Validation Checklist

### Pre-Implementation:

- [ ] Does this feature align with consultant mental model?
- [ ] Is content hierarchy clear (primary → secondary → tertiary)?
- [ ] Are navigation labels task-oriented (not technical)?
- [ ] Is progressive disclosure used appropriately?
- [ ] Are empty states designed and helpful?
- [ ] Is search/findability strategy defined?
- [ ] Is mobile IA simplified and prioritized?

### Post-Implementation:

- [ ] Can users find any content in ≤3 clicks?
- [ ] Are active navigation states clearly indicated?
- [ ] Do breadcrumbs show accurate hierarchy?
- [ ] Are empty states tested (zero state, error state, no results)?
- [ ] Is search tested with edge cases (no results, typos)?
- [ ] Is mobile navigation tested on small screens (375px)?

---

## Anti-Patterns to Avoid

### ❌ Database-Driven Navigation
```
Queries → Executions → Results → Citations
```
**Why wrong:** Exposes internal data model, not user workflow.

### ❌ Feature Bloat in Primary Nav
```
Dashboard | Queries | Generate | Execute | Results | Analytics | Reports | Library | Settings | API | Docs | Support
```
**Why wrong:** >7 items, violates working memory limits. Use dropdowns or secondary nav.

### ❌ No Clear Entry Points
```
Landing on dashboard with no obvious "What do I do first?" action.
```
**Why wrong:** Forces users to guess. Always have a primary CTA.

### ❌ Orphaned Pages
```
Detail page with no breadcrumbs or back button.
```
**Why wrong:** Users get stuck and use browser back (breaks SPA state).

### ❌ Inconsistent Terminology
```
"Assessments" in nav, "Evaluations" in page title, "Reports" in content
```
**Why wrong:** Confuses users. Use consistent terms everywhere.

---

## Related Documentation

- **Visual Hierarchy:** `.agent-os/instructions/design/visual-hierarchy.md`
- **Component Guidelines:** `.agent-os/instructions/design/component-usage.md`
- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
**Feedback:** Report IA issues to design team
