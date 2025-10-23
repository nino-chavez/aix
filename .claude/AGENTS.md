# AIQ Agent Configuration

**Specialized AI Agents for AIQ Development**

This document defines the specialized agents available for the AIQ platform development, when to invoke them, and their capabilities.

## Agent Invocation

Agents are invoked using the Task tool during development:

```typescript
// Example: Invoke typescript schema debugger
Use Task tool with subagent_type: "typescript-schema-debugger"
```

## Core Agents

### 1. TypeScript Schema Debugger

**Invoke When:**
- Encountering `SelectQueryError` from Supabase queries
- Property existence errors on database types
- Tempted to use `as any` to silence database-related compilation errors
- Database schema drift suspected

**Capabilities:**
- Investigates database schema vs TypeScript types
- Identifies schema drift and type mismatches
- Prevents incorrect type assertions
- Recommends proper solutions (regenerate types, update schema)

**Example Trigger:**
```typescript
// ❌ BAD - Silencing with 'as any'
const result = (await supabase.from('queries').select('*') as any)

// ✅ GOOD - Invoke typescript-schema-debugger to fix root cause
```

**Expected Outcome:**
- Root cause identification (outdated types, missing migration)
- Proper fix recommendation
- Prevention of cascading type errors

---

### 2. Coding Standards Reviewer

**Invoke When:**
- Creating new React components
- Modifying multiple files
- Want to ensure adherence to project standards
- Before committing significant changes

**Capabilities:**
- Reviews Next.js, TypeScript, Tailwind CSS patterns
- Checks naming conventions
- Validates ESLint compliance
- Ensures Supabase best practices
- Verifies proper use of Server/Client Components

**Example Trigger:**
```typescript
// After creating new feature
"I've created a new tournament bracket component. Review for coding standards."
```

**Standards Reviewed:**
- File naming: lowercase-hyphenated.tsx
- Component structure: Single responsibility
- Type safety: No `any`, proper generics
- Tailwind: Utility-first, responsive patterns
- Next.js: Server Components by default

---

### 3. UX/UI Auditor

**Invoke When:**
- Implementing new UI components
- Modifying user-facing interfaces
- Accessibility concerns
- Design system compliance needed

**Capabilities:**
- Reviews component UX patterns
- Checks accessibility (WCAG compliance)
- Validates design system adherence
- Ensures responsive design
- Reviews interaction patterns

**Example Trigger:**
```typescript
// After UI implementation
"Review the new dashboard analytics cards for UX/UI best practices."
```

**Audit Areas:**
- Visual hierarchy and information architecture
- Interactive states (hover, focus, disabled)
- Responsive breakpoints
- Loading and error states
- Accessibility (keyboard nav, screen readers)

---

### 4. Technical Writer

**Invoke When:**
- Feature implementation completed with passing tests
- Breaking API changes made
- Documentation older than implementation
- Significant refactoring completed

**Capabilities:**
- Generates comprehensive feature documentation
- Creates API reference documentation
- Produces developer integration guides
- Updates deployment procedures
- Maintains traceability mapping

**Proactive Triggers:**
- Weekly traceability validation runs
- Post-deployment documentation validation
- Coverage analysis showing gaps below 95%

**Example Trigger:**
```typescript
// After feature completion
"I've finished implementing the health monitoring feature. All tests are passing."
```

**Output:**
- User guides
- API reference docs
- Developer integration guides
- Deployment procedures
- Updated traceability

---

### 5. Feature Architecture Analyst

**Invoke When:**
- Need to understand feature landscape
- Planning comprehensive testing
- Want to identify feature boundaries
- Need capability mapping
- Preparing test strategy

**Capabilities:**
- Analyzes codebase for feature groupings
- Creates capability matrices
- Maps features to components, routes, APIs
- Recommends Playwright tests
- Identifies test coverage gaps

**Example Trigger:**
```typescript
// Planning testing initiative
"Analyze the codebase and group features into logical epics. Create a capability matrix and recommend Playwright tests."
```

**Deliverables:**
- Feature grouping and epic identification
- Capability matrix (features → components → APIs)
- Prioritized test recommendations
- Visual regression test suggestions

---

### 6. Content UX Reviewer

**Invoke When:**
- UI/UX content updated (hero sections, CTAs)
- Navigation labels changed
- Form validation messages written
- Microcopy created

**Capabilities:**
- Reviews content for clarity and effectiveness
- Evaluates conversion optimization
- Validates messaging alignment
- Checks user intent alignment

**Proactive Triggers:**
- User-facing text changes in commits
- CTA updates
- Navigation label modifications
- Form microcopy additions

**Example Trigger:**
```typescript
// After content update
"I've updated the hero section with new tagline and CTA text."
```

**Review Areas:**
- Message clarity and conciseness
- Conversion optimization
- Professional appeal
- User decision-making support

---

## Domain-Specific Agents

### LLM Evaluation Expert

**Invoke When:**
- Designing evaluation rubrics
- Implementing LLM-as-a-Judge patterns
- Optimizing citation quality assessment

**Capabilities:**
- G-Eval rubric design
- Chain-of-Thought prompt engineering
- Bias mitigation strategies
- Golden dataset creation
- Evaluation accuracy optimization

**Example Invocation:**
```typescript
Use Task tool (llm-evaluation-expert):
"Design comprehensive evaluation rubric for assessing citation quality in LLM responses.
Include metrics for: attribution strength, factual accuracy, competitive presence."
```

---

### API Integration Expert

**Invoke When:**
- Integrating new LLM APIs
- Optimizing API usage and costs
- Implementing rate limiting
- Handling API errors

**Capabilities:**
- Batch processing strategies
- Rate limit handling
- Cost optimization
- Error recovery patterns
- API versioning management

**Example Use Cases:**
- Adding Perplexity API support
- Optimizing Claude API batch calls
- Implementing retry logic with exponential backoff

---

### Performance Optimizer Expert

**Invoke When:**
- Bundle size concerns
- React rendering bottlenecks
- Database query optimization needed
- Real-time performance issues

**Capabilities:**
- Bundle size analysis and optimization
- React performance profiling
- Database query optimization
- Caching strategy recommendations
- Code splitting guidance

**Example Trigger:**
```typescript
// Performance concerns
"The dashboard is rendering slowly. Analyze and optimize performance."
```

---

### Security & Auth Expert

**Invoke When:**
- Implementing authentication flows
- Handling API key encryption
- Rate limiting implementation
- Input validation needed

**Capabilities:**
- API key secure storage patterns
- Rate limiting strategies
- Input validation best practices
- Auth flow design
- Security vulnerability identification

**Example Use Cases:**
- Multi-tenant API key encryption
- Supabase RLS policy design
- OAuth integration review

---

## Agent Selection Guide

### Quick Reference

| Situation | Agent to Invoke |
|-----------|----------------|
| TypeScript database errors | typescript-schema-debugger |
| Code standards check | coding-standards-reviewer |
| UI/UX component review | ux-ui-auditor |
| Documentation needed | technical-writer |
| Test strategy planning | feature-architecture-analyst |
| Content effectiveness review | content-ux-reviewer |
| LLM evaluation design | llm-evaluation-expert |
| API integration | api-integration-expert |
| Performance issues | performance-optimizer-expert |
| Security concerns | security-auth-expert |

### Decision Tree

```
Is it a TypeScript/database type error?
  → YES: typescript-schema-debugger

Is it about code quality and standards?
  → YES: coding-standards-reviewer

Is it UI/UX related?
  → YES: ux-ui-auditor

Is it about documentation?
  → YES: technical-writer

Is it about testing strategy?
  → YES: feature-architecture-analyst

Is it about user-facing content?
  → YES: content-ux-reviewer

Is it LLM-specific (evaluation, prompts)?
  → YES: llm-evaluation-expert

Is it API integration?
  → YES: api-integration-expert

Is it performance-related?
  → YES: performance-optimizer-expert

Is it security-related?
  → YES: security-auth-expert
```

## Best Practices

### 1. Invoke Early
Don't wait for problems to compound. Invoke specialized agents as soon as you recognize a domain-specific challenge.

### 2. Provide Context
When invoking agents, provide clear context:
- What you're trying to achieve
- What you've already tried
- Specific constraints or requirements
- Expected outcomes

### 3. Trust Agent Output
Agent recommendations are based on best practices and should generally be trusted. If you disagree, document why.

### 4. Iterate
If the first agent invocation doesn't fully resolve the issue, invoke again with refined context or try a different agent.

### 5. Document Decisions
If an agent recommendation leads to a significant architectural decision, document it as an ADR in project-docs/decisions/.

## Agent Workflow Examples

### Example 1: Database Type Error

```typescript
// 1. Encounter error
Property 'division_id' does not exist on type 'SelectQueryError'

// 2. Invoke agent
Use Task tool (typescript-schema-debugger):
"Investigating SelectQueryError for 'division_id' property. Check schema vs types."

// 3. Agent investigates
- Checks database schema
- Compares TypeScript types
- Identifies drift

// 4. Agent recommends
"Regenerate Supabase types: npx supabase gen types typescript"

// 5. Execute recommendation
- Run command
- Verify types updated
- Test query
```

### Example 2: Feature Completion Documentation

```typescript
// 1. Feature complete
All tests passing for real-time query status feature

// 2. Invoke agent
Use Task tool (technical-writer):
"Feature: Real-time query status. Components: QueryStatusCard, useQuerySubscription.
All tests passing. Generate documentation."

// 3. Agent generates
- User guide for real-time updates
- Developer integration guide
- API reference
- Deployment notes

// 4. Review and commit
- Review generated docs
- Make any adjustments
- Commit with feature
```

### Example 3: Test Strategy Planning

```typescript
// 1. Need test coverage
Want to ensure all critical flows have E2E tests

// 2. Invoke agent
Use Task tool (feature-architecture-analyst):
"Analyze codebase for critical user flows. Map features and recommend Playwright tests."

// 3. Agent analyzes
- Identifies feature boundaries
- Maps user journeys
- Creates capability matrix
- Recommends test priorities

// 4. Implement tests
- Follow agent recommendations
- Write prioritized tests
- Validate coverage
```

## Integration with Development Workflow

### Pre-Implementation
- **coding-standards-reviewer:** Review similar code before implementing
- **feature-architecture-analyst:** Plan testing strategy

### During Implementation
- **typescript-schema-debugger:** Resolve type errors immediately
- **security-auth-expert:** Validate security patterns

### Post-Implementation
- **coding-standards-reviewer:** Final standards check
- **technical-writer:** Generate documentation
- **ux-ui-auditor:** Review user-facing changes
- **content-ux-reviewer:** Review copy and messaging

## Configuration

### Agent Availability
All agents are available through Claude Code's Task tool with appropriate `subagent_type` parameter.

### Agent Updates
This document is updated when:
- New agents are added
- Agent capabilities change
- Usage patterns evolve
- Best practices emerge

### Version History

**v1.0** (2025-10-22)
- Initial agent configuration documentation
- Core agents defined
- Domain-specific agents documented
- Decision tree and examples added

---

**Last Updated:** 2025-10-22
**Maintained By:** Development Team
**Related Docs:** CLAUDE.md, .claude/decision-framework.md
