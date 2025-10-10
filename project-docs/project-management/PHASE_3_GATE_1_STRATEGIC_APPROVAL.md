# Phase 3: Citation Analytics Dashboard - Gate 1 Strategic Approval

**Date:** October 7, 2025
**Phase:** Gate 1 → Gate 2 Transition
**Status:** 📋 AWAITING APPROVAL
**Estimated Effort:** 6-8 hours (autonomous execution)

---

## Executive Summary

Build a comprehensive Citation Analytics Dashboard to visualize and analyze the citation data collected from Phase 2's Multi-LLM Testing Pipeline. The dashboard will provide business intelligence on which domains are cited most frequently, how providers differ in citation patterns, and enable data-driven optimization of AEO/GEO strategies.

**Key Value Proposition:**
- **Actionable Insights**: Identify which domains to target for backlinks and partnerships
- **Provider Comparison**: Understand which LLMs cite which sources
- **Cost Optimization**: Visualize cost vs. citation quality trade-offs
- **Data Export**: Enable offline analysis and reporting

---

## Strategic Context

### Why This Phase Matters

**Current State (Post-Phase 2):**
- ✅ 4 LLM providers integrated (Claude, Gemini, GPT-4, Perplexity)
- ✅ Citation extraction pipeline operational
- ✅ Database storing queries, responses, and citations
- ❌ **No visualization or analysis tools**
- ❌ **Data locked in database tables**

**Problem Statement:**
Raw citation data sitting in Supabase tables has limited value without:
1. Visual analytics to identify patterns
2. Comparison tools to evaluate providers
3. Export functionality for reporting
4. Real-time monitoring of citation trends

**Business Impact:**
- **AEO Strategy**: Identify which domains LLMs trust → target for backlinks
- **Content Strategy**: Understand which topics generate citations
- **Budget Optimization**: Compare provider cost vs. citation quality
- **Competitive Analysis**: Track domain authority in LLM responses

---

## Goals & Success Criteria

### Primary Goals

1. **Visualize Citation Patterns**
   - Domain ranking by citation frequency
   - Provider-specific citation preferences
   - Citation density over time
   - Geographic distribution (if available)

2. **Enable Provider Comparison**
   - Cost per citation by provider
   - Citation quality metrics
   - Response latency vs. citation count
   - Provider reliability scores

3. **Support Data-Driven Decisions**
   - Exportable reports (CSV, JSON, PDF)
   - Query-to-citation traceability
   - Historical trend analysis
   - Custom date range filtering

4. **Provide Real-Time Monitoring**
   - Live query execution status
   - Batch processing progress
   - Cost tracking dashboard
   - Error rate monitoring

### Success Criteria

| Criterion | Target | Measurement |
|-----------|--------|-------------|
| **Dashboard Load Time** | < 2 seconds | Initial page load with data |
| **Chart Render Time** | < 500ms | Per chart component |
| **Data Refresh** | < 5 seconds | Full dashboard refresh |
| **Export Speed** | < 10 seconds | 1000 citations to CSV |
| **Mobile Responsive** | 100% | All screens work on mobile |
| **Accessibility** | WCAG 2.1 AA | Screen reader compatible |

---

## Technical Architecture

### Tech Stack

**Frontend:**
- **Framework**: Next.js 15 (App Router)
- **UI Library**: shadcn/ui + Radix UI
- **Styling**: Tailwind CSS
- **Charts**: Recharts (React-based charting library)
- **State Management**: React Server Components + Client Components
- **Data Fetching**: Server Actions + SWR for client-side

**Backend:**
- **Database**: Supabase (existing)
- **API**: Next.js Server Actions
- **Caching**: React Cache + Next.js caching
- **Real-time**: Supabase Realtime (optional)

**Export:**
- **CSV**: papaparse library
- **JSON**: Native JSON.stringify
- **PDF**: react-pdf or jsPDF (future)

---

## Feature Specifications

### 1. Dashboard Overview Page

**Route:** `/dashboard/analytics`

**Components:**

#### A. Key Metrics Cards (Top Row)
```
┌─────────────────┬─────────────────┬─────────────────┬─────────────────┐
│ Total Citations │ Avg Cost/Query  │ Top Domain      │ Active Providers│
│                 │                 │                 │                 │
│     2,847      │    $0.0385      │  example.com    │      4/4        │
│  ↑ 12% vs prev │  ↓ 5% vs prev  │  1,234 cites    │  ✅ All Active  │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┘
```

**Data Source:** Supabase views (citation_statistics, provider_performance)

#### B. Top Domains Chart (Left Column)
- **Type**: Horizontal bar chart
- **Data**: Top 20 domains by citation count
- **Features**:
  - Click domain → drill down to domain details
  - Hover → show citation count + percentage
  - Color-coded by citation frequency
  - Sort options: count, alphabetical

```typescript
interface DomainChartData {
  domain: string;
  citationCount: number;
  percentage: number;
  providers: LLMProvider[];
}
```

#### C. Provider Comparison Chart (Right Column)
- **Type**: Grouped bar chart or radar chart
- **Metrics**:
  - Citations per query
  - Average cost per citation
  - Average latency
  - Citation diversity (unique domains)

```typescript
interface ProviderMetrics {
  provider: LLMProvider;
  citationsPerQuery: number;
  costPerCitation: number;
  avgLatency: number;
  uniqueDomains: number;
}
```

#### D. Citation Trends Over Time (Bottom)
- **Type**: Line chart
- **X-axis**: Date/time
- **Y-axis**: Citation count
- **Lines**: One per provider (4 lines)
- **Features**:
  - Date range selector (7d, 30d, 90d, All)
  - Zoom and pan
  - Show/hide providers

---

### 2. Domain Detail Page

**Route:** `/dashboard/analytics/domain/[domain]`

**Components:**

#### A. Domain Overview Header
```
┌──────────────────────────────────────────────────────────────┐
│ example.com                                                  │
│                                                              │
│ Total Citations: 1,234  |  First Seen: 2025-09-15          │
│ Avg Position: 2.3      |  Last Seen: 2025-10-07           │
│ Providers: 4/4         |  Citation Rate: 45.2%            │
└──────────────────────────────────────────────────────────────┘
```

#### B. Citations by Provider (Pie Chart)
- Show percentage of citations from each provider
- Click slice → filter citations list

#### C. Citation Context List
- Table of all citations from this domain
- Columns: Query, Provider, Position, Date, Context Snippet
- Pagination (20 per page)
- Search/filter functionality
- Export to CSV button

#### D. Related Domains
- List of domains that appear in same responses
- Helps identify content clusters

---

### 3. Provider Comparison Page

**Route:** `/dashboard/analytics/providers`

**Components:**

#### A. Provider Performance Matrix
```
┌─────────┬──────────┬────────────┬───────────┬────────────┐
│Provider │Citations │Cost/Query  │Avg Latency│Unique Doms │
├─────────┼──────────┼────────────┼───────────┼────────────┤
│Claude   │   847    │  $0.018    │   1,500ms │    456     │
│Gemini   │   512    │  $0.006    │     800ms │    234     │
│GPT-4    │   723    │  $0.013    │   1,200ms │    389     │
│Perplx   │   765    │  $0.002    │     600ms │    512     │
└─────────┴──────────┴────────────┴───────────┴────────────┘
```

#### B. Cost vs. Quality Scatter Plot
- **X-axis**: Cost per query
- **Y-axis**: Citations per query
- **Points**: Each provider
- **Size**: Unique domain count
- **Goal**: Identify best value providers

#### C. Citation Quality Metrics
- Citation diversity score
- Average citation position
- Citation freshness (recency)
- Citation authority (domain ranking)

---

### 4. Query Explorer Page

**Route:** `/dashboard/analytics/queries`

**Components:**

#### A. Query Search & Filter
- Search by query text
- Filter by:
  - Persona
  - Journey stage
  - Date range
  - Provider
  - Has citations (yes/no)

#### B. Query Results Table
- Columns: Query Text, Date, Providers, Total Citations, Total Cost
- Expandable rows → show citations per provider
- Click query → view full details

#### C. Query Detail View
- Side panel or modal
- Shows all provider responses
- Citation comparison across providers
- Export single query results

---

### 5. Export Functionality

**Features:**

#### A. Bulk Export
- **Route**: `/dashboard/analytics/export`
- Export entire dataset or filtered subset
- Formats: CSV, JSON
- Options:
  - Date range
  - Providers
  - Include/exclude fields
  - Compression (ZIP for large exports)

#### B. Export Templates
```typescript
interface ExportTemplate {
  id: string;
  name: string;
  description: string;
  fields: string[];
  filters: Record<string, unknown>;
}

// Preset templates:
// - "Citation Summary Report"
// - "Provider Cost Analysis"
// - "Domain Authority Report"
// - "Full Data Dump"
```

#### C. Scheduled Exports (Future)
- Weekly/monthly automated reports
- Email delivery
- Cloud storage integration

---

## Database Requirements

### New Tables

**None Required** - All data already exists in Phase 2 schema

### New Views (Optional Performance Optimization)

```sql
-- Materialized view for dashboard performance
CREATE MATERIALIZED VIEW dashboard_summary AS
SELECT
  COUNT(DISTINCT c.id) as total_citations,
  COUNT(DISTINCT r.query_id) as total_queries,
  AVG(r.cost) as avg_cost_per_query,
  COUNT(DISTINCT r.provider) as active_providers,
  MAX(r.created_at) as last_query_time
FROM citations c
JOIN llm_responses r ON c.response_id = r.id;

-- Refresh strategy: every 5 minutes or on-demand
```

```sql
-- Domain trends over time
CREATE MATERIALIZED VIEW domain_trends AS
SELECT
  c.domain,
  DATE_TRUNC('day', r.created_at) as date,
  COUNT(*) as citation_count,
  r.provider
FROM citations c
JOIN llm_responses r ON c.response_id = r.id
GROUP BY c.domain, DATE_TRUNC('day', r.created_at), r.provider
ORDER BY date DESC;
```

---

## Component Architecture

### Page Structure

```
app/
├── dashboard/
│   └── analytics/
│       ├── page.tsx              # Overview dashboard
│       ├── providers/
│       │   └── page.tsx          # Provider comparison
│       ├── domain/
│       │   └── [domain]/
│       │       └── page.tsx      # Domain details
│       ├── queries/
│       │   └── page.tsx          # Query explorer
│       └── export/
│           └── page.tsx          # Export interface
```

### Shared Components

```
components/
├── dashboard/
│   ├── analytics/
│   │   ├── MetricsCard.tsx
│   │   ├── TopDomainsChart.tsx
│   │   ├── ProviderComparisonChart.tsx
│   │   ├── CitationTrendsChart.tsx
│   │   ├── DomainDetailPanel.tsx
│   │   ├── QueryExplorer.tsx
│   │   └── ExportDialog.tsx
│   └── shared/
│       ├── DataTable.tsx
│       ├── ChartContainer.tsx
│       ├── FilterBar.tsx
│       └── DateRangePicker.tsx
```

### Server Actions

```typescript
// app/actions/analytics.ts

export async function getDashboardSummary(dateRange?: DateRange) {
  'use server';
  // Fetch from Supabase views
}

export async function getTopDomains(limit: number = 20) {
  'use server';
  // Fetch from citation_statistics view
}

export async function getProviderMetrics() {
  'use server';
  // Fetch from provider_performance view
}

export async function getCitationTrends(dateRange: DateRange) {
  'use server';
  // Fetch time-series data
}

export async function exportCitations(options: ExportOptions) {
  'use server';
  // Generate CSV/JSON export
}
```

---

## UI/UX Design Principles

### Design System

**Following shadcn/ui + Tailwind patterns:**

1. **Color Palette**
   - Primary: Blue (data, providers)
   - Secondary: Green (citations, success)
   - Accent: Purple (domains, highlights)
   - Neutral: Gray scale (backgrounds, text)

2. **Typography**
   - Headings: Inter font (existing)
   - Body: Inter font
   - Monospace: JetBrains Mono (code, data)

3. **Charts**
   - Consistent color scheme per provider
   - Accessible color contrast (WCAG AA)
   - Interactive tooltips
   - Responsive sizing

### Accessibility

- **Keyboard Navigation**: Full keyboard support
- **Screen Readers**: ARIA labels on all interactive elements
- **Color Contrast**: 4.5:1 minimum ratio
- **Focus Indicators**: Visible focus states
- **Error Messages**: Clear, actionable feedback

### Responsive Design

- **Desktop (1280px+)**: Full dashboard with side-by-side charts
- **Tablet (768px-1279px)**: Stacked charts, collapsed sidebar
- **Mobile (< 768px)**: Single column, swipeable charts

---

## Implementation Plan

### Phase 3A: Core Dashboard (Highest Priority)

**Duration:** 3-4 hours

1. **Dashboard Layout** (30 min)
   - Create Next.js pages/routes
   - Set up dashboard layout with navigation
   - Add responsive grid system

2. **Metrics Cards** (30 min)
   - Create MetricsCard component
   - Fetch summary data via server action
   - Add loading states and error handling

3. **Top Domains Chart** (1 hour)
   - Integrate Recharts library
   - Build TopDomainsChart component
   - Connect to citation_statistics view
   - Add interactivity (click, hover)

4. **Provider Comparison Chart** (1 hour)
   - Build ProviderComparisonChart component
   - Fetch provider_performance data
   - Multiple chart type support (bar, radar)

5. **Citation Trends Chart** (1 hour)
   - Build line chart with time-series data
   - Add date range selector
   - Implement zoom/pan functionality

**Deliverable:** Functional dashboard overview page with 4 key visualizations

---

### Phase 3B: Detail Pages (Medium Priority)

**Duration:** 2-3 hours

1. **Domain Detail Page** (1.5 hours)
   - Create domain/[domain] route
   - Build domain overview panel
   - Add citation context list
   - Implement related domains widget

2. **Provider Comparison Page** (1 hour)
   - Create providers route
   - Build performance matrix table
   - Add cost vs. quality scatter plot

3. **Query Explorer** (30 min)
   - Create queries route
   - Build search/filter UI
   - Add query results table

**Deliverable:** Complete detail pages for deep-dive analysis

---

### Phase 3C: Export Functionality (Lower Priority)

**Duration:** 1-2 hours

1. **Export Dialog** (30 min)
   - Create ExportDialog component
   - Add format selection (CSV, JSON)
   - Implement field selection

2. **CSV Export** (30 min)
   - Integrate papaparse library
   - Generate CSV from citation data
   - Trigger browser download

3. **JSON Export** (15 min)
   - Generate formatted JSON
   - Trigger browser download

4. **Export Templates** (30 min)
   - Create preset export templates
   - Save user-defined templates (optional)

**Deliverable:** Full export functionality with multiple formats

---

## Technical Considerations

### Performance Optimization

1. **Server-Side Rendering**
   - Use Next.js Server Components for initial data load
   - Minimize client-side JavaScript

2. **Caching Strategy**
   ```typescript
   // Cache dashboard data for 5 minutes
   export const revalidate = 300;

   // Or use on-demand revalidation
   revalidatePath('/dashboard/analytics');
   ```

3. **Data Pagination**
   - Limit initial data load (e.g., top 20 domains)
   - Implement "load more" or pagination
   - Virtual scrolling for large lists

4. **Chart Performance**
   - Recharts is lightweight (60KB gzipped)
   - Data decimation for large datasets
   - Lazy load charts below the fold

### Security

1. **Authentication**
   - Require user authentication for dashboard
   - Use Next.js middleware for route protection

2. **Data Access**
   - Row-level security in Supabase
   - Validate user permissions in server actions

3. **Export Limits**
   - Rate limit export requests
   - Maximum export size (e.g., 10,000 citations)

### Error Handling

```typescript
// Server action error handling
export async function getDashboardSummary() {
  'use server';

  try {
    const { data, error } = await supabase
      .from('dashboard_summary')
      .select('*')
      .single();

    if (error) throw error;

    return { success: true, data };
  } catch (error) {
    console.error('Dashboard summary error:', error);
    return {
      success: false,
      error: 'Failed to load dashboard summary'
    };
  }
}
```

---

## Dependencies

### New npm Packages

```json
{
  "dependencies": {
    "recharts": "^2.10.0",        // Charting library
    "papaparse": "^5.4.1",         // CSV parsing/generation
    "date-fns": "^3.0.0",          // Date manipulation
    "@radix-ui/react-tabs": "^1.0.4",  // Tab navigation
    "@radix-ui/react-select": "^2.0.0" // Filter dropdowns
  },
  "devDependencies": {
    "@types/papaparse": "^5.3.0"
  }
}
```

**Total Bundle Impact:** ~120KB gzipped

---

## Testing Strategy

### Unit Tests

```typescript
// __tests__/unit/components/TopDomainsChart.test.tsx
describe('TopDomainsChart', () => {
  it('should render chart with domain data', () => {
    const domains = [
      { domain: 'example.com', citationCount: 100, percentage: 45 },
      { domain: 'test.com', citationCount: 55, percentage: 25 },
    ];

    render(<TopDomainsChart data={domains} />);

    expect(screen.getByText('example.com')).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
  });

  it('should handle empty data gracefully', () => {
    render(<TopDomainsChart data={[]} />);
    expect(screen.getByText('No citation data available')).toBeInTheDocument();
  });
});
```

### Integration Tests

```typescript
// __tests__/integration/dashboard-analytics.test.ts
describe('Analytics Dashboard Integration', () => {
  it('should load dashboard with real data', async () => {
    const summary = await getDashboardSummary();

    expect(summary.success).toBe(true);
    expect(summary.data).toHaveProperty('total_citations');
    expect(summary.data.total_citations).toBeGreaterThan(0);
  });

  it('should export citations to CSV', async () => {
    const result = await exportCitations({ format: 'csv', limit: 100 });

    expect(result.success).toBe(true);
    expect(result.data).toContain('domain,citation_count');
  });
});
```

### Visual Regression Tests (Optional)

```typescript
// Using Playwright for screenshot comparison
import { test, expect } from '@playwright/test';

test('dashboard visual regression', async ({ page }) => {
  await page.goto('/dashboard/analytics');
  await page.waitForSelector('[data-testid="metrics-cards"]');

  await expect(page).toHaveScreenshot('dashboard-overview.png');
});
```

---

## Cost Analysis

### Development Cost

- **Development Time**: 6-8 hours
- **Testing**: 1-2 hours
- **Documentation**: 30 min
- **Total**: ~9 hours

### Operational Cost

- **Storage**: No increase (using existing Supabase data)
- **Compute**: Minimal (Next.js server actions are efficient)
- **Bandwidth**: ~500KB per dashboard load
- **Materialized Views**: Refresh every 5 min (~288 refreshes/day, minimal cost)

**Estimated Monthly Cost:** < $5 (assuming 10K dashboard loads/month)

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| **Performance degradation with large datasets** | Medium | High | Implement pagination, data decimation, caching |
| **Chart rendering issues on mobile** | Low | Medium | Use responsive Recharts features, test on devices |
| **Export timeouts for large exports** | Medium | Medium | Add streaming exports, size limits |
| **Materialized view refresh delays** | Low | Low | Use on-demand refresh triggers |
| **User confusion with complex metrics** | Medium | Medium | Add tooltips, help text, onboarding |

---

## Success Metrics

### Technical Metrics

- **Page Load Time**: < 2 seconds (LCP)
- **Time to Interactive**: < 3 seconds (TTI)
- **Chart Render**: < 500ms per chart
- **Export Speed**: < 10 seconds for 1000 citations
- **Error Rate**: < 0.1% on dashboard loads

### Business Metrics

- **User Engagement**: Dashboard views per week
- **Export Usage**: Number of CSV/JSON downloads
- **Data Insights**: Top domains identified for AEO targeting
- **Cost Savings**: % reduction in query costs through provider optimization

---

## Acceptance Criteria

### Functional Requirements

- [ ] Dashboard overview page displays 4 key metrics cards
- [ ] Top domains chart shows top 20 domains with citation counts
- [ ] Provider comparison chart compares all 4 providers
- [ ] Citation trends chart displays time-series data with date range filter
- [ ] Domain detail page shows all citations for a specific domain
- [ ] Provider comparison page shows performance matrix
- [ ] Query explorer allows search and filtering
- [ ] Export functionality generates CSV and JSON files
- [ ] All pages are mobile responsive
- [ ] All components are accessible (WCAG 2.1 AA)

### Non-Functional Requirements

- [ ] Dashboard loads in < 2 seconds
- [ ] Charts render in < 500ms
- [ ] Exports complete in < 10 seconds
- [ ] No console errors or warnings
- [ ] All TypeScript types are properly defined
- [ ] All components have unit tests
- [ ] Integration tests pass

---

## Rollout Plan

### Phase 3A: MVP Dashboard (Week 1)
- Core dashboard with metrics cards
- Top domains chart
- Provider comparison chart
- Citation trends chart

**User Value:** View key citation metrics at a glance

### Phase 3B: Deep Dive (Week 2)
- Domain detail pages
- Provider comparison page
- Query explorer

**User Value:** Analyze specific domains and queries

### Phase 3C: Export & Advanced (Week 3)
- CSV/JSON export
- Export templates
- Advanced filtering

**User Value:** Extract data for offline analysis

---

## Documentation Requirements

1. **User Guide**
   - How to navigate the dashboard
   - Understanding metrics and charts
   - Exporting data

2. **Developer Documentation**
   - Component API documentation
   - Server action reference
   - Database view schemas

3. **Troubleshooting Guide**
   - Common issues and solutions
   - Performance optimization tips

---

## Dependencies on Previous Phases

### Phase 1 (Query Generation Engine) ✅
- Provides persona and journey stage metadata
- Supplies query templates for testing

### Phase 2 (Multi-LLM Testing Pipeline) ✅
- Provides citation data in Supabase
- Supplies provider performance metrics
- Offers database views for analytics

**Status:** All dependencies satisfied

---

## Open Questions

1. **Data Retention:** How long should we keep citation data? (Recommend: 90 days)
2. **Real-time Updates:** Do we need live dashboard updates or is 5-min refresh sufficient?
3. **User Roles:** Should we implement role-based access (admin, viewer, analyst)?
4. **Export Limits:** What's the maximum export size? (Recommend: 10K citations)
5. **Custom Dashboards:** Should users be able to create custom dashboard layouts?

---

## Approval Checklist

- [ ] **Strategic Alignment:** Dashboard supports AEO/GEO business goals
- [ ] **Technical Feasibility:** All components within team capabilities
- [ ] **Resource Availability:** Developer time allocated (6-8 hours)
- [ ] **Budget Approved:** Operational costs acceptable (< $5/month)
- [ ] **Dependencies Clear:** Phase 1 & 2 complete and stable
- [ ] **Success Criteria Defined:** Clear metrics for measuring success
- [ ] **Risk Mitigation:** All major risks have mitigation plans

---

## Recommendation

**PROCEED TO GATE 2 AUTONOMOUS EXECUTION** ✅

Phase 3 Citation Analytics Dashboard is strategically aligned, technically sound, and provides clear business value. The implementation plan is well-defined with manageable scope and low risk.

**Estimated Timeline:**
- Gate 2 (Autonomous Execution): 6-8 hours
- Gate 3 (Validation Review): 30-45 minutes

**Next Steps:**
1. Approve this Gate 1 strategic plan
2. Begin Gate 2 autonomous implementation
3. Create dashboard components and pages
4. Implement charts and visualizations
5. Add export functionality
6. Write tests and documentation
7. Complete Gate 3 validation review

---

**Status:** 📋 AWAITING USER APPROVAL

**Prepared by:** Claude (Autonomous AI Agent)
**Date:** 2025-10-07
**Phase:** 3 of 5 (Citation Analytics Dashboard)

---

**Generated with:** Intent-Driven Engineering + 3-Gate Workflow
