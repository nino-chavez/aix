# Design Review Checklist

**Version:** 1.0.0
**Date:** 2025-10-25
**Purpose:** Comprehensive validation before feature launch
**Applies to:** All new features and significant updates

## Purpose

This checklist ensures every feature meets AIQ's design, usability, accessibility, and performance standards before release.

**Usage:** Copy this checklist into feature tickets/PRs and complete before merging to main.

---

## Pre-Implementation Review

### Strategic Alignment
- [ ] Feature aligns with AIQ's internal platform positioning (not client self-service)
- [ ] Feature supports consultant workflow (assessment → score → report)
- [ ] Feature enhances AEO Readiness Score framework
- [ ] Roadmap phase documented (Phase 1-5)
- [ ] Service generation opportunity identified ($100k-$1.45M)

### Information Architecture
- [ ] Feature maps to consultant mental model (not technical structure)
- [ ] Content hierarchy defined (primary → secondary → tertiary)
- [ ] Navigation placement determined (primary nav vs. page)
- [ ] Empty states designed (zero state, error, no results)
- [ ] Loading states designed (skeleton, progress, spinner)
- [ ] Error states designed with recovery options

### Visual Hierarchy
- [ ] Size hierarchy applied (headings > body > supporting)
- [ ] Color hierarchy applied (high contrast for primary content)
- [ ] Position hierarchy considered (top-left = most important)
- [ ] Whitespace hierarchy (more space = more importance)
- [ ] Gestalt principles applied (proximity, similarity, continuity)

### Design Decisions
- [ ] Size selections from design system scale (not arbitrary)
- [ ] Shape selections consistent (rounded-xl for cards, etc.)
- [ ] Color selections have semantic meaning (not decorative)
- [ ] Contrast ratios verified (4.5:1 minimum for text)
- [ ] Decision rationale documented

---

## Implementation Review

### Component Usage
- [ ] Using shadcn/ui components (not custom reimplementations)
- [ ] Component API followed correctly (props, variants)
- [ ] Correct component for task (Button for actions, Link for navigation)
- [ ] Loading states implemented (Button disabled, Skeleton loaders)
- [ ] Error states implemented (Alert, FormMessage)
- [ ] Empty states implemented (EmptyState component)

### Layout & Grid
- [ ] Grid system used correctly (12-column or semantic)
- [ ] Spacing from design system scale (gap-4, gap-6, gap-12)
- [ ] Responsive breakpoints defined (mobile, tablet, desktop)
- [ ] Mobile layout tested (375px minimum)
- [ ] Container widths appropriate (max-w-7xl, max-w-3xl, etc.)
- [ ] Horizontal scroll prevented at all sizes

### Typography
- [ ] Font families correct (font-sans for text, font-mono for metrics)
- [ ] Type scale followed (text-heading-xl, text-body-md, etc.)
- [ ] Line heights appropriate (1.6 for body, 1.3 for headings)
- [ ] Letter spacing appropriate (-0.02em for large text)
- [ ] Text alignment appropriate (left for body, center for heroes)

### Colors
- [ ] Brand colors used correctly (brand-500 for primary actions)
- [ ] Semantic colors used correctly (success green, error red, etc.)
- [ ] AEO score colors applied (0-25 red, 26-50 amber, 51-75 blue, 76-100 green)
- [ ] Chart colors distinct (chart-1 through chart-8 for multi-series)
- [ ] No random hex colors (all from design system)

### Interactions
- [ ] Hover states defined (buttons, cards, links)
- [ ] Focus states defined (visible ring, 2px, brand-500)
- [ ] Active/pressed states defined (darker color on click)
- [ ] Disabled states defined (opacity-50, cursor-not-allowed)
- [ ] Loading states defined (spinner, progress, skeleton)
- [ ] Transitions smooth (150-300ms, ease-out)
- [ ] Reduced motion respected (motion-reduce utility)

---

## Accessibility Review (WCAG 2.1 AA)

### Perceivable
- [ ] Color contrast verified (4.5:1 for text, 3:1 for UI)
- [ ] Alternative text for images (alt attribute, descriptive)
- [ ] Text resizable to 200% without loss of functionality
- [ ] Color not sole means of conveying information

### Operable
- [ ] All functionality keyboard accessible (Tab, Enter, Esc)
- [ ] Focus indicators visible (2px ring, brand-500)
- [ ] No keyboard traps (can navigate out of all elements)
- [ ] Skip links provided (skip to main content)
- [ ] Focus order logical (top-to-bottom, left-to-right)
- [ ] Time limits have controls (pause, extend, disable)

### Understandable
- [ ] Labels clear and descriptive (not ambiguous)
- [ ] Error messages actionable (problem + solution)
- [ ] Form inputs have labels (FormLabel + Input association)
- [ ] Instructions provided for complex interactions
- [ ] Consistent navigation (same locations across pages)
- [ ] Consistent identification (same icons for same actions)

### Robust
- [ ] Semantic HTML used (header, nav, main, article)
- [ ] ARIA labels on icon-only buttons (aria-label attribute)
- [ ] ARIA roles on custom components (role attribute)
- [ ] ARIA live regions for dynamic content (aria-live="polite")
- [ ] ARIA landmarks for page sections (role="navigation")
- [ ] Form validation with ARIA (aria-invalid, aria-describedby)

---

## Content & Microcopy Review

### Voice & Tone
- [ ] Voice professional and confident (not casual)
- [ ] Tone appropriate for context (success, error, warning)
- [ ] Terminology consistent with standards (Assessment not Evaluation)
- [ ] Active voice preferred ("Run assessment" not "Assessment can be run")
- [ ] Second person used ("Your score" not "The score")

### Clarity
- [ ] Button labels specific ("Delete Client" not "OK")
- [ ] Error messages explain problem + solution
- [ ] Success messages brief and encouraging
- [ ] Form labels concise (1-3 words)
- [ ] Help text provided where needed (FormDescription)
- [ ] No jargon without explanation

### Consistency
- [ ] Same terms used everywhere (not "Assessment" in one place, "Evaluation" elsewhere)
- [ ] Same phrasing for similar actions ("Delete Client" not "Remove Client")
- [ ] Same capitalization style (Title Case for buttons, Sentence case for body)

---

## Performance Review

### Load Time
- [ ] First Contentful Paint < 1s
- [ ] Time to Interactive < 2s
- [ ] Largest Contentful Paint < 2.5s
- [ ] No layout shift (CLS = 0)

### Runtime
- [ ] Interactions respond in < 100ms (button clicks)
- [ ] Page transitions < 300ms
- [ ] No janky animations (60fps, GPU-accelerated)
- [ ] Optimistic UI updates (immediate feedback)

### Bundle Size
- [ ] No unnecessary dependencies added
- [ ] Dynamic imports used for large components
- [ ] Images optimized (WebP, compressed)
- [ ] Code split appropriately (route-based)

---

## Testing Checklist

### Manual Testing
- [ ] Tested on mobile (375px - iPhone SE)
- [ ] Tested on tablet (768px - iPad)
- [ ] Tested on desktop (1280px+)
- [ ] Tested on large desktop (1920px+)
- [ ] Tested all interactive states (hover, focus, active, disabled)
- [ ] Tested all data states (loading, empty, error, success)

### Keyboard Navigation
- [ ] Tab through all interactive elements
- [ ] Enter/Space activates buttons
- [ ] Escape closes modals/dropdowns
- [ ] Arrow keys navigate lists/dropdowns
- [ ] Form submittable via Enter key

### Screen Reader Testing
- [ ] Tested with VoiceOver (Mac) or NVDA (Windows)
- [ ] All content announced correctly
- [ ] Landmarks identified correctly
- [ ] Focus announced correctly
- [ ] Live regions announce updates

### Automated Testing
- [ ] Lighthouse score 90+ (Performance, Accessibility, Best Practices)
- [ ] axe DevTools: 0 violations
- [ ] WAVE: 0 errors
- [ ] TypeScript compilation: 0 errors
- [ ] ESLint: 0 errors (or documented exceptions)

---

## Browser Testing

### Required Browsers
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)

### Mobile Browsers
- [ ] Safari iOS (latest)
- [ ] Chrome Android (latest)

---

## Final Review

### Pre-Launch Checklist
- [ ] All checklist items above completed
- [ ] Design approved by design lead
- [ ] Code reviewed by senior engineer
- [ ] QA testing completed
- [ ] Documentation updated
- [ ] Analytics tracking implemented
- [ ] Error monitoring configured (Sentry)
- [ ] Performance monitoring configured (Vercel)

### Stakeholder Approvals
- [ ] Product Manager approval
- [ ] Design Lead approval
- [ ] Engineering Lead approval
- [ ] QA approval

---

## Post-Launch Monitoring

### Week 1
- [ ] Monitor error rates (Sentry)
- [ ] Monitor performance (Vercel Analytics)
- [ ] Monitor user feedback (support tickets)
- [ ] Monitor analytics (feature usage)

### Week 2-4
- [ ] Review user behavior (Hotjar/PostHog)
- [ ] Identify pain points (high drop-off)
- [ ] Collect consultant feedback
- [ ] Plan iteration if needed

---

## Exceptions & Waivers

If any checklist item cannot be completed, document the exception:

**Item:** [Checklist item that can't be completed]
**Reason:** [Why it can't be completed]
**Impact:** [What's the risk?]
**Mitigation:** [How are we reducing risk?]
**Approved by:** [Name + Date]

**Example:**
- **Item:** Screen reader testing with JAWS
- **Reason:** No Windows machine available on team
- **Impact:** May have JAWS-specific issues
- **Mitigation:** Tested with NVDA (similar screen reader), plan JAWS testing in sprint +1
- **Approved by:** Design Lead, 2025-10-25

---

## Checklist Usage

### For Designers:
1. Complete **Pre-Implementation Review** before handoff
2. Provide designs for all states (loading, empty, error)
3. Document design decisions (why this color/size/shape?)

### For Engineers:
1. Complete **Implementation Review** during development
2. Complete **Accessibility Review** before PR
3. Complete **Testing Checklist** before requesting review

### For QA:
1. Complete **Manual Testing** section
2. Complete **Browser Testing** section
3. Run automated tests and document results

### For Product:
1. Review **Strategic Alignment** section
2. Approve final feature before launch
3. Monitor **Post-Launch Monitoring** metrics

---

## Related Documentation

- **Design System:** `.agent-os/instructions/compliance/design-system.md`
- **UX Principles:** `.agent-os/instructions/design/ux-principles.md`
- **Accessibility Strategy:** `.agent-os/instructions/design/accessibility-strategy.md`
- **Design Vision:** `.agent-os/instructions/design/design-vision.md`

---

**Version:** 1.0.0
**Last Updated:** 2025-10-25
**Status:** Active Enforcement Document
**Usage:** Required for all feature launches
