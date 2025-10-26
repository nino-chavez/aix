# AIQ Design Documentation

**Version:** 1.0.0
**Date:** 2025-10-25
**Status:** Complete Design System Documentation

## Purpose

This directory contains comprehensive design documentation for the AIQ platform, covering information architecture, visual design principles, UX guidelines, and implementation standards.

**Target Audience:** Designers, engineers, product managers, and AI coding assistants working on AIQ.

---

## Documentation Structure

### 📐 Foundational Principles

**Must-read documents that establish core design philosophy:**

1. **[Design Vision](./design-vision.md)** - Strategic design direction and philosophy
   - Enterprise B2B positioning
   - Data-driven aesthetics
   - Consultant-first approach
   - Competitive positioning

2. **[Information Architecture](./information-architecture.md)** - How content is organized
   - Task-oriented structure
   - Content hierarchy (pyramid model)
   - Mental model alignment
   - Progressive disclosure
   - Navigation patterns

3. **[Visual Hierarchy](./visual-hierarchy.md)** - Gestalt principles & visual laws
   - Law of Proximity
   - Law of Similarity
   - Law of Continuity
   - Figure-ground relationships
   - Visual weight distribution

4. **[UI/UX Design Principles](./ux-principles.md)** - Core UX principles
   - Recognition over recall
   - Progressive disclosure
   - Feedback & system status
   - Error prevention
   - Consistency & standards

---

### 🎨 Design Decisions

**Practical guides for making design choices:**

5. **[Design Decisions Framework](./design-decisions.md)** - When to use size, shape, color
   - Size decision tree (importance hierarchy)
   - Shape decision tree (component types)
   - Color decision tree (semantic meaning)
   - Combined decision examples
   - Anti-patterns to avoid

---

### 🧩 Component Guidelines

**How to use components correctly:**

6. **[Component Usage Guidelines](./component-usage.md)** - shadcn/ui component patterns
   - Component decision trees
   - Usage matrix (when to use what)
   - Component composition patterns
   - Loading/empty/error state patterns
   - Anti-patterns to avoid

---

### 📏 Layout & Structure

**Grid systems and layout patterns:**

7. **[Layout & Grid Philosophy](./layout-grid.md)** - Grid systems and responsive design
   - 12-column grid system
   - Spacing system (vertical rhythm)
   - Responsive breakpoints (mobile-first)
   - Layout templates (dashboard, detail, form)
   - Container widths

---

### ⚡ Interactions

**How elements behave and respond:**

8. **[Interaction Design Patterns](./interaction-patterns.md)** - Micro-interactions and states
   - Button interactions (hover, focus, active, disabled)
   - Form interactions (validation, feedback)
   - Loading patterns (skeleton, progress, spinner)
   - Micro-interactions (animations)
   - Modal/dialog interactions
   - Interaction timing (100ms, 200ms, 300ms)

---

### ♿ Accessibility

**Ensuring inclusive design:**

9. **[Accessibility Strategy](./accessibility-strategy.md)** - WCAG 2.1 AA compliance
   - The Four Principles (POUR)
   - Keyboard navigation (mandatory)
   - Screen reader support (ARIA)
   - Color contrast (4.5:1 minimum)
   - Focus management
   - Testing tools and methods

---

### ✍️ Content & Microcopy

**Writing clear, helpful copy:**

10. **[Content Strategy & Microcopy](./content-strategy.md)** - Voice, tone, and copy patterns
    - Voice & tone guidelines
    - Button label patterns
    - Error message formula
    - Empty state patterns
    - Terminology standards
    - Writing guidelines

---

### ✅ Quality Assurance

**Ensuring quality before launch:**

11. **[Design Review Checklist](./design-review-checklist.md)** - Comprehensive pre-launch validation
    - Strategic alignment
    - Information architecture review
    - Visual hierarchy review
    - Component usage review
    - Accessibility review (WCAG 2.1 AA)
    - Content & microcopy review
    - Performance review
    - Testing checklist

---

## Quick Reference

### For Designers

**Starting a new feature?**
1. Read: [Design Vision](./design-vision.md)
2. Plan IA: [Information Architecture](./information-architecture.md)
3. Apply principles: [Visual Hierarchy](./visual-hierarchy.md)
4. Make decisions: [Design Decisions](./design-decisions.md)
5. Review before handoff: [Design Review Checklist](./design-review-checklist.md)

**Need to make a decision?**
- Size: [Design Decisions - Size](./design-decisions.md#when-to-use-size)
- Shape: [Design Decisions - Shape](./design-decisions.md#when-to-use-shape)
- Color: [Design Decisions - Color](./design-decisions.md#when-to-use-color)
- Component: [Component Usage](./component-usage.md#component-decision-trees)

---

### For Engineers

**Implementing a feature?**
1. Review: [Component Usage Guidelines](./component-usage.md)
2. Apply: [Layout & Grid Philosophy](./layout-grid.md)
3. Implement: [Interaction Design Patterns](./interaction-patterns.md)
4. Ensure: [Accessibility Strategy](./accessibility-strategy.md)
5. Validate: [Design Review Checklist](./design-review-checklist.md)

**Need implementation guidance?**
- Components: [Component Usage](./component-usage.md)
- Layout: [Layout & Grid](./layout-grid.md)
- Interactions: [Interaction Patterns](./interaction-patterns.md)
- Copy: [Content Strategy](./content-strategy.md)

---

### For Product Managers

**Planning a feature?**
1. Align strategy: [Design Vision](./design-vision.md)
2. Define IA: [Information Architecture](./information-architecture.md)
3. Review UX: [UX Principles](./ux-principles.md)
4. Pre-launch check: [Design Review Checklist](./design-review-checklist.md)

---

### For AI Coding Assistants

**Implementing design work?**
1. **Load core context:**
   - [Design Vision](./design-vision.md) - Philosophy
   - [Component Usage](./component-usage.md) - What to use
   - [Design Decisions](./design-decisions.md) - How to decide

2. **Apply principles:**
   - [Visual Hierarchy](./visual-hierarchy.md) - Gestalt laws
   - [UX Principles](./ux-principles.md) - Usability heuristics
   - [Accessibility](./accessibility-strategy.md) - WCAG compliance

3. **Validate work:**
   - [Design Review Checklist](./design-review-checklist.md) - Before committing

**Quick lookups:**
- Size decisions: `design-decisions.md#size-decision-tree`
- Color decisions: `design-decisions.md#color-decision-tree`
- Component selection: `component-usage.md#component-decision-trees`
- Layout patterns: `layout-grid.md#layout-templates`

---

## Documentation Map

### By Topic

| Topic | Document | Use When |
|-------|----------|----------|
| **Strategy** | Design Vision | Setting direction, making tradeoffs |
| **IA** | Information Architecture | Organizing content, planning navigation |
| **Visual Design** | Visual Hierarchy | Applying Gestalt principles, creating hierarchy |
| **UX** | UX Principles | Designing interactions, user flows |
| **Decisions** | Design Decisions | Choosing size/shape/color |
| **Components** | Component Usage | Implementing shadcn/ui components |
| **Layout** | Layout & Grid | Building page layouts, responsive design |
| **Interactions** | Interaction Patterns | Adding micro-interactions, states |
| **Accessibility** | Accessibility Strategy | Ensuring WCAG compliance |
| **Content** | Content Strategy | Writing copy, labels, messages |
| **QA** | Design Review Checklist | Pre-launch validation |

---

### By Role

| Role | Essential Reading | Reference Docs |
|------|------------------|----------------|
| **Designer** | Vision, IA, Visual Hierarchy, UX Principles | Design Decisions, Content Strategy |
| **Engineer** | Component Usage, Layout & Grid, Interactions | Design Decisions, Accessibility |
| **Product** | Vision, IA, UX Principles | Design Review Checklist |
| **QA** | Design Review Checklist, Accessibility | All docs for context |
| **AI Assistant** | All core docs | Quick reference to decision trees |

---

## Design System Enforcement

### Mandatory Compliance

All design work **MUST** comply with:
1. **[Design System](../compliance/design-system.md)** - Technical design tokens
2. **[Design Vision](./design-vision.md)** - Strategic principles
3. **[Accessibility Strategy](./accessibility-strategy.md)** - WCAG 2.1 AA
4. **[Design Review Checklist](./design-review-checklist.md)** - Pre-launch validation

**Non-compliance triggers auto-rollback.**

---

## Document Relationships

```
Design Vision (Philosophy)
    ├─→ Information Architecture (Content Structure)
    │       └─→ UX Principles (Usability)
    │
    ├─→ Visual Hierarchy (Gestalt Laws)
    │       └─→ Design Decisions (Size/Shape/Color)
    │               └─→ Component Usage (Implementation)
    │                       └─→ Layout & Grid (Structure)
    │                               └─→ Interaction Patterns (Behavior)
    │
    ├─→ Accessibility Strategy (Inclusive Design)
    │       └─→ Content Strategy (Clear Communication)
    │
    └─→ Design Review Checklist (Quality Assurance)
            └─→ Validates All Above
```

---

## Keeping Documentation Current

### When to Update

**Update immediately when:**
- New component added to shadcn/ui
- Design token changed (color, spacing, typography)
- New pattern established (used 3+ times)
- User research reveals new insight

**Review quarterly:**
- Design Vision (strategy shifts?)
- UX Principles (new best practices?)
- Accessibility Strategy (WCAG updates?)

**Document ownership:**
- Design Lead: Vision, IA, Visual Hierarchy
- Engineering Lead: Component Usage, Layout, Interactions
- Accessibility Specialist: Accessibility Strategy
- Content Lead: Content Strategy

---

## Feedback & Contributions

**Found an issue?**
- Design inconsistency: Report to design team
- Missing guidance: Create GitHub issue
- Outdated info: Submit PR with update

**Want to contribute?**
1. Follow existing document structure
2. Include examples (✅ good, ❌ bad)
3. Add to relevant checklists
4. Update this README

---

## Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | 2025-10-25 | Initial complete design documentation system |

---

## Related Documentation

### AIQ Design System
- **Technical Tokens:** `.agent-os/instructions/compliance/design-system.md`
- **Component Library:** `components/ui/` (shadcn/ui)
- **Tailwind Config:** `tailwind.config.ts`

### Strategic Docs
- **Strategic Overview:** `docs/strategy/00_STRATEGIC_OVERVIEW.md`
- **Platform Roadmap:** `docs/strategy/07_PLATFORM_ROADMAP.md`
- **Service Framework:** `docs/strategy/04_SERVICE_FRAMEWORK.md`

### Implementation Guides
- **Developer Guide:** `project-docs/development/DEVELOPER_GUIDE.md`
- **Architecture:** `project-docs/architecture/ARCHITECTURE.md`
- **Testing:** `project-docs/development/TESTING_CHECKLIST.md`

---

**Status:** ✅ Complete Design System Documentation
**Maintained by:** Design & Engineering Team
**Last Updated:** 2025-10-25
