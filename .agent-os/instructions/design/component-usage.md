# Component Usage Guidelines

**Version:** 1.0.0
**Date:** 2025-10-25
**Enforcement:** MANDATORY for all component usage
**Source:** shadcn/ui component library + AIQ extensions

## Purpose

This document provides decision trees and usage guidelines for when to use each component in AIQ's design system.

---

## Component Decision Trees

### When to Show Information

```
What type of information are you showing?
├─ Metric/KPI?
│  └─ Use: <MetricCard /> or <StatCard />
│
├─ Data table?
│  └─ Use: <DataTable /> with pagination
│
├─ Chart/visualization?
│  └─ Use: <ChartCard /> with Recharts
│
├─ List of items?
│  ├─ Simple list → <ul> or <Card> with items
│  └─ Complex list → <DataTable />
│
└─ Content/article?
   └─ Use: <Card> with <CardHeader> + <CardContent>
```

---

### When to Collect Input

```
What type of input?
├─ Single-line text?
│  └─ Use: <Input type="text" />
│
├─ Multi-line text?
│  └─ Use: <Textarea />
│
├─ Choice from list?
│  ├─ 2-5 options → <RadioGroup />
│  ├─ 6+ options → <Select />
│  └─ Multiple selections → <MultiSelect /> or <Checkbox> group
│
├─ Boolean (yes/no)?
│  ├─ Single toggle → <Switch />
│  └─ Form checkbox → <Checkbox />
│
├─ Date/time?
│  └─ Use: <DatePicker /> or <Input type="date" />
│
└─ File upload?
   └─ Use: <Input type="file" /> with custom styling
```

---

### When to Trigger Actions

```
What type of action?
├─ Primary action (main task)?
│  └─ Use: <Button variant="default">
│
├─ Secondary action?
│  └─ Use: <Button variant="outline">
│
├─ Destructive action?
│  └─ Use: <Button variant="destructive"> with confirmation
│
├─ Subtle action?
│  └─ Use: <Button variant="ghost">
│
├─ Navigation?
│  ├─ Internal page → <Link> or <Button asChild><Link /></Button>
│  └─ External URL → <a target="_blank">
│
└─ Dropdown menu?
   └─ Use: <DropdownMenu>
```

---

## Component Usage Matrix

| Component | When to Use | When NOT to Use | Example |
|-----------|-------------|-----------------|---------|
| **Card** | Group related content | Single pieces of info | Assessment details, metric groups |
| **Button** | Trigger actions | Navigation (use Link) | "Run Assessment", "Delete" |
| **Input** | Single-line text | Multi-line (use Textarea) | Email, API key, domain name |
| **Select** | Choose 1 from 6+ options | 2-5 options (use RadioGroup) | Filter by status, provider selection |
| **Dialog** | Focused tasks, confirmations | Complex multi-step forms | Delete confirmation, quick settings |
| **Sheet** | Contextual info, mobile nav | Main content (use page) | Filter sidebar, mobile menu |
| **Badge** | Status, labels, small counts | Large numbers (use metric) | "Critical", "Complete", "3 pending" |
| **Alert** | Important messages | Success toasts (use Toast) | Errors, warnings, critical info |
| **Toast** | Transient feedback | Critical errors (use Alert) | "Saved!", "Deleted" |
| **Skeleton** | Loading placeholder | After data loaded | Loading cards, loading table |

---

## shadcn/ui Component Guidelines

### Card Component

**When to use:**
- Grouping related information
- Metric displays
- Content sections
- List items (assessments, clients)

**Structure:**
```tsx
<Card className="rounded-xl">
  <CardHeader>
    <CardTitle>Title</CardTitle>
    <CardDescription>Subtitle or description</CardDescription>
  </CardHeader>
  <CardContent>
    {/* Main content */}
  </CardContent>
  <CardFooter>
    {/* Actions or supplementary info */}
  </CardFooter>
</Card>
```

**Variants:**
```tsx
{/* Standard card */}
<Card>Content</Card>

{/* Hoverable card */}
<Card className="hover:border-brand-500/50 hover:shadow-xl transition-all">
  Content
</Card>

{/* Accent border card (for scores) */}
<Card className="border-l-4 border-l-semantic-error">
  Critical Score
</Card>
```

---

### Button Component

**When to use:**
- Triggering actions
- Form submissions
- Confirmations/cancellations

**Variants:**
```tsx
{/* Primary action */}
<Button>Run Assessment</Button>

{/* Secondary action */}
<Button variant="outline">Cancel</Button>

{/* Destructive action */}
<Button variant="destructive">Delete</Button>

{/* Subtle action */}
<Button variant="ghost">More Options</Button>

{/* Link styled as button */}
<Button variant="link">Learn More</Button>
```

**Sizes:**
```tsx
<Button size="sm">Small</Button>
<Button size="default">Default</Button>
<Button size="lg">Large</Button>
<Button size="icon"><Icon /></Button>  {/* Icon-only, square */}
```

**States:**
```tsx
{/* Loading */}
<Button disabled>
  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
  Loading...
</Button>

{/* Disabled */}
<Button disabled>Disabled</Button>
```

---

### Input & Form Components

**Form structure (required):**
```tsx
<Form {...form}>
  <form onSubmit={form.handleSubmit(onSubmit)}>
    <FormField
      control={form.control}
      name="email"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input placeholder="you@example.com" {...field} />
          </FormControl>
          <FormDescription>
            We'll never share your email.
          </FormDescription>
          <FormMessage />  {/* Error message */}
        </FormItem>
      )}
    />
    <Button type="submit">Submit</Button>
  </form>
</Form>
```

---

### Dialog Component

**When to use:**
- Confirmations (delete, discard changes)
- Quick forms (create new item)
- Focused tasks (edit settings)

**Structure:**
```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogTrigger asChild>
    <Button>Open Dialog</Button>
  </DialogTrigger>
  <DialogContent className="sm:max-w-[425px]">
    <DialogHeader>
      <DialogTitle>Dialog Title</DialogTitle>
      <DialogDescription>
        Optional description
      </DialogDescription>
    </DialogHeader>
    {/* Content */}
    <DialogFooter>
      <Button variant="outline" onClick={() => setOpen(false)}>
        Cancel
      </Button>
      <Button onClick={handleSave}>Save</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

---

### Badge Component

**When to use:**
- Status indicators
- Labels/tags
- Small counts
- Score ranges

**Variants:**
```tsx
<Badge variant="default">Default</Badge>
<Badge variant="secondary">Secondary</Badge>
<Badge variant="destructive">Critical</Badge>
<Badge variant="outline">Outline</Badge>

{/* Custom semantic badges */}
<Badge className="bg-semantic-success/10 text-semantic-success">
  Excellent (76-100)
</Badge>
<Badge className="bg-semantic-warning/10 text-semantic-warning">
  Needs Improvement (26-50)
</Badge>
```

---

### Alert Component

**When to use:**
- Errors (persistent)
- Warnings (important)
- Information (contextual help)

**NOT for:**
- Success messages (use Toast)
- Transient feedback (use Toast)

**Structure:**
```tsx
<Alert variant="destructive">
  <AlertTriangle className="h-4 w-4" />
  <AlertTitle>Error</AlertTitle>
  <AlertDescription>
    Your session has expired. Please log in again.
  </AlertDescription>
</Alert>
```

---

### Toast Component

**When to use:**
- Success confirmations ("Saved!")
- Transient feedback ("Copied to clipboard")
- Brief notifications

**NOT for:**
- Errors (use Alert for persistence)
- Critical warnings (use Alert)

**Usage:**
```tsx
import { toast } from 'sonner'

toast.success('Assessment completed!', {
  description: 'Score: 68/100 (Good standing)',
  action: {
    label: 'View Results',
    onClick: () => router.push(`/assessments/${id}`)
  }
})

toast.error('Failed to save changes', {
  description: 'Please try again or contact support.'
})
```

---

### Select Component

**When to use:**
- Choose 1 option from 6+ choices
- Filtering lists
- Settings dropdowns

**NOT for:**
- 2-5 options (use RadioGroup)
- Multi-select (use MultiSelect or Checkbox group)

```tsx
<Select value={value} onValueChange={setValue}>
  <SelectTrigger>
    <SelectValue placeholder="Select an option" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="option1">Option 1</SelectItem>
    <SelectItem value="option2">Option 2</SelectItem>
    <SelectItem value="option3">Option 3</SelectItem>
  </SelectContent>
</Select>
```

---

### DataTable Component

**When to use:**
- Tabular data with sorting/filtering
- Lists with multiple columns
- Data that needs pagination

**Features:**
- Column sorting
- Row selection
- Pagination
- Filtering
- Responsive (mobile = cards)

```tsx
<DataTable
  data={assessments}
  columns={columns}
  pagination={{
    pageSize: 25,
    currentPage: 1,
    totalPages: 10
  }}
  enableRowSelection
  enableColumnFilters
/>
```

---

## Component Composition Patterns

### Metric Card Pattern

```tsx
<Card className="rounded-xl hover:border-brand-500/50 transition-all">
  <CardHeader>
    <div className="flex items-center gap-2 text-muted-foreground mb-2">
      <TrendingUp className="h-4 w-4" />
      <span className="text-body-sm font-medium">Visibility Score</span>
    </div>
  </CardHeader>
  <CardContent>
    <div className="flex items-baseline gap-2">
      <span className="text-metric-xl font-mono text-semantic-error">
        28/100
      </span>
      <Badge variant="destructive" className="text-body-xs">
        Critical
      </Badge>
    </div>
    <p className="text-body-sm text-muted-foreground mt-2">
      30% weight · Below industry average
    </p>
  </CardContent>
</Card>
```

---

### Form Pattern

```tsx
<Card>
  <CardHeader>
    <CardTitle>Run New Assessment</CardTitle>
    <CardDescription>
      Enter client details to begin AEO analysis
    </CardDescription>
  </CardHeader>
  <CardContent>
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="clientDomain"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Client Domain</FormLabel>
              <FormControl>
                <Input placeholder="https://example.com" {...field} />
              </FormControl>
              <FormDescription>
                The primary website to assess
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="competitors"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Competitors (optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="competitor1.com, competitor2.com"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Comma-separated list of competitor domains
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running...
            </>
          ) : (
            'Run Assessment'
          )}
        </Button>
      </form>
    </Form>
  </CardContent>
</Card>
```

---

### Empty State Pattern

```tsx
<Card className="flex min-h-[400px] items-center justify-center">
  <CardContent className="flex flex-col items-center text-center p-12">
    <div className="mb-4 inline-flex rounded-full bg-brand-500/10 p-6">
      <Sparkles className="h-12 w-12 text-brand-500" />
    </div>
    <CardTitle className="text-heading-md mb-2">
      No assessments yet
    </CardTitle>
    <CardDescription className="max-w-sm mb-6">
      Run your first AEO assessment to see citation analytics and competitive benchmarks.
    </CardDescription>
    <div className="flex gap-3">
      <Button onClick={createAssessment}>
        <Plus className="mr-2 h-4 w-4" />
        Run First Assessment
      </Button>
      <Button variant="outline" asChild>
        <Link href="/docs">View Documentation</Link>
      </Button>
    </div>
  </CardContent>
</Card>
```

---

### Loading State Pattern

```tsx
{isLoading ? (
  <div className="space-y-4">
    {/* Skeleton mimics card structure */}
    <Card className="rounded-xl">
      <CardHeader>
        <Skeleton className="h-5 w-32 mb-2" />  {/* Title */}
        <Skeleton className="h-4 w-48" />       {/* Description */}
      </CardHeader>
      <CardContent>
        <Skeleton className="h-12 w-24 mb-2" /> {/* Metric */}
        <Skeleton className="h-3 w-full" />     {/* Detail */}
      </CardContent>
    </Card>
    <Card className="rounded-xl">
      <CardHeader>
        <Skeleton className="h-5 w-32 mb-2" />
        <Skeleton className="h-4 w-48" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-12 w-24 mb-2" />
        <Skeleton className="h-3 w-full" />
      </CardContent>
    </Card>
  </div>
) : (
  <AssessmentList data={data} />
)}
```

---

## Component Anti-Patterns

### ❌ DON'T: Nest Cards
```tsx
<Card>
  <Card>  {/* Nested cards break visual hierarchy */}
    Content
  </Card>
</Card>
```

### ✅ DO: Use CardContent sections
```tsx
<Card>
  <CardContent className="space-y-4">
    <div className="p-4 bg-muted rounded-lg">Section 1</div>
    <div className="p-4 bg-muted rounded-lg">Section 2</div>
  </CardContent>
</Card>
```

---

### ❌ DON'T: Use Dialog for complex flows
```tsx
<Dialog>
  {/* 10-step wizard inside dialog = bad UX */}
  <MultiStepWizard steps={10} />
</Dialog>
```

### ✅ DO: Use dedicated page for complex flows
```tsx
{/* Wizard gets its own page */}
<Route path="/assessments/new" component={AssessmentWizard} />
```

---

### ❌ DON'T: Mix Button and Link styling
```tsx
<a href="/page" className="button-styles">Link styled as button</a>
<button onClick={navigate}>Button for navigation</button>
```

### ✅ DO: Use correct semantic element
```tsx
<Button asChild>
  <Link href="/page">Navigation Link</Link>
</Button>

<Button onClick={handleAction}>Action Button</Button>
```

---

## Component Checklist

### Pre-Implementation:
- [ ] Is this the correct component for the task?
- [ ] Are all required props provided?
- [ ] Is accessibility considered (aria-label, keyboard nav)?
- [ ] Is loading state designed?
- [ ] Is error state designed?
- [ ] Is empty state designed?

### Post-Implementation:
- [ ] Does component match design system styling?
- [ ] Are interactive states tested (hover, focus, active, disabled)?
- [ ] Is keyboard navigation working?
- [ ] Is screen reader experience tested?
- [ ] Are responsive breakpoints tested?

---

## Related Documentation

- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`
- **Interaction Patterns:** `.agent-os/instructions/design/interaction-patterns.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
**Source:** shadcn/ui + AIQ extensions
