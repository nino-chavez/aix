# Accessibility Strategy

**Version:** 1.0.0  
**Date:** 2025-10-25  
**Enforcement:** MANDATORY - WCAG 2.1 AA Compliance Required  
**Applies to:** All user-facing features

## Purpose

AIQ must be accessible to all users, including those with disabilities. This is both a legal requirement and a moral imperative.

**Target:** WCAG 2.1 Level AA compliance (minimum)

---

## The Four Principles (POUR)

### 1. Perceivable

**Information must be presentable to users in ways they can perceive.**

#### Color Contrast (MANDATORY)
- **Normal text:** 4.5:1 minimum contrast ratio
- **Large text (18px+):** 3:1 minimum
- **UI components:** 3:1 minimum

```tsx
// ✅ GOOD: High contrast
<p className="text-foreground">Text</p>  // White on #0D0D0D = 21:1

// ✅ ACCEPTABLE: Sufficient contrast
<p className="text-muted-foreground">Secondary</p>  // #A3A3A3 on #0D0D0D = 7.1:1

// ❌ BAD: Insufficient contrast
<p className="text-muted">Low contrast</p>  // #6B6B6B on #0D0D0D = 4.2:1 (too low for small text)
```

#### Alternative Text
```tsx
// ✅ Images
<img src="chart.png" alt="Bar chart showing 68/100 AEO score" />

// ✅ Icon buttons
<Button aria-label="Delete assessment" size="icon">
  <Trash2 className="h-4 w-4" />
</Button>

// ✅ Decorative images
<img src="decoration.svg" alt="" role="presentation" />
```

---

### 2. Operable

**Users must be able to operate the interface.**

#### Keyboard Navigation (MANDATORY)
```tsx
// ✅ All interactive elements keyboard accessible
<Button
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      handleClick()
    }
  }}
>
  Click Me
</Button>

// ✅ Visible focus indicators
<Button className="focus:ring-2 focus:ring-brand-500 focus:ring-offset-2">
  Focus Me
</Button>

// ✅ Skip links
<a href="#main-content" className="sr-only focus:not-sr-only">
  Skip to main content
</a>
```

#### Focus Management
```tsx
// ✅ Modal focus trap (automatic with Radix UI)
<Dialog>
  <DialogContent>
    {/* Focus trapped inside, Esc to close */}
  </DialogContent>
</Dialog>

// ✅ Restore focus after modal closes
const openModal = () => {
  const previousFocus = document.activeElement
  setModalOpen(true)
  
  // On close, restore focus
  onClose(() => {
    previousFocus?.focus()
  })
}
```

---

### 3. Understandable

**Information and operation must be understandable.**

#### Clear Labels
```tsx
// ✅ Descriptive labels
<FormField>
  <FormLabel htmlFor="client-domain">Client Domain</FormLabel>
  <Input id="client-domain" placeholder="https://example.com" />
  <FormDescription>
    The primary website to assess
  </FormDescription>
</FormField>

// ❌ Ambiguous labels
<Input placeholder="Enter" />  // Enter what?
```

#### Error Messages
```tsx
// ✅ Clear, actionable errors
<Alert variant="destructive">
  <AlertTitle>Invalid API Key</AlertTitle>
  <AlertDescription>
    Your API key must start with "sk-ant-". 
    Go to Settings → API Keys to update.
  </AlertDescription>
</Alert>

// ❌ Cryptic errors
<Alert>Error 500</Alert>
```

---

### 4. Robust

**Content must be robust enough to work with assistive technologies.**

#### Semantic HTML
```tsx
// ✅ Use semantic elements
<header role="banner">
  <nav role="navigation" aria-label="Primary">
    <ul>
      <li><a href="/dashboard">Dashboard</a></li>
    </ul>
  </nav>
</header>

<main role="main" id="main-content">
  <article>
    <h1>Page Title</h1>
  </article>
</main>

// ❌ Non-semantic divs
<div className="header">
  <div className="nav">
    <div className="link">Dashboard</div>
  </div>
</div>
```

#### ARIA Labels
```tsx
// ✅ Live regions for dynamic updates
<div aria-live="polite" aria-atomic="true">
  {isRunning && <span>Assessment {progress}% complete</span>}
</div>

// ✅ Landmark regions
<aside role="complementary" aria-label="Filters">
  {/* Sidebar */}
</aside>

// ✅ Button labels
<button aria-label="Close modal" aria-pressed={isOpen}>
  <X className="h-4 w-4" />
</button>
```

---

## Accessibility Checklist

### Pre-Implementation:
- [ ] Color contrast verified (4.5:1 for text, 3:1 for UI)
- [ ] All interactive elements keyboard accessible
- [ ] Focus indicators visible and styled
- [ ] Alternative text for images planned
- [ ] Form labels associated with inputs
- [ ] Error messages clear and actionable

### Post-Implementation:
- [ ] Keyboard navigation tested (Tab through all elements)
- [ ] Screen reader tested (VoiceOver/NVDA)
- [ ] Color contrast verified with tool (WebAIM, Lighthouse)
- [ ] Focus order logical (top-to-bottom, left-to-right)
- [ ] Forms submittable via Enter key
- [ ] Modals closable via Escape key
- [ ] No keyboard traps (can navigate out of all elements)

---

## Testing Tools

- **Automated:** Lighthouse, axe DevTools, WAVE
- **Manual:** Keyboard navigation, screen readers
- **Screen Readers:** VoiceOver (Mac), NVDA (Windows), JAWS (Windows)

---

## Related Documentation

- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`
- **Design System:** `.agent-os/instructions/compliance/design-system.md`

---

**Version:** 1.0.0  
**Last Updated:** 2025-10-25  
**Status:** Active Enforcement Document  
**Compliance:** WCAG 2.1 Level AA
