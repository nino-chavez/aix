# Design System Compliance Instructions

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all UI work
**Source:** `tailwind.config.ts`, shadcn/ui component library

## Purpose

This document provides enforceable validation rules to ensure all UI development follows the established design system. Visual inconsistency will trigger auto-rollback.

---

## Required Reading

**Before ANY UI work:**
- `tailwind.config.ts` - Complete Tailwind configuration
- `components/ui/` - shadcn/ui component library
- AIQ follows shadcn/ui patterns and dark mode-first design

---

## Design Philosophy

### Core Principles

1. **Consultant-Focused Professional Interface**
   - Enterprise B2B aesthetic (not consumer SaaS)
   - Data-dense dashboards with clear hierarchy
   - Dark mode-first design (consultant working environment)
   - Emphasis on metrics and analytics visualization

2. **shadcn/ui Component Library**
   - Use existing shadcn/ui components (`components/ui/`)
   - Extend with custom components only when necessary
   - Follow Radix UI patterns for accessibility
   - Maintain consistent component API

3. **Performance & Accessibility**
   - WCAG AA minimum (4.5:1 contrast)
   - Semantic HTML with proper ARIA labels
   - Keyboard navigation fully supported
   - Loading states for all async operations

4. **AEO Score Visualization Priority**
   - Score (0-100) must be prominent and color-coded
   - Four dimensions visually distinct
   - Competitive benchmarking clearly presented
   - Before/after metrics emphasized

---

## Color System (Strictly Enforced)

### shadcn/ui Semantic Colors

**MUST USE these CSS custom properties:**

```css
/* Base colors */
--background: /* Dark mode: #0D0D0D */
--foreground: /* Dark mode: #FFFFFF */
--border: /* Dark mode borders */
--input: /* Input backgrounds */
--ring: /* Focus rings */

/* Component colors */
--primary: /* Brand color for primary actions */
--primary-foreground: /* Text on primary */
--secondary: /* Secondary actions */
--destructive: /* Delete/error actions */
--muted: /* Disabled states */
--accent: /* Hover states */
--card: /* Card backgrounds */
--popover: /* Dropdown backgrounds */
```

### Brand Colors

**Primary Brand:** Blue (#5B7CFF)

```css
brand-500: #5B7CFF   /* Primary actions, links, focus */
brand-600: #4B65D6   /* Hover states */
brand-700: #3730A3   /* Active/pressed states */
```

**Usage:**
```tsx
<button className="bg-brand-500 hover:bg-brand-600 active:bg-brand-700">
  Run Assessment
</button>
```

### Semantic Colors (Data Visualization)

**For AEO Scores, Metrics, and Status Indicators:**

```css
/* Success (Good scores 76-100) */
semantic-success: #10B981  /* Green */

/* Warning (Needs improvement 51-75) */
semantic-warning: #F59E0B  /* Amber */

/* Error (Critical 0-50) */
semantic-error: #EF4444    /* Red */

/* Info (Neutral information) */
semantic-info: #3B82F6     /* Blue */
```

**AEO Score Color Mapping:**
```tsx
// Score 0-25: Critical
<span className="text-semantic-error">25/100</span>

// Score 26-50: Needs Improvement
<span className="text-semantic-warning">42/100</span>

// Score 51-75: Good
<span className="text-brand-500">68/100</span>

// Score 76-100: Excellent
<span className="text-semantic-success">89/100</span>
```

### Background Colors (Dark Mode-First)

```css
bg-primary: #0D0D0D      /* Page background */
bg-secondary: #1A1A1A    /* Card background */
bg-tertiary: #2D2D2D     /* Hover states, elevated elements */

text-primary: #FFFFFF    /* Primary text */
text-secondary: #A3A3A3  /* Secondary text */
text-muted: #6B6B6B      /* Muted text */
```

### Chart Colors (Multi-Series Data)

```css
chart-1: #5B7CFF  /* Brand blue */
chart-2: #10B981  /* Success green */
chart-3: #F59E0B  /* Warning amber */
chart-4: #EF4444  /* Error red */
chart-5: #8B5CF6  /* Purple */
chart-6: #EC4899  /* Pink */
chart-7: #14B8A6  /* Teal */
chart-8: #F97316  /* Orange */
```

### Color Usage Rules

**✅ ALLOWED:**
```tsx
<!-- shadcn/ui semantic colors -->
<div className="bg-card text-card-foreground">
<button className="bg-primary text-primary-foreground">
<span className="text-muted-foreground">

<!-- Brand colors -->
<div className="bg-brand-500 hover:bg-brand-600">

<!-- Semantic colors for scores -->
<span className="text-semantic-success">89/100</span>
```

**❌ FORBIDDEN:**
```tsx
<!-- Random hex colors -->
<div style="background: #abc123">

<!-- Non-semantic Tailwind colors -->
<div className="bg-blue-500">  <!-- Use brand-500 -->
<span className="text-green-600"> <!-- Use semantic-success -->

<!-- Inline styles -->
<button style="color: red">  <!-- Use semantic-error class -->
```

---

## Typography System (Enforced)

### Font Families

```css
font-sans: Inter  /* Primary UI font */
font-display: Inter  /* Display/headers */
font-mono: JetBrains Mono  /* Code, metrics */
```

### Type Scale

**Display Sizes (Hero, Marketing):**
```tsx
<h1 className="text-display-2xl">AEO Readiness Score</h1>  /* 72px */
<h1 className="text-display-xl">Platform Dashboard</h1>     /* 60px */
<h1 className="text-display-lg">Assessment Report</h1>      /* 48px */
```

**Heading Sizes (Dashboard Sections):**
```tsx
<h2 className="text-heading-xl">Competitive Analysis</h2>  /* 36px */
<h3 className="text-heading-lg">Visibility Score</h3>      /* 30px */
<h4 className="text-heading-md">Citation Analysis</h4>     /* 24px */
<h5 className="text-heading-sm">Recent Queries</h5>        /* 20px */
```

**Body Sizes:**
```tsx
<p className="text-body-lg">Large body text (18px)</p>
<p className="text-body-md">Default body text (16px)</p>
<p className="text-body-sm">Small text (14px)</p>
<p className="text-body-xs">Extra small (12px)</p>
```

**Metric Sizes (Large Numbers):**
```tsx
<span className="text-metric-2xl font-mono">89/100</span>  /* 48px */
<span className="text-metric-xl font-mono">42%</span>      /* 36px */
<span className="text-metric-lg font-mono">$1.2M</span>    /* 24px */
```

**Font Usage Rules:**

- **Headings:** `font-display` (Inter) + appropriate `text-heading-*` size
- **Body:** `font-sans` (Inter) + `text-body-*` size
- **Metrics/Scores:** `font-mono` (JetBrains Mono) + `text-metric-*` size
- **Code:** `font-mono` for code snippets, API responses

---

## Component Patterns (Required)

### shadcn/ui Components

**MUST USE existing components from `components/ui/`:**

```tsx
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
```

### Cards (Primary Container)

**Standard Card:**
```tsx
<Card>
  <CardHeader>
    <CardTitle>AEO Readiness Score</CardTitle>
    <CardDescription>Overall assessment: 42/100</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Card content */}
  </CardContent>
</Card>
```

**Score Card (AEO Readiness):**
```tsx
<Card className="border-l-4 border-l-semantic-warning">
  <CardHeader>
    <CardTitle className="flex items-center justify-between">
      <span>Visibility Score</span>
      <span className="text-metric-xl font-mono text-semantic-warning">28/100</span>
    </CardTitle>
    <CardDescription>Critical - Below industry average</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Score breakdown */}
  </CardContent>
</Card>
```

### Buttons

**Primary Action (Consultant Actions):**
```tsx
<Button className="bg-brand-500 hover:bg-brand-600">
  Run Assessment
</Button>
```

**Secondary Action:**
```tsx
<Button variant="secondary">
  View Report
</Button>
```

**Destructive Action:**
```tsx
<Button variant="destructive">
  Delete Client
</Button>
```

**Ghost/Subtle:**
```tsx
<Button variant="ghost">
  Cancel
</Button>
```

### Badges (Status Indicators)

**Score Status:**
```tsx
<Badge variant="destructive">Critical (0-25)</Badge>
<Badge variant="warning">Needs Improvement (26-50)</Badge>
<Badge variant="default">Good (51-75)</Badge>
<Badge variant="success">Excellent (76-100)</Badge>
```

### Forms

**Using shadcn/ui Form components:**
```tsx
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'

<Form {...form}>
  <FormField
    control={form.control}
    name="clientDomain"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Client Domain</FormLabel>
        <FormControl>
          <Input placeholder="example.com" {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</Form>
```

### Loading States

**Skeleton Loader:**
```tsx
import { Skeleton } from '@/components/ui/skeleton'

<Skeleton className="h-12 w-full" />
<Skeleton className="h-32 w-full mt-4" />
```

**Progress Indicator:**
```tsx
import { Progress } from '@/components/ui/progress'

<Progress value={45} className="w-full" />
<p className="text-body-sm text-muted-foreground">Running assessment... 45%</p>
```

---

## Layout & Spacing (Enforced)

### Spacing Scale

**MUST USE Tailwind spacing scale:**

```tsx
p-2   /* 8px */
p-3   /* 12px */
p-4   /* 16px - Default card padding */
p-6   /* 24px */
p-8   /* 32px */
p-12  /* 48px - Section spacing */
```

### Container Widths

**Dashboard Layout:**
```tsx
<div className="container mx-auto max-w-7xl px-6">
  {/* Dashboard content */}
</div>
```

**Full-Width Sections:**
```tsx
<div className="w-full max-w-screen-2xl mx-auto">
  {/* Wide content */}
</div>
```

### Grid System (Dashboard Layout)

**Consultant Dashboard:**
```tsx
<!-- 3-column grid for score cards -->
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  <ScoreCard dimension="visibility" />
  <ScoreCard dimension="content" />
  <ScoreCard dimension="data-quality" />
</div>
```

**Assessment Report Layout:**
```tsx
<!-- 2-column: Main content + sidebar -->
<div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
  <div className="lg:col-span-2">
    {/* Main content */}
  </div>
  <aside className="lg:col-span-1">
    {/* Sidebar */}
  </aside>
</div>
```

---

## Animation & Transitions

### Timing System

**Use Tailwind duration utilities:**
```tsx
duration-150  /* Fast UI feedback (button hover) */
duration-200  /* Modal appear */
duration-300  /* Panel slide, page transitions */
```

### Easing Functions

```tsx
ease-in       /* Start slow */
ease-out      /* End slow (preferred for UI) */
ease-in-out   /* Start and end slow */
```

### Custom Animations

**Shimmer (Loading):**
```tsx
<div className="animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
```

**Fade In:**
```tsx
<div className="animate-fadeIn">
  {/* Content */}
</div>
```

### Reduced Motion

**MUST respect user preferences:**
```tsx
<div className="transition-transform duration-300 motion-reduce:transition-none">
```

---

## Accessibility (WCAG AA Required)

### Contrast Requirements

**MUST MEET 4.5:1 ratio minimum:**

✅ **Compliant (Dark Mode):**
- `text-white` on `bg-primary` (#0D0D0D) - 21:1
- `text-secondary` (#A3A3A3) on `bg-primary` - 8.3:1
- `text-brand-500` on `bg-secondary` - 5.2:1

❌ **Non-Compliant:**
- `text-muted` (#6B6B6B) on `bg-primary` - 3.8:1 (too low for body text)

### Keyboard Navigation

**MUST BE FULLY KEYBOARD ACCESSIBLE:**
```tsx
<button className="focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-bg-primary">
  {/* Visible focus state */}
</button>
```

### ARIA Labels

**Required for:**
- Icon-only buttons
- Form inputs
- Score indicators
- Dashboard widgets

```tsx
<button aria-label="Run AEO assessment for client">
  <PlayIcon className="w-5 h-5" />
</button>

<div role="region" aria-label="AEO Readiness Score">
  <span className="text-metric-2xl">42/100</span>
</div>
```

---

## Pre-Implementation Validation Checklist

**Before writing UI code:**

### Component Selection
- [ ] Checked if shadcn/ui component exists
- [ ] Reviewed component API in `components/ui/`
- [ ] Identified required variants and props
- [ ] Planned component composition

### Design Tokens
- [ ] Color selections from design system (no random colors)
- [ ] Typography scale selections made
- [ ] Spacing scale selections made
- [ ] Animation duration selected

### Accessibility Planning
- [ ] Contrast ratios verified (4.5:1 minimum)
- [ ] Keyboard navigation planned
- [ ] ARIA labels identified
- [ ] Focus states designed
- [ ] Reduced motion fallbacks planned

---

## Post-Implementation Validation Checklist

**After UI implementation:**

### Component Compliance
- [ ] Uses shadcn/ui components (not custom reimplementations)
- [ ] Follows component API patterns
- [ ] Props properly typed
- [ ] Event handlers correct

### Visual Compliance
- [ ] All colors from design system (no random hex)
- [ ] Typography scale followed
- [ ] Spacing from Tailwind scale
- [ ] Dark mode support verified
- [ ] No inline styles

### Accessibility Compliance
- [ ] Contrast ratios pass WCAG AA (4.5:1)
- [ ] Keyboard navigation works
- [ ] ARIA labels on necessary elements
- [ ] Focus states visible and styled
- [ ] Reduced motion respected
- [ ] Screen reader tested

### Performance Compliance
- [ ] Animations < 300ms
- [ ] No layout shift
- [ ] Loading states for async operations
- [ ] Optimistic UI updates where appropriate

---

## Auto-Rejection Triggers

**The following will trigger auto-rollback:**

### ❌ Component Violations
- Reimplementing shadcn/ui components instead of using existing
- Custom button styles (not using Button component)
- Custom form inputs (not using shadcn/ui Form components)
- Custom dialogs/modals (not using Dialog component)

### ❌ Color Violations
- Random hex colors in code
- Inline color styles
- Non-design-system Tailwind colors (`bg-blue-500` instead of `bg-brand-500`)
- Missing dark mode support

### ❌ Typography Violations
- Custom font imports (use Inter/JetBrains Mono)
- Inline font styles
- Non-scale font sizes (`text-[17px]`)
- Missing semantic heading hierarchy

### ❌ Accessibility Violations
- Contrast ratios below 4.5:1
- Missing keyboard navigation
- Icon-only buttons without ARIA labels
- No focus states
- Missing loading states for async operations

### ❌ Performance Violations
- Animations > 300ms (feels sluggish)
- Layout shift (CLS > 0)
- Missing loading states
- No optimistic UI updates

---

## AEO Score Visualization Standards

### Score Display Requirements

**Overall Score (0-100):**
```tsx
<div className="flex items-center justify-center">
  <span className="text-metric-2xl font-mono text-semantic-warning">
    42/100
  </span>
  <Badge variant="warning" className="ml-4">
    Needs Improvement
  </Badge>
</div>
```

**Dimension Scores (4 categories):**
```tsx
<div className="grid grid-cols-2 gap-4">
  <ScoreDimension
    name="Visibility"
    score={28}
    weight={30}
    status="critical"
  />
  <ScoreDimension
    name="Content Readiness"
    score={51}
    weight={25}
    status="needs-improvement"
  />
  <ScoreDimension
    name="Data Quality"
    score={38}
    weight={25}
    status="critical"
  />
  <ScoreDimension
    name="AI Optimization"
    score={52}
    weight={20}
    status="needs-improvement"
  />
</div>
```

**Competitive Benchmark:**
```tsx
<div className="flex items-center justify-between">
  <span className="text-body-md text-secondary">Your Position:</span>
  <Badge variant="destructive">#8 of 10 brands</Badge>
</div>
```

### Color-Coded Score Ranges

```tsx
// Critical (0-25)
className="text-semantic-error border-l-semantic-error"

// Needs Improvement (26-50)
className="text-semantic-warning border-l-semantic-warning"

// Good (51-75)
className="text-brand-500 border-l-brand-500"

// Excellent (76-100)
className="text-semantic-success border-l-semantic-success"
```

---

## Example: Compliant Component

```tsx
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

interface ScoreCardProps {
  dimension: string
  score: number
  weight: number
  description: string
}

export function ScoreCard({ dimension, score, weight, description }: ScoreCardProps) {
  const status = score <= 25 ? 'critical' : score <= 50 ? 'warning' : score <= 75 ? 'good' : 'excellent'
  const statusColor = {
    critical: 'semantic-error',
    warning: 'semantic-warning',
    good: 'brand-500',
    excellent: 'semantic-success'
  }[status]

  return (
    <Card className={`border-l-4 border-l-${statusColor}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="text-heading-md">{dimension}</span>
          <span className={`text-metric-xl font-mono text-${statusColor}`}>
            {score}/100
          </span>
        </CardTitle>
        <CardDescription className="flex items-center gap-2">
          <Badge variant={status}>{status.replace('-', ' ')}</Badge>
          <span className="text-body-sm text-muted-foreground">
            Weight: {weight}%
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Progress value={score} className="mb-4" />
        <p className="text-body-sm text-secondary">{description}</p>
      </CardContent>
    </Card>
  )
}
```

**Compliance Notes:**
- ✅ Uses shadcn/ui components (Card, Badge, Progress)
- ✅ Typography from design system (text-heading-md, text-metric-xl, text-body-sm)
- ✅ Colors from semantic palette (semantic-error, semantic-warning, brand-500, semantic-success)
- ✅ Spacing from Tailwind scale (p-4 default, mb-4, gap-2)
- ✅ Accessible (semantic HTML, proper hierarchy)
- ✅ TypeScript strict types

---

## Quick Reference: Design Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `brand-500` | `#5B7CFF` | Primary actions, links |
| `semantic-success` | `#10B981` | Good scores (76-100) |
| `semantic-warning` | `#F59E0B` | Needs improvement (26-50) |
| `semantic-error` | `#EF4444` | Critical scores (0-25) |
| `text-heading-xl` | `36px` | Dashboard section headings |
| `text-metric-2xl` | `48px` | Overall AEO score display |
| `text-body-md` | `16px` | Default body text |
| `font-mono` | `JetBrains Mono` | Scores, metrics, code |
| `p-6` | `24px` | Default card padding |
| `gap-4` | `16px` | Element spacing |

---

## Document History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-10-25 | Initial design system compliance for AIQ |

---

**Status:** Active Enforcement Document
**Source of Truth:** `tailwind.config.ts`, `components/ui/`
**Feedback:** Report design inconsistencies to `.agent-os/audit-logs/`
