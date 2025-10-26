# Layout & Grid Philosophy

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all layout decisions
**Applies to:** Designers and engineers implementing page layouts

## Purpose

This document defines AIQ's layout system, grid philosophy, and responsive design patterns. Consistent layouts improve scannability and reduce cognitive load.

---

## Grid System

### 12-Column Grid (Standard)

AIQ uses a 12-column grid for maximum flexibility.

**Why 12?** Divisible by 2, 3, 4, and 6 → enables common layouts (halves, thirds, quarters, sixths)

#### Common Grid Patterns:

```tsx
{/* Full width (12/12) */}
<div className="col-span-12">Full width content</div>

{/* Half width (6/12) */}
<div className="grid grid-cols-12 gap-6">
  <div className="col-span-6">Left half</div>
  <div className="col-span-6">Right half</div>
</div>

{/* Thirds (4/12 each) */}
<div className="grid grid-cols-12 gap-6">
  <div className="col-span-4">Third 1</div>
  <div className="col-span-4">Third 2</div>
  <div className="col-span-4">Third 3</div>
</div>

{/* Quarters (3/12 each) */}
<div className="grid grid-cols-12 gap-6">
  <div className="col-span-3">Quarter 1</div>
  <div className="col-span-3">Quarter 2</div>
  <div className="col-span-3">Quarter 3</div>
  <div className="col-span-3">Quarter 4</div>
</div>

{/* Sidebar + Main (4/12 + 8/12) */}
<div className="grid grid-cols-12 gap-6">
  <aside className="col-span-4">Sidebar</aside>
  <main className="col-span-8">Main content</main>
</div>

{/* Sidebar + Main + Sidebar (3/12 + 6/12 + 3/12) */}
<div className="grid grid-cols-12 gap-6">
  <aside className="col-span-3">Left sidebar</aside>
  <main className="col-span-6">Main content</main>
  <aside className="col-span-3">Right sidebar</aside>
</div>
```

---

### Simplified Grid (Dashboard)

For dashboards, use semantic column counts instead of 12-column math:

```tsx
{/* 4-column metric cards */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  <MetricCard />
  <MetricCard />
  <MetricCard />
  <MetricCard />
</div>

{/* 3-column grid */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
  <Card />
  <Card />
  <Card />
</div>

{/* 2-column grid */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  <ChartCard />
  <ChartCard />
</div>
```

---

## Spacing System

### Container Padding

```tsx
{/* Mobile: 16px (p-4), Tablet: 24px (md:p-6), Desktop: 24px */}
<div className="container mx-auto px-4 md:px-6">
  {/* Content */}
</div>

{/* Full-bleed (no padding) */}
<div className="w-full">
  {/* Content touches edges */}
</div>
```

---

### Vertical Rhythm

Consistent vertical spacing creates visual harmony:

```tsx
{/* Page structure */}
<div className="space-y-12">
  {/* Major sections: 48px apart */}
  <section>
    <h1 className="text-heading-xl mb-6">Title</h1>
    <div className="space-y-6">
      {/* Cards: 24px apart */}
      <Card />
      <Card />
    </div>
  </section>

  <section>
    <h2 className="text-heading-md mb-4">Section Title</h2>
    <div className="space-y-4">
      {/* Related items: 16px apart */}
      <Item />
      <Item />
    </div>
  </section>
</div>
```

**Spacing Decision Matrix:**

| Spacing | Use For | Example |
|---------|---------|---------|
| `gap-1` (4px) | Icon + text, tight groups | Button icon + label |
| `gap-2` (8px) | Label + value, close items | Metric label + number |
| `gap-4` (16px) | Related items, form fields | List items, input fields |
| `gap-6` (24px) | Cards, separate groups | Card grid, section spacing |
| `gap-8` (32px) | Major sections | Between content areas |
| `gap-12` (48px) | Page sections | Between major page sections |

---

## Responsive Breakpoints

### Mobile-First Strategy

Always design for mobile first, then progressively enhance for larger screens.

**Breakpoints:**
```tsx
xs:  375px  (mobile small - iPhone SE)
sm:  640px  (mobile large)
md:  768px  (tablet portrait)
lg:  1024px (tablet landscape / desktop small)
xl:  1280px (desktop)
2xl: 1536px (desktop large)
```

---

### Responsive Patterns

**Pattern 1: Stack on Mobile, Grid on Desktop**
```tsx
<div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
  {/* Mobile: stacked vertically, Desktop: 4 columns */}
  <MetricCard />
  <MetricCard />
  <MetricCard />
  <MetricCard />
</div>
```

---

**Pattern 2: 2 Columns on Mobile, 4 on Desktop**
```tsx
<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
  {/* Mobile: 2x2 grid, Desktop: 1x4 grid */}
  <MetricCard />
  <MetricCard />
  <MetricCard />
  <MetricCard />
</div>
```

---

**Pattern 3: Full Width on Mobile, Sidebar on Desktop**
```tsx
<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
  {/* Mobile: stack, Desktop: sidebar + main */}
  <aside className="lg:col-span-3">Filters</aside>
  <main className="lg:col-span-9">Content</main>
</div>
```

---

**Pattern 4: Hide on Mobile, Show on Desktop**
```tsx
<div>
  {/* Mobile: simplified view */}
  <div className="lg:hidden">
    <MobileView />
  </div>

  {/* Desktop: full view */}
  <div className="hidden lg:block">
    <DesktopView />
  </div>
</div>
```

---

## Layout Templates

### Dashboard Layout

```tsx
<div className="min-h-screen bg-background">
  {/* Header */}
  <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
    <div className="container flex h-16 items-center justify-between px-6">
      <Logo />
      <Navigation />
      <UserMenu />
    </div>
  </header>

  {/* Main content */}
  <main className="container mx-auto px-6 py-12">
    {/* Hero metrics */}
    <div className="mb-12">
      <h1 className="text-heading-xl mb-6">Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard />
        <MetricCard />
        <MetricCard />
        <MetricCard />
      </div>
    </div>

    {/* Content sections */}
    <div className="space-y-12">
      <section>
        <h2 className="text-heading-md mb-6">Recent Activity</h2>
        <AssessmentList />
      </section>

      <section>
        <h2 className="text-heading-md mb-6">Quick Actions</h2>
        <ActionGrid />
      </section>
    </div>
  </main>
</div>
```

---

### Detail Page Layout

```tsx
<div className="min-h-screen bg-background">
  <header>...</header>

  <main className="container mx-auto px-6 py-12 max-w-7xl">
    {/* Breadcrumbs */}
    <Breadcrumb className="mb-6">
      <BreadcrumbItem href="/dashboard">Dashboard</BreadcrumbItem>
      <BreadcrumbItem href="/assessments">Assessments</BreadcrumbItem>
      <BreadcrumbItem>Acme Corp</BreadcrumbItem>
    </Breadcrumb>

    {/* Page title + actions */}
    <div className="flex items-center justify-between mb-8">
      <div>
        <h1 className="text-heading-xl">Acme Corp Assessment</h1>
        <p className="text-body-md text-muted-foreground">
          Assessed 2 days ago
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline">Re-run</Button>
        <Button>Generate Report</Button>
      </div>
    </div>

    {/* Content */}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Main content */}
      <div className="lg:col-span-8 space-y-8">
        <ScoreOverview />
        <DimensionBreakdown />
        <QueryResults />
      </div>

      {/* Sidebar */}
      <aside className="lg:col-span-4 space-y-6">
        <CompetitiveBenchmark />
        <RelatedActions />
      </aside>
    </div>
  </main>
</div>
```

---

### Form Page Layout

```tsx
<div className="min-h-screen bg-background">
  <header>...</header>

  <main className="container mx-auto px-6 py-12 max-w-3xl">
    <div className="mb-8">
      <h1 className="text-heading-xl mb-2">Run New Assessment</h1>
      <p className="text-body-md text-muted-foreground">
        Enter client details to begin AEO visibility analysis
      </p>
    </div>

    {/* Form */}
    <Card>
      <CardContent className="pt-6">
        <Form>
          {/* Form fields */}
        </Form>
      </CardContent>
    </Card>
  </main>
</div>
```

---

## Container Widths

### Max-Width Guidelines

```tsx
{/* Full width (dashboards, data tables) */}
<div className="w-full max-w-none">
  <DataTable />
</div>

{/* Standard width (most content) */}
<div className="container mx-auto max-w-7xl">
  {/* 1280px max */}
</div>

{/* Narrow width (reading content, forms) */}
<div className="container mx-auto max-w-3xl">
  {/* 768px max - optimal for reading */}
</div>

{/* Extra narrow (login, focused tasks) */}
<div className="container mx-auto max-w-md">
  {/* 448px max */}
</div>
```

**Container Decision Matrix:**

| Content Type | Max Width | Tailwind Class | Use For |
|--------------|-----------|---------------|---------|
| **Data dashboards** | None | `max-w-none` | Tables, charts, dense data |
| **Standard pages** | 1280px | `max-w-7xl` | Default page width |
| **Reading content** | 768px | `max-w-3xl` | Articles, long-form content |
| **Forms** | 768px | `max-w-3xl` | Input forms, wizards |
| **Modals** | 448px | `max-w-md` | Dialogs, confirmations |

---

## Alignment & Justification

### Text Alignment

```tsx
{/* Left-aligned (default, preferred) */}
<p className="text-left">Standard text</p>

{/* Center-aligned (headings, empty states) */}
<h1 className="text-center">Page Title</h1>

{/* Right-aligned (metrics, numbers) */}
<td className="text-right">$1,234</td>

{/* Justified (avoid - creates uneven spacing) */}
<p className="text-justify">❌ Avoid</p>
```

---

### Content Justification

```tsx
{/* Space between (header pattern) */}
<header className="flex items-center justify-between">
  <Logo />
  <UserMenu />
</header>

{/* Center (hero sections) */}
<div className="flex items-center justify-center min-h-screen">
  <Hero />
</div>

{/* End (actions) */}
<footer className="flex justify-end gap-2">
  <Button variant="outline">Cancel</Button>
  <Button>Save</Button>
</footer>
```

---

## Layout Anti-Patterns

### ❌ DON'T: Inconsistent Padding
```tsx
<section className="p-4">
  <div className="p-6">
    <div className="p-3">
      {/* Random padding values */}
    </div>
  </div>
</section>
```

### ✅ DO: Use spacing scale
```tsx
<section className="p-6">
  <div className="space-y-4">
    <Card />
    <Card />
  </div>
</section>
```

---

### ❌ DON'T: Break Grid Alignment
```tsx
<div className="grid grid-cols-4">
  <div>Card 1</div>
  <div className="col-span-2">Card 2</div>  {/* Breaks grid */}
  <div>Card 3</div>
</div>
```

### ✅ DO: Maintain grid structure
```tsx
<div className="grid grid-cols-4 gap-6">
  <Card />
  <Card />
  <Card />
  <Card />
</div>
```

---

### ❌ DON'T: Fixed Widths
```tsx
<div style={{ width: '500px' }}>
  {/* Doesn't adapt to screen size */}
</div>
```

### ✅ DO: Use responsive units
```tsx
<div className="w-full max-w-3xl mx-auto">
  {/* Adapts to container */}
</div>
```

---

## Layout Checklist

### Pre-Implementation:
- [ ] Is grid system chosen (12-column or semantic)?
- [ ] Are spacing values from design system scale?
- [ ] Is mobile layout designed first?
- [ ] Are breakpoint behaviors defined?
- [ ] Is max-width appropriate for content type?

### Post-Implementation:
- [ ] Does layout work at 375px (iPhone SE)?
- [ ] Does layout work at 1920px (large desktop)?
- [ ] Are all breakpoints tested (xs, sm, md, lg, xl, 2xl)?
- [ ] Is horizontal scroll prevented at all sizes?
- [ ] Are touch targets 44px minimum on mobile?

---

## Related Documentation

- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **Visual Hierarchy:** `.agent-os/instructions/design/visual-hierarchy.md`
- **Component Usage:** `.agent-os/instructions/design/component-usage.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
