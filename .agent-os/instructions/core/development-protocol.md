# AEO/GEO Application Development Protocol
**Intent-Driven Engineering for LLM Agent Development**

**Version**: 1.0
**Created**: 2025-10-07
**Status**: Active

---

## Core Philosophy

**You are a solo developer + AI agent team** building an AEO/GEO query discovery and evaluation application. This protocol enables **autonomous multi-hour execution** with strategic human oversight.

**Key Principle**: Approve strategy once → AI executes autonomously → Validate outcome

---

## 3-Gate Workflow

### Gate 1: Strategic Approval (15-30 min, human required)

**When**: Before any implementation begins
**Purpose**: Align on approach, validate strategy, authorize execution

**Agent Presents**:
```markdown
## Feature: [Feature Name]

### Intent
[High-level goal: "Uncover pre-brand-awareness search patterns"]

### Strategy
1. Query generation engine using LLM API batch processing
2. Multi-LLM testing pipeline (Claude, Gemini, GPT-4, Perplexity)
3. LLM-as-a-Judge evaluation framework with G-Eval
4. Citation opportunity dashboard with competitive analysis

### Implementation Plan
- Estimated tasks: 20-25
- Estimated time: 6-8 hours autonomous execution
- Files to create: 15-20 (services, components, tests)
- Dependencies: Anthropic API, Google Gemini API, OpenAI API

### Risks & Mitigation
- **Risk**: API rate limits → Mitigation: Batch processing with delays
- **Risk**: Cost overruns → Mitigation: Free tier prioritization, cost tracking
- **Risk**: Evaluation accuracy → Mitigation: Golden dataset validation

### Success Criteria
- [ ] Generate 100+ unbranded queries across 4 personas
- [ ] Execute queries across 3+ LLMs with citation capture
- [ ] Evaluate with LLM-as-a-Judge (80%+ accuracy vs golden dataset)
- [ ] Dashboard shows citation gaps and opportunities
```

**Human Decision**: ✅ Approve | ⚠️ Request Changes | ❌ Reject

---

### Gate 2: Autonomous Execution (2-8 hours, unattended)

**Agent Operates Independently With**:

#### 2.1 Context Management (Tier-Based Loading)

**Tier 1: Core Architecture** (Load once, ~40k tokens)
- `README.md`, project structure documentation
- `package.json`, `tsconfig.json`, framework configs
- Database schema types (if using Supabase/Postgres)
- API service patterns and base classes
- Testing infrastructure and utilities

**Tier 2: Domain Context** (Load per feature, ~30k tokens)
- LLM integration services (when working on query execution)
- Evaluation framework (when working on LLM-as-a-Judge)
- Dashboard components (when working on UI)
- Related test files

**Tier 3: Task-Specific Context** (Load per operation, ~20k tokens)
- Files being modified
- Direct dependencies
- Similar implementations (pattern reference)
- Validation results

**Total Context Budget**: ~90k tokens (45% of 200k window)

#### 2.2 Intent-Based Operations

**Level 3: Multi-File Intent** (Primary mode for this project)
```
"Create query generation service that takes stakeholder persona and business context,
generates 20 problem-focused queries using Claude API, returns structured results,
includes retry logic and rate limiting"
```

**NOT**:
```
"Edit line 42 of query-service.ts to add error handling"
```

#### 2.3 Development Standards

**Code Quality Non-Negotiables**:
- ✅ TypeScript strict mode (no `any` types)
- ✅ All functions tested (Jest for services, Playwright for E2E)
- ✅ API keys in `.env.local` (never committed)
- ✅ Error handling with structured logging
- ✅ Rate limiting for all external APIs

**Pattern Verification Protocol**:
- ❌ **Never replicate patterns without verification**
- ✅ **Check official docs** (Next.js, React, TypeScript)
- ✅ **Fix all instances** if pattern is wrong
- ✅ **Client components**: Use `router.push()` (never `window.location.href`)

#### 2.4 Specialized Subagents (Invoke via Task tool)

**When to Invoke**:
- `typescript-schema-debugger`: Database type errors, SelectQueryError
- `performance-optimizer-expert`: Bundle size, React rendering bottlenecks
- `security-auth-expert`: API key handling, rate limiting, input validation
- `llm-evaluation-expert`: LLM-as-a-Judge design, evaluation metrics

**Example**:
```typescript
// Invoke specialized agent for complex LLM evaluation design
Use Task tool: "Design LLM-as-a-Judge evaluation rubric for citation quality
assessment. Include: faithfulness score, attribution strength, competitive presence,
response relevance. Use G-Eval with Chain-of-Thought. Target 95%+ accuracy."
```

#### 2.5 Validation Framework (4-Layer)

**Pre-Execution**:
```bash
npm run type-check    # Baseline TypeScript state
npm run test         # Baseline test state
npm run lint         # Baseline ESLint violations
git status           # Ensure clean working directory
```

**During Execution**:
- Track all modified files
- Validate imports after each change
- Monitor scope (alert if >20% over estimate)

**Post-Execution**:
```bash
npm run type-check   # MUST PASS (0 errors)
npm run test         # MUST PASS (0 failures)
npm run build        # MUST SUCCEED
npm run lint         # MUST NOT GET WORSE
```

**Auto-Rollback If**:
- TypeScript compilation fails
- Any tests fail
- Build fails
- Time exceeds 12 hours

---

### Gate 3: Validation Review (15-45 min, human required)

**Agent Presents Completion Report**:

```markdown
## Completion Report: [Feature Name]

### Implementation Summary
- **Files Created**: 12 (services/query-generator.ts, components/QueryDashboard.tsx, etc.)
- **Files Modified**: 3 (package.json, .env.example, README.md)
- **Tests Added**: 24 (8 unit, 12 integration, 4 E2E)
- **Lines of Code**: +1,234 / -56

### Validation Results
✅ TypeScript: 0 errors
✅ Tests: 145/145 passing (100%)
✅ Build: Successful (2.4s)
✅ ESLint: 0 new violations
✅ Coverage: 92% (target: 90%+)

### Feature Demo
[Screenshots or video of working feature]

### API Usage & Cost
- Claude API calls: 250 (batch)
- Gemini API calls: 150 (free tier)
- OpenAI API calls: 100 ($0.45)
- **Total Cost**: $0.45

### Known Limitations
- Golden dataset has 20 entries (target: 100)
- Dashboard pagination not yet implemented
- Export to CSV pending

### Next Steps
- [ ] Expand golden dataset
- [ ] Add export functionality
- [ ] Performance optimization (if needed)

### Ready for Review
✅ All validation passed
✅ Feature functional
✅ Documentation updated
```

**Human Reviews**:
1. Code quality (readable, maintainable?)
2. Functionality (matches intent?)
3. Test coverage (comprehensive?)
4. Performance (acceptable?)
5. Security (API keys safe, input validated?)

**Human Decision**:
✅ **Approve** → Commit and continue
⚠️ **Request Changes** → AI iterates with full context
❌ **Reject** → Discuss alternative approach

---

## Project-Specific Patterns

### Tech Stack
- **Frontend**: Next.js 15, React, TypeScript, Tailwind CSS
- **Backend**: Next.js API routes, serverless functions
- **Database**: PostgreSQL + pgvector (for semantic search), Supabase (optional)
- **LLM APIs**: Claude (Anthropic), Gemini (Google), GPT-4 (OpenAI)
- **Testing**: Jest (unit/integration), Playwright (E2E)
- **Deployment**: Vercel (frontend), AWS Lambda (backend)

### File Structure
```
aeo-geo-app/
├── src/
│   ├── app/              # Next.js 15 app directory
│   ├── components/       # React components
│   ├── lib/
│   │   ├── services/     # Business logic (query gen, LLM execution, evaluation)
│   │   ├── api/          # API clients (Claude, Gemini, OpenAI wrappers)
│   │   ├── evaluation/   # LLM-as-a-Judge implementation
│   │   └── database/     # Database access layer
│   └── types/            # TypeScript types
├── __tests__/            # Test files (mirrors src/)
├── .agent-os/            # Agent workflow documentation
│   ├── specs/            # Gherkin specifications (intent-based)
│   ├── instructions/     # Core protocols
│   └── agents/           # Domain expert definitions
├── docs/                 # Living documentation
└── scripts/              # Automation scripts
```

### Spec-Driven Development

**Before Every Feature**:
```gherkin
# File: .agent-os/specs/query-generation.gherkin

Feature: Unbranded Query Generation
  As a brand strategist
  I want to generate problem-focused queries
  So that I can discover pre-brand-awareness search patterns

  Background:
    Given the system has access to Claude API
    And stakeholder personas are defined (Customer, Employee, Investor, Partner)

  @critical @p0
  Scenario: Generate queries for CTO persona
    Given the persona is "CTO of Fortune 500 company"
    And the business context is "GenAI transformation services"
    When I request query generation
    Then 20 unbranded queries should be generated
    And queries should focus on problems not solutions
    And queries should avoid brand mentions
    And queries should reflect different journey stages
```

**Agent Generates Tests From Spec**:
```bash
node scripts/test-builder-agent.ts generate \
  --spec .agent-os/specs/query-generation.gherkin \
  --output __tests__
```

---

## Documentation Standards

### Living Documentation (Always Current)
- **README.md**: Project overview, setup, quick start
- **docs/architecture.md**: System architecture, data flows
- **docs/api/**: API endpoint documentation (auto-generated)
- **docs/services/**: Service layer documentation

### Archive (Historical)
- `docs/archive/audits/YYYY-MM-DD-audit-name.md`
- `docs/archive/reports/YYYY-MM-DD-report-name.md`
- `docs/archive/features/YYYY-MM-DD-feature-name.md`

### Evidence-Based Status Tracking
**Update After EVERY Work Session**:
```markdown
## PROJECT_STATUS_CURRENT.md

### Query Generation Engine
- [x] Service implementation (query-generator.ts:1-234)
- [x] Tests passing (24/24)
- [x] API integration complete
- [x] Committed: abc1234

Evidence: `npm test` shows 145/145 passing
```

---

## Emergency Controls

**Human Can Halt Anytime**:
```
/stop      → Pause execution, report progress
/status    → Show current task and progress
/continue  → Resume autonomous execution
/rollback  → Revert all changes, restore baseline
```

**Auto-Stop Triggers**:
- TypeScript compilation errors (blocking)
- Test failures (not self-healing)
- Build failures (blocking deployment)
- Time exceeded (>12 hours)
- Security concerns detected (API keys exposed, etc.)

---

## Success Metrics

**Velocity**:
- Feature implementation: <8 hours autonomous
- Human supervision: <45 min per feature
- Approval gates: 3 (down from 7+)

**Quality**:
- TypeScript: 0 errors (strict mode)
- Test coverage: 90%+ (comprehensive)
- Build: Always successful
- ESLint: No regressions

**Autonomy**:
- Autonomous completion: 80%+ (runs to completion)
- Emergency stops: <5%
- Rollbacks needed: <2%

---

## Development Workflow Examples

### Example 1: New Feature Implementation

**Human** (Gate 1 - Strategic Approval):
```
Feature: Query Generation Engine

Intent: Generate unbranded queries for persona-based discovery

Strategy:
1. Create query-generator service with Claude API integration
2. Implement persona templates (CTO, CFO, HR Director, Procurement)
3. Add journey stage classification (awareness → consideration → decision)
4. Build retry logic and rate limiting
5. Add comprehensive tests

Estimated: 6-8 hours, 12 files

Risks: Rate limits (mitigate with batch processing), cost (use Claude Haiku)

Approve?
```

**Agent** (Gate 2 - Autonomous Execution):
```
[EXECUTES FOR 6 HOURS]
✅ Created services/query-generator.ts
✅ Created lib/api/claude-client.ts
✅ Created types/query-types.ts
✅ Added 18 tests (all passing)
✅ Validation: TypeScript OK, Tests OK, Build OK
```

**Human** (Gate 3 - Validation):
```
✅ Code looks good
✅ Tests comprehensive
✅ Functionality works as expected
→ APPROVED, commit and continue
```

### Example 2: Multi-Feature Development

**Day 1 Evening** (Human):
```
Approve strategy for:
- Query Generation Engine
- Multi-LLM Testing Pipeline
- LLM-as-a-Judge Evaluation

Estimated: 20 hours autonomous execution
Run overnight and over weekend
```

**Weekend** (Agent - Autonomous):
```
[EXECUTES FOR 20 HOURS UNATTENDED]
Completed all 3 features
All validations passing
Ready for Monday review
```

**Monday Morning** (Human):
```
Review: 15 minutes
Result: Approve all 3 features
Week started with 3 major features complete
```

---

## Specialized Domain Agents

### LLM Evaluation Expert

**Invoke When**: Designing evaluation rubrics, LLM-as-a-Judge implementation

**Capabilities**:
- G-Eval rubric design
- Chain-of-Thought prompt engineering
- Bias mitigation strategies
- Golden dataset creation
- Evaluation accuracy optimization

**Example Invocation**:
```typescript
Use Task tool (llm-evaluation-expert):
"Design comprehensive evaluation rubric for assessing citation quality in LLM responses.
Include metrics for: attribution strength, factual accuracy, competitive presence,
narrative alignment. Use G-Eval with CoT. Target 95%+ inter-rater reliability."
```

### API Integration Expert

**Invoke When**: Integrating new LLM APIs, optimizing API usage

**Capabilities**:
- Batch processing strategies
- Rate limit handling
- Cost optimization
- Error recovery patterns
- API versioning management

### Dashboard UX Expert

**Invoke When**: Designing complex data visualizations, UX flows

**Capabilities**:
- Data visualization best practices
- Interactive dashboard patterns
- Performance optimization for large datasets
- Accessibility compliance
- Responsive design patterns

---

## Quality Assurance Protocols

### Pre-Commit Checks
```bash
#!/bin/bash
# .git/hooks/pre-commit

npm run type-check || exit 1
npm run test || exit 1
npm run lint || exit 1

echo "✅ All checks passed"
```

### Continuous Integration
```yaml
# .github/workflows/ci.yml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run type-check
      - run: npm run test
      - run: npm run build
```

### Performance Monitoring
- Lighthouse CI for frontend performance
- API response time monitoring
- LLM API cost tracking
- Test execution time tracking

---

## Troubleshooting

### Issue: TypeScript Compilation Errors

**Symptom**: `tsc --noEmit` fails after autonomous execution

**Resolution**:
1. Agent auto-rolls back changes
2. Agent invokes `typescript-schema-debugger` agent
3. Agent analyzes root cause
4. Agent re-attempts with corrected approach

### Issue: Test Failures

**Symptom**: Tests fail after implementation

**Resolution**:
1. Agent analyzes test output
2. Agent fixes implementation or test assertions
3. Agent re-runs validation
4. If still failing after 3 attempts: halt and request human guidance

### Issue: Rate Limit Exceeded

**Symptom**: LLM API returns 429 errors

**Resolution**:
1. Agent implements exponential backoff
2. Agent switches to batch processing if available
3. Agent reports cost implications to human

---

## Version History

**v1.0** (2025-10-07)
- Initial protocol established
- 3-gate workflow defined
- Context management strategy documented
- Validation framework specified
- Emergency controls implemented

---

**This protocol enables 60-70% faster development with 75% less human supervision while maintaining quality and preventing goal drift.**
