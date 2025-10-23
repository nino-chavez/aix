# AIQ Implementation Modes Guide

**Version:** 3.0.0
**Last Updated:** 2025-10-22

This document explains the three workflow modes available for AIQ development and when to use each one.

## Overview

AIQ uses a three-mode workflow system optimized for token efficiency and autonomous operation:

- **Direct Mode** (3-4x faster, 70-80% token savings)
- **Selective Mode** (2x faster, 40-50% token savings) **← Default**
- **Thorough Mode** (Comprehensive, baseline speed)

## Mode Selection Strategy

### Auto-Selection (Enabled by Default)

The agent automatically selects the appropriate mode based on task complexity:

```
Is it simple UI/styling/bug fix?
  → Direct Mode

Is it mixed complexity (backend + frontend)?
  → Selective Mode

Is it mission-critical/security/complex integration?
  → Thorough Mode
```

### Manual Override

You can override auto-selection in your request:

```
"Use Direct Mode: Update button styling in QueryCard component"
"Use Thorough Mode: Implement multi-tenant API key encryption"
```

---

## Direct Mode

**Speed:** 3-4x faster than Thorough
**Token Savings:** 70-80%
**Time:** 5-15 minutes

### When to Use

✅ **Use Direct Mode for:**
- UI styling and polish
- Simple component updates
- Bug fixes with clear root cause
- Configuration changes
- Documentation updates
- Simple CRUD operations
- Tailwind CSS adjustments

❌ **Don't Use Direct Mode for:**
- Database migrations
- Authentication changes
- LLM API integrations
- Multi-tenant security features
- Complex business logic

### Characteristics

**Verification:** Self-check only
- Run linting
- Type checking
- Unit tests
- Build verification

**Delegation:** None (single agent implementation)

**Documentation:** Minimal (inline comments only)

**Token Budget:** 1000 tokens

### Example Tasks

```typescript
// ✅ Good for Direct Mode
"Update QueryCard component to use new color scheme"
"Fix typo in button text on dashboard"
"Add loading spinner to query execution button"
"Update environment variable example in .env.example"
```

---

## Selective Mode (Default)

**Speed:** 2x faster than Thorough
**Token Savings:** 40-50%
**Time:** 30-90 minutes

### When to Use

✅ **Use Selective Mode for:**
- Backend + frontend integration
- Multi-component features
- API route implementations
- Database schema updates with migrations
- LLM API integrations (straightforward)
- Cost tracking features
- Citation analysis components

❌ **Don't Use Selective Mode for:**
- Simple UI polish (use Direct)
- Mission-critical auth (use Thorough)
- Complex multi-LLM coordination (use Thorough)

### Characteristics

**Verification:** Targeted
- Backend verifier for API/database changes
- Frontend verifier for UI changes
- Security verifier for sensitive changes

**Delegation:** Complexity-aware
- High complexity: Delegate to specialists
- Low complexity: Direct implementation

**Documentation:** Targeted
- Update relevant docs
- Add ADR if architectural decision
- Evidence-based status update

**Token Budget:** 3000 tokens

### Complexity Criteria

**High Complexity (Delegate):**
- Multi-tenant security (RLS)
- Real-time subscriptions
- Cost tracking and budgets
- Citation analysis algorithms

**Low Complexity (Direct):**
- CRUD operations
- Simple UI components
- Type definitions
- Utility functions

### Example Tasks

```typescript
// ✅ Good for Selective Mode
"Create API route for batch query execution with error handling"
"Implement real-time query status updates using Supabase Realtime"
"Build citation tracking dashboard with charts"
"Add budget alert notifications to settings page"
```

---

## Thorough Mode

**Speed:** Baseline (comprehensive)
**Token Savings:** 0% (full validation)
**Time:** 2-6 hours

### When to Use

✅ **Use Thorough Mode for:**
- Authentication and authorization
- Multi-LLM query execution pipeline
- Real-time status updates architecture
- API key encryption and management
- Cost tracking and budget enforcement
- Citation intelligence algorithms
- Platform unification features
- Security-sensitive code
- Performance-critical paths

❌ **Don't Use Thorough Mode for:**
- UI styling (use Direct)
- Simple features (use Selective)
- Documentation updates (use Direct)

### Characteristics

**Verification:** Comprehensive
- All verifiers invoked
- Backend verifier
- Frontend verifier
- Security verifier
- Specialist reviews required

**Delegation:** Full multi-agent
- Database engineer
- API engineer
- UI designer
- Testing engineer
- LLM integration specialist

**Documentation:** Comprehensive
- Full feature documentation
- API reference updates
- Integration guides
- ADR for decisions
- Audit log entry

**Token Budget:** 5000 tokens

### Required Specialist Reviews

- `security-auth-expert` - For auth/security changes
- `typescript-schema-debugger` - For database type changes
- `coding-standards-reviewer` - For all implementations

### Example Tasks

```typescript
// ✅ Good for Thorough Mode
"Implement encrypted per-organization API key storage with rotation"
"Build multi-LLM query execution pipeline with streaming responses"
"Create RLS policies for complete multi-tenant data isolation"
"Implement citation intelligence scoring algorithm"
"Build real-time query status architecture with Supabase Realtime"
```

---

## Mode Comparison Matrix

| Aspect | Direct | Selective | Thorough |
|--------|--------|-----------|----------|
| **Speed** | 3-4x faster | 2x faster | Baseline |
| **Token Savings** | 70-80% | 40-50% | 0% |
| **Time** | 5-15 min | 30-90 min | 2-6 hours |
| **Verification** | Self-check | Targeted | Comprehensive |
| **Delegation** | None | Complexity-aware | Full multi-agent |
| **Documentation** | Minimal | Targeted | Comprehensive |
| **Validations** | 4 checks | 5 checks | 8 checks |
| **Specialist Reviews** | None | Conditional | Required |
| **Use Cases** | UI, styling, bug fixes | Features, integrations | Mission-critical, security |

---

## Validation Checklist by Mode

### Direct Mode Validations

```bash
npm run lint          # ESLint
npm run type-check    # TypeScript
npm test              # Jest unit tests
npm run build         # Next.js build
```

### Selective Mode Validations

```bash
npm run lint              # ESLint
npm run type-check        # TypeScript
npm test                  # Jest unit tests
npm run test:integration  # Integration tests
npm run build             # Next.js build
```

### Thorough Mode Validations

```bash
npm run lint              # ESLint
npm run type-check        # TypeScript
npm test                  # Jest unit tests
npm run test:integration  # Integration tests
npm run test:e2e          # Playwright E2E tests
npm run build             # Next.js build
# Plus: Security scan, performance check, specialist reviews
```

---

## Token Optimization in Practice

### Direct Mode Example

**Task:** "Update QueryCard background color"

**Token Usage:**
- Load Tier 3 context only (~500 tokens)
- Read QueryCard component (~200 tokens)
- Make change (~100 tokens)
- Self-verify (~200 tokens)
- **Total: ~1000 tokens**

### Selective Mode Example

**Task:** "Add real-time query status updates"

**Token Usage:**
- Load Tier 2 + 3 context (~3000 tokens)
- Read Supabase docs (~500 tokens)
- Implement subscription (~1000 tokens)
- Targeted verification (~1500 tokens)
- **Total: ~6000 tokens**

### Thorough Mode Example

**Task:** "Implement multi-tenant API key encryption"

**Token Usage:**
- Load Tier 1 + 2 + 3 context (~10000 tokens)
- Research AES-256-GCM (~1000 tokens)
- Implement encryption service (~3000 tokens)
- Database migration (~2000 tokens)
- API route updates (~2000 tokens)
- Comprehensive verification (~5000 tokens)
- Specialist reviews (~3000 tokens)
- Documentation (~2000 tokens)
- **Total: ~28000 tokens**

---

## Best Practices

### 1. Trust Auto-Selection

The default auto-selection is calibrated for AIQ's stack. Override only when you have specific requirements.

### 2. Batch Similar Tasks

Group similar complexity tasks together:

```
✅ Good:
"Direct Mode batch: Update all button colors in dashboard components"

❌ Bad:
"Update QueryCard button, then add API route, then update button again"
```

### 3. Escalate When Needed

If Direct mode encounters complexity, it will escalate:

```
Started: Direct Mode
Detected: Database schema change required
Escalated to: Selective Mode
Reason: Complexity threshold exceeded
```

### 4. Document Mode Selection

In audit logs, always record:
- Mode selected
- Reason for selection
- Time taken
- Token usage
- Whether auto-selected or manual

### 5. Review Mode Effectiveness

Track metrics:
- Completion rate by mode
- Time accuracy by mode
- Token usage by mode
- Rollback rate by mode

---

## Configuration

Mode settings are in `.agent-os/config.yml`:

```yaml
workflow:
  default_mode: "selective"  # Change if needed
  auto_select: true          # Disable for manual mode selection
  project_profile: "medium"  # small | medium | large
```

---

## Troubleshooting

### "Why was Thorough Mode selected for a simple task?"

Check auto-selection criteria. The task may have triggered:
- Security-sensitive keywords (auth, encryption, API keys)
- Multi-tenant keywords (RLS, organization)
- Complex integration keywords (multi-LLM, real-time)

### "Can I use Direct Mode for everything?"

No. Direct Mode is optimized for simple tasks. Using it for complex tasks will:
- Increase error rate
- Miss edge cases
- Skip necessary validations
- Violate security requirements

### "How do I know which mode was used?"

Check the audit log entry. Every session records:
```markdown
## Workflow Mode
- **Selected:** Selective
- **Reason:** Mixed backend + frontend complexity
- **Auto-selected:** Yes
```

---

## Summary

**Use Direct Mode** when:
- Task is simple and isolated
- No security implications
- UI/styling/docs only
- Fast iteration needed

**Use Selective Mode** when:
- Mixed complexity (backend + frontend)
- Standard integrations
- Multi-component features
- Most regular development work

**Use Thorough Mode** when:
- Mission-critical functionality
- Security-sensitive changes
- Complex integrations
- High user impact
- Performance-critical

**When in doubt:** Let auto-selection decide. It's calibrated for AIQ's needs.

---

**Next:** See `.agent-os/roles/implementers.yml` for role-based implementation details.
