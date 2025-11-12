# Multi-Brand Consultant Workflow UX Analysis
**Date:** 2025-11-12
**Severity:** 🚨 CRITICAL - Core Use Case Gap
**Status:** Not Addressed in Current System

---

## Problem Statement

**User Quote:**
> "As a consultant working with many clients I may use this tool to track against multiple unrelated brands. How well does the current UX and dashboard and analytics/insights help in that regard? Can I view data as it relates to a category of brands? industries? some custom grouping? For example my current data has generated prompts related to grading Best Buy and a different set of prompts for Signet's Rocksbox brand. It makes no sense to have their analytics mixed together."

**Core Issue:**
The current AIQ UX is designed for **single-brand organizations**, not **multi-client consultant workflows**. Consultants managing Best Buy AND Signet Rocksbox cannot separate their data, leading to:
- Mixed analytics (Best Buy + Rocksbox data combined)
- No client-scoped reporting
- No industry/category groupings
- Impossible to generate client-specific insights
- Risk of data leakage between clients

---

## Current State Analysis

### What EXISTS Today

**1. Brand Definitions Table** ✅
- `brand_definitions` table exists in database
- Stores brand name, domain, industry, description
- Has `brand_mentions` and `narratives` linked to brands

**2. Brands Page** (`/dashboard/brands`) ⚠️
- Shows aggregated brand intelligence
- Components: BrandWatchlist, BrandStats, TopBrandsList, NarrativeTrends
- **Problem:** No filtering by specific brand/client
- Shows ALL brands together (Best Buy + Rocksbox mixed)

**3. Analytics Pages** ❌
- NO brand filtering detected in:
  - `/dashboard/analytics` (main dashboard)
  - `/dashboard/analytics/queries` (query explorer)
  - `/dashboard/analytics/citations` (citation tracking)
  - `/dashboard/analytics/competitive` (competitive intel)
- All analytics are organization-wide aggregates

**4. Query Generation** ❌
- No brand association during query creation
- Queries are not tagged with which client/brand they're for
- Cannot filter "show me only Best Buy queries"

**5. Dashboard Home** ❌
- AIQ Score is organization-wide (all brands mixed)
- No way to see "Best Buy AIQ Score" vs "Rocksbox AIQ Score"
- Quick Actions don't have brand context

### What's MISSING

❌ **Brand Selector/Switcher** - No way to switch between clients
❌ **Brand-Scoped Views** - No "view as Best Buy only" mode
❌ **Client Groupings** - No way to create "Electronics Retailers" group
❌ **Industry Categories** - No taxonomy for organizing clients
❌ **Brand-Filtered Analytics** - All queries/citations mixed together
❌ **Per-Brand Reports** - Cannot generate Best Buy-only report
❌ **Brand Context in Navigation** - Nav doesn't show current brand
❌ **Multi-Brand Comparison** - Cannot compare Best Buy vs Target
❌ **Client Isolation** - Data from unrelated clients mixed together

---

## Consultant Workflow Requirements

### User Story 1: Client Context Switching
**As a consultant**
**I need to** switch between my client accounts (Best Buy, Rocksbox, Target, etc.)
**So that** I only see data relevant to the client I'm currently working with

**Current Experience:** ❌ FAIL
- All client data mixed together
- No way to isolate Best Buy from Rocksbox
- Dashboard shows combined AIQ score (meaningless)

**Desired Experience:**
```
[Top Nav: Brand Selector]
┌──────────────────────────┐
│ 🏢 Best Buy          [▼] │  ← Click to switch clients
├──────────────────────────┤
│ ✓ Best Buy               │
│   Rocksbox (Signet)      │
│   Target                 │
│   Walmart                │
├──────────────────────────┤
│ All Clients (Portfolio)  │
│ Electronics Retailers    │  ← Custom groups
│ Jewelry Brands          │
└──────────────────────────┘
```

### User Story 2: Industry/Category Groupings
**As a consultant**
**I need to** organize clients by industry (electronics, jewelry, healthcare, etc.)
**So that** I can compare similar clients and view category benchmarks

**Current Experience:** ❌ FAIL
- No industry taxonomy
- No way to group "all retail clients"
- Cannot compare Best Buy vs. Target (both electronics)

**Desired Experience:**
```
Client Organization:
├─ Electronics Retailers (3 clients)
│  ├─ Best Buy
│  ├─ Target
│  └─ Walmart
├─ Jewelry Brands (2 clients)
│  ├─ Rocksbox (Signet)
│  └─ Tiffany & Co
└─ Healthcare (1 client)
   └─ CVS Health
```

### User Story 3: Client-Scoped Analytics
**As a consultant**
**I need to** view analytics filtered to a specific client
**So that** I can generate accurate insights for that client only

**Current Experience:** ❌ FAIL
- Query Explorer shows ALL queries (Best Buy + Rocksbox mixed)
- Citation tracking combines all brands
- AIQ Score is meaningless (average of unrelated brands)

**Desired Experience:**
```
[Brand Selector: Best Buy]

Query Explorer
Showing 47 queries for Best Buy
┌─────────────────────────────────────────────┐
│ "What are the best electronics retailers?"  │
│ "Where to buy laptops online?"             │
│ "Best Buy return policy..."                │
└─────────────────────────────────────────────┘

NOT showing Rocksbox jewelry queries
```

### User Story 4: Per-Brand Reporting
**As a consultant**
**I need to** generate reports for individual clients
**So that** I can deliver client-specific insights without data leakage

**Current Experience:** ❌ FAIL
- Reports include all brands
- Cannot generate "Best Buy Q4 2024 Report"
- White-label reports would mix unrelated brands

**Desired Experience:**
```
Report Generation
┌────────────────────────────────────┐
│ Brand: Best Buy                    │
│ Period: Q4 2024                    │
│ Template: Executive Summary        │
│                                    │
│ Include:                           │
│ ☑ AIQ Score (Best Buy only)       │
│ ☑ Top Queries (Best Buy)          │
│ ☑ Citation Analysis               │
│ ☑ Competitive Positioning         │
│                                    │
│ [Generate Report]                  │
└────────────────────────────────────┘
```

### User Story 5: Portfolio View
**As a consultant**
**I need to** view aggregated metrics across all my clients
**So that** I can see my total business performance and capacity

**Current Experience:** ⚠️ PARTIAL
- Dashboard shows all brands aggregated (not useful per-brand)
- No way to see "I manage 12 clients with $450k revenue"

**Desired Experience:**
```
Portfolio Dashboard
┌─────────────────────────────────────────────┐
│ Active Clients: 12                          │
│ Total Queries This Month: 1,247            │
│ Avg AIQ Score: 73 (across all clients)     │
│                                             │
│ Top Performing Clients:                     │
│ 1. Best Buy (AIQ: 87)                      │
│ 2. Target (AIQ: 81)                        │
│ 3. CVS Health (AIQ: 79)                    │
│                                             │
│ Needs Attention:                            │
│ - Rocksbox (AIQ: 42) ↓                     │
└─────────────────────────────────────────────┘
```

---

## Database Schema Gaps

### Current Schema
```sql
-- llm_queries table (PROBLEM: No brand_id!)
CREATE TABLE llm_queries (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,  -- ✅ Has org isolation
  query TEXT NOT NULL,
  -- ❌ MISSING: brand_id UUID REFERENCES brands(id)
  -- ❌ MISSING: industry TEXT
  -- ❌ MISSING: client_group TEXT
);

-- brand_definitions table (EXISTS)
CREATE TABLE brand_definitions (
  id UUID PRIMARY KEY,
  organization_id UUID NOT NULL,
  name TEXT NOT NULL,
  domain TEXT,
  industry TEXT,  -- ✅ Has industry field
  description TEXT
);

-- ❌ MISSING: brand_groups table
-- ❌ MISSING: client_categories table
```

### Required Schema Changes

**1. Add brand_id to llm_queries**
```sql
ALTER TABLE llm_queries
ADD COLUMN brand_id UUID REFERENCES brand_definitions(id) ON DELETE SET NULL;

CREATE INDEX idx_llm_queries_brand_id ON llm_queries(brand_id);
```

**2. Create brand_groups table**
```sql
CREATE TABLE brand_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  name TEXT NOT NULL,  -- e.g., "Electronics Retailers"
  description TEXT,
  color TEXT,  -- For UI theming
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE brand_group_members (
  brand_group_id UUID REFERENCES brand_groups(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES brand_definitions(id) ON DELETE CASCADE,
  PRIMARY KEY (brand_group_id, brand_id)
);
```

**3. Enhance brand_definitions**
```sql
ALTER TABLE brand_definitions
ADD COLUMN industry_category TEXT,  -- Standardized taxonomy
ADD COLUMN client_type TEXT,  -- "direct", "consulting_client", etc.
ADD COLUMN is_active BOOLEAN DEFAULT true,
ADD COLUMN metadata JSONB DEFAULT '{}'::jsonb;  -- Flexible client data
```

---

## UX Design Patterns for Multi-Brand

### Pattern 1: Global Brand Selector (Recommended)

**Location:** Top navigation bar (always visible)

```
┌──────────────────────────────────────────────────────────────┐
│ [Logo] [🏢 Best Buy ▼]  [Search] [Notifications] [User]     │
└──────────────────────────────────────────────────────────────┘
```

**Behavior:**
- Clicking opens brand selector dropdown
- Shows recent brands at top
- Groups by industry/category
- "All Clients (Portfolio)" option at bottom
- Selection persists across navigation
- localStorage + URL param `?brand=best-buy`

**Implementation:**
```tsx
<BrandSelector
  currentBrand={selectedBrand}
  onBrandChange={(brand) => {
    setSelectedBrand(brand);
    router.push(`?brand=${brand.slug}`);
  }}
  brands={userBrands}
  groups={brandGroups}
/>
```

### Pattern 2: Brand Context Indicator

**Location:** Below page header (breadcrumbs level)

```
┌────────────────────────────────────────────┐
│ Dashboard > Analytics > Queries            │
│ 🏢 Viewing data for: Best Buy              │
└────────────────────────────────────────────┘
```

**Behavior:**
- Shows which brand is active
- Click to change brand (opens selector)
- Dismissible banner style
- Colored bar (brand's color)

### Pattern 3: Brand Filtering (Per-Page)

**Location:** Page-level filters

```
┌─────────────────────────────────────────────┐
│ Query Explorer                              │
│                                             │
│ Filters: [Brand: Best Buy ▼] [Period ▼]    │
└─────────────────────────────────────────────┘
```

**Behavior:**
- Optional per-page override
- Defaults to global brand selector
- Can select multiple brands for comparison
- "Compare with..." option

### Pattern 4: Portfolio Dashboard (New Page)

**Location:** New page `/dashboard/portfolio`

**Purpose:** See all clients at once with key metrics

```
Portfolio Overview

┌──────────────┬──────────────┬──────────────┐
│ Best Buy     │ Rocksbox     │ Target       │
│ AIQ: 87      │ AIQ: 42 ↓    │ AIQ: 81      │
│ 127 queries  │ 43 queries   │ 98 queries   │
└──────────────┴──────────────┴──────────────┘

Industry Benchmarks
Electronics Retailers: Avg AIQ 82 (3 clients)
Jewelry Brands: Avg AIQ 45 (2 clients)
```

---

## Navigation Structure Changes

### Current Navigation (Single-Brand Focused)
```
DASHBOARD
WORKFLOW
CONTENT
AUTOMATION
BRANDS  ← Shows all brands mixed
SETTINGS
ADMIN
```

### Proposed Navigation (Multi-Brand Focused)

**Option A: Brand Selector in Nav**
```
[🏢 Best Buy ▼]  ← Global brand selector

DASHBOARD (filtered to Best Buy)
WORKFLOW (filtered to Best Buy)
CONTENT (filtered to Best Buy)
BRANDS (Best Buy + competitors)
SETTINGS
```

**Option B: Add Portfolio Section**
```
DASHBOARD (current brand)
WORKFLOW
CONTENT

PORTFOLIO  ← NEW SECTION
  ├─ All Clients
  ├─ Industry View
  └─ Brand Groups

BRANDS
SETTINGS
```

**Option C: Hybrid (Recommended)**
```
[🏢 Best Buy ▼]  ← Global selector (top nav)

DASHBOARD (Best Buy)
WORKFLOW
CONTENT
BRANDS

PORTFOLIO  ← Cross-brand view
  ├─ All Clients
  ├─ Industry Benchmarks
  └─ Manage Groups

SETTINGS
```

---

## Implementation Roadmap

### Phase 1: Foundation (Week 1)
**Goal:** Enable basic brand association

1. **Database Migration**
   - Add `brand_id` to `llm_queries`
   - Create `brand_groups` table
   - Add industry taxonomy

2. **Brand Selector Component**
   - Create `<BrandSelector>` component
   - Add to top navigation
   - Persist selection (localStorage + URL)

3. **Brand Context Provider**
   ```tsx
   <BrandContext.Provider value={{ currentBrand, setBrand }}>
     {children}
   </BrandContext.Provider>
   ```

### Phase 2: Analytics Filtering (Week 2)
**Goal:** Filter all analytics by brand

4. **Update Analytics Pages**
   - Query Explorer: Add brand filter
   - Citations: Filter by brand
   - Competitive: Brand-scoped analysis
   - Dashboard: Per-brand AIQ score

5. **Brand-Scoped Queries**
   ```tsx
   // Before (organization-wide)
   const { data } = await supabase
     .from('llm_queries')
     .select('*')
     .eq('organization_id', orgId);

   // After (brand-scoped)
   const { data } = await supabase
     .from('llm_queries')
     .select('*')
     .eq('organization_id', orgId)
     .eq('brand_id', brandId);  // NEW
   ```

### Phase 3: Groupings & Taxonomy (Week 3)
**Goal:** Enable industry/category groupings

6. **Brand Groups Management**
   - Create groups UI (`/dashboard/brands/groups`)
   - Assign brands to groups
   - Group-based filtering

7. **Industry Taxonomy**
   - Standardized industry list
   - Auto-categorization based on domain
   - Industry benchmarking

### Phase 4: Portfolio View (Week 3)
**Goal:** Cross-brand insights

8. **Portfolio Dashboard**
   - `/dashboard/portfolio` page
   - All clients overview
   - Industry comparisons
   - Performance rankings

9. **Multi-Brand Comparison**
   - Compare 2-5 brands side-by-side
   - Competitive positioning
   - Gap analysis across brands

### Phase 5: Reporting & Polish (Week 4)
**Goal:** Client-specific reports

10. **Per-Brand Reports**
    - Brand selector in report generation
    - Scoped data in reports
    - White-label per client

11. **Onboarding for Multi-Brand**
    - "Add your first client" flow
    - Brand setup wizard
    - Industry selection

---

## Impact on Existing UX Audit

### New Critical Issues Identified

**9. Multi-Brand Data Isolation** ⚠️ CRITICAL
- **Problem:** Consultant with Best Buy + Rocksbox sees mixed data
- **Impact:** Analytics meaningless, reporting impossible
- **Fix:** Brand selector + brand_id associations

**10. No Industry Groupings** ⚠️ HIGH
- **Problem:** Cannot compare similar clients (Best Buy vs Target)
- **Impact:** No benchmarking, no category insights
- **Fix:** Brand groups + industry taxonomy

**11. Missing Portfolio View** ⚠️ HIGH
- **Problem:** Cannot see all clients at once
- **Impact:** No business overview, capacity planning impossible
- **Fix:** New portfolio dashboard

### Updated Priority Matrix

| Priority | Issue | Impact | Effort |
|----------|-------|--------|--------|
| **P0** | Multi-brand data isolation | CRITICAL | High (3 weeks) |
| P1 | Settings hub page | HIGH | Low (✅ Done) |
| P1 | Content Strategy hub | HIGH | Low (✅ Done) |
| P1 | Admin hub page | HIGH | Low (✅ Done) |
| **P1** | Industry groupings | HIGH | Medium (2 weeks) |
| **P1** | Portfolio dashboard | HIGH | Medium (2 weeks) |
| P2 | URL parameters | MEDIUM | Low (1 day) |
| P2 | Next Steps guidance | MEDIUM | Low (1 day) |

---

## Success Metrics (Multi-Brand)

### User Experience
- **Client isolation:** 0% → 100% (full separation)
- **Brand switch time:** N/A → <2 seconds
- **Report accuracy:** Mixed data → Client-specific
- **Portfolio visibility:** Hidden → Full overview

### Consultant Workflow
- **Time to switch clients:** 0 (impossible) → 3 clicks
- **Data leakage risk:** HIGH → ZERO
- **Client comparison:** Impossible → Easy
- **Industry benchmarking:** N/A → Available

### Business Impact
- **Consultant adoption:** Blocked → Enabled
- **Client scalability:** 1 brand → Unlimited
- **Report quality:** Mixed → Client-specific
- **Revenue potential:** Limited → Multi-client pricing

---

## Conclusion

**Severity Assessment:** 🚨 **CRITICAL**

The current AIQ UX is **fundamentally incompatible** with multi-client consultant workflows. A consultant managing Best Buy and Rocksbox **cannot use the platform effectively** because:

1. All data is mixed together (no isolation)
2. Analytics are meaningless (combined brands)
3. Reports cannot be generated per client
4. No way to organize clients by industry
5. No portfolio view for business management

**Recommendation:** Treat multi-brand support as **Phase 0** (before other UX improvements) because it's a **core use case blocker** for consultants.

**Estimated Effort:** 4 weeks for complete multi-brand support

**Alternative:** If multi-brand is not a priority, explicitly document AIQ as "single-brand only" and create a separate "AIQ Enterprise" for consultants.
