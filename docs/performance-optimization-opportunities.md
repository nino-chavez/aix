# Performance Optimization Opportunities

This document identifies pages and routes that would benefit from similar performance optimizations applied to the generate, execute, and analytics pages.

## Optimization Patterns Applied

1. **Batched Database Queries** - Replace sequential queries with single batched queries
2. **Suspense Boundaries** - Defer non-critical data loading with progressive rendering
3. **Lazy Loading** - Load data only when needed (on user interaction)
4. **Request-Level Caching** - Cache frequently accessed data with Next.js `unstable_cache`

---

## High Priority Optimizations

### 1. Library Page (`app/dashboard/library/page.tsx`)

**Current Issue**: Blocks on `getQuerySets()` before rendering any content

**Optimization**:
- Wrap `getQuerySets()` call in Suspense boundary
- Show page header and skeleton immediately
- Load query sets asynchronously

**Expected Impact**: ~500ms → <100ms (5x improvement)

**Implementation**:
```tsx
// Create app/dashboard/library/QuerySetsContent.tsx
async function QuerySetsContent() {
  const querySetsResult = await getQuerySets();
  // ... render content
}

// In page.tsx
<Suspense fallback={<QuerySetsSkeleton />}>
  <QuerySetsContent />
</Suspense>
```

---

### 2. Library Detail Page (`app/dashboard/library/[id]/page.tsx`)

**Current Issue**: 
- Sequential queries: `getQueriesFromSet()` → `getUser()` → `getUserOrg()`
- Blocks entire page render

**Optimization**:
- Batch user/org lookup into single query
- Use Suspense for query set data
- Show header immediately, load queries progressively

**Expected Impact**: ~800ms → <200ms (4x improvement)

**Implementation**:
- Create `getUserOrgContext()` helper (already exists)
- Use Suspense for query set loading
- Parallelize independent queries

---

### 3. Content Performance Page (`app/dashboard/content-strategy/performance/page.tsx`)

**Current Issue**: 
- Client component loading data in `useEffect` on mount
- Blocks UI until data loads
- Two sequential API calls

**Optimization**:
- Convert to Server Component with Suspense
- Load `getContentPerformanceSummary()` and `getStaleContent()` in parallel
- Use Suspense boundaries for progressive rendering

**Expected Impact**: ~600ms → <150ms (4x improvement)

**Implementation**:
```tsx
// Convert to server component
export default async function ContentPerformancePage() {
  return (
    <div>
      <Header />
      <Suspense fallback={<SummarySkeleton />}>
        <SummaryCards />
      </Suspense>
      <Suspense fallback={<TableSkeleton />}>
        <PerformanceTable />
      </Suspense>
    </div>
  );
}
```

---

### 4. Prompt Test Detail Page (`app/dashboard/prompts/tests/[testId]/page.tsx`)

**Current Issue**: 
- Uses `Promise.all()` which is good, but blocks entire page
- No progressive rendering

**Optimization**:
- Split into separate Suspense boundaries for each data section
- Show header immediately, load test details progressively

**Expected Impact**: ~700ms → <250ms (3x improvement)

**Implementation**:
```tsx
<Suspense fallback={<TestHeaderSkeleton />}>
  <TestHeader testId={testId} />
</Suspense>
<Suspense fallback={<VariantsSkeleton />}>
  <TestVariants testId={testId} />
</Suspense>
<Suspense fallback={<StatsSkeleton />}>
  <TestStats testId={testId} />
</Suspense>
```

---

## Medium Priority Optimizations

### 5. Main Dashboard (`app/dashboard/page.tsx`)

**Current Status**: ✅ Already uses Suspense for AIQScoreCard

**Additional Optimization**:
- Could add more granular Suspense boundaries for Quick Actions
- Cache `getDashboardSummary()` result (already cached via validateApiKeys pattern)

**Expected Impact**: ~200ms → <100ms (2x improvement)

---

### 6. Analytics Domain Detail (`app/dashboard/analytics/domain/[domain]/page.tsx`)

**Current Status**: ✅ Already uses Suspense boundaries

**Additional Optimization**:
- Could batch `getDomainDetail()` and `getDomainCitations()` if they share data
- Add caching for domain detail lookups

**Expected Impact**: ~300ms → <150ms (2x improvement)

---

### 7. Analytics Providers Page (`app/dashboard/analytics/providers/page.tsx`)

**Needs Review**: Check if it has blocking queries similar to main analytics page

**Potential Optimization**:
- Defer provider comparison data loading
- Use Suspense for chart components

---

## Low Priority / Future Optimizations

### 8. Settings Pages

**Pattern**: Most settings pages are simple forms, but check for:
- API key validation calls (can use cached version)
- Organization data loading

**Files to Review**:
- `app/dashboard/settings/api-keys/page.tsx`
- `app/dashboard/settings/organization/page.tsx`
- `app/dashboard/settings/team/page.tsx`

---

### 9. Admin Pages

**Pattern**: Admin pages may have heavy queries

**Files to Review**:
- `app/dashboard/admin/page.tsx`
- `app/dashboard/admin/costs/page.tsx`
- `app/dashboard/admin/rate-limits/page.tsx`

---

### 10. Recommendations Page (`app/dashboard/recommendations/page.tsx`)

**Needs Review**: Check for blocking queries or client-side data loading

---

## Client Component Patterns to Convert

### Pattern: `useEffect` with Data Loading

**Files with this pattern**:
- `components/dashboard/content-strategy/performance/page.tsx` ✅ Identified above
- `components/dashboard/queries/EnhancedQueryGenerationContent.tsx` - Consider converting
- `components/dashboard/content-gaps/ContentGapAnalysisPageContent.tsx` - Consider converting

**Optimization Strategy**:
1. Convert to Server Components where possible
2. Use React Server Components with Suspense
3. If client interactivity needed, use Server Components for data + Client Components for UI

---

## Caching Opportunities

### 1. Query Sets List
- Cache `getQuerySets()` result for 2-3 minutes
- Invalidate on query set create/update/delete

### 2. Domain Details
- Cache `getDomainDetail()` for 5 minutes
- Domain citation data changes less frequently

### 3. Provider Metrics
- Already partially cached via analytics page
- Could extend caching to provider comparison page

### 4. Organization Settings
- Cache organization metadata lookups
- Settings change infrequently

---

## Database Query Optimization Opportunities

### 1. Sequential User/Org Lookups
**Pattern**: Many pages do:
```tsx
const user = await getUser();
const org = await getUserOrg(user.id);
```

**Optimization**: Create `getUserOrgContext()` helper (already exists) and use it consistently

**Files to Update**:
- `app/dashboard/library/[id]/page.tsx`
- Any other pages doing sequential lookups

---

### 2. Batch API Key Checks
**Status**: ✅ Already optimized in `getAvailableProviders()`

**Additional**: Ensure all pages use the optimized version

---

## Implementation Priority

### Phase 1 (High Impact, Low Effort)
1. ✅ Execute Page - COMPLETED
2. ✅ Analytics Page - COMPLETED  
3. ✅ Generate Page - COMPLETED
4. Library Page - Suspense boundary
5. Library Detail Page - Batch queries + Suspense

### Phase 2 (Medium Impact, Medium Effort)
6. Content Performance Page - Convert to Server Component
7. Prompt Test Detail - Granular Suspense boundaries
8. Main Dashboard - Additional Suspense boundaries

### Phase 3 (Lower Impact, Higher Effort)
9. Settings pages optimization
10. Admin pages optimization
11. Client component conversions

---

## Metrics to Track

After implementing optimizations, track:
- Time to First Byte (TTFB)
- First Contentful Paint (FCP)
- Largest Contentful Paint (LCP)
- Time to Interactive (TTI)

Use Next.js Analytics or Lighthouse CI to measure improvements.

---

## Notes

- All optimizations should maintain backward compatibility
- Error handling must be preserved
- Loading states should be user-friendly
- Consider user experience - don't optimize at the cost of perceived performance

