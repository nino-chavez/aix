# Visual Design Laws & Gestalt Principles

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all UI design and implementation
**Applies to:** Designers, engineers implementing visual layouts

## Purpose

This document defines the fundamental visual design principles governing AIQ's interface. These laws—rooted in cognitive psychology and visual perception—ensure consistency, clarity, and usability across all screens.

**Key Insight:** The human brain processes visual information in predictable ways. By aligning our design with these natural patterns, we reduce cognitive load and improve comprehension.

---

## The Gestalt Principles

### 1. Law of Proximity

**Principle:** Elements that are close together are perceived as related. Distance implies separation.

#### AIQ Implementation:

**Related Elements (Close Spacing):**
```tsx
{/* Metric label + value: gap-2 (8px) */}
<div className="flex flex-col gap-2">
  <span className="text-body-sm text-muted-foreground">Visibility Score</span>
  <span className="text-metric-xl text-brand-500">68/100</span>
</div>

{/* Icon + label: gap-1 (4px) */}
<div className="flex items-center gap-1">
  <TrendingUp className="h-3 w-3" />
  <span>+12%</span>
</div>
```

**Unrelated Sections (Wide Spacing):**
```tsx
{/* Separate cards: gap-6 (24px) */}
<div className="grid grid-cols-3 gap-6">
  <MetricCard />
  <MetricCard />
  <MetricCard />
</div>

{/* Page sections: gap-12 (48px) or mt-12 */}
<section className="mb-12">
  <h2>AEO Readiness Score</h2>
  {/* Content */}
</section>

<section className="mb-12">
  <h2>Competitive Benchmarks</h2>
  {/* Completely different content */}
</section>
```

#### Spacing Scale Decision Matrix:

| Relationship | Spacing | Use Case |
|--------------|---------|----------|
| **Intimate** (same concept) | `gap-1` (4px) | Icon + text, badge + label |
| **Close** (related data) | `gap-2` (8px) | Label + value, primary + secondary text |
| **Related** (grouped items) | `gap-4` (16px) | Form fields, list items, card content |
| **Separate** (distinct groups) | `gap-6` (24px) | Between cards, between sections |
| **Isolated** (unrelated content) | `gap-8` to `gap-12` (32-48px) | Between major page sections |

#### Common Mistakes:

❌ **Too close (unrelated items feel grouped):**
```tsx
<div className="flex gap-2">
  <MetricCard label="Citations" value="142" />
  <MetricCard label="Cost" value="$1,234" />
</div>
```
**Problem:** Users will think citations and cost are related (they're not).

✅ **Correct spacing (clearly separate concepts):**
```tsx
<div className="grid grid-cols-2 gap-6">
  <MetricCard label="Citations" value="142" />
  <MetricCard label="Cost" value="$1,234" />
</div>
```

---

### 2. Law of Similarity

**Principle:** Elements that look similar are perceived as related or belonging to the same group.

#### AIQ Implementation:

**Visual Similarity Signals:**

**1. Color Similarity (Semantic Grouping)**
```tsx
{/* All error states: semantic-error color */}
<Badge variant="destructive">Critical (0-25)</Badge>
<Alert variant="destructive">Assessment failed</Alert>
<Button variant="destructive">Delete Client</Button>

{/* All success states: semantic-success color */}
<Badge variant="success">Excellent (76-100)</Badge>
<Alert variant="success">Assessment complete!</Alert>
<TrendingUp className="text-semantic-success" />
```

**2. Shape Similarity (Component Consistency)**
```tsx
{/* All cards: same border radius, padding, shadow */}
<Card className="rounded-xl border border-border bg-card p-6 shadow-sm">
  {/* Content */}
</Card>

{/* All buttons: consistent border radius */}
<Button className="rounded-lg px-4 py-2">
  Primary Action
</Button>
```

**3. Size Similarity (Hierarchy)**
```tsx
{/* All page titles: text-heading-xl */}
<h1 className="text-heading-xl font-semibold">Assessments</h1>
<h1 className="text-heading-xl font-semibold">Benchmarks</h1>
<h1 className="text-heading-xl font-semibold">Reports</h1>

{/* All card titles: text-heading-md */}
<CardTitle className="text-heading-md">Visibility Score</CardTitle>
<CardTitle className="text-heading-md">Content Readiness</CardTitle>
```

**4. Typography Similarity (Content Type)**
```tsx
{/* All metrics: font-mono */}
<span className="text-metric-xl font-mono">68/100</span>
<span className="text-metric-xl font-mono">$1,234</span>
<span className="text-metric-xl font-mono">+12%</span>

{/* All body text: font-sans */}
<p className="text-body-md font-sans">Description text</p>
```

#### Similarity Pattern Guidelines:

| Visual Element | Purpose | Consistency Rule |
|----------------|---------|------------------|
| **Border radius** | Component type | All cards `rounded-xl`, all buttons `rounded-lg` |
| **Padding** | Component type | All cards `p-6`, all buttons `px-4 py-2` |
| **Font family** | Content type | Metrics `font-mono`, text `font-sans` |
| **Color** | Semantic state | Success green, error red, warning amber |
| **Size** | Hierarchy level | H1 `text-heading-xl`, H2 `text-heading-lg` |

---

### 3. Law of Continuity

**Principle:** The eye follows lines, curves, and sequences. Guide users through content with visual flow.

#### AIQ Implementation:

**1. Z-Pattern (Dashboard Scanning)**
```
Start → → → End
  ↓         ↓
  Middle    Action
```

Example layout:
```tsx
<div>
  {/* Top-left: Logo (start) */}
  <header className="flex items-center justify-between">
    <Logo />
    {/* Top-right: User menu (end of first line) */}
    <UserMenu />
  </header>

  {/* Middle-left: Primary content */}
  <main>
    <h1>AEO Readiness Score</h1>
    <MetricsGrid />
  </main>

  {/* Bottom-right: Primary action */}
  <div className="flex justify-end">
    <Button>Run New Assessment</Button>
  </div>
</div>
```

**2. F-Pattern (Reading Content)**
```
████████████    (Horizontal scan)
████
██████████      (Horizontal scan)
███
██
█
```

Example (assessment detail page):
```tsx
<article>
  {/* Horizontal 1: Title + key info */}
  <header className="flex items-center justify-between mb-6">
    <h1 className="text-heading-xl">Client Assessment</h1>
    <Badge>68/100</Badge>
  </header>

  {/* Vertical scan down left side */}
  <div className="space-y-6">
    {/* Horizontal 2: Section heading + summary */}
    <section>
      <h2 className="text-heading-md">Visibility Score</h2>
      <p>28/100 - Critical improvement needed</p>
    </section>

    {/* Vertical continues... */}
    <section>
      <h2 className="text-heading-md">Content Readiness</h2>
      <p>51/100 - Moderate performance</p>
    </section>
  </div>
</article>
```

**3. Visual Flow Lines (Connecting Elements)**
```tsx
{/* Timeline: visual line connects steps */}
<div className="relative">
  {/* Vertical line */}
  <div className="absolute left-4 top-0 bottom-0 w-px bg-border" />

  {/* Steps along the line */}
  <div className="relative space-y-6 pl-10">
    <TimelineStep icon={<CheckCircle />} label="Assessment Created" />
    <TimelineStep icon={<Clock />} label="Queries Running" />
    <TimelineStep icon={<Circle />} label="Report Generated" />
  </div>
</div>
```

---

### 4. Law of Closure

**Principle:** The brain completes incomplete shapes and patterns. Use this to create clean, minimal designs.

#### AIQ Implementation:

**1. Implied Containers (No Borders)**
```tsx
{/* Instead of heavy borders, use subtle background colors */}
<div className="bg-card p-6 rounded-xl">
  {/* Content */}
</div>

{/* Brain "closes" the container even without explicit border */}
```

**2. Dotted/Dashed Borders (Suggestions)**
```tsx
{/* Empty state: suggests droppable area */}
<div className="border-2 border-dashed border-border rounded-xl p-12">
  <p>Drag and drop files here</p>
</div>
```

**3. Partial Outlines (Focus States)**
```tsx
{/* Focus ring: doesn't need to be complete circle */}
<button className="focus:ring-2 focus:ring-brand-500 focus:ring-offset-2">
  {/* Ring suggests focus without fully enclosing */}
</button>
```

---

### 5. Law of Figure-Ground

**Principle:** The brain distinguishes objects (figure) from background (ground). Create clear separation.

#### AIQ Implementation:

**1. Layered Backgrounds**
```css
/* Layer 1: Page background */
--background: #0D0D0D  (darkest)

/* Layer 2: Card background */
--card: #1A1A1A  (lighter)

/* Layer 3: Hover/active states */
--card-hover: #2D2D2D  (lightest)
```

Example:
```tsx
<body className="bg-background">
  <Card className="bg-card hover:bg-card-hover">
    {/* Card is clearly "figure", page is "ground" */}
  </Card>
</body>
```

**2. Shadows (Depth Cues)**
```tsx
{/* Subtle shadow elevates card from background */}
<Card className="shadow-sm hover:shadow-xl">
  {/* Content */}
</Card>

{/* Modal: strong shadow + backdrop blur creates clear separation */}
<Dialog>
  <DialogOverlay className="bg-black/50 backdrop-blur-sm" />
  <DialogContent className="shadow-2xl">
    {/* Modal is clearly "figure", page behind is "ground" */}
  </DialogContent>
</Dialog>
```

**3. Contrast (Color Separation)**
```tsx
{/* High contrast: white text on dark background */}
<div className="bg-background text-foreground">
  {/* Text is clearly "figure" */}
</div>

{/* Low contrast: muted text recedes to "ground" */}
<span className="text-muted-foreground">
  {/* Supporting info, less prominent */}
</span>
```

---

### 6. Law of Common Region

**Principle:** Elements within a bounded area are perceived as grouped.

#### AIQ Implementation:

**1. Cards (Clear Boundaries)**
```tsx
{/* Border creates explicit region */}
<Card className="border border-border rounded-xl p-6">
  <CardTitle>Visibility Score</CardTitle>
  <CardContent>
    {/* Everything inside is grouped */}
  </CardContent>
</Card>
```

**2. Background Color Regions**
```tsx
{/* Alternating row colors group table data */}
<table>
  <tbody>
    <tr className="bg-card">
      <td>Row 1</td>
    </tr>
    <tr className="bg-card-hover">
      <td>Row 2</td>
    </tr>
  </tbody>
</table>
```

**3. Whitespace Regions (Implicit Boundaries)**
```tsx
{/* Generous padding creates implicit region */}
<section className="py-12 px-6">
  <h2>Section Title</h2>
  <p>Content within the padded region is grouped</p>
</section>
```

---

## Visual Hierarchy Principles

### 1. Size Creates Hierarchy

**Principle:** Larger elements are perceived as more important.

#### AIQ Size Scale (Importance Order):

```tsx
// 1. MOST IMPORTANT: Overall AEO Score
<span className="text-metric-2xl">68/100</span>  // 48px

// 2. VERY IMPORTANT: Dimension Scores
<span className="text-metric-xl">28/100</span>   // 36px

// 3. IMPORTANT: Page Titles
<h1 className="text-heading-xl">Assessments</h1> // 36px

// 4. SECONDARY: Section Titles
<h2 className="text-heading-md">Recent Activity</h2> // 24px

// 5. BODY: Primary Content
<p className="text-body-md">Description text</p> // 16px

// 6. TERTIARY: Supporting Info
<span className="text-body-sm text-muted-foreground">Last updated</span> // 14px
```

#### Decision Matrix:

| Element Type | Size Class | Font Size | When to Use |
|--------------|-----------|-----------|-------------|
| **Hero metric** | `text-metric-2xl` | 48px | Overall scores (0-100) |
| **Sub-metric** | `text-metric-xl` | 36px | Dimension scores, KPIs |
| **Page title** | `text-heading-xl` | 36px | Top-level page headings |
| **Section heading** | `text-heading-md` | 24px | Card titles, section titles |
| **Body text** | `text-body-md` | 16px | Paragraphs, descriptions |
| **Supporting info** | `text-body-sm` | 14px | Labels, timestamps, footnotes |
| **Fine print** | `text-body-xs` | 12px | Legal text, tooltips |

---

### 2. Weight Creates Hierarchy

**Principle:** Bolder text demands more attention.

#### AIQ Weight Scale:

```tsx
// STRONGEST: Bold metrics
<span className="font-bold">68/100</span>         // 700

// STRONG: Semibold headings
<h2 className="font-semibold">Section Title</h2> // 600

// MEDIUM: Medium emphasis
<span className="font-medium">Label</span>       // 500

// NORMAL: Body text
<p className="font-normal">Body text</p>         // 400

// LIGHT: De-emphasized text
<span className="font-light text-muted-foreground">Muted</span> // 300
```

#### Weight Decision Matrix:

| Element | Weight | When to Use |
|---------|--------|-------------|
| **Metrics** | `font-bold` (700) | Numbers that need to stand out |
| **Headings** | `font-semibold` (600) | Page/section titles |
| **Labels** | `font-medium` (500) | Form labels, card labels |
| **Body** | `font-normal` (400) | Default text |
| **Muted** | `font-light` (300) | Supporting info (rarely used) |

---

### 3. Color Creates Hierarchy

**Principle:** High-contrast colors attract attention. Low-contrast colors recede.

#### AIQ Color Hierarchy:

**1. Primary Focus (Highest Contrast)**
```tsx
<h1 className="text-foreground">  // #FFFFFF on #0D0D0D = 21:1 ratio
  Primary Heading
</h1>
```

**2. Secondary Focus (Medium Contrast)**
```tsx
<p className="text-muted-foreground">  // #A3A3A3 on #0D0D0D = 7.1:1 ratio
  Supporting text
</p>
```

**3. Tertiary Focus (Lower Contrast)**
```tsx
<span className="text-muted-foreground opacity-70">  // ~5:1 ratio
  Timestamps, fine print
</span>
```

#### Color Emphasis Patterns:

| Purpose | Color | Contrast | When to Use |
|---------|-------|----------|-------------|
| **Primary content** | `text-foreground` | 21:1 | Headings, body text |
| **Interactive elements** | `text-brand-500` | 5.2:1 | Links, primary CTAs |
| **Success states** | `text-semantic-success` | 4.8:1 | Positive metrics, confirmations |
| **Warning states** | `text-semantic-warning` | 6.2:1 | Cautions, opportunities |
| **Error states** | `text-semantic-error` | 5.1:1 | Critical issues, failures |
| **Supporting info** | `text-muted-foreground` | 7.1:1 | Labels, timestamps |
| **Disabled states** | `text-muted-foreground opacity-50` | 3.5:1 | Inactive elements |

---

### 4. Position Creates Hierarchy

**Principle:** Top-left is most important (in Western layouts). Bottom-right is least important.

#### AIQ Positional Hierarchy:

**Standard Page Layout:**
```
┌─────────────────────────────┐
│ 1. Logo/Nav (top-left)      │  ← Most important
│                      3. User │  ← Tertiary
├─────────────────────────────┤
│ 2. Page Title               │  ← Very important
│    + Primary Action (right) │
├─────────────────────────────┤
│ 4. Main Content             │  ← Primary focus
│    (left-aligned)           │
│                             │
│                5. Secondary │  ← Supporting info
│                   (sidebar) │
├─────────────────────────────┤
│ 6. Footer / Fine Print      │  ← Least important
└─────────────────────────────┘
```

**Position Decision Matrix:**

| Zone | Importance | What Goes Here |
|------|-----------|----------------|
| **Top-left** | Highest | Logo, back button, primary nav |
| **Top-center** | High | Page title, hero metric |
| **Top-right** | Medium | User menu, secondary actions |
| **Center-left** | High | Main content, primary data |
| **Center-right** | Medium | Sidebars, filters, supporting info |
| **Bottom-left** | Low | Pagination, secondary nav |
| **Bottom-right** | Low | Tertiary actions, help links |

---

### 5. Whitespace Creates Hierarchy

**Principle:** Elements surrounded by more whitespace are perceived as more important.

#### AIQ Whitespace Strategy:

**1. Hero Metric (Maximum Whitespace)**
```tsx
<div className="py-12 text-center">
  <span className="text-metric-2xl font-mono">68/100</span>
  {/* Generous padding isolates and emphasizes score */}
</div>
```

**2. Section Titles (Moderate Whitespace)**
```tsx
<section className="mt-12 mb-6">
  <h2 className="text-heading-xl">Competitive Benchmarks</h2>
  {/* Space above and below creates breathing room */}
</section>
```

**3. Compact Lists (Minimal Whitespace)**
```tsx
<ul className="space-y-2">
  <li>Item 1</li>
  <li>Item 2</li>
  <li>Item 3</li>
  {/* Tight spacing de-emphasizes, good for secondary info */}
</ul>
```

---

## Visual Rhythm & Consistency

### 1. Vertical Rhythm (Spacing Scale)

**Principle:** Consistent vertical spacing creates visual harmony.

#### AIQ Vertical Spacing Pattern:

```tsx
<div className="space-y-2">   {/* Intimate: 8px */}
  <Label>Score</Label>
  <Value>68/100</Value>
</div>

<div className="space-y-4">   {/* Related: 16px */}
  <MetricCard />
  <MetricCard />
</div>

<div className="space-y-6">   {/* Separate: 24px */}
  <Section />
  <Section />
</div>

<div className="space-y-12">  {/* Isolated: 48px */}
  <MajorSection />
  <MajorSection />
</div>
```

**Spacing Rhythm Rule:**
- Use multiples of 4px or 8px for consistency
- Avoid arbitrary values like 13px, 17px, 23px

---

### 2. Horizontal Rhythm (Grid System)

**Principle:** Align elements to a consistent grid for visual order.

#### AIQ Grid Patterns:

**12-Column Grid (Standard):**
```tsx
<div className="grid grid-cols-12 gap-6">
  {/* 1/3 width */}
  <aside className="col-span-4">Sidebar</aside>

  {/* 2/3 width */}
  <main className="col-span-8">Content</main>
</div>
```

**4-Column Grid (Dashboards):**
```tsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
  <MetricCard /> <MetricCard /> <MetricCard /> <MetricCard />
</div>
```

---

## Visual Emphasis Techniques

### 1. Contrast (Most Powerful)

**High Contrast = Maximum Attention:**
```tsx
<div className="bg-background p-12">
  {/* White on black: 21:1 contrast */}
  <h1 className="text-foreground text-heading-xl">
    Critical Alert
  </h1>
</div>
```

---

### 2. Isolation (Very Powerful)

**Surround with Whitespace:**
```tsx
<div className="py-12 text-center">
  {/* Only element in this space → draws all attention */}
  <Button size="lg">Run Assessment</Button>
</div>
```

---

### 3. Color Accent (Powerful)

**Single Bright Color in Neutral Field:**
```tsx
<div className="space-y-4">
  <p className="text-muted-foreground">Step 1: Configure</p>
  <p className="text-muted-foreground">Step 2: Review</p>
  <p className="text-brand-500 font-semibold">→ Step 3: Execute</p>  {/* Only colored item */}
  <p className="text-muted-foreground">Step 4: Analyze</p>
</div>
```

---

### 4. Motion (Powerful, Use Sparingly)

**Animation Draws Attention:**
```tsx
<motion.div
  animate={{ scale: [1, 1.05, 1] }}
  transition={{ repeat: Infinity, duration: 2 }}
>
  <Badge variant="error">Action Required</Badge>
</motion.div>
```

**⚠️ Warning:** Overuse of motion is distracting. Reserve for critical alerts only.

---

## Anti-Patterns to Avoid

### ❌ Inconsistent Spacing
```tsx
<div className="space-y-3">   {/* 12px */}
  <Card />
</div>
<div className="space-y-5">   {/* 20px - inconsistent! */}
  <Card />
</div>
```
**Fix:** Use standard spacing scale (`space-y-4` or `space-y-6`).

---

### ❌ Too Many Focal Points
```tsx
<div>
  <h1 className="text-heading-xl text-brand-500">Title</h1>
  <p className="text-body-lg text-semantic-warning">Alert text</p>
  <Button size="lg" variant="destructive">Delete</Button>
  {/* Everything is screaming for attention! */}
</div>
```
**Fix:** One primary focal point per screen section.

---

### ❌ Poor Contrast Hierarchy
```tsx
<h1 className="text-muted-foreground">Page Title</h1>  {/* Too subtle */}
<p className="text-foreground font-bold">Body text</p>  {/* Too prominent */}
```
**Fix:** Headings should be highest contrast, body text moderate contrast.

---

### ❌ Ignoring Visual Weight
```tsx
{/* Both same size, user can't tell which is more important */}
<span className="text-body-md">Overall Score: 68</span>
<span className="text-body-md">Last updated: 2 hours ago</span>
```
**Fix:** Use size/weight hierarchy:
```tsx
<span className="text-metric-xl font-bold">68/100</span>
<span className="text-body-sm text-muted-foreground">Updated 2h ago</span>
```

---

## Validation Checklist

### Pre-Implementation:
- [ ] Proximity: Related items grouped with appropriate spacing?
- [ ] Similarity: Consistent visual treatment for similar elements?
- [ ] Continuity: Visual flow guides user through content?
- [ ] Figure-ground: Clear separation between content and background?
- [ ] Size hierarchy: Most important elements largest?
- [ ] Color hierarchy: High contrast for primary content?
- [ ] Position hierarchy: Top-left reserved for most important?
- [ ] Whitespace: Adequate breathing room around key elements?

### Post-Implementation:
- [ ] Visual hierarchy tested: Can users identify most important element in <2s?
- [ ] Consistency verified: Similar elements look and behave the same?
- [ ] Spacing verified: Using standard scale (4px, 8px, 16px, 24px, 48px)?
- [ ] Contrast ratios pass WCAG AA (4.5:1 minimum)?

---

## Related Documentation

- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **Information Architecture:** `.agent-os/instructions/design/information-architecture.md`
- **Component Guidelines:** `.agent-os/instructions/design/component-usage.md`
- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
**Feedback:** Report visual hierarchy issues to design team
