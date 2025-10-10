# Performance Optimization Recommendations

**Phase 12 - Week 5: Testing & Optimization**
**Date**: October 8, 2025

---

## Overview

This document provides specific performance optimization recommendations based on the production build analysis and best practices for Next.js applications with data visualization.

---

## Current Performance Baseline

### Production Build Analysis

```
Route (app)                                  Size  First Load JS
┌ ○ /                                       121 B         102 kB ✅
├ ƒ /dashboard/analytics                  56.3 kB         269 kB ⚠️
├ ƒ /dashboard/analytics/providers         6.8 kB         220 kB ⚠️
├ ƒ /dashboard/library/[id]               22.1 kB         145 kB ✅
├ ƒ /dashboard/execute                    5.44 kB         119 kB ✅
├ ƒ /dashboard/generate                   5.04 kB         118 kB ✅
├ ƒ /dashboard/library                    3.14 kB         116 kB ✅
└ ... (other routes ~116-120 kB)

Shared Chunks: 102 kB
  ├ chunks/255-5698b1ebe3a4fb99.js        45.6 kB (UI components)
  ├ chunks/4bd1b696-409494caf8c83275.js   54.2 kB (Recharts library)
  └ other shared chunks                    1.93 kB
```

### Performance Assessment

**Good ✅**:
- Landing page: 102 kB (lightweight, static)
- Most dashboard pages: ~116-120 kB (acceptable for data apps)
- Shared chunk splitting working properly
- Total build time: 2.2s (fast)

**Needs Optimization ⚠️**:
- Analytics page: 269 kB First Load JS (heaviest page)
- Recharts library: 54.2 kB (could be code-split)
- Provider analytics: 220 kB (also heavy)

---

## Priority 1: High-Impact Optimizations

### 1. Dynamic Import Chart Components

**Problem**: All chart components loaded upfront on analytics page, even if below fold.

**Solution**: Use Next.js dynamic imports with loading states.

**Impact**: Reduce initial bundle from 269 kB → ~170 kB (saving ~100 kB)

**Implementation**:

```tsx
// app/dashboard/analytics/page.tsx
import dynamic from 'next/dynamic'

// Dynamic imports with loading states
const TopDomainsChart = dynamic(
  () => import('@/components/dashboard/analytics/TopDomainsChart'),
  {
    loading: () => <ChartSkeleton />,
    ssr: false // Charts don't need SSR (client-side only)
  }
)

const ProviderComparisonChart = dynamic(
  () => import('@/components/dashboard/analytics/ProviderComparisonChart'),
  {
    loading: () => <ChartSkeleton />,
    ssr: false
  }
)

const CitationTrendsChart = dynamic(
  () => import('@/components/dashboard/analytics/CitationTrendsChart'),
  {
    loading: () => <ChartSkeleton />,
    ssr: false
  }
)
```

**Benefits**:
- ✅ Reduce initial JavaScript payload
- ✅ Faster Time to Interactive
- ✅ Charts load progressively as needed
- ✅ Loading states already implemented (ChartSkeleton)

**Trade-offs**:
- ⚠️ Slight delay before charts render (acceptable with loading skeleton)
- ⚠️ Extra network requests (but parallel, so minimal impact)

---

### 2. Optimize Recharts Bundle

**Problem**: Recharts library is 54.2 kB and includes many unused components.

**Solution**: Import only needed components, consider tree-shaking.

**Impact**: Reduce Recharts from 54.2 kB → ~35-40 kB (saving ~15 kB)

**Implementation**:

```tsx
// Before (imports everything)
import { LineChart, BarChart, RadarChart } from 'recharts'

// After (import specific components)
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts'
// Each component imported explicitly allows better tree-shaking
```

**Next.js Configuration**:

```ts
// next.config.ts
const nextConfig = {
  // Enable SWC minifier for better tree-shaking
  swcMinify: true,

  // Modularize Recharts imports
  modularizeImports: {
    'recharts': {
      transform: 'recharts/lib/{{member}}',
    },
  },
}
```

**Alternative**: Consider lighter chart library

If Recharts remains too heavy, consider alternatives:
- **Chart.js** (~75 kB total, but more flexible tree-shaking)
- **Victory** (~140 kB, but more features)
- **Lightweight options**: ApexCharts, ECharts (smaller builds)

---

### 3. Implement Route-Level Code Splitting

**Problem**: Some pages load components they don't need immediately.

**Solution**: Use Next.js lazy loading for below-fold content.

**Impact**: Reduce initial bundle by 20-30 kB per page

**Implementation**:

```tsx
// app/dashboard/analytics/page.tsx
import dynamic from 'next/dynamic'

// Heavy documentation card loaded lazily (below fold)
const DocumentationHelpCard = dynamic(
  () => import('@/components/dashboard/analytics/DocumentationHelpCard'),
  { loading: () => null } // No loading state needed (below fold)
)

export default function AnalyticsPage() {
  return (
    <div>
      {/* Above fold content loads immediately */}
      <MetricsCards />

      {/* Below fold content loads lazily */}
      <Suspense fallback={null}>
        <DocumentationHelpCard />
      </Suspense>
    </div>
  )
}
```

**Benefits**:
- ✅ Faster initial page load
- ✅ Progressive enhancement
- ✅ Better user experience (critical content first)

---

## Priority 2: Medium-Impact Optimizations

### 4. Optimize Framer Motion Bundle

**Problem**: Framer Motion is ~20 kB gzipped, used on every page.

**Solution**: Import only needed features.

**Impact**: Reduce from 20 kB → ~15 kB (saving ~5 kB)

**Implementation**:

```tsx
// Before (imports entire library)
import { motion, AnimatePresence } from 'framer-motion'

// After (use lazy variants where possible)
import { LazyMotion, domAnimation, m } from 'framer-motion'

// Wrap app in LazyMotion
<LazyMotion features={domAnimation} strict>
  {/* Use m instead of motion */}
  <m.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
  >
    {children}
  </m.div>
</LazyMotion>
```

**Benefit**: Loads only the animation features you use, not entire library.

---

### 5. Image Optimization (Future)

**Problem**: No images currently, but for future screenshots/diagrams.

**Solution**: Use Next.js `<Image>` component with optimization.

**Implementation**:

```tsx
import Image from 'next/image'

// Before (if using <img>)
<img src="/screenshot.png" alt="Dashboard" />

// After (Next.js optimized)
<Image
  src="/screenshot.png"
  alt="Dashboard screenshot"
  width={1200}
  height={800}
  quality={85}
  placeholder="blur" // Add blur placeholder
  loading="lazy" // Lazy load below fold
/>
```

**Benefits**:
- ✅ Automatic WebP conversion
- ✅ Responsive sizes
- ✅ Lazy loading
- ✅ Blur placeholder (better UX)

---

### 6. Font Optimization

**Problem**: Loading Inter, Geist, JetBrains Mono fonts.

**Current Setup**: Already optimized ✅ (Next.js Font Optimization)

**Verify**:

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap', // ✅ Prevents FOIT
  variable: '--font-inter',
})
```

**Additional Optimization**:

```tsx
// Only load font weights you use
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'], // Explicit weights
  display: 'swap',
  variable: '--font-inter',
  preload: true, // ✅ Preload critical font
})
```

---

## Priority 3: Advanced Optimizations

### 7. Server Components & Data Fetching

**Problem**: Currently all dashboard pages are Server Components (good!), but could optimize data fetching.

**Optimization**: Use Partial Prerendering (Next.js 15 feature)

**Implementation**:

```tsx
// next.config.ts
const nextConfig = {
  experimental: {
    ppr: true, // Partial Prerendering
  },
}
```

```tsx
// app/dashboard/analytics/page.tsx
export const experimental_ppr = true

export default function AnalyticsPage() {
  return (
    <div>
      {/* Static shell renders immediately */}
      <AnalyticsHeader />

      {/* Dynamic content streams in */}
      <Suspense fallback={<MetricsCardSkeleton />}>
        <MetricsCards />
      </Suspense>
    </div>
  )
}
```

**Benefits**:
- ✅ Static shell loads instantly (HTML)
- ✅ Dynamic data streams in progressively
- ✅ Better perceived performance

---

### 8. Database Query Optimization

**Problem**: Some queries fetch more data than needed.

**Solution**: Optimize Supabase queries.

**Implementation**:

```ts
// Before (fetches all columns)
const { data } = await supabase
  .from('citations')
  .select('*')

// After (fetch only needed columns)
const { data } = await supabase
  .from('citations')
  .select('domain, citation_count, created_at')
  .order('citation_count', { ascending: false })
  .limit(20)
```

**Add Database Indexes**:

```sql
-- Speed up common queries
CREATE INDEX idx_citations_domain ON citations(domain);
CREATE INDEX idx_citations_created_at ON citations(created_at DESC);
CREATE INDEX idx_citations_count ON citations(citation_count DESC);
```

**Benefits**:
- ✅ Faster query execution
- ✅ Less data transfer
- ✅ Reduced parsing time

---

### 9. Memoization for Expensive Calculations

**Problem**: Chart data transformations run on every render.

**Solution**: Use `useMemo` for data processing.

**Implementation**:

```tsx
// components/dashboard/analytics/ProviderComparisonChart.tsx
import { useMemo } from 'react'

export function ProviderComparisonChart({ data }: Props) {
  // Memoize expensive radar data transformation
  const radarData = useMemo(() => {
    const maxCitations = Math.max(...data.map(d => d.citationsPerQuery))
    const maxDomains = Math.max(...data.map(d => d.uniqueDomains))
    const maxLatency = Math.max(...data.map(d => d.avgLatency))

    return [
      {
        metric: 'Citations/Query',
        claude: (data.find(d => d.provider === 'claude')?.citationsPerQuery || 0) / maxCitations * 100,
        // ... rest of transformation
      },
      // ...
    ]
  }, [data]) // Only recalculate when data changes

  return (
    <RadarChart data={radarData}>
      {/* ... */}
    </RadarChart>
  )
}
```

**Benefits**:
- ✅ Avoid redundant calculations
- ✅ Faster re-renders
- ✅ Better React performance

---

### 10. Bundle Analysis

**Tool**: @next/bundle-analyzer

**Setup**:

```bash
npm install @next/bundle-analyzer
```

```ts
// next.config.ts
const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

module.exports = withBundleAnalyzer(nextConfig)
```

**Usage**:

```bash
ANALYZE=true npm run build
```

**What to Look For**:
- Large dependencies (>50 kB)
- Duplicate packages (multiple versions)
- Unused code that can be removed
- Opportunities for dynamic imports

**Expected Output**:
- Interactive treemap showing bundle composition
- Identify largest chunks
- Find optimization opportunities

---

## Implementation Roadmap

### Phase 1: Quick Wins (30 minutes)

1. **Dynamic import chart components** (Analytics page)
   - Estimated saving: 100 kB
   - Implementation: 10 minutes
   - Testing: 5 minutes

2. **Optimize Recharts imports** (All chart components)
   - Estimated saving: 15 kB
   - Implementation: 10 minutes
   - Testing: 5 minutes

3. **Add modularizeImports to next.config.ts**
   - Estimated saving: 5-10 kB
   - Implementation: 5 minutes

**Total Impact**: ~115 kB reduction, 30 minutes work

---

### Phase 2: Medium Effort (1-2 hours)

1. **Memoize chart data transformations** (All chart components)
   - Estimated improvement: 20% faster re-renders
   - Implementation: 30 minutes
   - Testing: 15 minutes

2. **Optimize database queries** (Server actions)
   - Estimated improvement: 50% faster queries
   - Implementation: 30 minutes
   - Testing: 15 minutes

3. **Lazy load below-fold content** (Analytics page)
   - Estimated saving: 20-30 kB
   - Implementation: 20 minutes
   - Testing: 10 minutes

**Total Impact**: Faster queries, better runtime performance

---

### Phase 3: Advanced (2-4 hours)

1. **Set up bundle analyzer**
   - Deep dive into bundle composition
   - Identify all optimization opportunities
   - Implementation: 30 minutes
   - Analysis: 30 minutes

2. **Consider lighter chart library** (if needed)
   - Research alternatives (Chart.js, ApexCharts)
   - POC implementation: 2 hours
   - Testing: 1 hour

3. **Implement Partial Prerendering** (Next.js 15)
   - Enable experimental PPR
   - Optimize Server Components
   - Implementation: 1 hour
   - Testing: 30 minutes

**Total Impact**: Potentially 50-100 kB additional savings

---

## Performance Targets

### Before Optimization (Current)

```
Analytics Page:
  First Load JS: 269 kB
  Time to Interactive: ~2.5s (estimated)
  FCP: ~1.5s (estimated)
  LCP: ~2.0s (estimated)
```

### After Phase 1 Optimization (Target)

```
Analytics Page:
  First Load JS: ~150-160 kB (-100 kB) ✅
  Time to Interactive: ~1.8s (-0.7s) ✅
  FCP: ~1.2s (-0.3s) ✅
  LCP: ~1.5s (-0.5s) ✅
```

### After Phase 2 & 3 (Stretch Goal)

```
Analytics Page:
  First Load JS: ~120-130 kB (-140 kB) 🎯
  Time to Interactive: ~1.3s (-1.2s) 🎯
  FCP: ~0.9s (-0.6s) 🎯
  LCP: ~1.2s (-0.8s) 🎯
```

---

## Lighthouse Score Targets

### Current (Estimated)

```
Performance: 75-85
Accessibility: 95-100 ✅
Best Practices: 90-95 ✅
SEO: 90-95 ✅
```

### After Optimization (Target)

```
Performance: 90-95 🎯
Accessibility: 95-100 ✅
Best Practices: 95-100 ✅
SEO: 95-100 ✅
```

---

## Monitoring & Validation

### Before Implementation

1. **Baseline Lighthouse Audit**:
   - Run on production (https://aeo-geo-app.vercel.app/dashboard/analytics)
   - Record scores
   - Save report

2. **Baseline Web Vitals**:
   - FCP (First Contentful Paint)
   - LCP (Largest Contentful Paint)
   - TTI (Time to Interactive)
   - TBT (Total Blocking Time)
   - CLS (Cumulative Layout Shift)

3. **Baseline Bundle Size**:
   - Current: 269 kB (analytics page)
   - Record for comparison

### After Implementation

1. **Re-run Lighthouse Audit**:
   - Compare scores
   - Verify improvements

2. **Verify Web Vitals**:
   - Should see improvement in all metrics
   - Especially TTI and LCP

3. **Compare Bundle Size**:
   - Target: < 170 kB (Phase 1)
   - Target: < 130 kB (Phase 2+3)

### Real User Monitoring (Future)

```tsx
// app/layout.tsx
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics /> {/* Vercel Analytics */}
      </body>
    </html>
  )
}
```

**Benefits**:
- Real user performance metrics
- Core Web Vitals tracking
- Geographic performance breakdown
- Device/browser performance

---

## Testing Checklist

After implementing optimizations, verify:

### Bundle Size
- [ ] Run `npm run build`
- [ ] Analytics page < 170 kB (Phase 1 target)
- [ ] No increase in other pages
- [ ] Shared chunks reduced or same

### Performance Metrics
- [ ] Lighthouse Performance ≥90
- [ ] FCP < 1.5s
- [ ] LCP < 2.5s
- [ ] TTI < 3s
- [ ] TBT < 200ms
- [ ] CLS < 0.1

### Functionality
- [ ] All charts render correctly
- [ ] Animations still smooth (60fps)
- [ ] No console errors
- [ ] Data loads correctly
- [ ] Loading states display properly

### User Experience
- [ ] Charts load progressively (dynamic imports)
- [ ] No visible delay in page interactivity
- [ ] Skeleton states appear before charts
- [ ] No layout shifts during load

---

## Recommended Implementation Order

1. **Start with Phase 1** (Quick wins, low risk)
   - Dynamic imports for charts
   - Recharts optimization
   - Modularized imports

2. **Measure Results** (Before moving to Phase 2)
   - Run Lighthouse
   - Check bundle size
   - Verify improvements

3. **Proceed to Phase 2** (If needed)
   - If targets not met, implement memoization
   - Optimize database queries
   - Lazy load below-fold

4. **Phase 3 Only If Necessary** (Diminishing returns)
   - Consider if Phase 1+2 achieve targets
   - Bundle analyzer for deep dive
   - Alternative chart library (last resort)

---

## Risk Assessment

### Low Risk ✅
- Dynamic imports (well-tested Next.js feature)
- Recharts optimization (standard practice)
- Memoization (React best practice)

### Medium Risk ⚠️
- Partial Prerendering (experimental feature)
- Framer Motion LazyMotion (requires refactor)

### High Risk 🚨
- Switching chart libraries (major refactor)
- Aggressive code splitting (can hurt UX if overdone)

**Recommendation**: Start with low-risk optimizations, measure results, proceed cautiously.

---

## Conclusion

**Current State**: Analytics page at 269 kB is acceptable for data visualization app, but has optimization potential.

**Recommended Approach**:
1. Implement Phase 1 quick wins (~30 minutes, 100 kB saved)
2. Measure results with Lighthouse
3. If needed, proceed to Phase 2
4. Only consider Phase 3 if targets still not met

**Expected Outcome**:
- Analytics page: 150-160 kB (Phase 1) or 120-130 kB (Phase 2+3)
- Lighthouse Performance: 90-95
- Time to Interactive: 1.3-1.8s
- Excellent user experience maintained

---

**Last Updated**: October 8, 2025
**Status**: Recommendations ready for implementation
**Priority**: Phase 1 recommended, Phase 2+3 optional based on results
