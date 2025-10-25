# AIQ Strategy Documentation
**AI Answer Intelligence Platform for Accenture Song**

**Version:** 3.0 (Reorganized)
**Date:** 2025-10-25
**Status:** ✅ Strategic Alignment Complete
**Purpose:** Internal service generation platform for driving AEO engagements

---

## Quick Start

**For Executives:** Start with [01_EXECUTIVE_BRIEFING.md](./01_EXECUTIVE_BRIEFING.md)
**For Sales/Consultants:** Start with [03_SALES_PLAYBOOK.md](./03_SALES_PLAYBOOK.md)
**For Service Design:** Start with [04_SERVICE_FRAMEWORK.md](./04_SERVICE_FRAMEWORK.md)
**For Engineering:** Start with [07_PLATFORM_ROADMAP.md](./07_PLATFORM_ROADMAP.md)
**For Complete Index:** See [INDEX.md](./INDEX.md)

---

## What is AIQ?

AIQ is an **internal platform and methodology** for Accenture Song consultants to:

1. **Assess** client AI/AEO readiness using AEO Readiness Score (0-100)
2. **Generate** $475k-$1.45M service opportunities per client
3. **Deliver** end-to-end AEO services (strategy, content, technical, optimization)
4. **Prove** ROI through before/after tracking

**Business Model:** Free diagnostic tool → service engagement revenue (NOT SaaS product)

---

## The Correct Methodology (Lessons Learned)

### ❌ Wrong Approach (Initial Attempt)

**We started with:**
- "SemanticIQ uses Python + embeddings → need Python backend"
- "Content intelligence requires ML/NLP → need Python ecosystem"
- **Result:** Framework-first analysis, incorrect architecture recommendations

**Why this was wrong:**
- Conflated implementation details ("how") with functional requirements ("what")
- Assumed embeddings were requirements, not implementation choices
- Made technology decisions before understanding feature overlap

---

### ✅ Correct Approach (What We Actually Did)

**Step 1: Feature Intent Mapping** ([FEATURE_INTENT_MAPPING.md](./FEATURE_INTENT_MAPPING.md))
- Identify what users are trying to accomplish
- Map features by **intent**, not implementation
- Discover: "query generation" in both systems = same feature, different inputs

**Key Insight:** Both systems do query generation, citation parsing, and journey classification—they just implement differently.

**Step 2: Implementation Quality Comparison** ([IMPLEMENTATION_QUALITY_COMPARISON.md](./IMPLEMENTATION_QUALITY_COMPARISON.md))
- For overlapping features: which implementation is objectively better?
- Deep code review of actual implementations
- Scorecard: AIQ vs SemanticIQ for each feature

**Key Finding:** SemanticIQ's query generation is far superior (9/10 vs 6/10), but AIQ's multi-LLM execution is better (9/10 vs 4/10).

**Step 3: Complete Feature Inventory** ([COMPLETE_FEATURE_COMPARISON.md](./COMPLETE_FEATURE_COMPARISON.md))
- Verify all overlapping features compared
- Identify net-new features in SemanticIQ
- Prioritize what to adopt

**Key Discovery:** 8 net-new features from SemanticIQ, 4 are high-priority (content library, content taxonomy, natural prompt transformation, cross-stage variation).

**Step 4: Let Features Drive Architecture**
- After understanding features, evaluate technology choices
- LLM API calls can replace most embeddings (simpler, cheaper, good enough)
- Keep AIQ's stack, enhance with SemanticIQ's logic

---

## Analysis Documents (Read in Order)

### Core Analysis (Feature-Driven)

1. **[FEATURE_INTENT_MAPPING.md](./FEATURE_INTENT_MAPPING.md)**
   - Maps all features by user intent
   - Identifies overlapping vs unique capabilities
   - **Shocking discovery:** Most "ML features" can be LLM API calls

2. **[IMPLEMENTATION_QUALITY_COMPARISON.md](./IMPLEMENTATION_QUALITY_COMPARISON.md)**
   - Deep dive: which implementation is better?
   - Query generation: SemanticIQ wins (9/10 vs 6/10)
   - Journey classification: SemanticIQ wins (9/10 vs 4/10)
   - Multi-LLM execution: AIQ wins (9/10 vs 4/10)
   - Enhancement roadmap with specific improvements

3. **[COMPLETE_FEATURE_COMPARISON.md](./COMPLETE_FEATURE_COMPARISON.md)**
   - Complete feature inventory
   - All overlapping features verified
   - 8 net-new SemanticIQ features identified
   - Prioritized adoption plan

### Archived (Outdated Analysis)

- **[archive/PLATFORM_UNIFICATION_STRATEGY.md](./archive/PLATFORM_UNIFICATION_STRATEGY.md)**
  - ❌ Framework-first analysis (wrong approach)
  - ❌ Assumed embeddings were requirements
  - ❌ Python vs TypeScript comparison before understanding features
  - **Archived:** Contains outdated recommendations

- **[archive/UNIFICATION_DECISION_ANALYSIS.md](./archive/UNIFICATION_DECISION_ANALYSIS.md)**
  - ❌ Recommended Pattern A (Python monolith) before discovering LLM-native approach
  - ❌ Red team analysis based on incorrect assumptions
  - ✅ Tech stack comparisons still relevant (extracted below)
  - **Archived:** Initial recommendation was wrong

---

## Final Decision

### Approach: Enhance AIQ (Keep & Improve)

**Stack:**
```yaml
Frontend: Next.js 15 (existing)
Backend: Next.js API Routes (existing)
Database: PostgreSQL via Supabase (existing)
Intelligence: LLM API Calls (Claude, GPT-4, Gemini, Perplexity)

ML/Embeddings: None initially
  - Add pgvector only when >10K articles/org
  - Add Python service only if scale demands it
```

**Why AIQ:**
- ✅ 80-90% feature complete
- ✅ Multi-LLM execution working
- ✅ Cost tracking, budgets, alerts working
- ✅ Multi-tenant SaaS infrastructure working
- ✅ Real-time updates working
- ✅ TypeScript/Next.js stack proven

**What to Enhance:**
- Adopt SemanticIQ's query generation approach
- Add content library (simple CRUD)
- Add content taxonomy classification (LLM-based)
- Add natural prompt transformation
- Add cross-stage query variation

**Timeline:** 12 weeks

---

## Enhancement Roadmap

### Phase 1: Query Quality (Weeks 1-4) ⭐⭐⭐

**From IMPLEMENTATION_QUALITY_COMPARISON.md:**
1. Rich query generation with taxonomy context
2. LLM-based journey classification (replace keyword heuristics)
3. Natural prompt transformation
4. Cross-stage query variation

**Impact:** Dramatically improves query quality and diversity

---

### Phase 2: Content Foundation (Weeks 5-7) ⭐⭐⭐

**From COMPLETE_FEATURE_COMPARISON.md:**
1. Content library (CRUD table + text extraction)
2. Content taxonomy classification (LLM-based)

**Impact:** Enables content-based query generation

---

### Phase 3: Content Features (Weeks 8-10) ⭐⭐

3. Keyphrase extraction (LLM-based)
4. Content-based query generation
5. Semantic content search (LLM for <1K articles)

**Impact:** Full content intelligence capabilities

---

### Phase 4: Polish & Launch (Weeks 11-12)

6. Comprehensive testing (Jest + Playwright)
7. Documentation
8. Beta launch

---

## Technology Stack Analysis (Still Relevant)

### Why TypeScript/Next.js Works

**For I/O-Bound Operations (LLM API Calls):**
```typescript
// Node.js async/await is excellent for concurrent API calls
const results = await Promise.all([
  anthropic.execute(query),
  openai.execute(query),
  gemini.execute(query),
  perplexity.execute(query)
])
```

**Strengths:**
- ✅ Excellent async I/O (Node.js event loop)
- ✅ Same stack for frontend + backend
- ✅ Large ecosystem (npm packages)
- ✅ GenAI agents have extensive training data
- ✅ Fast development velocity

**Good Enough For:**
- Multi-LLM concurrent execution
- SSE/WebSocket real-time updates
- LLM API orchestration
- <100K queries/day

---

### When Other Languages Win (Future Considerations)

#### Go: Better for High-Concurrency I/O

**Advantages:**
```go
// Goroutines are even simpler for massive concurrency
go executeQuery(query1)
go executeQuery(query2)
go executeQuery(query3)
// Can handle 100K+ concurrent goroutines easily
```

- Native concurrency (goroutines)
- Lower memory usage (10-50MB vs 100-200MB)
- Single binary deployment (20MB)
- 10-50x faster performance

**When to consider:**
- >100K queries/day
- Need <10ms latency (CPU-bound work)
- Memory costs become significant

**Verdict:** TypeScript is "good enough" for current scale

---

#### Elixir: Best for Real-Time Critical

**Advantages:**
```elixir
# Phoenix PubSub = real-time native
# OTP supervision = self-healing
# Phoenix LiveView = no React needed
```

- Best-in-class real-time (Phoenix PubSub)
- Fault-tolerant (OTP supervision trees)
- Millions of concurrent processes (BEAM VM)

**When to consider:**
- Real-time becomes critical to product
- Need self-healing infrastructure
- Team has Elixir expertise

**Verdict:** Overkill for current requirements, GenAI agents less familiar with Elixir

---

#### Python: Required Only for Certain ML

**When Python is necessary:**
- UMAP clustering visualization (scientific computing)
- Custom ML models (PyTorch, TensorFlow)
- Large-scale embeddings (>100K/day)

**When LLMs are better:**
- Query generation (Claude Haiku ~$0.02/article)
- Classification (Claude Haiku ~$0.005/query)
- Keyphrase extraction (Claude Haiku ~$0.01/article)
- Content gap analysis (Claude Opus ~$0.50/comparison)

**Verdict:** Start with LLMs, add Python only if scale demands it (>10K articles/org, >$200/month LLM costs)

---

## Cost Analysis

### LLM-Native Approach (Recommended)

**Infrastructure:**
- Vercel (Next.js): $0-20/month
- Supabase (PostgreSQL): $25/month
- **Total: $25-45/month**

**LLM Usage (100 articles, 100 queries/day):**
- Query generation: $2 (one-time per article)
- Citation matching: $24/month (ongoing)
- Classification: $0.50/month
- Gap analysis: $2/month
- **Total: ~$30/month**

**Combined: $55-75/month**

---

### ML-Heavy Approach (Previous Recommendation)

**Infrastructure:**
- Vercel (Next.js): $20/month
- Railway (Python backend): $30/month
- Supabase: $25/month
- **Total: $75/month**

**ML Compute:**
- Embeddings server: $10/month
- **Total: $85/month**

**Difference:** $10-30/month more expensive, significantly more complex

---

## Migration Path (If Needed)

**If LLMs become too expensive or slow (>10K articles/org):**

1. **Add pgvector to existing PostgreSQL**
   ```sql
   CREATE EXTENSION vector;
   ALTER TABLE content_library ADD COLUMN embedding vector(1024);
   CREATE INDEX ON content_library USING hnsw (embedding vector_cosine_ops);
   ```

2. **Add Python microservice for embeddings only**
   - Keep all other features LLM-based
   - Only use Python for batch embedding generation

3. **Consider full Python backend only if:**
   - >100K queries/day
   - LLM costs >$500/month/org
   - Need <100ms search latency

**Key Point:** Start simple (LLMs), add complexity only when metrics prove it's necessary

---

## Success Metrics

### Phase 1 (Query Quality)
- ✅ Query generation quality score: 9/10 (from 6/10)
- ✅ Journey classification accuracy: >90% (from ~60%)
- ✅ Queries sound natural (human evaluation)

### Phase 2 (Content Foundation)
- ✅ Content library: 100+ articles uploaded
- ✅ Taxonomy classification accuracy: >85%
- ✅ Content-based query generation working

### Phase 3 (Launch Readiness)
- ✅ All tests passing (>80% coverage)
- ✅ Documentation complete
- ✅ First 10 beta users onboarded
- ✅ Monthly cost <$100

---

## Key Insights (Lessons for Future Projects)

### What We Learned

1. **Start with user intent, not technology**
   - Ask "what are users trying to accomplish?"
   - Don't assume implementation = requirement

2. **Feature overlap is often hidden by different implementations**
   - "Query generation" looked different in AIQ vs SemanticIQ
   - But they solved the same user need

3. **LLMs can replace many "ML features"**
   - Embeddings are optimization, not requirement
   - LLMs are simpler, often good enough
   - Add ML only when scale proves necessary

4. **Implementation quality matters more than framework choice**
   - SemanticIQ's query generation logic is superior
   - But logic is portable (not framework-dependent)
   - Adopt the better approach, keep the better stack

5. **GenAI agent maintenance favors simpler stacks**
   - Fewer languages = easier reasoning
   - Monolith > microservices for small teams
   - TypeScript > Elixir (more training data)

---

## Next Steps

1. **Review and approve this strategy** ✅
2. **Create detailed implementation tasks** ✅ (see IMPLEMENTATION_ROADMAP.md)
3. **Start Phase 1: Query Quality** (weeks 1-4) ← Next
4. **Weekly progress reviews**
5. **Ship beta in 12 weeks**

**→ See [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) for detailed 12-week execution plan**

---

## Document Index

### Current Strategy (Read These)

- **[README.md](./README.md)** ← You are here (strategic overview)
- **[IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md)** ⭐ **Detailed 12-week execution plan**
- **[FEATURE_INTENT_MAPPING.md](./FEATURE_INTENT_MAPPING.md)** - Feature overlap analysis
- **[IMPLEMENTATION_QUALITY_COMPARISON.md](./IMPLEMENTATION_QUALITY_COMPARISON.md)** - Quality comparison
- **[COMPLETE_FEATURE_COMPARISON.md](./COMPLETE_FEATURE_COMPARISON.md)** - Complete inventory

### Code Validation (2025-10-23)

- **AIQ_IMPLEMENTATION_ANALYSIS.md** - Actual code audit (868 lines)
  - Status: 80-85% feature complete
  - Gaps: 8 database-only features needing implementation
  - Evidence: 40 migrations, 25+ tables, 19 test files
- **SEMANTICIQ_DEEP_DIVE.md** - SemanticIQ code analysis (796 lines)
  - Query generation: 9/10 (code-proven superiority)
  - Natural transformation, cross-stage variation, taxonomy classification
  - All logic portable to TypeScript

### Market Validation & Positioning

- **[INTERNAL_POSITIONING_STRATEGY.md](./INTERNAL_POSITIONING_STRATEGY.md)** ⭐ **Internal tool positioning for Accenture Song**
  - Competitive analysis: Profound AI and 7 alternatives
  - Feature gap analysis and service opportunity mapping
  - "AEO Readiness Score" framework (Lighthouse model)
  - $475k-$1.45M engagement value per assessment (updated with content generation)
  - 16-week implementation roadmap aligned with service generation
- **[PROFOUND_PAIN_POINTS_ANALYSIS.md](./PROFOUND_PAIN_POINTS_ANALYSIS.md)** 🔥 **Deep competitive intelligence**
  - Third-party teardown of Profound's critical weaknesses
  - 8 major pain point categories (onboarding, performance, actionability, sentiment)
  - Platform performance issues: 10-15 second load times, data corruption bugs
  - Actionability gap: Insights without execution (#1 user complaint)
  - Strategic opportunities for AIQ to exploit
  - Feature-by-feature comparison: Profound vs. AthenaHQ vs. Writesonic vs. Promptmonitor
- **[COMPETITIVE_RESEARCH_SUMMARY.md](./COMPETITIVE_RESEARCH_SUMMARY.md)** - Research findings synthesis
  - Profound verified pricing: $499/mo Lite plan (48% above market average)
  - Market context: ChatGPT 1B+ daily queries, 77% searches end with AI answers
  - Content generation strategy update (moved from "avoid" to "critical")
- **Profound GEO Guide Analysis** - Market requirements
  - Target market: $75k-150k annual GEO budgets
  - Core metrics: visibility, citation authority, share of voice, sentiment
  - Key insight: AIQ's architecture directly addresses GEO needs

### Archived (Historical Context Only)

- **[archive/PLATFORM_UNIFICATION_STRATEGY.md](./archive/PLATFORM_UNIFICATION_STRATEGY.md)** - Framework-first approach (wrong)
- **[archive/UNIFICATION_DECISION_ANALYSIS.md](./archive/UNIFICATION_DECISION_ANALYSIS.md)** - Initial decision (corrected)

---

**Version:** 2.0 (Feature-Driven Approach)
**Status:** ✅ Ready for Implementation
**Owner:** Engineering Team
**Next Review:** After Phase 1 completion (Week 4)

