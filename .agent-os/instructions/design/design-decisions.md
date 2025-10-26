# Size, Shape, and Color Decision Framework

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all design decisions
**Applies to:** Designers and engineers making visual design choices

## Purpose

This document provides clear decision trees for when to use size, shape, and color in AIQ's interface. These are the three primary visual variables that communicate meaning, hierarchy, and state.

**Key Principle:** Every visual choice must have a reason. "It looks nice" is not sufficient—we design intentionally to support user goals.

---

## When to Use SIZE

### Size Communicates Importance

**Principle:** Larger = more important. Use size to establish hierarchy.

---

### SIZE Decision Tree

```
Is this element a metric/number?
├─ YES → Is it the PRIMARY score (overall AEO 0-100)?
│         ├─ YES → text-metric-2xl (48px)
│         └─ NO → Is it a dimension score?
│                 ├─ YES → text-metric-xl (36px)
│                 └─ NO → text-metric-lg (24px) for supporting metrics
│
└─ NO → Is this element a heading?
          ├─ YES → What level?
          │        ├─ Page title → text-heading-xl (36px)
          │        ├─ Section title → text-heading-md (24px)
          │        └─ Card title → text-heading-sm (20px)
          │
          └─ NO → Is this body content?
                   ├─ YES → What emphasis?
                   │        ├─ Primary → text-body-md (16px)
                   │        ├─ Secondary → text-body-sm (14px)
                   │        └─ Tertiary → text-body-xs (12px)
                   │
                   └─ NO → Is this a button?
                            ├─ Primary action → size="lg" (44px height)
                            ├─ Secondary → size="default" (40px height)
                            └─ Tertiary → size="sm" (36px height)
```

---

### SIZE Usage Matrix

| Element Type | Size | When to Use | Example |
|-------------|------|-------------|---------|
| **Hero metric** | `text-metric-2xl` (48px) | Overall AEO score (0-100) only | `<span className="text-metric-2xl">68/100</span>` |
| **Primary metric** | `text-metric-xl` (36px) | Dimension scores, key KPIs | `<span className="text-metric-xl">28/100</span>` |
| **Secondary metric** | `text-metric-lg` (24px) | Supporting metrics, chart labels | `<span className="text-metric-lg">$1,234</span>` |
| **Page title** | `text-heading-xl` (36px) | Top-level page heading | `<h1 className="text-heading-xl">Assessments</h1>` |
| **Section title** | `text-heading-md` (24px) | Card titles, major sections | `<h2 className="text-heading-md">Visibility Score</h2>` |
| **Subsection title** | `text-heading-sm` (20px) | Minor sections, card subtitles | `<h3 className="text-heading-sm">Recent Activity</h3>` |
| **Body text** | `text-body-md` (16px) | Default paragraph text | `<p className="text-body-md">Description...</p>` |
| **Small text** | `text-body-sm` (14px) | Labels, timestamps, captions | `<span className="text-body-sm">Updated 2h ago</span>` |
| **Fine print** | `text-body-xs` (12px) | Legal text, tooltips | `<span className="text-body-xs">Terms apply</span>` |

---

### SIZE Anti-Patterns

❌ **WRONG: Arbitrary sizes**
```tsx
<h1 className="text-[37px]">Page Title</h1>  // Not on scale
```

✅ **CORRECT: Use design system scale**
```tsx
<h1 className="text-heading-xl">Page Title</h1>  // 36px from scale
```

---

❌ **WRONG: Inconsistent hierarchy**
```tsx
<h1 className="text-body-lg">Page Title</h1>       // Too small
<p className="text-heading-xl">Body text</p>       // Too large
```

✅ **CORRECT: Appropriate sizes**
```tsx
<h1 className="text-heading-xl">Page Title</h1>    // Largest
<p className="text-body-md">Body text</p>          // Smaller
```

---

## When to Use SHAPE

### Shape Communicates Component Type & Interaction

**Principle:** Consistent shapes create visual patterns that users learn. Different shapes signal different behaviors.

---

### SHAPE Decision Tree

```
What type of element is this?
├─ Container (card, panel, modal)?
│  ├─ Primary container (card) → rounded-xl (12px)
│  ├─ Modal/dialog → rounded-2xl (16px)
│  └─ Nested container → rounded-lg (8px)
│
├─ Interactive element (button, input)?
│  ├─ Button → rounded-lg (8px)
│  ├─ Input field → rounded-md (6px)
│  └─ Badge/tag → rounded-md (6px)
│
├─ Data visualization?
│  ├─ Bar chart → rounded corners on bars (4px)
│  ├─ Progress bar → rounded-full (9999px)
│  └─ Avatar → rounded-full (9999px)
│
└─ Divider/separator?
   └─ Border → 1px solid (no radius)
```

---

### SHAPE Usage Matrix

| Element | Border Radius | When to Use | Example |
|---------|--------------|-------------|---------|
| **Cards** | `rounded-xl` (12px) | Primary content containers | `<Card className="rounded-xl">` |
| **Modals** | `rounded-2xl` (16px) | Dialogs, large overlays | `<Dialog className="rounded-2xl">` |
| **Buttons** | `rounded-lg` (8px) | All interactive buttons | `<Button className="rounded-lg">` |
| **Inputs** | `rounded-md` (6px) | Text fields, selects | `<Input className="rounded-md">` |
| **Badges** | `rounded-md` (6px) | Small labels, status indicators | `<Badge className="rounded-md">` |
| **Tags** | `rounded-full` (pill) | Removable tags, chips | `<Tag className="rounded-full">` |
| **Avatars** | `rounded-full` | User photos, icons | `<Avatar className="rounded-full">` |
| **Progress bars** | `rounded-full` | Loading bars, progress indicators | `<Progress className="rounded-full">` |
| **Sharp corners** | `rounded-none` | Tables, borders (rare) | `<table className="rounded-none">` |

---

### SHAPE Consistency Patterns

**All cards share same radius:**
```tsx
<Card className="rounded-xl">Metric Card</Card>
<Card className="rounded-xl">Chart Card</Card>
<Card className="rounded-xl">Table Card</Card>
```

**All buttons share same radius:**
```tsx
<Button className="rounded-lg">Primary</Button>
<Button variant="secondary" className="rounded-lg">Secondary</Button>
<Button variant="outline" className="rounded-lg">Outline</Button>
```

---

### SHAPE Anti-Patterns

❌ **WRONG: Inconsistent radii**
```tsx
<Card className="rounded-xl">Card 1</Card>
<Card className="rounded-lg">Card 2</Card>  // Different radius!
<Card className="rounded-2xl">Card 3</Card> // Different again!
```

✅ **CORRECT: Consistent radii**
```tsx
<Card className="rounded-xl">Card 1</Card>
<Card className="rounded-xl">Card 2</Card>
<Card className="rounded-xl">Card 3</Card>
```

---

❌ **WRONG: Mixing pill and rounded on similar elements**
```tsx
<Badge className="rounded-full">Status</Badge>    // Pill
<Badge className="rounded-md">Status</Badge>      // Rounded
```

✅ **CORRECT: Consistent badge shape**
```tsx
<Badge className="rounded-md">Status 1</Badge>
<Badge className="rounded-md">Status 2</Badge>
```

---

## When to Use COLOR

### Color Communicates Meaning, State, and Category

**Principle:** Color is the most powerful visual variable. Use it intentionally, not decoratively.

---

### COLOR Decision Tree

```
What is the purpose of this color?
├─ Semantic meaning (success, warning, error)?
│  ├─ Success/positive → text-semantic-success (#10B981)
│  ├─ Warning/caution → text-semantic-warning (#F59E0B)
│  ├─ Error/critical → text-semantic-error (#EF4444)
│  └─ Info/neutral → text-semantic-info (#3B82F6)
│
├─ Brand/identity?
│  ├─ Primary action → bg-brand-500 (#5B7CFF)
│  ├─ Link/interactive → text-brand-500
│  └─ Hover state → bg-brand-600 (#4B65D6)
│
├─ Hierarchy/emphasis?
│  ├─ Primary content → text-foreground (white)
│  ├─ Secondary content → text-muted-foreground (gray)
│  └─ Disabled/inactive → text-muted-foreground opacity-50
│
├─ Data visualization?
│  ├─ Single series → chart-1 (brand blue)
│  ├─ Multiple series → chart-1 through chart-8 (distinct hues)
│  └─ Heatmap → gradient (semantic-error → semantic-warning → semantic-success)
│
└─ Background/container?
   ├─ Page background → bg-background (#0D0D0D)
   ├─ Card background → bg-card (#1A1A1A)
   └─ Hover state → bg-card-hover (#2D2D2D)
```

---

### COLOR Usage Matrix: Semantic Colors

**When to Use Semantic Colors:**

| Color | Tailwind Class | Hex | When to Use | Example |
|-------|---------------|-----|-------------|---------|
| **Success** | `text-semantic-success` | #10B981 | Positive metrics, confirmations, growth | Score 76-100, "+12% growth" |
| **Warning** | `text-semantic-warning` | #F59E0B | Cautions, opportunities, moderate issues | Score 26-50, "Needs improvement" |
| **Error** | `text-semantic-error` | #EF4444 | Critical issues, failures, declines | Score 0-25, "Assessment failed" |
| **Info** | `text-semantic-info` | #3B82F6 | Neutral information, tips | "Learn more", informational alerts |

**Semantic Color Decision Tree:**

```
What is the AEO score range?
├─ 76-100 → semantic-success (green)
├─ 51-75 → brand-500 (blue)
├─ 26-50 → semantic-warning (amber)
└─ 0-25 → semantic-error (red)
```

Example:
```tsx
function ScoreBadge({ score }: { score: number }) {
  if (score >= 76) return <Badge variant="success">Excellent</Badge>
  if (score >= 51) return <Badge variant="default">Good</Badge>
  if (score >= 26) return <Badge variant="warning">Needs Improvement</Badge>
  return <Badge variant="destructive">Critical</Badge>
}
```

---

### COLOR Usage Matrix: Brand Colors

**When to Use Brand Color (#5B7CFF):**

| Element | Tailwind Class | When to Use | Example |
|---------|---------------|-------------|---------|
| **Primary CTA** | `bg-brand-500 hover:bg-brand-600` | Main action buttons | "Run Assessment", "Generate Report" |
| **Links** | `text-brand-500 hover:underline` | Hyperlinks, clickable text | "View details", "Learn more" |
| **Focus states** | `focus:ring-brand-500` | Keyboard navigation | All interactive elements |
| **Active nav** | `text-brand-500 border-b-brand-500` | Current page indicator | Active navigation item |
| **Good scores** | `text-brand-500` | Scores in 51-75 range | AEO dimension score: 68/100 |

**Brand Color Anti-Pattern:**

❌ **WRONG: Using brand color for data visualization**
```tsx
<Badge className="bg-brand-500">Status: Active</Badge>  // Confusing
```

✅ **CORRECT: Use semantic colors for status**
```tsx
<Badge variant="success">Status: Active</Badge>  // Clear meaning
```

---

### COLOR Usage Matrix: Neutral Colors

**When to Use Neutral Grays:**

| Color | Tailwind Class | Hex | When to Use | Example |
|-------|---------------|-----|-------------|---------|
| **Primary text** | `text-foreground` | #FFFFFF | Headlines, body text, key info | All main content |
| **Secondary text** | `text-muted-foreground` | #A3A3A3 | Labels, supporting info | "Last updated", field labels |
| **Disabled text** | `text-muted-foreground opacity-50` | #6B6B6B | Inactive states | Disabled button text |
| **Borders** | `border-border` | rgba(255,255,255,0.1) | Dividers, card borders | Card outlines |
| **Backgrounds** | `bg-card` | #1A1A1A | Card backgrounds | All card components |

---

### COLOR Usage Matrix: Chart Colors

**When to Use Chart Colors:**

| Scenario | Colors to Use | Example |
|----------|--------------|---------|
| **Single data series** | `chart-1` (brand blue) | Bar chart showing citations over time |
| **2-3 series** | `chart-1`, `chart-2`, `chart-3` | Comparing 3 competitors |
| **4+ series** | `chart-1` through `chart-8` | Multi-provider comparison |
| **Positive/negative** | `semantic-success` / `semantic-error` | Profit/loss chart |
| **Heatmap** | Gradient: `semantic-error` → `semantic-warning` → `semantic-success` | Citation density by domain |

**Chart Color Example:**
```tsx
<BarChart data={data}>
  <Bar dataKey="claude" fill="chart-1" />     // #5B7CFF
  <Bar dataKey="gpt4" fill="chart-2" />       // #10B981
  <Bar dataKey="gemini" fill="chart-3" />     // #F59E0B
  <Bar dataKey="perplexity" fill="chart-4" /> // #EF4444
</BarChart>
```

---

### COLOR Decision Examples

#### Example 1: Button Color Choice

**Question:** What color should a "Delete Client" button be?

**Decision Process:**
1. Is this semantic? → YES (destructive action)
2. Is it success/warning/error? → Error (irreversible action)
3. Use `bg-destructive` (semantic-error)

**Result:**
```tsx
<Button variant="destructive">Delete Client</Button>
```

---

#### Example 2: Score Display Color

**Question:** What color should a score of 68/100 be?

**Decision Process:**
1. What's the score range? → 51-75 (Good)
2. Use brand color for "good" range
3. Use `text-brand-500`

**Result:**
```tsx
<span className="text-brand-500 text-metric-xl font-mono">68/100</span>
<Badge variant="default">Good</Badge>
```

---

#### Example 3: Navigation Link Color

**Question:** What color should navigation links be?

**Decision Process:**
1. Are they interactive? → YES
2. Are they brand elements? → YES (primary navigation)
3. Use `text-brand-500` for active, `text-muted-foreground` for inactive

**Result:**
```tsx
<NavLink
  className={cn(
    isActive ? "text-brand-500 font-semibold" : "text-muted-foreground"
  )}
>
  Assessments
</NavLink>
```

---

#### Example 4: Chart Color for LLM Comparison

**Question:** How to color bars for 4 LLM providers?

**Decision Process:**
1. Multiple data series? → YES (4 providers)
2. Semantic meaning? → NO (providers are categorical, not good/bad)
3. Use chart colors for categorical data
4. Use `chart-1` through `chart-4`

**Result:**
```tsx
<BarChart>
  <Bar dataKey="claude" fill="#5B7CFF" />     // chart-1
  <Bar dataKey="gpt4" fill="#10B981" />       // chart-2
  <Bar dataKey="gemini" fill="#F59E0B" />     // chart-3
  <Bar dataKey="perplexity" fill="#EF4444" /> // chart-4
</BarChart>
```

---

## Combined Decision Framework

### Real-World Scenario: Designing a Metric Card

**Question:** Design a card showing "Visibility Score: 28/100 (Critical)"

**Step 1: SIZE decisions**
- Card title: `text-heading-md` (section title)
- Score value: `text-metric-xl` (dimension score)
- Status label: `text-body-sm` (supporting info)

**Step 2: SHAPE decisions**
- Card container: `rounded-xl` (standard card)
- Status badge: `rounded-md` (small label)

**Step 3: COLOR decisions**
- Score (28 = 0-25 range): `text-semantic-error` (red)
- Status badge: `variant="destructive"` (red)
- Card border: `border-l-4 border-l-semantic-error` (accent border)

**Final Implementation:**
```tsx
<Card className="rounded-xl border-l-4 border-l-semantic-error">
  <CardHeader>
    <CardTitle className="text-heading-md flex items-center justify-between">
      <span>Visibility Score</span>
      <span className="text-metric-xl font-mono text-semantic-error">
        28/100
      </span>
    </CardTitle>
    <CardDescription className="flex items-center gap-2">
      <Badge variant="destructive" className="rounded-md text-body-sm">
        Critical
      </Badge>
      <span className="text-body-sm text-muted-foreground">
        Below industry average
      </span>
    </CardDescription>
  </CardHeader>
</Card>
```

---

## Anti-Patterns: Common Mistakes

### ❌ Using Random Sizes
```tsx
<h1 className="text-[29px]">Title</h1>  // Not on scale
```
**Fix:** Use design system scale: `text-heading-xl`

---

### ❌ Mixing Border Radii
```tsx
<Card className="rounded-xl">Card 1</Card>
<Card className="rounded-lg">Card 2</Card>  // Inconsistent!
```
**Fix:** All cards should be `rounded-xl`

---

### ❌ Using Brand Color for Data
```tsx
<Badge className="bg-brand-500">Status: Failed</Badge>  // Wrong color!
```
**Fix:** Use semantic color: `variant="destructive"`

---

### ❌ Insufficient Color Contrast
```tsx
<span className="text-muted-foreground">Important heading</span>  // Too subtle
```
**Fix:** Use `text-foreground` for important content

---

### ❌ Too Many Colors
```tsx
<div>
  <Badge className="bg-purple-500">Tag 1</Badge>
  <Badge className="bg-teal-500">Tag 2</Badge>
  <Badge className="bg-pink-500">Tag 3</Badge>
  {/* Visual chaos! */}
</div>
```
**Fix:** Use semantic colors or neutral gray

---

## Quick Reference Tables

### Size Quick Reference

| Element | Class | Size | Use For |
|---------|-------|------|---------|
| Hero metric | `text-metric-2xl` | 48px | Overall score |
| Dimension score | `text-metric-xl` | 36px | 4 dimension scores |
| Page title | `text-heading-xl` | 36px | Top-level heading |
| Section title | `text-heading-md` | 24px | Card titles |
| Body text | `text-body-md` | 16px | Paragraphs |
| Small text | `text-body-sm` | 14px | Labels |

---

### Shape Quick Reference

| Element | Class | Radius | Use For |
|---------|-------|--------|---------|
| Card | `rounded-xl` | 12px | Content containers |
| Button | `rounded-lg` | 8px | Interactive buttons |
| Input | `rounded-md` | 6px | Form fields |
| Badge | `rounded-md` | 6px | Status labels |
| Avatar | `rounded-full` | 9999px | User photos |

---

### Color Quick Reference

| Purpose | Class | Color | Use For |
|---------|-------|-------|---------|
| Success | `text-semantic-success` | Green | Positive metrics |
| Warning | `text-semantic-warning` | Amber | Cautions |
| Error | `text-semantic-error` | Red | Critical issues |
| Brand | `text-brand-500` | Blue | Primary actions |
| Primary | `text-foreground` | White | Main content |
| Secondary | `text-muted-foreground` | Gray | Supporting info |

---

## Validation Checklist

### Pre-Implementation:
- [ ] Size chosen from design system scale (not arbitrary)?
- [ ] Shape consistent with component type?
- [ ] Color has clear semantic meaning or brand purpose?
- [ ] Contrast ratio meets WCAG AA (4.5:1)?
- [ ] Decision documented (why this size/shape/color)?

### Post-Implementation:
- [ ] Visual hierarchy clear (most important elements largest)?
- [ ] Consistent patterns across similar components?
- [ ] Colors communicate meaning (not just decoration)?
- [ ] Accessible (keyboard navigation, screen readers)?

---

## Related Documentation

- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **Visual Hierarchy:** `.agent-os/instructions/design/visual-hierarchy.md`
- **Component Guidelines:** `.agent-os/instructions/design/component-usage.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
**Feedback:** Report design decision issues to design team
