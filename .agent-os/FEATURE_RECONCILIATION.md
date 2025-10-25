# Feature Reconciliation: Product Plan vs Archive Analysis
**Reconciling Intended SemanticIQ Features with Accenture Strategy**

**Version:** 1.0.0
**Date:** 2025-10-25
**Purpose:** Ensure no SemanticIQ features are lost and product plan aligns with archive analysis
**Status:** ⚠️ CRITICAL - Must reconcile before Gate 1 approval

---

## Executive Summary

**Issue Identified:** The Product Unification Plan (PRODUCT_UNIFICATION_PLAN.md) did not fully incorporate detailed SemanticIQ feature analysis from archived documents (docs/strategy/archive/).

**Impact:** Risk of losing critical SemanticIQ capabilities:
1. **Natural Prompt Transformation** (conversational vs search-style)
2. **Cross-Stage Query Variation** (80/20 allocation across funnel stages)
3. **Content Library Foundation** (CRUD, text extraction, classification)
4. **Content Taxonomy Classification** (classify articles, not just queries)
5. **Keyphrase Extraction** (ML-based topic extraction)
6. **LLM-Native Architecture Insight** (10/11 features can use LLM APIs, not embeddings)

**Resolution:** Update Product Unification Plan to explicitly include all intended features with proper prioritization.

---

## Part 1: What the Archive Documents Tell Us

### Document 1: Feature Intent Mapping (2025-10-22)

**Key Insight:** "Stop conflating 'how' with 'what' - focus on USER INTENT"

**Critical Findings:**

1. **Query Generation is Same Feature, Different Quality**
   - AIQ: 6/10 (basic prompts, persona-based)
   - SemanticIQ: 9/10 (rich taxonomy, natural language, multi-variation)
   - **Intent**: Generate diverse, natural test queries
   - **Best Approach**: LLM-based with rich context (NOT embeddings for generation)

2. **Journey Classification Can Be LLM-Based**
   - AIQ: Uses embeddings (4/10 complexity)
   - SemanticIQ: Can use LLM classification (9/10 quality)
   - **Intent**: Classify by awareness/consideration/decision
   - **Best Approach**: LLM few-shot prompting (~$0.005/query)

3. **Content Library is Net-New**
   - AIQ: ❌ None
   - SemanticIQ: ✅ Complete (upload, extract, store, link to queries)
   - **Intent**: Manage library of your content
   - **Required For**: Content-based query generation (vs persona-based)

4. **The Shocking Truth: 10/11 Features Work with LLM API Calls**
   - NO ML infrastructure needed initially
   - Embeddings are optimization, NOT requirement
   - Start simple (LLM-native), add ML only at scale

**What I Missed in Product Plan:**
- ❌ Didn't emphasize LLM-native architecture (can defer embeddings)
- ❌ Didn't separate "query generation" from "prompt transformation"
- ❌ Didn't include Content Library as foundation

---

### Document 2: Complete Feature Comparison (2025-10-23)

**8 Net-New SemanticIQ Features Identified:**

#### HIGH PRIORITY (Should Adopt) - 6 weeks total

| Feature | Effort | Dependencies | In My Plan? |
|---------|--------|--------------|-------------|
| **1. Content Library** | 2 weeks | None | ❌ NO - Not included |
| **2. Content Taxonomy Classification** | 1 week | Content library | ❌ NO - Only query classification mentioned |
| **3. Natural Prompt Transformation** | 2 weeks | None | ⚠️ PARTIAL - Mentioned as "enhanced generation" but not as separate feature |
| **4. Cross-Stage Query Variation** | 1 week | None | ❌ NO - Not explicitly called out |

**Total HIGH Priority:** 6 weeks (I had ~4 weeks for "enhanced query generation" - UNDERESTIMATED)

#### MEDIUM PRIORITY (Nice to Have) - 3-4 weeks total

| Feature | Effort | Dependencies | In My Plan? |
|---------|--------|--------------|-------------|
| **5. Keyphrase Extraction** | 1 week | Content library | ❌ NO |
| **6. Semantic Content Search** | 1-2 weeks | Content library | ⚠️ MENTIONED - In Phase 3 but not prioritized |
| **7. Funnel Coverage Analysis** | 1 week | Content taxonomy | ❌ NO |

**Total MEDIUM Priority:** 3-4 weeks

#### LOW PRIORITY (Can Skip) - 3-4 weeks

| Feature | Effort | In My Plan? |
|---------|--------|-------------|
| **8. UMAP Clustering Visualization** | 3-4 weeks | ❌ NO - Correctly deferred |

**What I Missed in Product Plan:**
- ❌ **Content Library** not in roadmap (foundation for content-based features)
- ❌ **Natural Prompt Transformation** not explicitly separated from query generation
- ❌ **Cross-Stage Query Variation** not called out
- ❌ **Keyphrase Extraction** not included
- ❌ **Content Taxonomy Classification** not distinguished from query classification
- ❌ **Funnel Coverage Analysis** not included

---

### Document 3: SemanticIQ Deep Dive (2025-10-23)

**Detailed Code Analysis of Why Query Generation is 9/10**

**4-Stage SemanticIQ Approach:**

```
Stage 1: Article Analysis
├─ Chunk article (300-token segments)
├─ Extract keyphrases (KeyBERT ML)
├─ Classify taxonomy (embedding similarity OR LLM)
└─ Returns: {chunks, keyphrases, taxonomy}

Stage 2: Semantic Query Expansion (PRIMARY)
├─ Use LLM with RICH prompt:
│   - Funnel stage context
│   - User intent context
│   - Content type context
│   - Explicit instructions (knowledge levels, question types)
│   - Multiple variations per keyphrase
└─ Returns: 20-50 high-quality queries

Stage 3: Natural Prompt Transformation (SEPARATE STEP)
├─ Transform search queries → conversational prompts
├─ Example:
│   Input:  "best retinol for beginners"
│   Output: "i want to try retinol but i'm nervous about irritation. what's best for beginners?"
└─ Returns: Natural, persona-rich prompts

Stage 4: Cross-Stage Variation (OPTIONAL)
├─ Allocate 80% to primary funnel stage
├─ Allocate 20% to adjacent stages
└─ Test content performance across buyer journey
```

**What I Missed in Product Plan:**
- ❌ **Stage 3 (Natural Prompt Transformation)** is a SEPARATE feature, not just part of "enhanced generation"
- ❌ **Stage 4 (Cross-Stage Variation)** is a specific capability for testing content across funnel
- ❌ **Keyphrase Extraction** (Stage 1) is ML-based, not LLM (though LLM alternative exists)
- ⚠️ I mentioned "enhanced query generation" but didn't break down the 4 stages

---

### Document 4: Platform Unification Strategy (archive)

**Original Decision Analysis**

**Pattern A (Python Monolith):**
- Optimal for ML-heavy workflows
- 28-week timeline for greenfield
- Single backend runtime

**Pattern B (TypeScript + Python Sidecar):**
- 12-week timeline (fastest)
- Pragmatic but technical debt
- Hybrid architecture

**Pattern D (LLM-Native Monolith - NEW INSIGHT):**
- From Feature Intent Mapping: Most features can be LLM API calls
- NO ML infrastructure initially
- Add embeddings only when >10K articles/org

**What I Missed in Product Plan:**
- ⚠️ I focused on brownfield AIQ + SemanticIQ INTENT but didn't emphasize **LLM-native architecture** (defer embeddings)
- ⚠️ I should have called out: "Start LLM-native, add ML/embeddings only when scale demands it"

---

## Part 2: Gaps in Product Unification Plan

### Gap 1: Content Library Not Included ⚠️ CRITICAL

**Archive Says:**
- **Priority:** HIGH (foundation for content-based features)
- **Effort:** 2 weeks
- **Features:**
  - Upload articles (text, URL)
  - Extract text from URLs (web crawler)
  - Store with metadata (title, URL, author, date)
  - Link to queries and citations

**My Plan Says:**
- Week 2-3: "Enhanced Query Generation (SemanticIQ intent)"
- Week 8-10: "Content-based query generation (SemanticIQ patterns)"
- **❌ NO Content Library CRUD mentioned**

**Resolution:**
- **Add Phase 2 (Weeks 5-7): Content Foundation**
  - Week 5-6: Content Library CRUD (upload, extract, store)
  - Week 7: Content Taxonomy Classification

---

### Gap 2: Natural Prompt Transformation Not Explicitly Separated ⚠️ IMPORTANT

**Archive Says:**
- **This is a SEPARATE feature** from query generation
- **Purpose:** Transform "best retinol for beginners" → "i want to try retinol but i'm nervous about irritation. what's best for beginners?"
- **Impact:** More natural, conversational prompts = better LLM responses
- **Effort:** 2 weeks (separate LLM call after query generation)

**My Plan Says:**
- Week 2-3: "Enhanced Query Generation (SemanticIQ intent)"
- **⚠️ IMPLICIT** - I mentioned "natural language transformation" but didn't call it out as separate feature

**Resolution:**
- **Week 2: Query Generation with Rich Taxonomy**
  - Rich prompts (funnel + intent + content type)
  - Multiple variations per query (2-3)
  - Deduplication (text-based initially, semantic optional)
- **Week 3: Natural Prompt Transformation**
  - Separate LLM call to transform queries → conversational prompts
  - Persona-rich, casual language
  - Funnel-stage appropriate phrasing

---

### Gap 3: Cross-Stage Query Variation Not Included ⚠️ IMPORTANT

**Archive Says:**
- **Purpose:** Test content across buyer journey (not just primary stage)
- **Allocation:** 80% primary stage, 20% adjacent stages
- **Example:** Awareness article → 80% awareness queries + 20% consideration queries
- **Use Case:** "How well does awareness content support consideration-stage users?"

**My Plan Says:**
- **❌ NOT MENTIONED**

**Resolution:**
- **Week 3 (add to Natural Prompt Transformation):**
  - Implement cross-stage allocation logic
  - Allow users to enable/disable cross-stage variation
  - Default: 80% primary, 20% adjacent

---

### Gap 4: Content Taxonomy Classification vs Query Classification ⚠️ CLARIFICATION NEEDED

**Archive Says:**
- **Content Taxonomy**: Classify ARTICLES by funnel/intent/type (for content-based query generation)
- **Query Taxonomy**: Classify QUERIES by funnel/intent/type (for scoring/filtering)
- **These are DIFFERENT features**

**My Plan Says:**
- Week 2-3: "Enhanced Query Generation (SemanticIQ intent)"
- **⚠️ UNCLEAR** - Did I mean query classification or content classification?

**Resolution:**
- **Query Classification:** Part of query generation (Week 2-3)
  - Classify generated queries by funnel stage
  - Used for filtering and scoring
- **Content Classification:** Separate feature (Week 7, after Content Library)
  - Classify articles in content library
  - Required for content-based query generation

---

### Gap 5: Keyphrase Extraction Not Included

**Archive Says:**
- **Purpose:** Auto-extract 5-10 key topics from articles
- **Method:** ML-based (KeyBERT) OR LLM-based
- **Use Case:** Seed query generation from article content
- **Priority:** MEDIUM (nice-to-have, not critical)

**My Plan Says:**
- **❌ NOT MENTIONED**

**Resolution:**
- **Week 7 (add to Content Foundation):**
  - LLM-based keyphrase extraction (cheaper, simpler)
  - Alternative: KeyBERT (ML) if LLM quality insufficient

---

### Gap 6: LLM-Native Architecture Not Emphasized

**Archive Says (Feature Intent Mapping):**
- **"The Shocking Truth: 10/11 features work with LLM API calls"**
- **Embeddings are optimization, NOT requirement**
- **Start simple (LLM-native), add ML only at scale (>10K articles/org)**

**My Plan Says:**
- Week 2-3: "Enhanced Query Generation (SemanticIQ intent)"
- **⚠️ IMPLIED** - I said "implement in TypeScript using AIQ patterns" but didn't explicitly state "LLM-native, defer embeddings"

**Resolution:**
- **Explicit Architecture Decision:**
  - **Phase 1-4 (Weeks 1-12): 100% LLM-native** (no embeddings, no ML)
  - **Phase 5 (Weeks 13-16): Add ML/embeddings IF scale demands** (>1K articles/org, >2s latency)
  - All features initially use LLM API calls (Claude Haiku for cost efficiency)

---

## Part 3: Reconciled Feature Roadmap

### Revised 16-Week Roadmap (Incorporating Archive Insights)

#### Phase 1: AEO Readiness Score MVP (Weeks 1-4) ✅ MOSTLY UNCHANGED

**Week 1-2: AEO Score Calculation**
- Calculate 4 sub-scores (Visibility, Content, Data, AI Optimization)
- Weighted average (V:30%, CR:25%, DQ:25%, AIO:20%)
- Score status (critical/needs improvement/good/excellent)
- Dashboard display

**Changes from Original Plan:** NONE - This was correct

---

**Week 2-3: Enhanced Query Generation (Rich Taxonomy)**
- **CHANGED**: Break into 2 distinct features

**Week 2: Query Generation with Rich Taxonomy Context**
```typescript
// New approach with rich context
interface QueryTaxonomy {
  funnelStage: 'awareness' | 'consideration' | 'decision'
  userIntent: 'informational' | 'navigational' | 'transactional'
  contentType: 'how-to' | 'comparison' | 'definition' | 'review'
}

async function generateQueriesWithTaxonomy(
  context: string,
  taxonomy: QueryTaxonomy,
  count: number = 50
): Promise<string[]> {
  const prompt = `Generate ${count} diverse, natural search queries for:

  Context: ${context}
  Funnel stage: ${taxonomy.funnelStage}
  User intent: ${taxonomy.userIntent}
  Content type: ${taxonomy.contentType}

  Requirements:
  1. Reflect different user knowledge levels (beginner to expert)
  2. Capture different question types (what, how, why, which, should)
  3. Include related terms and synonyms
  4. Match the ${taxonomy.funnelStage} stage and ${taxonomy.userIntent} intent
  5. Generate 2-3 variations per core topic

  Return JSON array of queries.`

  return await anthropic.generateQueries(prompt)
}
```

**Deliverable:** Query generation quality improves from 6/10 to 8/10 (not yet 9/10 - need Week 3)

---

**Week 3: Natural Prompt Transformation + Cross-Stage Variation** ⭐ NEW

```typescript
// Stage 1: Transform search queries → conversational prompts
async function transformToNaturalPrompts(
  queries: string[],
  taxonomy: QueryTaxonomy,
  variationsPerQuery: number = 2
): Promise<string[]> {
  const prompt = `Transform these search queries into natural, conversational prompts that sound like real people typing into ChatGPT:

  Context:
  - Funnel stage: ${taxonomy.funnelStage}
  - User intent: ${taxonomy.userIntent}

  Rules:
  1. Add realistic persona/situation details
  2. Use casual, conversational language (lowercase "i", contractions)
  3. Match funnel stage:
     - awareness: "i've heard about..." "what is..."
     - consideration: "i'm trying to decide..." "which one..."
     - decision: "i'm about to buy..." "how does X compare..."
  4. Keep core question intact but make it feel natural
  5. Return ${variationsPerQuery} variations per query

  Queries: ${queries.join('\n')}

  Return JSON array of arrays (variations for each query).`

  return await anthropic.transformPrompts(prompt)
}

// Stage 2: Cross-stage variation
async function generateCrossStageQueries(
  baseQueries: string[],
  primaryStage: FunnelStage,
  crossStageRatio: number = 0.2
): Promise<Record<FunnelStage, string[]>> {
  const primaryCount = Math.floor(baseQueries.length * (1 - crossStageRatio))
  const adjacentStages = getAdjacentStages(primaryStage)

  const allocation = {
    [primaryStage]: baseQueries.slice(0, primaryCount)
  }

  // Generate queries for adjacent stages
  const remainingCount = baseQueries.length - primaryCount
  for (const adjacentStage of adjacentStages) {
    const adjacentQueries = await generateQueriesWithTaxonomy(
      context,
      { funnelStage: adjacentStage, ...restTaxonomy },
      Math.floor(remainingCount / adjacentStages.length)
    )
    allocation[adjacentStage] = adjacentQueries
  }

  return allocation
}
```

**Deliverable:** Query generation quality improves to 9/10 (matches SemanticIQ)

**Changes from Original Plan:**
- ✅ ADDED: Natural Prompt Transformation (separate feature)
- ✅ ADDED: Cross-Stage Query Variation (80/20 allocation)
- ✅ CLARIFIED: Rich taxonomy context in prompts

---

**Week 3: Competitive Benchmarking** ✅ UNCHANGED
- Calculate competitor AEO scores
- Market position (#X of N brands)
- Gap analysis (to average, to leader)
- Share of voice

**Changes from Original Plan:** NONE

---

**Week 4: White-Label PDF Reporting** ✅ UNCHANGED
- 11-page executive report
- Accenture Song branding
- Charts and visualizations
- < 30 second generation

**Changes from Original Plan:** NONE

---

#### Phase 2: Content Foundation (Weeks 5-7) ⭐ NEW PHASE

**Week 5-6: Content Library CRUD**
```typescript
// Add content_library table
CREATE TABLE content_library (
  id uuid PRIMARY KEY,
  organization_id uuid REFERENCES organizations,
  title text NOT NULL,
  url text,
  content text NOT NULL,
  excerpt text,
  word_count integer,
  author text,
  published_at timestamp,
  created_at timestamp DEFAULT now()
);

// CRUD operations
async function createArticle(article: Article) { ... }
async function extractTextFromUrl(url: string): Promise<string> {
  // Option 1: LLM-based extraction
  const html = await fetch(url).then(r => r.text())
  const prompt = `Extract main article text from this HTML (first 5000 chars): ${html.slice(0, 5000)}`
  return await anthropic.extract(prompt)

  // Option 2: Library (cheaper)
  // Use @mozilla/readability + jsdom
}
async function importFromSitemap(sitemapUrl: string) { ... }
```

**Deliverable:** Content library working (upload, extract, store)

**Changes from Original Plan:**
- ✅ ADDED: Content Library CRUD (not in original plan)
- ⭐ NEW PHASE: "Content Foundation" (Weeks 5-7)

---

**Week 7: Content Taxonomy Classification + Keyphrase Extraction**
```typescript
// Content taxonomy classification (LLM-based)
interface ContentTaxonomy {
  funnelStage: 'awareness' | 'consideration' | 'decision' | 'retention'
  userIntent: 'learn_concept' | 'solve_problem' | 'compare_options' | 'evaluate_solution'
  contentType: 'blog' | 'guide' | 'comparison' | 'tutorial' | 'case_study'
  confidence: number
}

async function classifyContent(article: Article): Promise<ContentTaxonomy> {
  const prompt = `Classify this article:

  Title: ${article.title}
  Content: ${article.content.slice(0, 2000)}

  Return JSON:
  {
    "funnel_stage": "awareness|consideration|decision|retention",
    "user_intent": "learn_concept|solve_problem|compare_options|evaluate_solution",
    "content_type": "blog|guide|comparison|tutorial|case_study",
    "confidence": 0.95,
    "reasoning": "brief explanation"
  }`

  return await anthropic.classify(prompt)
}

// Keyphrase extraction (LLM-based)
async function extractKeyphrases(content: string): Promise<string[]> {
  const prompt = `Extract 5-10 key topics/phrases from this article:

  Article: ${content.slice(0, 3000)}

  Return JSON array of keyphrases (2-4 words each), ordered by importance.`

  return await anthropic.extractKeyphrases(prompt)
}
```

**Deliverable:** Content classification working, foundation for content-based query generation

**Changes from Original Plan:**
- ✅ ADDED: Content Taxonomy Classification (separate from query classification)
- ✅ ADDED: Keyphrase Extraction (LLM-based, simpler than ML)

---

#### Phase 3: Source Intelligence (Weeks 8-10) ⚠️ MODIFIED

**Week 8: Source Authority Analysis** ✅ MOSTLY UNCHANGED
- Moz/Ahrefs API integration
- Domain Authority metrics
- Citation diversity

**Week 9: AI Crawler Analytics** ✅ UNCHANGED
- Bot access detection
- robots.txt parsing
- Crawlability scoring

**Week 10: Content-Based Query Generation** ⭐ NEW (was "Structured Data Audit")
```typescript
// Generate queries FROM content library (not just personas)
async function generateQueriesFromContent(articleId: string): Promise<string[]> {
  const article = await db.content_library.findById(articleId)
  const taxonomy = article.taxonomy // from Week 7 classification
  const keyphrases = article.keyphrases // from Week 7 extraction

  // Use Week 2-3 query generation with article context
  const queries = await generateQueriesWithTaxonomy(
    keyphrases.join(', '),
    taxonomy,
    100
  )

  // Transform to natural prompts
  const prompts = await transformToNaturalPrompts(queries, taxonomy, 2)

  // Optional: Cross-stage variation
  const crossStageQueries = await generateCrossStageQueries(queries, taxonomy.funnelStage, 0.2)

  return prompts
}
```

**Deliverable:** Content-based query generation working (vs persona-based only)

**Changes from Original Plan:**
- ⚠️ MODIFIED: Swapped "Structured Data Audit" with "Content-Based Query Generation"
- ✅ REASON: Content-based generation is higher priority (requires Content Library from Week 5-7)

---

#### Phase 4: ROI Measurement (Weeks 11-12) ✅ MOSTLY UNCHANGED

**Week 11: GA4 Integration + Structured Data Audit (moved from Week 10)**
- Track AI-referred traffic
- Historical trends
- Structured data detection (moved here)

**Week 12: Consultant Dashboard + Funnel Coverage Analysis** ⭐ ADDED
- Multi-client management
- Recommendation templates
- **NEW**: Funnel coverage analysis (show content distribution by stage)

**Deliverable:** ROI tracking + consultant tools + strategic insights

**Changes from Original Plan:**
- ⚠️ MODIFIED: Moved "Structured Data Audit" from Week 10 to Week 11
- ✅ ADDED: Funnel Coverage Analysis (Week 12)

---

#### Phase 5: Content Generation (Weeks 13-16) ✅ MOSTLY UNCHANGED

**Week 13-14: Content Generation Integration**
- Native Claude/GPT-4 workflows OR Writesonic API
- Content brief generator

**Week 15-16: Testing, QA, Launch Prep**
- Comprehensive testing
- Documentation
- Staging validation

**Changes from Original Plan:** NONE

---

## Part 4: Updated Success Criteria

### Week 2: Query Generation with Rich Taxonomy

**Technical Success:**
- [ ] Query generation uses rich context (funnel + intent + content type)
- [ ] Generates 2-3 variations per core topic
- [ ] Knowledge levels addressed (beginner → expert)
- [ ] Question types diverse (what, how, why, which, should)

**Quality Success:**
- [ ] Query quality: 8/10 (up from 6/10)
- [ ] A/B test: new queries > old queries
- [ ] Consultant feedback: queries feel more comprehensive

---

### Week 3: Natural Prompt Transformation + Cross-Stage Variation ⭐ NEW

**Technical Success:**
- [ ] Natural prompt transformation working (search → conversational)
- [ ] Prompts use casual language (lowercase "i", contractions)
- [ ] Prompts match funnel stage (awareness/consideration/decision)
- [ ] Cross-stage allocation working (80% primary, 20% adjacent)

**Quality Success:**
- [ ] Query quality: 9/10 (matches SemanticIQ)
- [ ] Prompts feel natural (human-like, not robotic)
- [ ] Cross-stage queries appropriately different

**Strategic Success:**
- [ ] SemanticIQ query generation intent FULLY adopted
- [ ] All 4 stages implemented (Analysis → Generation → Transformation → Variation)

---

### Week 5-7: Content Foundation ⭐ NEW

**Technical Success:**
- [ ] Content Library CRUD working (create, read, update, delete)
- [ ] Text extraction from URLs working (LLM or library)
- [ ] Content taxonomy classification working (funnel + intent + type)
- [ ] Keyphrase extraction working (5-10 per article)

**Business Success:**
- [ ] Consultants can upload client content
- [ ] Content automatically classified
- [ ] Foundation for content-based query generation

---

## Part 5: Architecture Decision: LLM-Native

### Explicit Decision from Archive Analysis

**From Feature Intent Mapping:**
> "The Shocking Truth: 11 features analyzed, 10/11 work perfectly with LLM API calls (no ML infrastructure)"

**Decision:**
- **Phases 1-4 (Weeks 1-12): 100% LLM-native**
  - All features use LLM API calls (Anthropic Claude)
  - NO embeddings, NO ML infrastructure
  - NO Python service, NO vector database
- **Phase 5 (Weeks 13-16): Evaluate adding ML/embeddings IF:**
  - >1K articles per organization
  - LLM search latency >2 seconds
  - LLM costs >$200/month/org

**Benefits:**
- ✅ Simpler architecture (TypeScript monolith only)
- ✅ Faster development (no Python integration)
- ✅ Lower costs initially (LLM-native cheaper at small scale)
- ✅ Can add ML/embeddings later when scale proves need

**What This Changes:**
- ❌ NO Python service in Weeks 1-12
- ❌ NO pgvector in Weeks 1-12
- ❌ NO embeddings for deduplication (text-based sufficient)
- ❌ NO KeyBERT for keyphrase extraction (LLM-based)
- ❌ NO semantic similarity for content search (LLM-based for <1K articles)

---

## Part 6: Reconciliation Summary

### What Changed in Product Plan

| Original Plan | Reconciled Plan | Reason |
|--------------|-----------------|--------|
| Week 2-3: "Enhanced Query Generation" | Week 2: Rich Taxonomy Generation<br>Week 3: Natural Transformation + Cross-Stage | Archive documents show these are SEPARATE features |
| Week 8-10: Source Intelligence | Week 5-7: Content Foundation<br>Week 8-10: Source Intelligence + Content-Based Generation | Content Library is foundation (HIGH priority in archive) |
| No Content Library | Week 5-6: Content Library CRUD | Archive: HIGH priority, 2 weeks |
| No Content Taxonomy | Week 7: Content Classification | Archive: Required for content-based generation |
| No Natural Prompt Transform | Week 3: Natural Prompts | Archive: Separate feature, 2 weeks |
| No Cross-Stage Variation | Week 3: Cross-Stage Allocation | Archive: Testing content across funnel |
| No Keyphrase Extraction | Week 7: Keyphrase Extraction | Archive: MEDIUM priority (nice-to-have) |
| Implicit LLM-native | Explicit: LLM-native Weeks 1-12 | Archive: "10/11 features work with LLM APIs" |
| No Funnel Coverage | Week 12: Funnel Coverage Analysis | Archive: MEDIUM priority strategic insight |

### Features Still Missing (Acceptable Deferrals)

| Feature | Priority | When to Add |
|---------|----------|-------------|
| UMAP Clustering Visualization | LOW | Only if users request visual clustering |
| Semantic Content Search (embeddings) | MEDIUM | Only when >1K articles/org |
| ML-based Keyphrase Extraction | MEDIUM | Only if LLM quality insufficient |
| Structured Data Audit | MEDIUM | Moved to Week 11 (Phase 4) |

---

## Part 7: Consistency with Accenture Strategy

### Strategic Positioning Verified ✅

**From 00_STRATEGIC_OVERVIEW.md:**
- Internal consulting platform (NOT SaaS) ✅ Unchanged
- $475k-$1.45M service generation ✅ Unchanged
- AEO Readiness Score (0-100) ✅ Unchanged
- Consultant-mediated workflow ✅ Unchanged

**From 07_PLATFORM_ROADMAP.md:**
- Phase 1 (Weeks 1-4): AEO Score MVP ✅ Maintained
- Phase 2 (Weeks 5-7): Source Intelligence ⚠️ CHANGED to "Content Foundation" (better aligns with SemanticIQ intent)
- Phase 3 (Weeks 8-10): Gap Analysis ✅ Enhanced with content-based generation
- Phase 4 (Weeks 11-12): ROI Tracking ✅ Maintained
- Phase 5 (Weeks 13-16): Content Generation ✅ Maintained

**Changes Do NOT Contradict Strategy:**
- ✅ Adding Content Library ENABLES better assessments (content-based query generation)
- ✅ Natural prompts IMPROVE query quality (9/10 vs 6/10)
- ✅ Content classification SUPPORTS AEO framework (content readiness scoring)
- ✅ All changes support consultant workflow (internal platform positioning)

---

## Part 8: Final Reconciled Roadmap

### 16-Week Implementation Plan (Reconciled)

**Phase 1: AEO Readiness Score MVP (Weeks 1-4)**
- Week 1-2: AEO Score Calculation ✅ UNCHANGED
- Week 2: Query Generation with Rich Taxonomy ⭐ ENHANCED
- Week 3: Natural Prompts + Cross-Stage Variation ⭐ NEW
- Week 3: Competitive Benchmarking ✅ UNCHANGED
- Week 4: White-Label PDF Reporting ✅ UNCHANGED

**Phase 2: Content Foundation (Weeks 5-7)** ⭐ NEW PHASE
- Week 5-6: Content Library CRUD ⭐ NEW
- Week 7: Content Taxonomy + Keyphrase Extraction ⭐ NEW

**Phase 3: Source Intelligence + Content Features (Weeks 8-10)** ⭐ MODIFIED
- Week 8: Source Authority Analysis ✅ UNCHANGED
- Week 9: AI Crawler Analytics ✅ UNCHANGED
- Week 10: Content-Based Query Generation ⭐ NEW (was Structured Data)

**Phase 4: ROI Measurement (Weeks 11-12)** ⚠️ MODIFIED
- Week 11: GA4 Integration + Structured Data Audit ⚠️ MOVED from Week 10
- Week 12: Consultant Dashboard + Funnel Coverage ⭐ ENHANCED

**Phase 5: Content Generation + Polish (Weeks 13-16)** ✅ MOSTLY UNCHANGED
- Week 13-14: Content Generation Integration
- Week 15-16: Testing, QA, Launch Prep

---

## Part 9: Action Items

### Immediate (Before Gate 1 Approval)

1. **Review Reconciled Roadmap**
   - [ ] Approve Content Foundation phase (Weeks 5-7)
   - [ ] Approve Natural Prompts as separate feature (Week 3)
   - [ ] Approve Cross-Stage Variation (Week 3)
   - [ ] Approve LLM-native architecture (defer embeddings)

2. **Update Product Unification Plan**
   - [ ] Replace Week 2-3 section with reconciled version
   - [ ] Add Phase 2: Content Foundation
   - [ ] Update Phase 3 with Content-Based Query Generation
   - [ ] Add explicit LLM-native architecture decision

3. **Confirm No Lost Features**
   - [ ] Natural Prompt Transformation ✅ NOW INCLUDED
   - [ ] Cross-Stage Query Variation ✅ NOW INCLUDED
   - [ ] Content Library ✅ NOW INCLUDED
   - [ ] Content Taxonomy Classification ✅ NOW INCLUDED
   - [ ] Keyphrase Extraction ✅ NOW INCLUDED
   - [ ] Funnel Coverage Analysis ✅ NOW INCLUDED

### Next (After Gate 1 Approval)

4. **Proceed with Feature 1 Implementation**
   - [ ] Week 1-2: AEO Score Calculation (unchanged)
   - [ ] Create implementation spec (Gherkin + EARS)
   - [ ] Assign to specialized agents

---

## Conclusion

**Reconciliation Status:** ✅ COMPLETE

**Key Changes:**
1. ✅ Natural Prompt Transformation added as separate feature (Week 3)
2. ✅ Cross-Stage Query Variation added (Week 3)
3. ✅ Content Foundation phase added (Weeks 5-7)
4. ✅ Content Taxonomy Classification added (Week 7)
5. ✅ Keyphrase Extraction added (Week 7)
6. ✅ LLM-native architecture made explicit (defer embeddings)
7. ✅ Content-Based Query Generation added (Week 10)
8. ✅ Funnel Coverage Analysis added (Week 12)

**No Features Lost:** All intended SemanticIQ capabilities now included in roadmap

**Strategic Alignment:** All changes support Accenture internal platform positioning

**Ready for Gate 1 Approval:** YES (pending stakeholder review)

---

**Document Version:** 1.0.0
**Status:** Ready for Review
**Next Step:** Update PRODUCT_UNIFICATION_PLAN.md with reconciled roadmap
