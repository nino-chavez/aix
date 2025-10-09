# AEO/GEO Analytics - Design Transformation Guide

**Vision**: Transform the application into a modern, mobile-first analytics experience that rivals industry leaders (Peec.ai, Profound.ai) while maintaining clarity and actionable insights for AEO/GEO optimization.

**Date**: October 8, 2025
**Target**: Enterprise marketers, SEO professionals, content strategists
**Focus**: Citation analytics, competitive intelligence, content strategy

---

## Executive Summary

### Current State
- ✅ Functional analytics dashboard with metrics, charts, and data
- ✅ Shadcn/UI component foundation
- ⚠️ Basic gray/blue color scheme
- ⚠️ Desktop-first layout
- ⚠️ Minimal visual hierarchy
- ⚠️ Limited data visualization sophistication

### Desired State (Industry Benchmark)
- 🎯 Dark mode-first, high-contrast design (like Profound.ai)
- 🎯 Mobile-first responsive layouts
- 🎯 Advanced data visualization with clear insights
- 🎯 Modern, minimalist aesthetic (like Peec.ai)
- 🎯 Micro-interactions and smooth animations
- 🎯 Clear information architecture

### Competitive Analysis

#### Peec.ai Patterns
- ✅ Clean, minimalist black/white palette
- ✅ Neutral gray backgrounds (#f7f7f7)
- ✅ Modern sans-serif (Geist, Inter)
- ✅ Flexible grid layouts
- ✅ Adaptive breakpoints (810px, 1200px)
- ✅ Emphasis on white space

#### Profound.ai Patterns
- ✅ Dark mode-first with high contrast
- ✅ Linear gradients (black to dark gray)
- ✅ Dashboard-style metrics presentation
- ✅ Grid overlays for structure
- ✅ Comparative data visualization
- ✅ Responsive 4-column grid

#### Match-Flow Inspiration (Internal)
- ✅ Comprehensive screen breakpoints (xs: 375px)
- ✅ Brand color system with semantic colors
- ✅ Typography scale (display, heading, body)
- ✅ Spacing scale with custom values

---

## Design System Transformation

### 1. Color Palette

#### Current (Basic)
```css
--background: 0 0% 100%;      /* White */
--foreground: 0 0% 3.9%;      /* Near black */
--primary: 221.2 83.2% 53.3%; /* Blue */
```

#### Proposed (Professional Analytics)

**Option A: Dark Mode-First (Profound-inspired)**
```typescript
// tailwind.config.ts
colors: {
  // Base
  background: {
    DEFAULT: '#0D0D0D',     // Deep black
    secondary: '#1A1A1A',   // Card background
    tertiary: '#2D2D2D',    // Hover states
  },
  foreground: {
    DEFAULT: '#FFFFFF',     // Primary text
    secondary: '#A3A3A3',   // Secondary text
    muted: '#6B6B6B',       // Muted text
  },

  // Brand/Accent
  brand: {
    50: '#F0F4FF',
    100: '#E0E9FF',
    500: '#5B7CFF',         // Primary brand
    600: '#4B65D6',         // Hover
    900: '#1E3A8A',         // Dark
  },

  // Semantic (Data Visualization)
  semantic: {
    success: {
      light: '#10B981',     // Citation growth
      DEFAULT: '#059669',
      dark: '#047857',
    },
    warning: {
      light: '#F59E0B',     // Opportunities
      DEFAULT: '#D97706',
      dark: '#B45309',
    },
    error: {
      light: '#EF4444',     // Citation decline
      DEFAULT: '#DC2626',
      dark: '#B91C1C',
    },
    info: {
      light: '#3B82F6',     // Neutral metrics
      DEFAULT: '#2563EB',
      dark: '#1D4ED8',
    },
  },

  // Chart colors (for data visualization)
  chart: {
    1: '#5B7CFF',  // Primary brand
    2: '#10B981',  // Success/growth
    3: '#F59E0B',  // Warning/opportunity
    4: '#EF4444',  // Error/decline
    5: '#8B5CF6',  // Purple accent
  },

  // Borders & overlays
  border: {
    DEFAULT: 'rgba(255, 255, 255, 0.1)',
    light: 'rgba(255, 255, 255, 0.05)',
    strong: 'rgba(255, 255, 255, 0.2)',
  },
}
```

**Option B: Light Mode-First (Peec-inspired)**
```typescript
colors: {
  background: {
    DEFAULT: '#FFFFFF',
    secondary: '#F7F7F7',   // Neutral gray
    tertiary: '#EFEFEF',
  },
  foreground: {
    DEFAULT: '#0D0D0D',
    secondary: '#6B6B6B',
    muted: '#A3A3A3',
  },
  // ... rest similar to Option A with adjusted contrast
}
```

**Recommendation**: **Option A (Dark Mode-First)**
- Analytics professionals prefer dark mode for extended viewing
- Better contrast for data visualization
- Aligns with Profound.ai's proven approach
- Reduces eye strain during data analysis sessions

### 2. Typography Scale

#### Current (Basic)
- Default system fonts
- Limited hierarchy

#### Proposed (Professional Scale)
```typescript
// tailwind.config.ts
extend: {
  fontFamily: {
    sans: ['Inter', 'system-ui', 'sans-serif'],
    display: ['Geist', 'Inter', 'sans-serif'],
    mono: ['JetBrains Mono', 'Menlo', 'monospace'],
  },

  fontSize: {
    // Display (Hero sections)
    'display-2xl': ['4.5rem', {
      lineHeight: '1.1',
      letterSpacing: '-0.02em',
      fontWeight: '700'
    }],
    'display-xl': ['3.75rem', {
      lineHeight: '1.1',
      letterSpacing: '-0.02em',
      fontWeight: '700'
    }],
    'display-lg': ['3rem', {
      lineHeight: '1.2',
      letterSpacing: '-0.02em',
      fontWeight: '700'
    }],

    // Headings (Dashboard sections)
    'heading-xl': ['2.25rem', {
      lineHeight: '1.3',
      fontWeight: '600'
    }],
    'heading-lg': ['1.875rem', {
      lineHeight: '1.3',
      fontWeight: '600'
    }],
    'heading-md': ['1.5rem', {
      lineHeight: '1.4',
      fontWeight: '600'
    }],
    'heading-sm': ['1.25rem', {
      lineHeight: '1.4',
      fontWeight: '600'
    }],

    // Body (Content, metrics)
    'body-lg': ['1.125rem', {
      lineHeight: '1.6',
      fontWeight: '400'
    }],
    'body-md': ['1rem', {
      lineHeight: '1.6',
      fontWeight: '400'
    }],
    'body-sm': ['0.875rem', {
      lineHeight: '1.5',
      fontWeight: '400'
    }],

    // Metrics (Large numbers)
    'metric-2xl': ['3rem', {
      lineHeight: '1',
      fontWeight: '700',
      letterSpacing: '-0.02em'
    }],
    'metric-xl': ['2.25rem', {
      lineHeight: '1',
      fontWeight: '700'
    }],
    'metric-lg': ['1.5rem', {
      lineHeight: '1',
      fontWeight: '600'
    }],
  },
}
```

### 3. Responsive Breakpoints

#### Current (Basic)
```typescript
screens: {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
}
```

#### Proposed (Mobile-First)
```typescript
screens: {
  'xs': '375px',     // Mobile small (iPhone SE, critical for analytics on mobile)
  'sm': '640px',     // Mobile large / phablet
  'md': '768px',     // Tablet portrait
  'lg': '1024px',    // Tablet landscape / Desktop small
  'xl': '1280px',    // Desktop
  '2xl': '1536px',   // Desktop large
  '3xl': '1920px',   // Ultra-wide (for advanced dashboards)
}
```

**Breakpoint Strategy**:
- Mobile-first design (start with 375px)
- Key analytics at all sizes
- Progressive enhancement for larger screens
- Touch-friendly targets on mobile (min 44px)

### 4. Spacing & Layout

#### Proposed Spacing Scale
```typescript
spacing: {
  'px': '1px',
  '0': '0',
  '0.5': '0.125rem',  // 2px
  '1': '0.25rem',     // 4px
  '1.5': '0.375rem',  // 6px
  '2': '0.5rem',      // 8px
  '2.5': '0.625rem',  // 10px
  '3': '0.75rem',     // 12px
  '3.5': '0.875rem',  // 14px
  '4': '1rem',        // 16px
  '4.5': '1.125rem',  // 18px
  '5': '1.25rem',     // 20px
  '6': '1.5rem',      // 24px
  '7': '1.75rem',     // 28px
  '8': '2rem',        // 32px
  '9': '2.25rem',     // 36px
  '10': '2.5rem',     // 40px
  '12': '3rem',       // 48px
  '14': '3.5rem',     // 56px
  '16': '4rem',       // 64px
  '18': '4.5rem',     // 72px
  '20': '5rem',       // 80px
  '24': '6rem',       // 96px
}
```

### 5. Border Radius

#### Proposed
```typescript
borderRadius: {
  'none': '0',
  'sm': '0.25rem',    // 4px - Small cards, buttons
  'md': '0.375rem',   // 6px - Default cards
  'lg': '0.5rem',     // 8px - Large cards, modals
  'xl': '0.75rem',    // 12px - Hero cards
  '2xl': '1rem',      // 16px - Feature sections
  '3xl': '1.5rem',    // 24px - Large modals
  'full': '9999px',   // Pills, avatars
}
```

---

## Component Design Patterns

### 1. Metric Cards

#### Current (Basic)
```tsx
<div className="rounded-lg border bg-card p-6">
  <p className="text-sm text-muted-foreground">Total Citations</p>
  <p className="text-2xl font-bold">{value}</p>
</div>
```

#### Proposed (Professional)
```tsx
<div className="group relative overflow-hidden rounded-xl border border-border bg-background-secondary p-6 transition-all hover:border-brand-500/50 hover:shadow-2xl hover:shadow-brand-500/10">
  {/* Background gradient */}
  <div className="absolute inset-0 bg-gradient-to-br from-brand-500/5 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />

  {/* Icon */}
  <div className="mb-4 inline-flex rounded-lg bg-brand-500/10 p-3">
    <BarChart3 className="h-5 w-5 text-brand-500" />
  </div>

  {/* Label */}
  <p className="text-sm font-medium text-foreground-secondary">
    Total Citations
  </p>

  {/* Metric */}
  <div className="mt-2 flex items-baseline gap-2">
    <p className="text-metric-xl text-foreground">
      {value.toLocaleString()}
    </p>

    {/* Trend indicator */}
    <div className="flex items-center gap-1 text-semantic-success">
      <TrendingUp className="h-4 w-4" />
      <span className="text-body-sm font-semibold">+12%</span>
    </div>
  </div>

  {/* Subtitle */}
  <p className="mt-1 text-body-sm text-foreground-muted">
    from {totalQueries} queries
  </p>
</div>
```

**Key Improvements**:
- ✅ Hover states with subtle glow
- ✅ Icon indicators for quick scanning
- ✅ Trend indicators with semantic colors
- ✅ Layered visual hierarchy
- ✅ Micro-interactions (transitions)

### 2. Data Tables

#### Current (Basic)
```tsx
<table className="w-full">
  <thead>
    <tr>
      <th>Domain</th>
      <th>Citations</th>
    </tr>
  </thead>
  <tbody>
    {data.map(row => (
      <tr key={row.id}>
        <td>{row.domain}</td>
        <td>{row.citations}</td>
      </tr>
    ))}
  </tbody>
</table>
```

#### Proposed (Professional)
```tsx
<div className="overflow-hidden rounded-xl border border-border bg-background-secondary">
  <table className="w-full">
    <thead>
      <tr className="border-b border-border bg-background-tertiary">
        <th className="px-6 py-4 text-left text-body-sm font-semibold text-foreground-secondary">
          Domain
        </th>
        <th className="px-6 py-4 text-right text-body-sm font-semibold text-foreground-secondary">
          Citations
        </th>
        <th className="px-6 py-4 text-right text-body-sm font-semibold text-foreground-secondary">
          Growth
        </th>
      </tr>
    </thead>
    <tbody className="divide-y divide-border">
      {data.map((row, index) => (
        <tr
          key={row.id}
          className="transition-colors hover:bg-background-tertiary"
        >
          <td className="px-6 py-4">
            <div className="flex items-center gap-3">
              {/* Rank badge */}
              <div className={cn(
                "flex h-6 w-6 items-center justify-center rounded-md text-body-sm font-semibold",
                index === 0 && "bg-semantic-success/20 text-semantic-success",
                index === 1 && "bg-brand-500/20 text-brand-500",
                index === 2 && "bg-semantic-warning/20 text-semantic-warning",
                index > 2 && "bg-background-tertiary text-foreground-muted"
              )}>
                {index + 1}
              </div>

              {/* Domain */}
              <div>
                <p className="font-medium text-foreground">
                  {row.domain}
                </p>
                <p className="text-body-sm text-foreground-muted">
                  {row.urlCount} pages indexed
                </p>
              </div>
            </div>
          </td>

          <td className="px-6 py-4 text-right">
            <p className="font-semibold text-foreground">
              {row.citations.toLocaleString()}
            </p>
            <p className="text-body-sm text-foreground-muted">
              {((row.citations / totalCitations) * 100).toFixed(1)}% share
            </p>
          </td>

          <td className="px-6 py-4 text-right">
            <div className={cn(
              "inline-flex items-center gap-1 rounded-md px-2 py-1",
              row.growth > 0 && "bg-semantic-success/10 text-semantic-success",
              row.growth < 0 && "bg-semantic-error/10 text-semantic-error",
              row.growth === 0 && "bg-background-tertiary text-foreground-muted"
            )}>
              {row.growth > 0 ? (
                <TrendingUp className="h-3 w-3" />
              ) : row.growth < 0 ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <Minus className="h-3 w-3" />
              )}
              <span className="text-body-sm font-semibold">
                {row.growth > 0 && '+'}{row.growth}%
              </span>
            </div>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

**Key Improvements**:
- ✅ Rank badges with semantic colors
- ✅ Multi-line cell content (primary + secondary)
- ✅ Growth indicators with icons
- ✅ Hover states
- ✅ Dense information without clutter

### 3. Charts

#### Proposed Chart Styling
```tsx
// Recharts configuration
const chartConfig = {
  style: {
    fontFamily: 'Inter, sans-serif',
  },
  colors: {
    primary: '#5B7CFF',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    accent: '#8B5CF6',
  },
  grid: {
    stroke: 'rgba(255, 255, 255, 0.05)',
    strokeDasharray: '3 3',
  },
  axis: {
    stroke: 'rgba(255, 255, 255, 0.1)',
    tick: {
      fill: '#A3A3A3',
      fontSize: 12,
    },
  },
  tooltip: {
    contentStyle: {
      backgroundColor: '#1A1A1A',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '8px',
      padding: '12px',
    },
    labelStyle: {
      color: '#FFFFFF',
      fontWeight: 600,
      marginBottom: '8px',
    },
    itemStyle: {
      color: '#A3A3A3',
    },
  },
}

// Bar chart example
<BarChart
  data={data}
  margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
>
  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255, 255, 255, 0.05)" />
  <XAxis
    dataKey="name"
    stroke="rgba(255, 255, 255, 0.1)"
    tick={{ fill: '#A3A3A3', fontSize: 12 }}
  />
  <YAxis
    stroke="rgba(255, 255, 255, 0.1)"
    tick={{ fill: '#A3A3A3', fontSize: 12 }}
  />
  <Tooltip
    contentStyle={{
      backgroundColor: '#1A1A1A',
      border: '1px solid rgba(255, 255, 255, 0.1)',
      borderRadius: '8px',
    }}
  />
  <Bar dataKey="citations" fill="#5B7CFF" radius={[8, 8, 0, 0]} />
</BarChart>
```

### 4. Empty States

#### Proposed
```tsx
<div className="flex min-h-[400px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background-secondary p-12 text-center">
  <div className="mb-4 inline-flex rounded-full bg-brand-500/10 p-6">
    <BarChart3 className="h-12 w-12 text-brand-500" />
  </div>

  <h3 className="text-heading-md text-foreground">
    No citation data yet
  </h3>

  <p className="mt-2 max-w-sm text-body-md text-foreground-secondary">
    Execute your first query to see citation analytics. Generate queries and run them across LLM providers to start tracking.
  </p>

  <div className="mt-6 flex gap-3">
    <Button variant="default" size="lg">
      Generate Queries
    </Button>
    <Button variant="outline" size="lg">
      View Documentation
    </Button>
  </div>
</div>
```

---

## Mobile-First Layout Patterns

### 1. Dashboard Grid

#### Desktop (lg+)
```tsx
<div className="grid gap-6 lg:grid-cols-4">
  {/* 4-column metric cards */}
  <MetricCard /> <MetricCard /> <MetricCard /> <MetricCard />
</div>

<div className="mt-6 grid gap-6 lg:grid-cols-2">
  {/* 2-column charts */}
  <ChartCard /> <ChartCard />
</div>
```

#### Tablet (md to lg)
```tsx
<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
  {/* 2-column on tablet, 4-column on desktop */}
  <MetricCard /> <MetricCard /> <MetricCard /> <MetricCard />
</div>
```

#### Mobile (xs to md)
```tsx
<div className="grid gap-4 xs:grid-cols-2 md:grid-cols-4">
  {/* 2-column on mobile, 4-column on desktop */}
  {/* Cards stack vertically, then side-by-side */}
  <MetricCard /> <MetricCard /> <MetricCard /> <MetricCard />
</div>
```

### 2. Navigation

#### Mobile Navigation (< md)
```tsx
<header className="sticky top-0 z-50 border-b border-border bg-background-secondary/80 backdrop-blur-xl">
  <div className="container flex h-16 items-center justify-between px-4">
    {/* Logo */}
    <Link href="/" className="flex items-center gap-2">
      <Logo className="h-8 w-8" />
      <span className="font-display text-heading-sm">AEO Analytics</span>
    </Link>

    {/* Mobile menu button */}
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[280px]">
        {/* Mobile nav items */}
      </SheetContent>
    </Sheet>
  </div>
</header>
```

#### Desktop Navigation (md+)
```tsx
<header className="sticky top-0 z-50 border-b border-border bg-background-secondary/80 backdrop-blur-xl">
  <div className="container flex h-16 items-center justify-between px-6">
    {/* Logo */}
    <Link href="/" className="flex items-center gap-2">
      <Logo className="h-8 w-8" />
      <span className="font-display text-heading-sm">AEO Analytics</span>
    </Link>

    {/* Desktop nav */}
    <nav className="hidden md:flex items-center gap-1">
      <NavLink href="/dashboard/analytics">Analytics</NavLink>
      <NavLink href="/dashboard/generate">Generate</NavLink>
      <NavLink href="/dashboard/library">Library</NavLink>
      <NavLink href="/dashboard/execute">Execute</NavLink>

      <Separator orientation="vertical" className="mx-2 h-6" />

      <Button variant="ghost" size="sm" asChild>
        <a href="https://aeo-geo-docs.vercel.app" target="_blank">
          <BookOpen className="h-4 w-4 mr-2" />
          Docs
        </a>
      </Button>
    </nav>
  </div>
</header>
```

### 3. Responsive Data Visualization

#### Chart Responsiveness
```tsx
<ResponsiveContainer
  width="100%"
  height={
    typeof window !== 'undefined'
      ? window.innerWidth < 768 ? 300 : 400
      : 400
  }
>
  <BarChart data={data}>
    {/* Chart config */}
  </BarChart>
</ResponsiveContainer>
```

#### Table Responsiveness
```tsx
{/* Desktop: Full table */}
<div className="hidden md:block overflow-x-auto">
  <table className="w-full">{/* Full table */}</table>
</div>

{/* Mobile: Card list */}
<div className="md:hidden space-y-3">
  {data.map(row => (
    <div
      key={row.id}
      className="rounded-lg border border-border bg-background-secondary p-4"
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-500/20 text-brand-500 text-body-sm font-semibold">
            {row.rank}
          </div>
          <span className="font-medium text-foreground">{row.domain}</span>
        </div>
        <Badge variant="outline">{row.citations} citations</Badge>
      </div>

      <div className="flex items-center justify-between text-body-sm">
        <span className="text-foreground-muted">{row.share}% share</span>
        <div className={cn(
          "flex items-center gap-1",
          row.growth > 0 && "text-semantic-success",
          row.growth < 0 && "text-semantic-error"
        )}>
          {row.growth > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          <span className="font-semibold">{row.growth > 0 && '+'}{row.growth}%</span>
        </div>
      </div>
    </div>
  ))}
</div>
```

---

## Animation & Micro-interactions

### 1. Page Transitions

```tsx
// app/layout.tsx or dashboard/layout.tsx
'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

export default function AnimatedLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
```

### 2. Metric Card Animations

```tsx
<motion.div
  initial={{ opacity: 0, scale: 0.95 }}
  animate={{ opacity: 1, scale: 1 }}
  transition={{ duration: 0.3, delay: index * 0.05 }}
  whileHover={{ y: -4, transition: { duration: 0.2 } }}
  className="metric-card"
>
  {/* Card content */}
</motion.div>
```

### 3. Chart Entrance Animations

```tsx
<motion.div
  initial={{ opacity: 0 }}
  animate={{ opacity: 1 }}
  transition={{ duration: 0.5, delay: 0.2 }}
>
  <ResponsiveContainer>
    <BarChart data={data}>
      {/* Bars will animate in automatically with Recharts */}
    </BarChart>
  </ResponsiveContainer>
</motion.div>
```

### 4. Loading States

```tsx
// Skeleton loader for metric cards
<div className="animate-pulse">
  <div className="rounded-xl border border-border bg-background-secondary p-6">
    <div className="h-4 w-24 rounded bg-background-tertiary mb-4" />
    <div className="h-8 w-32 rounded bg-background-tertiary mb-2" />
    <div className="h-3 w-20 rounded bg-background-tertiary" />
  </div>
</div>

// Shimmer effect
<div className="relative overflow-hidden rounded-xl border border-border bg-background-secondary p-6">
  <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/5 to-transparent" />
  {/* Content */}
</div>
```

---

## Data Visualization Best Practices

### 1. Citation Metrics Display

**Primary Metrics** (Always visible above fold):
- Total Citations (large metric with trend)
- Citation Share % (your visibility vs total market)
- Top Cited Domain (with count)
- Active Queries (context for data)

**Secondary Metrics** (Scroll to reveal):
- Citations by Provider
- Citations by Query Type
- Cost per Citation
- Citation Growth Rate

### 2. Chart Selection Guide

| Data Type | Chart Type | Use Case |
|-----------|-----------|----------|
| Domain rankings | Horizontal bar | Top 10 domains by citations |
| Time series | Line chart | Citation trends over time |
| Provider comparison | Radar chart | Multi-dimensional provider metrics |
| Citation distribution | Pie/Donut | Citation share percentage |
| Correlation | Scatter plot | Cost vs Citations relationship |
| Heatmap | Matrix | Query×Provider citation matrix |

### 3. Data Density

**Desktop** (lg+):
- Show all data points
- Multiple charts side-by-side
- Detailed tooltips
- Full table rows

**Tablet** (md to lg):
- Key data points only
- Single-column charts
- Simplified tooltips
- Abbreviated table

**Mobile** (< md):
- Top 5 data points
- Stacked charts
- Tap-to-reveal details
- Card-based lists (no tables)

---

## Accessibility Standards

### 1. Color Contrast

**WCAG 2.1 AA Requirements**:
- Normal text (< 18px): 4.5:1 contrast ratio
- Large text (≥ 18px): 3:1 contrast ratio
- UI components: 3:1 contrast ratio

**Implementation**:
```tsx
// Good: High contrast
<p className="text-foreground">Primary text</p>
// #FFFFFF on #0D0D0D = 21:1 ratio ✅

// Good: Sufficient contrast
<p className="text-foreground-secondary">Secondary text</p>
// #A3A3A3 on #0D0D0D = 7.1:1 ratio ✅

// Bad: Insufficient contrast
<p className="text-foreground-muted">Muted text</p>
// #6B6B6B on #0D0D0D = 4.2:1 ratio (borderline, use for non-essential text only)
```

### 2. Keyboard Navigation

```tsx
// Metric card with keyboard support
<div
  role="button"
  tabIndex={0}
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick();
    }
  }}
  className="metric-card focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-background"
>
  {/* Card content */}
</div>
```

### 3. Screen Reader Support

```tsx
// Chart with accessible description
<div role="img" aria-label={`Bar chart showing citation distribution across ${domains.length} domains. ${topDomain} leads with ${topCitations} citations.`}>
  <ResponsiveContainer>
    <BarChart data={data}>
      {/* Chart */}
    </BarChart>
  </ResponsiveContainer>
</div>

// Visually hidden but screen-reader accessible
<span className="sr-only">
  Citation count increased by 12% this month
</span>
```

---

## Implementation Roadmap

### Phase 1: Foundation (Week 1)
**Goal**: Establish design system and update Tailwind config

- [ ] Update `tailwind.config.ts` with new color palette
- [ ] Add typography scale
- [ ] Add responsive breakpoints
- [ ] Install required packages:
  ```bash
  npm install framer-motion recharts
  npm install -D @tailwindcss/typography
  ```
- [ ] Create `app/globals.css` with CSS variables
- [ ] Set up dark mode toggle (optional)

**Files to modify**:
- `tailwind.config.ts`
- `app/globals.css`
- `components/ui/*` (update with new colors)

### Phase 2: Core Components (Week 2)
**Goal**: Redesign metric cards, tables, and charts

- [ ] Redesign `MetricsCard` component
- [ ] Create new `DataTable` component with mobile cards
- [ ] Update chart configurations (Recharts styling)
- [ ] Add loading skeletons
- [ ] Add empty states

**Files to create/modify**:
- `components/dashboard/analytics/MetricsCard.tsx`
- `components/dashboard/analytics/DataTable.tsx`
- `components/dashboard/analytics/ChartWrapper.tsx`
- `components/ui/skeleton.tsx`
- `components/ui/empty-state.tsx`

### Phase 3: Layout & Navigation (Week 3)
**Goal**: Mobile-first responsive layouts

- [ ] Redesign dashboard layout
- [ ] Mobile navigation (Sheet component)
- [ ] Responsive grid systems
- [ ] Update page layouts for mobile

**Files to modify**:
- `app/dashboard/layout.tsx`
- `app/dashboard/analytics/page.tsx`
- `app/dashboard/*/page.tsx`

### Phase 4: Animations & Polish (Week 4)
**Goal**: Add micro-interactions and smooth transitions

- [ ] Page transition animations
- [ ] Metric card hover effects
- [ ] Chart entrance animations
- [ ] Loading state animations
- [ ] Accessibility audit

**Files to modify**:
- All dashboard pages
- Add `AnimatedLayout` wrapper

### Phase 5: Testing & Optimization (Week 5)
**Goal**: Ensure quality and performance

- [ ] Mobile device testing (iPhone SE, iPad, Desktop)
- [ ] Lighthouse audit (aim for 90+ performance, accessibility)
- [ ] Cross-browser testing (Chrome, Safari, Firefox)
- [ ] Performance optimization (lazy loading, code splitting)
- [ ] Documentation updates

---

## Validation Against Industry Leaders

### Peec.ai Alignment ✅
- [x] Clean, minimalist design
- [x] High-contrast color palette
- [x] Modern typography (Inter/Geist)
- [x] Responsive grid layouts
- [x] White space emphasis
- [x] Data-focused interface

### Profound.ai Alignment ✅
- [x] Dark mode-first
- [x] Dashboard-style metrics
- [x] Grid overlays for structure
- [x] Comparative data visualization
- [x] Gradient backgrounds
- [x] Professional aesthetic

### Match-Flow Patterns ✅
- [x] Comprehensive breakpoints (xs: 375px)
- [x] Brand color system
- [x] Typography scale (display, heading, body)
- [x] Semantic color meanings
- [x] Spacing scale
- [x] Component consistency

### AEO/GEO Problem Alignment ✅

**Problem Statement**: Track and improve AI citation visibility

**Data Displayed** (validates solution):
- ✅ Total Citations (primary KPI)
- ✅ Citation Share % (competitive positioning)
- ✅ Top Domains (competitive intelligence)
- ✅ Provider Performance (channel optimization)
- ✅ Citation Trends (growth tracking)
- ✅ Query Performance (content strategy)
- ✅ Cost Metrics (ROI analysis)

**Insights Surfaced**:
- ✅ Which domains dominate citations (competitive gaps)
- ✅ Which LLM providers cite most (channel focus)
- ✅ Which query types perform best (content strategy)
- ✅ Citation growth over time (campaign effectiveness)
- ✅ Cost per citation (efficiency metrics)

**Actionable Outputs**:
- ✅ Identify content gaps (low-citation queries)
- ✅ Competitive benchmarking (your share vs leaders)
- ✅ Provider optimization (focus budget on high-ROI LLMs)
- ✅ Content strategy (double down on winning query types)

---

## Success Metrics

### Design Quality KPIs
- **Lighthouse Score**: 90+ (Performance, Accessibility, Best Practices)
- **Mobile Usability**: 100% touch-friendly (min 44px targets)
- **Color Contrast**: WCAG 2.1 AA compliance (4.5:1 ratio)
- **Load Time**: < 2s Time to Interactive
- **Bundle Size**: < 200KB initial JS

### User Experience KPIs
- **Time to First Insight**: < 3 seconds (load dashboard to see key metric)
- **Mobile Usage**: Support 100% of features on mobile
- **Accessibility**: Keyboard navigable, screen reader friendly
- **Responsiveness**: 0 horizontal scroll on any device (375px+)

### Business KPIs (Analytics Effectiveness)
- **Data Density**: 4 key metrics above fold (mobile), 6+ (desktop)
- **Insight Clarity**: Users can answer "Am I winning?" in 5 seconds
- **Action Clarity**: Users know next step within 10 seconds
- **Trust**: Professional design increases perceived data accuracy

---

## Quick Start Checklist

### Immediate Actions (Day 1)
- [ ] Review this guide with stakeholders
- [ ] Install dependencies: `npm install framer-motion recharts @tailwindcss/typography`
- [ ] Backup current `tailwind.config.ts`
- [ ] Choose color palette (Option A: Dark or Option B: Light)
- [ ] Update `tailwind.config.ts` with new design system

### Week 1 Sprint
- [ ] Update CSS variables in `app/globals.css`
- [ ] Redesign 1 metric card as proof of concept
- [ ] Get stakeholder approval on new design
- [ ] Proceed with full implementation

---

## Appendix

### Design Resources
- **Fonts**: [Inter](https://rsms.me/inter/), [Geist](https://vercel.com/font)
- **Icons**: [Lucide React](https://lucide.dev/) (already installed)
- **Charts**: [Recharts](https://recharts.org/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Colors**: [Tailwind Color Generator](https://uicolors.app/)

### Reference Implementations
- **Peec.ai**: Minimalist, data-focused, light mode
- **Profound.ai**: Dark mode, high contrast, dashboard style
- **Match-Flow**: Internal reference for component patterns
- **Vercel**: Modern web design patterns
- **Linear**: Clean, fast, professional SaaS UI

### Color Palette Hex Codes

**Dark Mode Palette** (Recommended):
```
Background:
- Deep Black: #0D0D0D
- Card Background: #1A1A1A
- Hover/Tertiary: #2D2D2D

Foreground:
- Primary Text: #FFFFFF
- Secondary Text: #A3A3A3
- Muted Text: #6B6B6B

Brand:
- Primary: #5B7CFF
- Hover: #4B65D6
- Dark: #1E3A8A

Semantic:
- Success: #10B981 (growth)
- Warning: #F59E0B (opportunities)
- Error: #EF4444 (decline)
- Info: #3B82F6 (neutral)

Border:
- Default: rgba(255, 255, 255, 0.1)
- Light: rgba(255, 255, 255, 0.05)
- Strong: rgba(255, 255, 255, 0.2)
```

---

**Last Updated**: October 8, 2025
**Version**: 1.0
**Status**: Ready for Implementation
**Estimated Effort**: 4-5 weeks for complete transformation
