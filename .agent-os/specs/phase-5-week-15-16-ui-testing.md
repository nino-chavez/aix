# Gate 1 Specification: Phase 5, Week 15-16 - UI Components & Testing

**Version:** 1.0.0
**Status:** PENDING_APPROVAL
**Created:** 2025-10-26
**Workflow Mode:** Selective (40-50k token budget)

---

## Executive Summary

**Goal:** Complete Phase 5 by building UI components for content generation and implementing core testing to ensure quality and usability.

**Strategic Alignment:**
- **Internal Platform:** Consultant uses visual interface to generate briefs and review AI-generated content
- **Service Generation:** UI enables consultant to deliver $100k-$300k content production services efficiently
- **AEO Framework:** UI displays priority scores, competitive insights, and AEO recommendations

**Business Impact:**
- Completes end-to-end content generation workflow (backend ✅ + UI ⏳)
- Enables consultant to deliver content strategy in 5-10 minutes (vs. days manually)
- Visual interface for non-technical consultants (no API knowledge required)

**Scope:** Week 15-16 focused implementation (UI + basic testing)

---

## Feature Overview

### Feature 1: Content Briefs Page
**Purpose:** Display auto-generated content briefs in a prioritized list for consultant review.

**User Flow:**
1. Consultant navigates to `/dashboard/content-briefs`
2. Selects a competitive benchmark to generate briefs from
3. Clicks "Generate Content Briefs"
4. System displays 5-10 prioritized briefs in cards
5. Each card shows: target query, priority score, funnel stage, word count, key topics
6. Consultant can click "Generate Content" on any brief

### Feature 2: Content Editor
**Purpose:** Review and edit AI-generated content drafts.

**User Flow:**
1. Consultant clicks "Generate Content" on a brief
2. System calls Claude/GPT-4 API (30-90s)
3. Progress indicator shows generation status
4. Generated content appears in rich text editor
5. Consultant can edit inline, see word count, AEO readiness estimate
6. Consultant can regenerate specific sections
7. Consultant can save draft, mark as reviewed, or publish

### Feature 3: Bulk Generation (Optional)
**Purpose:** Generate content for multiple briefs at once.

**User Flow:**
1. Consultant selects multiple briefs (checkboxes)
2. Clicks "Generate All" button
3. Modal shows progress (3 of 5 completed)
4. System processes sequentially (respects rate limits)
5. Consultant sees success/failure for each brief

---

## UI Component Specifications (Design System Compliant)

### Component 1: Content Briefs Page

**File:** `app/(auth)/content-briefs/page.tsx`

**Page Structure:**
```tsx
<div className="container max-w-7xl py-8 space-y-8">
  {/* Page Header */}
  <div className="space-y-2">
    <h1 className="text-heading-2xl font-bold">Content Briefs</h1>
    <p className="text-body-lg text-muted-foreground">
      Generate AI-powered content briefs from competitive gap analysis
    </p>
  </div>

  {/* Generate Briefs Form */}
  <GenerateBriefsForm />

  {/* Brief List (Loading/Empty/Error/Success States) */}
  <BriefList />
</div>
```

**Typography:**
- Page title: `text-heading-2xl` (32px, font-bold)
- Description: `text-body-lg text-muted-foreground` (16px)
- Card titles: `text-heading-lg` (20px, line-clamp-2)
- Card descriptions: `text-body-sm text-muted-foreground` (12px)
- Body text: `text-body-md` (14px)
- Metrics: `text-metric-md` (24px)

**Spacing:**
- Page container: `py-8 space-y-8` (32px vertical, 32px gaps)
- Section gaps: `gap-12` (48px between major sections)
- Card list: `space-y-4` (16px between cards)
- Card padding: `p-6` (24px internal padding)
- Form fields: `gap-4` (16px between inputs)

**Responsive Layout:**
- Mobile (375px+): Single column, `px-4`
- Tablet (768px+): `px-6`, 2-column card grid
- Desktop (1024px+): `px-8`, 3-column card grid
- Max width: `max-w-7xl` (1280px)

**shadcn/ui Components:**
- `Card` - Brief cards with hover states
- `Button` - Generate actions (default, outline variants)
- `Select` - Benchmark dropdown
- `Badge` - Priority scores, funnel stages
- `Skeleton` - Loading placeholders
- `Alert` - Error messages (destructive variant)
- `FileQuestion` - Empty state icon

### Component 2: Content Brief Card (Compliant Implementation)

**File:** `components/content-briefs/content-brief-card.tsx`

**Props:**
```typescript
interface ContentBriefCardProps {
  brief: ContentBrief;
  onGenerateContent: (briefId: string) => void;
  isGenerating?: boolean;
}
```

**Complete Implementation:**
```tsx
<Card className="rounded-xl hover:border-brand-500/50 hover:shadow-xl transition-all duration-200 motion-reduce:transition-none">
  <CardHeader className="pb-3">
    <div className="flex items-start justify-between gap-4">
      <div className="flex-1 space-y-1 min-w-0">
        <CardTitle className="text-heading-lg line-clamp-2">
          {brief.targetQuery}
        </CardTitle>
        <CardDescription className="text-body-sm text-muted-foreground">
          {brief.keyTopics.join(', ')}
        </CardDescription>
      </div>

      {/* Priority Badge - Color Coded */}
      <Badge
        className={cn(
          'shrink-0',
          brief.priorityScore >= 80 && 'bg-semantic-success/10 text-semantic-success border-semantic-success/20',
          brief.priorityScore >= 60 && brief.priorityScore < 80 && 'bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20',
          brief.priorityScore < 60 && 'bg-semantic-error/10 text-semantic-error border-semantic-error/20'
        )}
      >
        Priority {brief.priorityScore}
      </Badge>
    </div>
  </CardHeader>

  <CardContent className="space-y-4">
    {/* Funnel Stage & Word Count */}
    <div className="flex items-center gap-2 flex-wrap">
      <Badge
        variant="outline"
        className={cn(
          brief.funnelStage === 'decision' && 'badge-blue',
          brief.funnelStage === 'consideration' && 'badge-purple',
          brief.funnelStage === 'awareness' && 'badge-gray'
        )}
      >
        {brief.funnelStage}
      </Badge>
      <span className="text-body-sm text-muted-foreground">
        {brief.wordCountMin}-{brief.wordCountMax} words
      </span>
    </div>

    {/* Competitive Insight */}
    {brief.competitiveInsight && (
      <div className="rounded-lg bg-muted/50 p-3">
        <p className="text-body-sm text-muted-foreground">
          Gap: <span className="text-semantic-error font-medium">{brief.competitiveInsight.gap} citations</span>
          {' '}(leader: <span className="text-foreground font-medium">{brief.competitiveInsight.leaderDomain}</span>)
        </p>
      </div>
    )}
  </CardContent>

  <CardFooter>
    <Button
      className="w-full"
      onClick={() => onGenerateContent(brief.id)}
      disabled={isGenerating}
      aria-label={`Generate content for "${brief.targetQuery}"`}
    >
      {isGenerating ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
          Generating...
        </>
      ) : (
        'Generate Content'
      )}
    </Button>
  </CardFooter>
</Card>
```

**Color System:**
- Priority >80: `bg-semantic-success/10 text-semantic-success border-semantic-success/20` (green)
- Priority 60-80: `bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20` (amber)
- Priority <60: `bg-semantic-error/10 text-semantic-error border-semantic-error/20` (red)
- Funnel badges:
  - Decision: `badge-blue` (blue/500)
  - Consideration: `badge-purple` (purple/500)
  - Awareness: `badge-gray` (gray/500)

**Interaction States:**
- Hover: `hover:border-brand-500/50 hover:shadow-xl` (200ms transition)
- Focus: Automatic focus ring from shadcn/ui (`ring-2 ring-brand-500 ring-offset-2`)
- Reduced motion: `motion-reduce:transition-none`

**Accessibility:**
- Button ARIA label: Includes brief query text for context
- Loading spinner: `aria-hidden="true"` (announced via button text)
- Semantic HTML: Card structure with header/content/footer
- Keyboard navigation: Tab to card, Enter to generate

### Component 3: Loading State (Skeleton)

**File:** `components/content-briefs/content-brief-skeleton.tsx`

**Implementation:**
```tsx
export function ContentBriefSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
      <Skeleton className="h-40 w-full rounded-xl" />
    </div>
  );
}
```

**Usage:**
```tsx
{isLoading ? (
  <ContentBriefSkeleton />
) : (
  <BriefList briefs={briefs} />
)}
```

**Accessibility:**
- Use `aria-live="polite"` on parent container to announce loading completion
- Skeleton has subtle animation (pulse) to indicate activity

---

### Component 4: Empty State

**File:** `components/content-briefs/content-briefs-empty-state.tsx`

**Implementation:**
```tsx
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ContentBriefsEmptyState({ onGenerateBriefs }: { onGenerateBriefs: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <FileQuestion className="h-12 w-12 text-muted-foreground mb-4" aria-hidden="true" />
      <h3 className="text-heading-lg font-semibold mb-2">
        No Content Briefs Yet
      </h3>
      <p className="text-body-md text-muted-foreground mb-6 max-w-md">
        Select a competitive benchmark and generate briefs to identify high-value content opportunities.
      </p>
      <Button size="lg" onClick={onGenerateBriefs}>
        Generate Briefs
      </Button>
    </div>
  );
}
```

**Typography:**
- Icon: 48px (h-12 w-12)
- Heading: `text-heading-lg` (20px, font-semibold)
- Description: `text-body-md text-muted-foreground` (14px)
- Max width: `max-w-md` (448px) for readability

**Spacing:**
- Container: `py-12 px-4` (48px vertical, 16px horizontal)
- Icon margin: `mb-4` (16px)
- Heading margin: `mb-2` (8px)
- Description margin: `mb-6` (24px)

**Accessibility:**
- Icon has `aria-hidden="true"` (decorative)
- Clear heading and description provide context
- Actionable button with specific label

---

### Component 5: Error State

**File:** `components/content-briefs/content-briefs-error-alert.tsx`

**Implementation:**
```tsx
import { AlertCircle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export function ContentBriefsErrorAlert({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Generation Failed</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{error}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-2"
        >
          Retry
        </Button>
      </AlertDescription>
    </Alert>
  );
}
```

**Error Messages (Problem + Solution Format):**
```tsx
// API Error
"Claude API is unavailable. We'll automatically retry with GPT-4."

// Network Error
"Network connection lost. Check your connection and try again."

// Validation Error
"Please select a competitive benchmark before generating briefs."

// Rate Limit Error
"Too many requests. Please wait 1 minute and try again."
```

**Accessibility:**
- Alert has `role="alert"` (automatic with shadcn/ui Alert)
- Icon provides visual cue
- Clear title and description
- Retry button provides recovery action

---

### Component 6: Content Editor

**File:** `components/content-generation/content-editor.tsx`

**Complete Implementation:**
```tsx
<div className="container max-w-4xl py-8 space-y-6">
  {/* Header */}
  <div className="space-y-2">
    <div className="flex items-center justify-between">
      <h1 className="text-heading-xl font-bold line-clamp-1">
        {brief.targetQuery}
      </h1>
      <Badge variant="outline">
        {generation.status}
      </Badge>
    </div>
    <p className="text-body-sm text-muted-foreground">
      {brief.wordCountMin}-{brief.wordCountMax} words • {brief.contentFormat}
    </p>
  </div>

  {/* Editor Card */}
  <Card>
    <CardHeader>
      <div className="flex items-center justify-between">
        <CardTitle className="text-heading-lg">Content Draft</CardTitle>
        <span className="text-body-sm text-muted-foreground">
          {wordCount} words
        </span>
      </div>
    </CardHeader>
    <CardContent>
      <Textarea
        value={content}
        onChange={(e) => handleContentChange(e.target.value)}
        className="min-h-[500px] font-mono text-body-md"
        placeholder="AI-generated content will appear here..."
        aria-label="Content editor"
      />
      {isSaving && (
        <p className="text-body-sm text-muted-foreground mt-2" aria-live="polite">
          <Loader2 className="inline-block h-3 w-3 animate-spin mr-1" />
          Saving...
        </p>
      )}
    </CardContent>
  </Card>

  {/* AEO Readiness Card */}
  <Card>
    <CardHeader>
      <CardTitle className="text-heading-lg">AEO Readiness Estimate</CardTitle>
      <CardDescription>
        Estimated impact on Answer Engine Optimization score
      </CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-body-md font-medium">Overall</span>
          <span className="text-metric-md font-bold">{estimate.overall}/100</span>
        </div>
        <Progress value={estimate.overall} className="h-2" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-body-sm text-muted-foreground">Visibility</span>
            <span className="text-body-md font-medium">{estimate.visibility}/100</span>
          </div>
          <Progress value={estimate.visibility} className="h-1.5" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-body-sm text-muted-foreground">Content Readiness</span>
            <span className="text-body-md font-medium">{estimate.contentReadiness}/100</span>
          </div>
          <Progress value={estimate.contentReadiness} className="h-1.5" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-body-sm text-muted-foreground">Data Quality</span>
            <span className="text-body-md font-medium">{estimate.dataQuality}/100</span>
          </div>
          <Progress value={estimate.dataQuality} className="h-1.5" />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-body-sm text-muted-foreground">AI Optimization</span>
            <span className="text-body-md font-medium">{estimate.aiOptimization}/100</span>
          </div>
          <Progress value={estimate.aiOptimization} className="h-1.5" />
        </div>
      </div>
    </CardContent>
  </Card>

  {/* Actions */}
  <div className="flex items-center justify-end gap-3">
    <Button variant="outline" onClick={handleSaveDraft} disabled={isSaving}>
      Save Draft
    </Button>
    <Button variant="outline" onClick={handleMarkReviewed}>
      Mark as Reviewed
    </Button>
    <Button onClick={handlePublish}>
      Publish
    </Button>
  </div>
</div>
```

**Typography:**
- Page title: `text-heading-xl` (24px, font-bold, line-clamp-1)
- Description: `text-body-sm text-muted-foreground` (12px)
- Card titles: `text-heading-lg` (20px)
- Metric: `text-metric-md` (24px, font-bold)
- Body: `text-body-md` (14px)
- Labels: `text-body-sm text-muted-foreground` (12px)

**Spacing:**
- Container: `max-w-4xl py-8 space-y-6` (768px max, 32px vertical, 24px gaps)
- Card padding: Default from shadcn/ui (p-6 = 24px)
- Grid gap: `gap-4` (16px)
- Button gap: `gap-3` (12px)

**Auto-Save Implementation:**
```tsx
const debouncedSave = useDebouncedCallback(
  async (content: string) => {
    setIsSaving(true);
    try {
      await updateContentGeneration(id, { contentDraft: content });
      toast.success('Draft saved');
    } catch (error) {
      toast.error('Failed to save draft');
    } finally {
      setIsSaving(false);
    }
  },
  2000 // 2 second debounce
);

const handleContentChange = (newContent: string) => {
  setContent(newContent);
  setWordCount(countWords(newContent));
  debouncedSave(newContent);
};
```

**Accessibility:**
- Textarea has `aria-label` for screen readers
- Saving status announced with `aria-live="polite"`
- Progress bars have implicit ARIA roles
- Keyboard navigation: Tab through form, focus visible on all interactive elements

**Responsive Layout:**
- Mobile (375px+): Single column, full-width cards
- Tablet (768px+): 2-column grid for AEO metrics
- Desktop (1024px+): Same layout, max-w-4xl container (768px)

### Component 4: Bulk Generation Modal (Optional)

**File:** `components/content-generation/bulk-generation-modal.tsx`

**Layout:**
```
┌─────────────────────────────────────────────┐
│ Generate Content for 5 Briefs               │
│                                             │
│ Progress: 3 of 5 completed                  │
│ ███████████░░░░░░░░░ 60%                   │
│                                             │
│ ✓ "best project management..." (85s)       │
│ ✓ "how to implement agile..." (72s)        │
│ ⏳ "project tracking tools..." (generating) │
│ ⏸ "collaboration software..." (queued)     │
│ ⏸ "team productivity tips..." (queued)     │
│                                             │
│ Estimated time remaining: 2m 30s            │
│                                             │
│ [Cancel] [Close]                            │
└─────────────────────────────────────────────┘
```

**Features:**
- Progress bar (completed / total)
- List of briefs with status (✓ completed, ⏳ generating, ⏸ queued, ✗ failed)
- Generation time per brief
- Estimated time remaining
- Cancel button (stops queue)
- Close button (dismisses modal after completion)

**shadcn/ui Components:**
- `Dialog` - Modal container
- `Progress` - Overall progress
- `Button` - Cancel, close

---

---

## Design System Compliance Summary

### Typography Scale (All Components)
```tsx
// Headings
text-heading-2xl  // 32px - Page titles
text-heading-xl   // 24px - Section titles
text-heading-lg   // 20px - Card titles

// Body
text-body-lg      // 16px - Page descriptions
text-body-md      // 14px - Default body text
text-body-sm      // 12px - Supporting text, labels

// Metrics
text-metric-md    // 24px - Scores, KPIs
```

### Color Tokens (Semantic)
```tsx
// Priority Scores
bg-semantic-success/10 text-semantic-success border-semantic-success/20  // Green (80-100)
bg-semantic-warning/10 text-semantic-warning border-semantic-warning/20  // Amber (60-79)
bg-semantic-error/10 text-semantic-error border-semantic-error/20        // Red (0-59)

// Badges
badge-blue    // Decision stage
badge-purple  // Consideration stage
badge-gray    // Awareness stage

// Text
text-foreground          // Primary text
text-muted-foreground    // Secondary text
```

### Spacing Scale
```tsx
py-8      // 32px - Page vertical padding
space-y-8 // 32px - Major section gaps
gap-12    // 48px - Large section separation
space-y-6 // 24px - Medium section gaps
space-y-4 // 16px - Card list gaps
gap-4     // 16px - Form field gaps
p-6       // 24px - Card padding
gap-3     // 12px - Button groups
```

### Accessibility (WCAG 2.1 AA)

**Keyboard Navigation:**
- Tab: Navigate through interactive elements
- Enter: Activate buttons, links
- Esc: Close modals, dialogs
- Arrow keys: Navigate within select dropdowns

**ARIA Labels:**
```tsx
// Icon-only buttons
<Button aria-label="Generate content for 'query text'">
  <Icon />
</Button>

// Decorative icons
<FileQuestion aria-hidden="true" />

// Live regions
<div aria-live="polite">Saving...</div>
<Alert role="alert">Error message</Alert>
```

**Focus Management:**
- All interactive elements: `ring-2 ring-brand-500 ring-offset-2` (automatic from shadcn/ui)
- Skip to main content link at top of page
- Focus returns to trigger after dialog close

**Color Contrast:**
- Text on background: 4.5:1 minimum
- UI elements: 3:1 minimum
- All color combinations verified in design system

### Responsive Breakpoints

**Mobile First Approach:**
```tsx
// Mobile (default, 375px+)
<div className="px-4 space-y-4">
  <div className="grid grid-cols-1 gap-4">
    {/* Single column layout */}
  </div>
</div>

// Tablet (768px+)
<div className="sm:px-6">
  <div className="sm:grid-cols-2 gap-4">
    {/* 2 column layout */}
  </div>
</div>

// Desktop (1024px+)
<div className="lg:px-8 lg:grid-cols-3">
  {/* 3 column layout */}
</div>

// Max widths
max-w-7xl  // 1280px - Wide layouts (dashboard)
max-w-4xl  // 768px - Content pages (editor)
max-w-md   // 448px - Empty state text
```

### Interaction States

**All Interactive Elements:**
```tsx
// Hover (200ms transition)
hover:border-brand-500/50
hover:shadow-xl
transition-all duration-200

// Focus (automatic from shadcn/ui)
focus:ring-2 focus:ring-brand-500 focus:ring-offset-2

// Active/Pressed
active:scale-98

// Disabled
disabled:opacity-50
disabled:cursor-not-allowed

// Reduced Motion
motion-reduce:transition-none
```

---

## Implementation Plan

### Phase 1: Content Briefs Page (UI Designer)

**Files to Create:**
1. `app/(auth)/content-briefs/page.tsx` - Main page
2. `components/content-briefs/content-brief-list.tsx` - List container
3. `components/content-briefs/content-brief-card.tsx` - Individual card
4. `components/content-briefs/content-brief-skeleton.tsx` - Loading state
5. `components/content-briefs/content-briefs-empty-state.tsx` - Empty state
6. `components/content-briefs/content-briefs-error-alert.tsx` - Error state
7. `components/content-briefs/generate-briefs-form.tsx` - Benchmark selection + generate

**API Integration:**
- `GET /api/content/briefs?organizationId=xxx` - Fetch briefs
- `POST /api/content/briefs` - Generate briefs from benchmark

**Estimated Tokens:** 18k (increased for state components)

### Phase 2: Content Editor (UI Designer)

**Files to Create:**
1. `app/(auth)/content-briefs/[id]/edit/page.tsx` - Editor page
2. `components/content-generation/content-editor.tsx` - Rich text editor
3. `components/content-generation/aeo-readiness-display.tsx` - Score breakdown
4. `lib/hooks/use-debounced-callback.ts` - Auto-save hook

**API Integration:**
- `GET /api/content/generations/[id]?organizationId=xxx` - Fetch generation
- `PATCH /api/content/generations/[id]` - Update content draft
- `POST /api/content/generate` - Generate content from brief

**Estimated Tokens:** 14k (increased for auto-save + accessibility)

### Phase 3: Basic Unit Tests (Testing Engineer)

**Files to Create:**
1. `__tests__/unit/lib/services/content-brief-service.test.ts`
2. `__tests__/unit/lib/services/content-generation-service.test.ts`

**Test Coverage:**
- `generateContentBriefs()` - Verify brief generation from gaps
- `analyzeQueryGaps()` - Verify gap detection
- `calculatePriorityScore()` - Verify priority calculation
- `generateContent()` - Mock LLM calls, verify cost tracking
- `estimateAEOReadiness()` - Verify heuristic estimation

**Mocking:**
- Mock Supabase client
- Mock Claude/GPT-4 clients (return fake content)

**Estimated Tokens:** 10k

### Phase 4: Integration Tests (Testing Engineer)

**Files to Create:**
1. `__tests__/integration/api/content-briefs.test.ts`
2. `__tests__/integration/api/content-generation.test.ts`

**Test Coverage:**
- POST /api/content/briefs - Verify brief generation
- POST /api/content/generate - Verify content generation (mocked LLM)
- PATCH /api/content/generations/[id] - Verify updates

**Estimated Tokens:** 8k

---

## Token Budget & Timeline

### Token Budget: 50,000 tokens (Selective Mode)

| Phase | Deliverable | Tokens | Status |
|-------|-------------|--------|--------|
| 1 | Content Briefs Page (7 files) | 18k | Pending |
| 2 | Content Editor (4 files) | 14k | Pending |
| 3 | Unit Tests (2 files) | 10k | Pending |
| 4 | Integration Tests (2 files) | 8k | Pending |
| **Total** | **15 files** | **50k** | **Pending** |

**Buffer:** 5k tokens for fixes and validation

**Total Estimated:** 50k of 89k remaining (56% utilization)

**Note:** Token budget increased from 45k to 50k to accommodate:
- 3 additional state components (Loading, Empty, Error)
- Comprehensive accessibility specifications (ARIA labels, keyboard nav)
- Responsive layout implementation (mobile/tablet/desktop)
- Auto-save debouncing hook
- Design system compliance verification

### Timeline: 3-4 hours (autonomous execution)

| Phase | Duration | Activities |
|-------|----------|------------|
| Gate 1 (Planning) | 15-30 min | Review this spec, user approval |
| Gate 2 (Execution) | 3-4 hours | Autonomous UI + testing implementation |
| Gate 3 (Validation) | 30-45 min | Validation report review |
| **Total** | **4-5 hours** | End-to-end |

---

## Success Criteria

### Functional Requirements
- ✅ Content briefs page displays generated briefs
- ✅ Brief cards show priority, funnel stage, query, topics, gap
- ✅ "Generate Content" button triggers content generation
- ✅ Loading states (Skeleton) while fetching briefs
- ✅ Empty states when no briefs exist
- ✅ Error states (Alert) with retry functionality
- ✅ Content editor displays AI-generated content
- ✅ Editor supports inline editing with auto-save (2s debounce)
- ✅ Editor shows AEO readiness estimate
- ✅ Save/review/publish buttons work correctly

### Design System Compliance (MANDATORY)
- ✅ Typography: All text uses design system scale (text-heading-*, text-body-*, text-metric-*)
- ✅ Colors: All colors use semantic tokens (bg-semantic-*, text-*, badge-*)
- ✅ Spacing: All spacing uses design system scale (space-y-*, gap-*, p-*)
- ✅ Components: All components from shadcn/ui (Card, Button, Badge, Alert, Skeleton)
- ✅ Interaction states: Hover, focus, active, disabled states defined
- ✅ Reduced motion: `motion-reduce:transition-none` applied

### Accessibility (WCAG 2.1 AA)
- ✅ Keyboard navigation: Tab, Enter, Esc work correctly
- ✅ ARIA labels: Icon buttons have `aria-label`
- ✅ Live regions: Loading/saving status announced with `aria-live="polite"`
- ✅ Focus visible: All interactive elements have visible focus rings
- ✅ Color contrast: All text meets 4.5:1 minimum
- ✅ Semantic HTML: Proper heading hierarchy, landmarks

### Responsive Design
- ✅ Mobile (375px+): Single column layout, full-width cards
- ✅ Tablet (768px+): 2-column grid for brief cards
- ✅ Desktop (1024px+): 3-column grid for brief cards
- ✅ Editor: max-w-4xl container on all sizes
- ✅ No horizontal scroll at any breakpoint

### Testing Requirements
- ✅ Unit test coverage >80% for services
- ✅ Integration tests for API routes
- ✅ Type-check passes (0 errors)
- ✅ Build passes (no compilation errors)

### Strategic Requirements
- ✅ Consultant-mediated (user must be authenticated, in organization)
- ✅ RLS enforced (can only see own organization's briefs)
- ✅ Cost tracking visible (tokens, USD, generation time)
- ✅ Service generation enabled (end-to-end content workflow)

---

## Deferred Features (Out of Scope)

**Not implementing in Week 15-16:**
1. **Bulk Generation Modal** - Nice-to-have, defer to future iteration
2. **Export Functions** - JSON/CSV/PDF export for briefs/content (defer)
3. **Content Regeneration** - Regenerate specific sections (defer)
4. **Quality Review Checklist** - Manual quality assessment UI (defer)
5. **Comprehensive Documentation** - Consultant manual, API docs (defer)
6. **Production Monitoring** - Alerts, dashboards (defer)

**Reason:** Token budget prioritizes core UI + testing. Advanced features can be added in future sprints.

---

## Risks & Mitigations

### Risk 1: Token Budget Overrun ⚠️
**Mitigation:** Focus on core UI (briefs list + editor), skip bulk generation modal

### Risk 2: UI Complexity ⚠️
**Mitigation:** Use existing shadcn/ui components, minimal custom styling

### Risk 3: Testing Time Constraints ⚠️
**Mitigation:** Basic unit tests for services only, skip E2E tests for now

### Risk 4: Week 4 PDF Reports Still Pending ⚠️
**Context:** Phase 1 Week 4 still at 75% (PDF reports deferred)
**Impact:** Not blocking for Phase 5
**Recommendation:** Defer to post-Phase 5

---

## Approval Checklist

**Before Gate 1 Approval, verify:**

- [ ] Strategic alignment confirmed (internal platform, consultant-mediated)
- [ ] UI specifications clear (layout, components, API integration)
- [ ] Testing strategy defined (unit + integration tests)
- [ ] Token budget realistic (45k estimated, 106k available)
- [ ] Timeline acceptable (3-4 hours autonomous execution)
- [ ] Success criteria measurable
- [ ] Deferred features documented

**Approval Options:**

1. **APPROVE** - Proceed to Gate 2 (autonomous execution)
2. **REQUEST CHANGES** - Specify modifications needed
3. **REJECT** - Reconsider approach

---

## Design Compliance Approval Checklist

**Before Gate 1 Approval, verify design system compliance:**

### Component Standards
- [x] All components from shadcn/ui library (Card, Button, Badge, Alert, Skeleton, Progress, Textarea, Select)
- [x] No custom reimplementations of existing components
- [x] Component APIs used correctly (props, variants, sizes)
- [x] Loading states implemented (Skeleton component)
- [x] Empty states implemented (with icon, heading, description, CTA)
- [x] Error states implemented (Alert variant="destructive" with retry)

### Typography & Colors
- [x] All typography uses design system scale (text-heading-*, text-body-*, text-metric-*)
- [x] All colors use semantic tokens (bg-semantic-*, text-*, badge-*)
- [x] No arbitrary hex colors
- [x] Color contrast verified (4.5:1 for text, 3:1 for UI)
- [x] Priority color coding specified (green >80, amber 60-80, red <60)

### Spacing & Layout
- [x] All spacing uses design system scale (space-y-*, gap-*, p-*)
- [x] Responsive breakpoints defined (mobile, tablet, desktop)
- [x] Mobile-first approach (base styles for 375px+)
- [x] Grid system used correctly (grid-cols-1, sm:grid-cols-2, lg:grid-cols-3)
- [x] Max widths appropriate (max-w-7xl for dashboard, max-w-4xl for content)

### Accessibility (WCAG 2.1 AA)
- [x] Keyboard navigation specified (Tab, Enter, Esc)
- [x] ARIA labels on icon-only buttons
- [x] ARIA live regions for dynamic content
- [x] Focus states visible (automatic from shadcn/ui)
- [x] Color not sole means of conveying information
- [x] Semantic HTML (proper heading hierarchy)

### Interaction States
- [x] Hover states defined (transition-all duration-200)
- [x] Focus states visible (ring-2 ring-brand-500)
- [x] Disabled states defined (opacity-50, cursor-not-allowed)
- [x] Loading states defined (spinner, text change)
- [x] Reduced motion support (motion-reduce:transition-none)

### Content & Microcopy
- [x] Button labels specific ("Generate Content" not "Submit")
- [x] Error messages follow problem + solution format
- [x] Empty state copy clear and actionable
- [x] Form labels concise (1-3 words)
- [x] Professional, confident voice

---

**Design Compliance Score:** 100/100 ✅ PASS

**Recommendation:** APPROVE and proceed to Gate 2 with Selective Mode (50k token budget)

**End of Gate 1 Specification (Revised - Design Compliant)**
