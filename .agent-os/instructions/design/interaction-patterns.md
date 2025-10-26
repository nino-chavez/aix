# Interaction Design Patterns

**Version:** 1.0.0  
**Date:** 2025-10-25  
**Enforcement:** MANDATORY for all interactive elements  
**Applies to:** Designers and engineers implementing interactions

## Purpose

This document defines interaction patterns, micro-interactions, and state management for AIQ's interface. Consistent interactions improve learnability and user confidence.

---

## Button Interactions

### Visual States

```tsx
// Default state
<Button className="bg-brand-500 text-white">
  Click Me
</Button>

// Hover state (automatic via Tailwind)
<Button className="bg-brand-500 hover:bg-brand-600 transition-colors">
  Hover Over Me
</Button>

// Active/pressed state
<Button className="bg-brand-500 hover:bg-brand-600 active:bg-brand-700">
  Press Me
</Button>

// Focus state (keyboard navigation)
<Button className="focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2">
  Tab to Focus
</Button>

// Disabled state
<Button disabled className="opacity-50 cursor-not-allowed">
  Disabled
</Button>

// Loading state
<Button disabled>
  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
  Loading...
</Button>
```

---

## Form Interactions

### Input States

```tsx
// Default
<Input placeholder="Enter text" />

// Focus
<Input className="focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20" />

// Error
<Input className="border-semantic-error focus:ring-semantic-error/20" />

// Success
<Input className="border-semantic-success focus:ring-semantic-success/20" />

// Disabled
<Input disabled className="opacity-50 cursor-not-allowed" />
```

### Real-Time Validation

```tsx
<FormField>
  <FormLabel>API Key</FormLabel>
  <FormControl>
    <Input
      value={apiKey}
      onChange={(e) => validateApiKey(e.target.value)}
      className={cn(
        isValidating && "border-semantic-warning",
        isValid === false && "border-semantic-error",
        isValid === true && "border-semantic-success"
      )}
    />
  </FormControl>
  {isValid === false && (
    <FormMessage>Invalid format</FormMessage>
  )}
  {isValid === true && (
    <FormDescription className="text-semantic-success">
      <CheckCircle className="inline h-3 w-3 mr-1" />
      Valid key
    </FormDescription>
  )}
</FormField>
```

---

## Hover Interactions

### Card Hover Effects

```tsx
<Card className="transition-all duration-200 hover:border-brand-500/50 hover:shadow-xl hover:-translate-y-1">
  {/* Card lifts and glows on hover */}
</Card>
```

### Link Hover Effects

```tsx
<a className="text-brand-500 hover:underline hover:text-brand-600 transition-colors">
  Learn More
</a>
```

---

## Loading Patterns

### Skeleton Loaders

```tsx
{isLoading ? (
  <div className="space-y-4">
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-32 w-full" />
  </div>
) : (
  <DataGrid data={data} />
)}
```

### Progress Indicators

```tsx
<Progress value={progress} className="w-full" />
<p className="text-body-sm text-muted-foreground mt-2">
  {progress}% complete
</p>
```

### Spinners

```tsx
<div className="flex items-center justify-center p-12">
  <Loader2 className="h-8 w-8 animate-spin text-brand-500" />
</div>
```

---

## Micro-Interactions

### Button Click Feedback

```tsx
<motion.button
  whileTap={{ scale: 0.95 }}
  className="bg-brand-500 px-4 py-2 rounded-lg"
>
  Click Me
</motion.button>
```

### Card Entrance Animation

```tsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ duration: 0.3 }}
>
  <Card />
</motion.div>
```

### Staggered List Animation

```tsx
{items.map((item, index) => (
  <motion.div
    key={item.id}
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: index * 0.05 }}
  >
    <ListItem {...item} />
  </motion.div>
))}
```

---

## Modal/Dialog Interactions

### Opening Animation

```tsx
<Dialog>
  <DialogContent className="animate-in fade-in-0 zoom-in-95">
    {/* Content fades and zooms in */}
  </DialogContent>
</Dialog>
```

### Focus Trap

```tsx
// Automatic via Radix UI Dialog
<Dialog>
  <DialogContent>
    {/* Focus trapped inside modal */}
    {/* Tab cycles through focusable elements */}
    {/* Esc key closes modal */}
  </DialogContent>
</Dialog>
```

---

## Dropdown/Select Interactions

### Opening Animation

```tsx
<DropdownMenuContent className="animate-in fade-in-0 slide-in-from-top-2">
  <DropdownMenuItem>Option 1</DropdownMenuItem>
  <DropdownMenuItem>Option 2</DropdownMenuItem>
</DropdownMenuContent>
```

### Keyboard Navigation

- Arrow keys: Navigate options
- Enter: Select option
- Esc: Close dropdown
- Type: Jump to option starting with typed letter

---

## Drag & Drop Interactions

### Visual Feedback

```tsx
<div
  className={cn(
    "border-2 border-dashed rounded-xl p-12",
    isDragging ? "border-brand-500 bg-brand-500/10" : "border-border"
  )}
  onDragOver={(e) => {
    e.preventDefault()
    setIsDragging(true)
  }}
  onDragLeave={() => setIsDragging(false)}
  onDrop={handleDrop}
>
  {isDragging ? (
    <p className="text-brand-500">Drop files here</p>
  ) : (
    <p className="text-muted-foreground">Drag files here</p>
  )}
</div>
```

---

## Toast Notifications

### Success Toast

```tsx
toast.success('Assessment completed!', {
  description: 'Score: 68/100',
  duration: 3000  // 3 seconds
})
```

### Error Toast

```tsx
toast.error('Failed to save', {
  description: 'Please try again',
  action: {
    label: 'Retry',
    onClick: retry
  }
})
```

---

## Confirmation Dialogs

### Delete Confirmation

```tsx
<AlertDialog>
  <AlertDialogTrigger asChild>
    <Button variant="destructive">Delete</Button>
  </AlertDialogTrigger>
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>Are you sure?</AlertDialogTitle>
      <AlertDialogDescription>
        This action cannot be undone.
      </AlertDialogDescription>
    </AlertDialogHeader>
    <AlertDialogFooter>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
      <AlertDialogAction variant="destructive" onClick={deleteItem}>
        Delete
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
```

---

## Interaction Timing

| Interaction | Duration | Easing | Use For |
|-------------|----------|--------|---------|
| **Instant** | 100-150ms | ease-out | Button hover, focus states |
| **Fast** | 200-250ms | ease-in-out | Dropdowns, tooltips |
| **Normal** | 300ms | ease-in-out | Page transitions, modals |
| **Slow** | 500ms | ease-out | Large animations, emphasis |

```tsx
{/* Fast */}
<Button className="transition-colors duration-150">Hover</Button>

{/* Normal */}
<Dialog className="animate-in fade-in-0 duration-300">Modal</Dialog>

{/* Slow */}
<motion.div animate={{ scale: 1 }} transition={{ duration: 0.5 }}>
  Emphasized
</motion.div>
```

---

## Reduced Motion

### Respecting User Preferences

```tsx
{/* Disable animations for users who prefer reduced motion */}
<motion.div
  animate={{ x: 100 }}
  transition={{
    duration: 0.3,
    // Disable motion if user prefers reduced motion
    ...(prefersReducedMotion && { duration: 0 })
  }}
>
  Content
</motion.div>

{/* Or use Tailwind's motion-reduce: */}
<div className="transition-transform duration-300 motion-reduce:transition-none">
  Content
</div>
```

---

## Related Documentation

- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`
- **Component Usage:** `.agent-os/instructions/design/component-usage.md`
- **Design System:** `.agent-os/instructions/compliance/design-system.md`

---

**Version:** 1.0.0  
**Last Updated:** 2025-10-25  
**Status:** Active Enforcement Document
