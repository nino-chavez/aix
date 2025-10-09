# Architectural Decision Framework

**Purpose:** Ensure all technical decisions are evaluated against current architecture, available tools, and best practices before implementation.

**Trigger:** Automatically apply this framework whenever encountering:
- Functional design decisions
- Architectural choices
- Tool/library selection
- Implementation approaches
- Performance optimizations
- Infrastructure choices

---

## The Current → Better → Best Rubric

For **every** technical decision, evaluate these three levels:

### 🟡 CURRENT: What's Proposed/Requested

**Questions to ask:**
- What does the plan/request specify?
- What approach is being suggested?
- What's the default/obvious implementation?
- What would I implement if I followed instructions literally?

**Document:**
- Proposed approach
- Stated rationale (if any)
- Implementation complexity
- Resource requirements

---

### 🟢 BETTER: Optimize Within Constraints

**Questions to ask:**
- Given our current tech stack, what's a better approach?
- What features/tools do we already have that solve this?
- What's the best practice for our specific stack?
- Are we reinventing wheels we already have?

**Check against:**
- **Database:** Supabase PostgreSQL + Realtime
- **Backend:** Next.js 15 App Router
- **Frontend:** React 19, TypeScript
- **Styling:** Tailwind CSS
- **Auth:** Supabase Auth
- **Storage:** Supabase Storage
- **Deployment:** Supabase/Vercel

**Document:**
- Stack-specific optimizations
- Built-in features we can leverage
- Reduced complexity/maintenance
- Performance improvements

---

### 🔵 BEST: Ideal Solution

**Questions to ask:**
- What's the industry best practice?
- What would this look like in a production system at scale?
- What's the most maintainable long-term approach?
- What would an expert architect recommend?

**Consider:**
- Scalability (10x, 100x growth)
- Maintainability (developer onboarding, debugging)
- Performance (latency, throughput, resource usage)
- Cost (infrastructure, development time)
- Security (attack vectors, compliance)
- User experience (speed, reliability, feedback)

**Document:**
- Ideal architecture
- Trade-offs vs Better
- Migration path from Better → Best
- When to upgrade (metrics/triggers)

---

## Decision Matrix Template

For each decision, fill out this matrix:

```markdown
## Decision: [Brief description]

### Context
- What problem are we solving?
- What constraints exist?
- What's our current architecture?

### 🟡 CURRENT: [Proposed Approach]
**What:** [Description]
**Pros:**
- [List advantages]
**Cons:**
- [List disadvantages]
**Complexity:** [Low/Medium/High]
**Stack Fit:** [How well does this fit our stack?]

### 🟢 BETTER: [Optimized for Our Stack]
**What:** [Description]
**Pros:**
- [List advantages]
**Cons:**
- [List disadvantages]
**Complexity:** [Low/Medium/High]
**Stack Fit:** [Leverages: X, Y, Z built-in features]

### 🔵 BEST: [Ideal Solution]
**What:** [Description]
**Pros:**
- [List advantages]
**Cons:**
- [List disadvantages]
**Complexity:** [Low/Medium/High]
**Migration:** [Effort from Better → Best]

### Recommendation
**Chosen:** [Current/Better/Best]
**Rationale:** [Why this choice now]
**Future:** [When to revisit, what metrics to watch]
```

---

## Example: Phase 15 Real-time Updates

### Decision: Real-time Query Status Updates

#### Context
- Need to show live query execution progress to users
- Backend: Supabase PostgreSQL database
- Frontend: React with Next.js App Router
- Scale: Initially dozens of concurrent queries, potentially hundreds

#### 🟡 CURRENT: SSE with Polling

**What:** Server-Sent Events endpoint that polls database every 1 second

**Pros:**
- Simple HTTP-based protocol
- Works in all browsers
- Easy to implement
- No special server infrastructure

**Cons:**
- 1-second minimum latency
- Constant database SELECT queries (60/min per connection)
- High database load at scale
- Battery drain on mobile (constant polling)
- Doesn't scale well (N connections = N×60 queries/min)

**Complexity:** Low
**Stack Fit:** Doesn't leverage Supabase Realtime capabilities

```typescript
// Poll database every second
setInterval(async () => {
  const { data } = await supabase
    .from('llm_queries')
    .select('*')
    .eq('id', queryId);
}, 1000);
```

#### 🟢 BETTER: SSE + Supabase Realtime

**What:** SSE client endpoint + Supabase Realtime subscriptions on server

**Pros:**
- <100ms latency (vs 1000ms)
- Zero polling - only notified on actual changes
- Keeps SSE client interface (no frontend changes)
- Leverages Supabase's built-in Realtime infrastructure
- Scales to thousands of connections
- Battery efficient - true push model
- PostgreSQL WAL-based (reliable, ordered)

**Cons:**
- Slightly more complex setup (Realtime subscription + SSE forwarding)
- Requires understanding of Supabase Realtime API

**Complexity:** Medium
**Stack Fit:** ⭐⭐⭐⭐⭐ Perfectly leverages Supabase Realtime

```typescript
// Server: Subscribe to database changes, forward via SSE
export async function GET(request: NextRequest) {
  const stream = new ReadableStream({
    start(controller) {
      const channel = supabase
        .channel('query-status')
        .on('postgres_changes', {
          event: 'UPDATE',
          schema: 'public',
          table: 'llm_queries',
          filter: `id=eq.${queryId}`
        }, (payload) => {
          // Instant push when DB changes
          const data = `data: ${JSON.stringify(payload.new)}\n\n`;
          controller.enqueue(encoder.encode(data));
        })
        .subscribe();
    }
  });
}
```

#### 🔵 BEST: Supabase Client Direct

**What:** Frontend directly subscribes to Supabase Realtime (WebSocket)

**Pros:**
- Absolute minimum latency (<50ms)
- No middle layer (Next.js API route)
- Simpler architecture (fewer moving parts)
- Supabase RLS policies enforced automatically
- Most efficient resource usage
- Standard Supabase pattern

**Cons:**
- Exposes database structure to client (mitigated by RLS)
- Requires client-side Supabase client setup
- Less control over transformation/filtering

**Complexity:** Low (once Supabase client is set up)
**Migration:** Easy from Better (remove API route, add client subscription)

```typescript
// Client: Direct subscription
const channel = supabase
  .channel('query-status')
  .on('postgres_changes', {
    event: 'UPDATE',
    schema: 'public',
    table: 'llm_queries',
    filter: `id=eq.${queryId}`
  }, (payload) => {
    setStatus(payload.new); // Instant update
  })
  .subscribe();
```

#### Recommendation

**Chosen:** 🟢 BETTER (SSE + Supabase Realtime)

**Rationale:**
- Provides 10x latency improvement over CURRENT
- Eliminates polling overhead (60 queries/min → 0)
- Keeps existing SSE client code (minimal migration)
- Leverages Supabase infrastructure we're already paying for
- Scales to production load
- Can easily upgrade to BEST later if needed

**Future:**
- **When to upgrade to BEST:** If we need <50ms latency, or if API route becomes a bottleneck
- **Metrics to watch:** API route CPU usage, median latency, database connection count
- **Migration trigger:** >1000 concurrent SSE connections or >100ms p95 latency

---

## Stack-Specific Checklist

Before implementing any solution, verify against our stack:

### Database (Supabase PostgreSQL)
- [ ] Are we using Supabase Realtime for live updates?
- [ ] Are we leveraging RLS policies for security?
- [ ] Are we using PostgreSQL functions for complex queries?
- [ ] Are we using JSONB for flexible data structures?
- [ ] Have we created appropriate indexes?

### Backend (Next.js 15)
- [ ] Are we using Server Components where appropriate?
- [ ] Are we using Server Actions for mutations?
- [ ] Are we leveraging React Server Components caching?
- [ ] Are we using App Router features (streaming, suspense)?
- [ ] Have we considered edge vs serverless runtime?

### Frontend (React 19)
- [ ] Are we using hooks appropriately?
- [ ] Are we leveraging Suspense for loading states?
- [ ] Are we using client components only when needed?
- [ ] Have we optimized re-renders?
- [ ] Are we using TypeScript strictly?

### Real-time Features
- [ ] Should we use Supabase Realtime instead of polling?
- [ ] Should we use Server Actions instead of API routes?
- [ ] Should we use WebSockets instead of SSE?
- [ ] Have we considered connection limits?

### Performance
- [ ] Are we minimizing database round trips?
- [ ] Are we using appropriate caching strategies?
- [ ] Have we considered edge caching (Vercel/Cloudflare)?
- [ ] Are we batching operations where possible?
- [ ] Have we profiled the critical path?

---

## Red Flags: When to Stop and Reconsider

**🚩 Immediate red flags:**
- Polling a database that has pub/sub capabilities
- Implementing features that exist in our stack
- Reinventing built-in functionality
- Ignoring performance characteristics (latency, throughput)
- Not leveraging database-level features (RLS, triggers, functions)
- Building custom infrastructure for solved problems

**🚩 Architecture smells:**
- "We'll build our own \_\_\_\_\_" when stack provides it
- Multiple layers doing the same transformation
- Polling instead of push notifications
- Client-side security instead of database RLS
- Complex caching when database can handle it
- Manual state management when Realtime exists

**🚩 Plan/requirement smells:**
- Plan was written before full stack was chosen
- Requirements don't mention our specific stack
- "Generic" solutions that don't leverage our tools
- Copy-paste from other projects/stacks
- No mention of Supabase-specific features

---

## Process: Applying This Framework

### 1. **Encounter Decision Point**
Examples:
- User requests a feature
- Plan specifies an implementation
- Choosing between multiple approaches
- Optimizing existing functionality

### 2. **Pause and Document**
Don't start coding immediately. First:
- Write out what's being proposed (CURRENT)
- Research our stack capabilities (BETTER)
- Consider ideal solution (BEST)

### 3. **Fill Out Decision Matrix**
Use the template above. Force yourself to:
- List pros/cons for each approach
- Evaluate stack fit
- Consider complexity and migration

### 4. **Present Options to User**
Format:
```
I see [PROPOSED APPROACH]. Before implementing, I've evaluated three options:

🟡 CURRENT: [Brief description]
- Pros: ...
- Cons: ...

🟢 BETTER: [Brief description]
- Pros: ...
- Cons: ...
- Leverages: [Stack features]

🔵 BEST: [Brief description]
- Pros: ...
- Cons: ...
- Migration: [Effort from Better]

Recommendation: [X] because [rationale]

Should I proceed with [RECOMMENDATION] or would you prefer [ALTERNATIVE]?
```

### 5. **Implement Chosen Approach**
Once user approves (or if decision is clear), implement.

### 6. **Document Decision**
Create/update:
- `docs/decisions/ADR-NNN-[decision-name].md`
- Include: Context, options evaluated, choice, rationale
- Reference for future similar decisions

---

## Decision Log Template

Store in `docs/decisions/ADR-NNN-[decision-name].md`:

```markdown
# ADR-NNN: [Decision Title]

**Date:** YYYY-MM-DD
**Status:** Accepted | Rejected | Superseded
**Deciders:** [Who made the decision]

## Context
[What's the situation and problem?]

## Decision Drivers
- [Driver 1]
- [Driver 2]
- ...

## Options Considered

### Option 1: [Name] (CURRENT)
[Description]
**Pros:** [List]
**Cons:** [List]

### Option 2: [Name] (BETTER)
[Description]
**Pros:** [List]
**Cons:** [List]

### Option 3: [Name] (BEST)
[Description]
**Pros:** [List]
**Cons:** [List]

## Decision
Chosen: **[Option X]**

## Rationale
[Why this option? What trade-offs are we accepting?]

## Consequences
**Positive:**
- [Consequence 1]
- [Consequence 2]

**Negative:**
- [Consequence 1]
- [Consequence 2]

**Neutral:**
- [Consequence 1]

## Future Review
**Review date:** [When should we revisit this?]
**Metrics to watch:** [What would trigger a re-evaluation?]
**Upgrade path:** [How to move to BEST if needed?]
```

---

## Examples: Common Decision Points

### Real-time Updates
- 🟡 CURRENT: Polling
- 🟢 BETTER: Supabase Realtime
- 🔵 BEST: Direct client subscription

### Authentication
- 🟡 CURRENT: Custom JWT
- 🟢 BETTER: Supabase Auth
- 🔵 BEST: Supabase Auth + RLS policies

### File Upload
- 🟡 CURRENT: Next.js API route + filesystem
- 🟢 BETTER: Supabase Storage
- 🔵 BEST: Supabase Storage + RLS + CDN

### Data Fetching
- 🟡 CURRENT: useEffect + fetch
- 🟢 BETTER: Server Components
- 🔵 BEST: Server Components + streaming + Suspense

### State Management
- 🟡 CURRENT: Redux
- 🟢 BETTER: React Context + hooks
- 🔵 BEST: Server state (Supabase) + URL state + local state

### Caching
- 🟡 CURRENT: In-memory cache
- 🟢 BETTER: Next.js fetch cache
- 🔵 BEST: Vercel Edge Cache + Supabase PostgREST cache

---

## Integration with Development Workflow

### Before Writing Code
1. ✅ Read requirement/plan
2. ✅ **Apply Current→Better→Best framework**
3. ✅ Present options if Better/Best differ from Current
4. ✅ Get user confirmation
5. ✅ Implement chosen approach

### During Code Review (Self)
1. ✅ Did I evaluate alternatives?
2. ✅ Am I leveraging our stack optimally?
3. ✅ Would an expert architect approve this?
4. ✅ Is this the simplest solution that could work?

### After Implementation
1. ✅ Document decision in ADR
2. ✅ Note upgrade path if not using BEST
3. ✅ Set review date/metrics

---

## Success Metrics

**This framework is working when:**
- ✅ No "we could have used built-in feature X" realizations post-implementation
- ✅ Consistent architectural patterns across codebase
- ✅ Clear rationale for every technical choice
- ✅ Easy onboarding (decisions are documented)
- ✅ Smooth upgrades (migration paths are clear)

**This framework is failing when:**
- ❌ Discovering better approaches after implementation
- ❌ Inconsistent patterns across similar features
- ❌ "Why did we do it this way?" questions
- ❌ Difficult refactoring (no documented upgrade paths)

---

## Meta: When to Update This Framework

Update this document when:
- We adopt new stack components (new database, new framework, etc.)
- We discover new decision patterns (add to Examples section)
- We find gaps in the checklist
- We learn from mistakes (document in Examples)
- Stack best practices evolve

**Review schedule:** Monthly, or after major stack changes

---

**Remember:** The goal is not to always choose BEST. The goal is to:
1. **Know** what Current, Better, and Best are
2. **Choose** consciously with clear rationale
3. **Document** the decision and upgrade path
4. **Execute** confidently knowing we've considered alternatives

This framework should become automatic - a mental checklist that runs on every technical decision.
