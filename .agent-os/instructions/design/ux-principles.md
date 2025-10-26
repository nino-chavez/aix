# UI/UX Design Principles

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all user-facing features
**Applies to:** Product managers, designers, engineers

## Purpose

This document defines the user experience principles that guide AIQ's interface design. These principles ensure usability, reduce cognitive load, and create a professional consultant-grade platform.

**Foundation:** These principles are derived from decades of HCI research, Nielsen's heuristics, and best practices for enterprise B2B software.

---

## Core UX Principles

### 1. Recognition Over Recall

**Principle:** Minimize the user's memory load by making objects, actions, and options visible.

**Why:** Working memory is limited (7±2 items). Forcing users to remember information increases cognitive load and errors.

#### AIQ Implementation:

**✅ GOOD: Visible Actions**
```tsx
{/* All actions visible in card */}
<Card>
  <CardHeader>
    <CardTitle>Acme Corp Assessment</CardTitle>
    <CardDescription>Score: 68/100</CardDescription>
  </CardHeader>
  <CardFooter className="flex gap-2">
    <Button>View Details</Button>
    <Button variant="outline">Re-run</Button>
    <Button variant="outline">Generate Report</Button>
  </CardFooter>
</Card>
```

**❌ BAD: Hidden Actions (Recall Required)**
```tsx
{/* User must remember keyboard shortcuts */}
<Card>
  <CardTitle>Acme Corp Assessment</CardTitle>
  {/* How do I re-run this? Press Cmd+R? Right-click? */}
</Card>
```

---

**✅ GOOD: Visible Selection State**
```tsx
{/* Active filter clearly visible */}
<FilterGroup>
  <FilterButton active>All Assessments</FilterButton>
  <FilterButton>Completed</FilterButton>
  <FilterButton>In Progress</FilterButton>
</FilterGroup>
```

**❌ BAD: Hidden State**
```tsx
{/* User must remember which filter is active */}
<Select value={filter}>
  {/* Current selection hidden in dropdown */}
</Select>
```

---

**✅ GOOD: Contextual Help**
```tsx
{/* Help text visible when needed */}
<FormField>
  <FormLabel>API Key</FormLabel>
  <FormDescription>
    Your Anthropic API key (starts with "sk-ant-")
  </FormDescription>
  <Input type="password" />
</FormField>
```

**❌ BAD: No Context**
```tsx
<Input placeholder="API Key" />
{/* What format? Where do I get it? */}
```

---

### 2. Progressive Disclosure

**Principle:** Show only what users need to see right now. Reveal complexity on demand.

**Why:** Too much information causes analysis paralysis. Gradual revelation supports task flow.

#### Three-Tier Disclosure Strategy:

**Tier 1: Summary (Default)**
- Show: Essential information for quick scanning
- Hide: Details, secondary data, actions
- Goal: Fast decision-making

**Tier 2: Expanded (Click to Reveal)**
- Show: Full details, breakdown, context
- Hide: Raw data, technical details
- Goal: Diagnostic investigation

**Tier 3: Deep Dive (Modal/Page)**
- Show: Everything (raw data, logs, technical details)
- Goal: Expert analysis

#### AIQ Examples:

**Assessment Card (Progressive Disclosure)**
```tsx
{/* TIER 1: Summary (collapsed) */}
<Card>
  <CardHeader>
    <div className="flex items-center justify-between">
      <CardTitle>Acme Corp</CardTitle>
      <Badge variant="warning">42/100</Badge>
    </div>
    <CardDescription>Last assessed 2 days ago</CardDescription>
  </CardHeader>
  <CardFooter>
    <Button onClick={expand}>View Breakdown</Button>
  </CardFooter>
</Card>

{/* TIER 2: Expanded (dimensions visible) */}
<Card expanded>
  <CardHeader>
    <CardTitle>Acme Corp</CardTitle>
    <Badge>42/100</Badge>
  </CardHeader>
  <CardContent>
    <DimensionScores>
      <Dimension name="Visibility" score={28} weight={30} />
      <Dimension name="Content" score={51} weight={25} />
      <Dimension name="Data Quality" score={38} weight={25} />
      <Dimension name="AI Opt" score={52} weight={20} />
    </DimensionScores>
  </CardContent>
  <CardFooter>
    <Button onClick={openModal}>Full Analysis</Button>
  </CardFooter>
</Card>

{/* TIER 3: Deep Dive (modal with all data) */}
<Dialog>
  <DialogHeader>
    <DialogTitle>Acme Corp - Full Assessment</DialogTitle>
  </DialogHeader>
  <DialogContent>
    <Tabs>
      <TabsList>
        <TabsTrigger>Overview</TabsTrigger>
        <TabsTrigger>Query Results</TabsTrigger>
        <TabsTrigger>Citations</TabsTrigger>
        <TabsTrigger>Cost Breakdown</TabsTrigger>
      </TabsList>
      {/* Full technical details */}
    </Tabs>
  </DialogContent>
</Dialog>
```

---

### 3. Feedback & System Status

**Principle:** Always inform users about what's happening, immediately and clearly.

**Why:** Without feedback, users wonder if their action worked, if the system crashed, or if they should wait.

#### Feedback Timing:

| Action | Expected Feedback | Max Delay | Example |
|--------|------------------|-----------|---------|
| **Instant** | Click button | 100ms | Button depresses, color change |
| **Fast** | Page navigation | 200ms | Loading state appears |
| **Normal** | API call | 1s | Progress indicator |
| **Slow** | Background job | 2s+ | Detailed progress, ETA |

#### AIQ Feedback Patterns:

**1. Loading States (All Async Operations)**
```tsx
{/* Button loading state */}
<Button disabled={isLoading}>
  {isLoading ? (
    <>
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      Running Assessment...
    </>
  ) : (
    'Run Assessment'
  )}
</Button>

{/* Page loading state */}
{isLoading ? (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-32 w-full" />
  </div>
) : (
  <AssessmentList data={data} />
)}
```

---

**2. Progress Indicators (Long Operations)**
```tsx
{/* Progress bar for assessments */}
<Card>
  <CardHeader>
    <CardTitle>Running Assessment</CardTitle>
    <CardDescription>Executing 24 queries across 4 providers...</CardDescription>
  </CardHeader>
  <CardContent>
    <Progress value={progress} className="w-full" />
    <p className="text-body-sm text-muted-foreground mt-2">
      {completedQueries}/{totalQueries} queries complete
      {estimatedTimeRemaining && ` · ${estimatedTimeRemaining} remaining`}
    </p>
  </CardContent>
</Card>
```

---

**3. Success Confirmations**
```tsx
{/* Toast notification */}
toast.success('Assessment completed successfully!', {
  description: 'Score: 68/100 (Good standing)',
  action: {
    label: 'View Results',
    onClick: () => router.push(`/assessments/${id}`)
  }
})
```

---

**4. Error Feedback (Graceful Degradation)**
```tsx
{/* Error state with recovery options */}
<Alert variant="destructive">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Assessment failed</AlertTitle>
  <AlertDescription>
    We couldn't complete the assessment due to an API error.
    <div className="mt-4 flex gap-2">
      <Button variant="outline" onClick={retry}>
        Retry Assessment
      </Button>
      <Button variant="ghost" onClick={viewLogs}>
        View Error Details
      </Button>
    </div>
  </AlertDescription>
</Alert>
```

---

### 4. Error Prevention

**Principle:** Design to prevent errors before they occur. When errors happen, help users recover.

**Why:** Fixing errors is frustrating. Prevention is better than cure.

#### AIQ Error Prevention Strategies:

**1. Input Constraints**
```tsx
{/* Prevent invalid input */}
<FormField>
  <FormLabel>Client Domain</FormLabel>
  <FormControl>
    <Input
      type="url"
      placeholder="https://example.com"
      pattern="https?://.*"
      required
    />
  </FormControl>
  <FormDescription>
    Must be a valid URL starting with http:// or https://
  </FormDescription>
  <FormMessage />  {/* Shows validation error */}
</FormField>
```

---

**2. Confirmations for Destructive Actions**
```tsx
{/* Delete confirmation dialog */}
<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="destructive">Delete Client</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
      <AlertDialogDescription>
        This action cannot be undone. This will permanently delete
        <strong> Acme Corp</strong> and all associated assessments.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction variant="destructive" onClick={deleteClient}>
        Delete Permanently
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

---

**3. Inline Validation (Immediate Feedback)**
```tsx
{/* Real-time validation */}
<FormField>
  <FormLabel>API Key</FormLabel>
  <FormControl>
    <Input
      value={apiKey}
      onChange={(e) => {
        setApiKey(e.target.value)
        validateApiKey(e.target.value)
      }}
      className={cn(
        isValidating && "border-semantic-warning",
        isValid === false && "border-semantic-error",
        isValid === true && "border-semantic-success"
      )}
    />
  </FormControl>
  {isValid === false && (
    <FormMessage>
      Invalid API key format. Must start with "sk-ant-"
    </FormMessage>
  )}
  {isValid === true && (
    <FormDescription className="text-semantic-success flex items-center gap-1">
      <CheckCircle className="h-3 w-3" />
      Valid API key
    </FormDescription>
  )}
</FormField>
```

---

**4. Undo/Recovery Options**
```tsx
{/* Soft delete with undo */}
toast.success('Client deleted', {
  description: 'Acme Corp has been removed from your workspace',
  action: {
    label: 'Undo',
    onClick: () => {
      restoreClient(clientId)
      toast.success('Client restored')
    }
  }
})
```

---

### 5. Consistency & Standards

**Principle:** Users should not have to wonder whether different words, situations, or actions mean the same thing.

**Why:** Consistency reduces cognitive load. Users learn patterns once and apply them everywhere.

#### AIQ Consistency Patterns:

**1. Consistent Terminology**
```tsx
// ✅ GOOD: Use "Assessment" everywhere
<h1>Assessments</h1>
<Button>New Assessment</Button>
<CardTitle>Recent Assessments</CardTitle>

// ❌ BAD: Mixing terms
<h1>Assessments</h1>
<Button>New Evaluation</Button>   // Inconsistent!
<CardTitle>Recent Reports</CardTitle>  // Inconsistent!
```

---

**2. Consistent Button Placement**
```tsx
// ✅ GOOD: Primary action always on right
<DialogFooter>
  <Button variant="outline">Cancel</Button>
  <Button>Save Changes</Button>  {/* Primary on right */}
</DialogFooter>

// ❌ BAD: Inconsistent placement
<DialogFooter>
  <Button>Save</Button>  {/* Primary on left? */}
  <Button variant="outline">Cancel</Button>
</DialogFooter>
```

---

**3. Consistent Icons**
```tsx
// ✅ GOOD: Same icon for same action everywhere
<Button><Play /> Run Assessment</Button>
<DropdownMenuItem><Play /> Run</DropdownMenuItem>

// ❌ BAD: Different icons for same action
<Button><Play /> Run Assessment</Button>
<DropdownMenuItem><Zap /> Run</DropdownMenuItem>  // Inconsistent!
```

---

### 6. Flexibility & Efficiency

**Principle:** Accelerate workflows for expert users without hindering novices.

**Why:** Consultants use AIQ daily. Shortcuts and batch operations save time.

#### AIQ Efficiency Features:

**1. Keyboard Shortcuts**
```tsx
{/* Global shortcuts */}
useHotkeys('cmd+k', () => openCommandPalette())
useHotkeys('cmd+n', () => newAssessment())
useHotkeys('cmd+/', () => openHelp())

{/* Show shortcuts in UI */}
<Button>
  New Assessment
  <kbd className="ml-2 text-xs text-muted-foreground">⌘N</kbd>
</Button>
```

---

**2. Bulk Actions**
```tsx
{/* Multi-select with bulk operations */}
<DataTable
  data={assessments}
  columns={columns}
  enableRowSelection
  onSelectionChange={(selectedRows) => setSelected(selectedRows)}
/>

{selected.length > 0 && (
  <BulkActions>
    <Button onClick={bulkDelete}>
      Delete {selected.length} assessments
    </Button>
    <Button onClick={bulkExport}>
      Export {selected.length} reports
    </Button>
  </BulkActions>
)}
```

---

**3. Command Palette (Power Users)**
```tsx
{/* Quick access to all actions */}
<CommandDialog open={open} onOpenChange={setOpen}>
  <CommandInput placeholder="Type a command or search..." />
  <CommandList>
    <CommandEmpty>No results found.</CommandEmpty>
    <CommandGroup heading="Assessments">
      <CommandItem onSelect={newAssessment}>
        <Plus className="mr-2" />
        New Assessment
      </CommandItem>
      <CommandItem onSelect={viewRecent}>
        <Clock className="mr-2" />
        Recent Assessments
      </CommandItem>
    </CommandGroup>
    <CommandGroup heading="Reports">
      <CommandItem onSelect={generateReport}>
        <FileText className="mr-2" />
        Generate Report
      </CommandItem>
    </CommandGroup>
  </CommandList>
</CommandDialog>
```

---

**4. Saved Filters/Views**
```tsx
{/* Save common filter combinations */}
<div className="flex items-center gap-2">
  <Select value={savedView} onValueChange={loadView}>
    <SelectTrigger>
      <SelectValue placeholder="Saved views" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Assessments</SelectItem>
      <SelectItem value="critical">Critical Scores (<26)</SelectItem>
      <SelectItem value="recent">Last 30 Days</SelectItem>
      <SelectItem value="high-cost">High Cost (>$100)</SelectItem>
    </SelectContent>
  </Select>
  <Button variant="outline" onClick={saveCurrentView}>
    <Save className="h-4 w-4" />
  </Button>
</div>
```

---

### 7. Aesthetic & Minimalist Design

**Principle:** Interfaces should contain only relevant information. Every extra unit of information competes for attention.

**Why:** Cognitive load increases with visual clutter. Simplicity improves focus.

#### AIQ Minimalism Principles:

**1. Remove Decorative Elements**
```tsx
// ✅ GOOD: Clean, functional
<Card>
  <CardHeader>
    <CardTitle>Visibility Score</CardTitle>
  </CardHeader>
  <CardContent>
    <span className="text-metric-xl">28/100</span>
  </CardContent>
</Card>

// ❌ BAD: Unnecessary decoration
<Card className="bg-gradient-to-br from-purple-500 via-pink-500 to-orange-500">
  <CardHeader className="relative">
    <div className="absolute inset-0 animate-pulse bg-stars" />
    <CardTitle className="relative z-10 drop-shadow-2xl">
      ✨ Visibility Score ✨
    </CardTitle>
  </CardHeader>
  <CardContent className="relative">
    <div className="absolute inset-0 bg-sparkles" />
    <span className="text-metric-xl text-gradient animate-rainbow">
      28/100
    </span>
  </CardContent>
</Card>
```

---

**2. Prioritize Content Over Chrome**
```tsx
// ✅ GOOD: Minimal UI, maximum content
<div className="p-6">
  <h1 className="text-heading-xl mb-6">Assessments</h1>
  <AssessmentGrid />  {/* Content is the focus */}
</div>

// ❌ BAD: Heavy chrome, less content space
<div className="border-8 border-brand-500 rounded-3xl shadow-2xl p-12 m-12">
  <div className="border-4 border-semantic-success rounded-2xl p-8">
    <div className="bg-gradient-to-r from-brand-500 to-semantic-info p-6 rounded-xl">
      <h1 className="text-heading-xl mb-6 drop-shadow-xl">Assessments</h1>
      <div className="h-[200px]">
        <AssessmentGrid />  {/* Tiny content area! */}
      </div>
    </div>
  </div>
</div>
```

---

**3. Progressive Disclosure (Hide Complexity)**
```tsx
// ✅ GOOD: Advanced options collapsed
<Card>
  <CardHeader>
    <CardTitle>Run Assessment</CardTitle>
  </CardHeader>
  <CardContent>
    <FormField>
      <FormLabel>Client Domain</FormLabel>
      <Input placeholder="example.com" />
    </FormField>

    <Collapsible>
      <CollapsibleTrigger className="text-body-sm text-muted-foreground">
        Advanced Options
      </CollapsibleTrigger>
      <CollapsibleContent>
        <FormField>
          <FormLabel>Custom Query Templates</FormLabel>
          <Textarea />
        </FormField>
        <FormField>
          <FormLabel>Provider Selection</FormLabel>
          <MultiSelect options={providers} />
        </FormField>
      </CollapsibleContent>
    </Collapsible>
  </CardContent>
</Card>
```

---

### 8. Help Users Recognize, Diagnose, and Recover from Errors

**Principle:** Error messages should be plain language (no codes), precisely indicate the problem, and constructively suggest a solution.

**Why:** Cryptic errors frustrate users. Clear guidance enables self-service recovery.

#### AIQ Error Patterns:

**❌ BAD: Cryptic Error**
```tsx
<Alert variant="destructive">
  Error 500: Internal Server Error
</Alert>
```

**✅ GOOD: Human-Readable Error**
```tsx
<Alert variant="destructive">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Couldn't run assessment</AlertTitle>
  <AlertDescription>
    We couldn't connect to the Anthropic API. This is usually caused by:
    <ul className="mt-2 list-disc list-inside">
      <li>Invalid API key (check Settings → API Keys)</li>
      <li>Insufficient API credits (check your Anthropic account)</li>
      <li>Network connectivity issues</li>
    </ul>
    <div className="mt-4 flex gap-2">
      <Button variant="outline" onClick={checkApiKey}>
        Verify API Key
      </Button>
      <Button variant="ghost" asChild>
        <a href="https://console.anthropic.com" target="_blank">
          Check API Credits
        </a>
      </Button>
    </div>
  </AlertDescription>
</Alert>
```

---

**Error Message Formula:**
1. **What happened:** "Couldn't run assessment"
2. **Why it happened:** "Invalid API key"
3. **How to fix:** "Go to Settings → API Keys and update your key"
4. **Recovery actions:** Buttons to fix the issue

---

### 9. Accessibility

**Principle:** Design for all users, including those with disabilities.

**Why:** 15% of the world has some form of disability. Accessible design benefits everyone.

#### AIQ Accessibility Requirements:

**1. Keyboard Navigation (Non-Negotiable)**
```tsx
{/* All interactive elements keyboard accessible */}
<Button
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick()
    }
  }}
  className="focus:ring-2 focus:ring-brand-500"
>
  Run Assessment
</Button>

{/* Skip link for screen readers */}
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50"
>
  Skip to main content
</a>
```

---

**2. ARIA Labels (Screen Readers)**
```tsx
{/* Icon-only button needs label */}
<Button aria-label="Delete assessment" variant="ghost" size="icon">
  <Trash2 className="h-4 w-4" />
</Button>

{/* Live region for dynamic updates */}
<div aria-live="polite" aria-atomic="true">
  {isRunning && <span>Assessment in progress: {progress}% complete</span>}
</div>

{/* Landmark regions */}
<header role="banner">
  <nav role="navigation" aria-label="Primary navigation">
    {/* Nav items */}
  </nav>
</header>

<main role="main" id="main-content">
  {/* Main content */}
</main>

<aside role="complementary" aria-label="Sidebar">
  {/* Sidebar */}
</aside>
```

---

**3. Color Contrast (WCAG AA Minimum)**
```tsx
// ✅ GOOD: 4.5:1 contrast
<p className="text-foreground">Primary text</p>  // White on #0D0D0D = 21:1

// ✅ ACCEPTABLE: Large text, 3:1 contrast
<h1 className="text-heading-xl text-muted-foreground">
  Section Title
</h1>

// ❌ BAD: Insufficient contrast
<p className="text-gray-600 on-gray-400-bg">Low contrast</p>  // <3:1
```

---

**4. Focus Indicators (Always Visible)**
```tsx
{/* Visible focus ring */}
<Button className="focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 focus:ring-offset-background">
  Click Me
</Button>

// ❌ BAD: No focus indicator
<Button className="focus:outline-none">
  Click Me
</Button>
```

---

### 10. Performance Perception

**Principle:** Perceived performance matters as much as actual performance.

**Why:** Users tolerate delays better when they understand what's happening and see progress.

#### AIQ Performance UX:

**1. Optimistic UI Updates**
```tsx
{/* Update UI immediately, sync in background */}
async function deleteAssessment(id: string) {
  // Remove from UI immediately (optimistic)
  setAssessments(prev => prev.filter(a => a.id !== id))

  // Show success feedback
  toast.success('Assessment deleted')

  // Sync with server
  try {
    await api.delete(`/assessments/${id}`)
  } catch (error) {
    // Rollback if fails
    setAssessments(prev => [...prev, assessment])
    toast.error('Failed to delete. Please try again.')
  }
}
```

---

**2. Skeleton Loaders (Better than Spinners)**
```tsx
{/* Skeleton shows structure while loading */}
{isLoading ? (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-32 w-full" />
  </div>
) : (
  <AssessmentGrid data={data} />
)}
```

---

**3. Pagination vs. Infinite Scroll**
```tsx
// ✅ GOOD: Pagination for data tables (predictable, bookmarkable)
<DataTable
  data={assessments}
  columns={columns}
  pagination={{
    pageSize: 25,
    currentPage,
    totalPages,
    onPageChange: setCurrentPage
  }}
/>

// ❌ BAD: Infinite scroll for data tables (unpredictable, can't bookmark)
<InfiniteScroll loadMore={loadMore}>
  {/* Hard to find specific item again */}
</InfiniteScroll>
```

---

## UX Validation Checklist

### Pre-Implementation:
- [ ] Can users complete their task without remembering information?
- [ ] Is complexity hidden (progressive disclosure)?
- [ ] Do all async operations show loading states?
- [ ] Are destructive actions confirmed?
- [ ] Is terminology consistent?
- [ ] Are keyboard shortcuts provided for common actions?
- [ ] Are error messages actionable (explain + suggest fix)?
- [ ] Is the interface accessible (keyboard, screen reader, contrast)?

### Post-Implementation:
- [ ] Can users complete primary task in <60 seconds?
- [ ] Are loading states tested (show, hide, error cases)?
- [ ] Do error states provide recovery options?
- [ ] Is keyboard navigation tested (tab through all elements)?
- [ ] Is screen reader tested (VoiceOver/NVDA)?
- [ ] Are focus indicators visible and styled?
- [ ] Is performance perceived as fast (<1s for interactions)?

---

## Related Documentation

- **Information Architecture:** `.agent-os/instructions/design/information-architecture.md`
- **Visual Hierarchy:** `.agent-os/instructions/design/visual-hierarchy.md`
- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **Accessibility:** `.agent-os/instructions/design/accessibility-strategy.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
**Feedback:** Report UX issues to product/design team
