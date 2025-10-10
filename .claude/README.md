# Claude Code Configuration

This directory contains configuration, guidelines, and decision frameworks for Claude Code assistance on the Clear Cite application.

## Contents

### `decision-framework.md`
**Architectural Decision Framework** - A systematic Current → Better → Best rubric for evaluating all technical decisions.

**Purpose:** Ensure every functional, architectural, tool, or implementation decision is evaluated against:
1. What's proposed (CURRENT)
2. What's optimal for our stack (BETTER)
3. What's the ideal solution (BEST)

**When to use:** Automatically triggered for:
- Functional design decisions
- Architectural choices
- Tool/library selection
- Implementation approaches
- Performance optimizations
- Infrastructure choices

**Key sections:**
- Current → Better → Best evaluation rubric
- Decision matrix template
- Stack-specific checklists (Supabase, Next.js, React)
- Red flags and architecture smells
- Decision log templates (ADR format)
- Common decision examples

**Goal:** No more "we could have used built-in feature X" realizations after implementation.

---

## Usage

### For Claude Code

Before implementing any technical solution:

1. **Apply the Current → Better → Best rubric**
   - Document what's proposed (CURRENT)
   - Research our stack capabilities (BETTER)
   - Consider ideal solution (BEST)

2. **Check the stack-specific checklists**
   - Supabase features (Realtime, RLS, Storage)
   - Next.js patterns (Server Components, Actions)
   - React best practices (hooks, Suspense)

3. **Present options to user** if Better/Best differ significantly from Current
   ```
   🟡 CURRENT: [Proposed approach]
   🟢 BETTER: [Optimized for our stack]
   🔵 BEST: [Ideal solution]

   Recommendation: [X] because [rationale]
   ```

4. **Document the decision** in `docs/decisions/ADR-NNN-[name].md`

### For Developers

Reference these documents when:
- Making architectural decisions
- Reviewing implementation approaches
- Onboarding new team members
- Planning refactoring efforts
- Evaluating new tools/libraries

---

## Our Tech Stack

For quick reference when applying the decision framework:

**Database:**
- Supabase PostgreSQL
- Realtime (WebSocket pub/sub)
- Row Level Security (RLS)
- PostgreSQL functions and triggers

**Backend:**
- Next.js 15 App Router
- React Server Components
- Server Actions
- Edge and Serverless runtimes

**Frontend:**
- React 19
- TypeScript (strict mode)
- Tailwind CSS
- Client Components (minimal)

**Infrastructure:**
- Supabase (database, auth, storage, realtime)
- Vercel (hosting, edge network)
- GitHub (version control)

**Key Principle:** Leverage built-in features before building custom solutions.

---

## Decision Log

Architectural Decision Records (ADRs) are stored in:
```
docs/decisions/
  ADR-001-use-supabase-realtime-for-live-updates.md
  ADR-002-server-components-for-data-fetching.md
  ...
```

Format: `ADR-NNN-[short-descriptive-name].md`

See `decision-framework.md` for ADR template.

---

## Updates

**Last updated:** 2025-10-09

**Update this directory when:**
- Stack components change
- New decision patterns emerge
- Framework gaps are discovered
- Best practices evolve

**Review schedule:** Monthly, or after major architectural changes

---

## Philosophy

> "The goal is not to always choose BEST. The goal is to know what Current, Better, and Best are, choose consciously with clear rationale, document the decision, and execute confidently knowing we've considered alternatives."

Every technical decision should be:
- ✅ **Evaluated** against alternatives
- ✅ **Documented** with clear rationale
- ✅ **Reversible** with known upgrade path
- ✅ **Stack-aware** leveraging built-in features
