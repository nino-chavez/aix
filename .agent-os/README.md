# AIQ Agent Operating System

**Version:** 3.0.0
**Framework:** Multi-Mode Workflow System + Intent-Driven Engineering
**Last Updated:** 2025-10-22

This directory contains the Agent Operating System (Agent-OS) configuration for autonomous AI development on the AIQ platform.

## Purpose

The Agent-OS provides:
- **Token-optimized workflows** (70-80% savings in Direct mode)
- **Autonomous operation** with light human supervision (3-gate approval)
- **Role-based implementation** (specialized agents for different tasks)
- **Traceability** (audit logs, evidence-based status, decision records)
- **Quality assurance** (automated validation gates, rollback protection)

## Quick Start

### For AI Assistants

1. **Read configuration:** `.agent-os/config.yml`
2. **Understand workflows:** `.agent-os/workflows/implementation-modes.md`
3. **Know your roles:** `.agent-os/roles/implementers.yml` and `.agent-os/roles/verifiers.yml`
4. **Check project context:** `../CLAUDE.md` and `../.claude/decision-framework.md`
5. **Start working:** Agent-OS will auto-select workflow mode based on task complexity

### For Humans

1. **Review mode selection:** See `.agent-os/workflows/implementation-modes.md`
2. **Approve strategy** (Gate 1): Review agent's implementation plan
3. **Let agent execute** (Gate 2): Agent works autonomously 30 min - 6 hours
4. **Validate results** (Gate 3): Review completion report and approve or iterate

## Directory Structure

```
.agent-os/
├── README.md                       # This file - overview and guide
├── config.yml                      # Core configuration (modes, token budgets, validation)
│
├── instructions/                   # Development protocols and standards
│   └── core/
│       └── development-protocol.md # Intent-Driven Engineering methodology
│
├── roles/                          # Role-based implementation and verification
│   ├── implementers.yml            # Implementation roles (database, API, UI, testing, LLM)
│   └── verifiers.yml               # Verification roles (backend, frontend, security)
│
├── workflows/                      # Workflow mode definitions and guides
│   └── implementation-modes.md     # Direct, Selective, Thorough mode guide
│
└── audit-logs/                     # Session records and evidence-based tracking
    └── YYYY-MM-DD-feature-name.md  # Timestamped audit logs
```

## Workflow Modes

### Three-Mode System

| Mode | Speed | Token Savings | Use Case |
|------|-------|---------------|----------|
| **Direct** | 3-4x faster | 70-80% | UI polish, styling, bug fixes |
| **Selective** ⭐ | 2x faster | 40-50% | Features, integrations (Default) |
| **Thorough** | Baseline | 0% | Mission-critical, security |

**Default:** Selective mode with auto-selection enabled

**See:** `.agent-os/workflows/implementation-modes.md` for detailed guide

### Mode Selection

**Auto-Selection (Enabled):**
```
Simple UI/styling/docs → Direct Mode
Mixed complexity → Selective Mode
Security/critical → Thorough Mode
```

**Manual Override:**
```
"Use Direct Mode: Update button styling"
"Use Thorough Mode: Implement API key encryption"
```

## Role-Based Implementation

### Implementer Roles

- **database-engineer:** Supabase migrations, RLS policies, PostgreSQL functions
- **api-engineer:** API routes, Server Actions, LLM integrations, business logic
- **ui-designer:** React components, Tailwind CSS, responsive design
- **testing-engineer:** Jest unit tests, integration tests, Playwright E2E
- **llm-integration-specialist:** Multi-LLM coordination, evaluation, prompt optimization

**See:** `.agent-os/roles/implementers.yml` for detailed definitions

### Verifier Roles

- **backend-verifier:** Database and API verification
- **frontend-verifier:** UI, UX, accessibility verification
- **security-verifier:** Security, compliance, multi-tenant isolation

**See:** `.agent-os/roles/verifiers.yml` for validation checklists

## Token Optimization

### Tier-Based Context Loading

**Total Budget:** 90,000 tokens (45% of 200k window)

**Tier 1 - Core Architecture** (~40k tokens, load once)
- Project structure, configs, core types
- Load frequency: Once per session

**Tier 2 - Domain Context** (~30k tokens, load per feature)
- LLM integration, dashboard, citation tracking
- Load frequency: Per feature area

**Tier 3 - Task-Specific** (~20k tokens, load per operation)
- Files being modified, dependencies, tests
- Load frequency: Per operation

**Strategy:** Never load everything. Load only what's needed for current task.

### Mode-Based Budgets

- **Direct:** 1,000 tokens max
- **Selective:** 3,000 tokens max
- **Thorough:** 5,000 tokens max

## Quality Gates

### Pre-Flight Checks (Before Changes)

```bash
git status            # Clean or approved working directory
npm run type-check    # Baseline TypeScript state
npm test              # Baseline test state
npm run build         # Baseline build state
```

### Post-Flight Checks (After Implementation)

**Required (All Modes):**
```bash
npm run type-check    # MUST PASS (0 errors)
npm test              # MUST PASS (0 failures)
npm run build         # MUST SUCCEED
npm run lint          # MUST NOT GET WORSE
```

**Conditional:**
- Selective: `npm run test:integration`
- Thorough: `npm run test:integration` + `npm run test:e2e`

### Auto-Rollback Triggers

- TypeScript compilation errors
- Test failures (not self-healing after 3 attempts)
- Build failures
- Security concerns detected
- Time exceeded (>12 hours)

## Traceability

### Audit Logging

**Location:** `.agent-os/audit-logs/YYYY-MM-DD-feature-name.md`

**Required Sections:**
- Primary Request and Intent
- Workflow Mode Selected
- Key Technical Decisions
- Files Created/Modified
- Validation Results
- Token Usage Analysis
- Time Taken
- Next Steps

### Evidence-Based Status

Document **what EXISTS**, not what's planned:

```markdown
✅ Good:
- [x] Citation tracking (lib/services/citation-tracker.ts:1-234)
- [x] Tests passing (24/24)
- [x] Committed: abc1234

❌ Bad:
- [ ] Will implement citation tracking
- [ ] Plan to add tests
- [ ] Need to commit
```

### Decision Records

**Location:** `../project-docs/decisions/ADR-NNN-[decision-name].md`

**Trigger:** Architectural decisions, technology selections, pattern changes

**Format:** ADR (Architectural Decision Record) with context, decision, consequences

## Integration with Claude Code

### Specialized Agents

Agent-OS integrates with Claude Code's specialized agents:

- `typescript-schema-debugger` - Database type errors
- `coding-standards-reviewer` - Code quality checks
- `ux-ui-auditor` - Component UX review
- `technical-writer` - Documentation generation
- `security-auth-expert` - Security validation

**See:** `../.claude/AGENTS.md` for full agent catalog

### Decision Framework

Agent-OS uses the **Current → Better → Best** rubric:

- **CURRENT** (🟡): What's proposed
- **BETTER** (🟢): Optimized for our stack (Next.js + Supabase)
- **BEST** (🔵): Ideal solution at scale

**See:** `../.claude/decision-framework.md` for stack-specific decisions

## 3-Gate Workflow

### Gate 1: Strategic Approval (15-30 min, human)

Agent presents:
- Feature intent and scope
- Implementation strategy
- Role assignments
- Workflow mode selection
- Time and token estimates
- Risk mitigation

Human approves, requests changes, or rejects.

### Gate 2: Autonomous Execution (30 min - 6 hours, unattended)

Agent executes with:
- Tier-based context loading
- Role-based implementation
- Continuous validation
- Progress tracking (TodoWrite)
- Checkpoint prompts between major features

### Gate 3: Validation Review (15-45 min, human)

Agent presents:
- Completion report with metrics
- Validation results (all checks passed)
- Files created/modified
- Evidence of implementation
- Token usage and time taken

Human approves or requests iteration.

## Configuration

### Default Settings

```yaml
# .agent-os/config.yml
workflow:
  default_mode: "selective"
  auto_select: true
  project_profile: "medium"

context:
  total_budget: 90000  # 45% of 200k window
```

### Customization

**Per-Project:**
- Edit `.agent-os/config.yml` to change defaults
- Adjust token budgets by mode
- Configure quality gates

**Per-Feature:**
- Override workflow mode in request
- Specify role assignments manually
- Adjust verification requirements

## Best Practices

### 1. Trust Auto-Selection

Default mode selection is calibrated for AIQ. Override only when needed.

### 2. One Feature In-Flight

Execute features sequentially, not in parallel. Prevents tool concurrency errors.

### 3. Checkpoint-Driven Development

- Mark tasks `in_progress` BEFORE starting
- Update status immediately on completion
- Only ONE task `in_progress` at a time

### 4. Evidence-Based Documentation

- Reference actual file paths and line ranges
- Show passing test counts
- Link to git commits

### 5. Stack-Aware Decisions

- Use Current → Better → Best rubric
- Leverage Supabase and Next.js built-ins
- Document trade-offs in ADRs

## Emergency Controls

### Human Halt Commands

- `/stop` - Pause execution, report progress
- `/status` - Show current task and progress
- `/continue` - Resume autonomous execution
- `/rollback` - Revert all changes, restore baseline

### Auto-Stop Triggers

- TypeScript compilation errors (blocking)
- Test failures (not self-healing)
- Build failures (blocking deployment)
- Time exceeded (>12 hours)
- Security concerns detected

## Performance Metrics

### Velocity Targets

- Feature implementation: <8 hours autonomous
- Human supervision: <45 min per feature
- Approval gates: 3 (down from 7+)

### Quality Targets

- TypeScript: 0 errors (strict mode)
- Test coverage: 90%+ (comprehensive)
- Build: Always successful
- ESLint: No regressions

### Autonomy Targets

- Autonomous completion: 80%+ (runs to completion)
- Emergency stops: <5%
- Rollbacks needed: <2%

## Versioning

**Current Version:** 3.0.0

**Version History:**
- **3.0.0** (2025-10-22): Unified Agent-OS for AIQ with multi-mode workflow system
- **2.1.0**: Multi-mode workflow system (direct/selective/thorough)
- **1.0.0**: Intent-Driven Engineering methodology

**Framework Sources:**
- `/Users/nino/Workspace/02-local-dev/frameworks/agent-os-workflow-system/`
- `/Users/nino/Workspace/.agent-os/instructions/core/intent-driven-engineering.md`

## Related Documentation

### Agent-OS Files
- `config.yml` - Core configuration
- `roles/implementers.yml` - Implementation roles
- `roles/verifiers.yml` - Verification roles
- `workflows/implementation-modes.md` - Mode selection guide
- `instructions/core/development-protocol.md` - IDE methodology

### Project Files
- `../CLAUDE.md` - AI development instructions
- `../.claude/AGENTS.md` - Specialized agent catalog
- `../.claude/decision-framework.md` - Current → Better → Best rubric
- `../.claude/context.md` - Project context
- `../README.md` - Project overview

### Documentation
- `../docs/` - Organized project documentation
- `../project-docs/decisions/` - Architectural Decision Records
- `../documentation/` - Docusaurus user documentation

## Support

### Questions?

1. Check workflow mode guide: `.agent-os/workflows/implementation-modes.md`
2. Review role definitions: `.agent-os/roles/`
3. Read development protocol: `.agent-os/instructions/core/development-protocol.md`
4. Consult main instructions: `../CLAUDE.md`

### Issues?

1. Check audit logs for recent sessions
2. Review validation results in completion reports
3. Verify configuration in `config.yml`
4. Escalate to human supervision if needed

---

**Built on Intent-Driven Engineering**
**Optimized for Autonomous AI Development**
**Balanced with Human Oversight**
