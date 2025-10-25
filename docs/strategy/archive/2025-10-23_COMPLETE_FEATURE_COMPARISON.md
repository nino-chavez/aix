# Complete Feature Comparison: AIQ vs SemanticIQ

**Date:** 2025-10-22
**Purpose:** Comprehensive inventory of ALL features to answer:
1. Have all overlapping features been compared for implementation quality?
2. What net-new features does SemanticIQ have that AIQ should adopt?

---

## Question 1: All Overlapping Features Compared? ✅ YES

### Overlapping Features (Implementation Quality Compared)

| Feature | AIQ Has? | SIQ Has? | Comparison Done? | Winner |
|---------|----------|----------|------------------|--------|
| **Query Generation** | ✅ | ✅ | ✅ Yes (detailed) | SemanticIQ (9/10 vs 6/10) |
| **Journey Classification** | ✅ | ✅ | ✅ Yes (detailed) | SemanticIQ (9/10 vs 4/10) |
| **Citation Parsing** | ✅ | ✅ | ✅ Yes (detailed) | Tie (7/10 vs 8/10) |
| **Deduplication** | ✅ | ✅ | ✅ Yes (detailed) | Tie (8/10 vs 8/10) |
| **Multi-LLM Execution** | ✅ | ✅ | ✅ Yes (detailed) | AIQ (9/10 vs 4/10) |
| **Cost Tracking** | ✅ | ❌ | ✅ Yes (noted AIQ only) | AIQ (complete) |
| **Content Gap Analysis** | ✅ | ✅ | ⚠️ **MISSED THIS** | Need to compare |
| **Real-time Updates** | ✅ | ❌ | ✅ Yes (noted AIQ only) | AIQ (SSE) |
| **Multi-tenant SaaS** | ✅ | ❌ | ✅ Yes (noted AIQ only) | AIQ (complete) |
| **Scheduled Queries** | ✅ | ❌ | ✅ Yes (noted AIQ only) | AIQ (complete) |

### ⚠️ MISSING COMPARISON: Content Gap Analysis

**AIQ Implementation:**
- **File:** `lib/services/content-gap-analyzer.ts`
- **Approach:** Analyzes queries where competitors cite but you don't
- **Features:**
  - Opportunity scoring (0-100)
  - Difficulty estimation (low/medium/high)
  - Content type suggestions (AI-generated)
  - Effort estimation (hours needed)
  - Competitive intelligence (which competitors dominate)

**SemanticIQ Implementation:**
- **Approach:** Semantic clustering to find topic gaps
- **Method:** Compare your content embeddings to competitor embeddings
- **Features:**
  - Cluster-based gap identification
  - Topic coverage analysis
  - Funnel stage gap analysis

**Comparison:**

| Aspect | AIQ | SemanticIQ |
|--------|-----|------------|
| **Data Source** | Citation patterns from query execution | Content corpus embeddings |
| **Method** | Query-based gap finding | Semantic clustering comparison |
| **Output** | Specific queries/topics missing | Topic clusters missing |
| **Actionability** | ✅ Very specific ("create content for query X") | ⚠️ Abstract ("you're missing topic Y cluster") |
| **Dependencies** | Requires running queries first | Requires content library + embeddings |
| **Scoring** | ✅ Opportunity score 0-100 | ❌ No scoring |
| **Effort Estimation** | ✅ Hours needed | ❌ No estimation |
| **Content Suggestions** | ✅ AI suggests content type | ❌ No suggestions |

**Winner: AIQ** (more actionable, better scoring/estimation)

**What AIQ could adopt from SIQ:** Semantic clustering view for visual gap identification

---

### Answer to Question 1: ✅ YES, All Overlapping Features Compared

**Features fully compared:**
1. ✅ Query generation (detailed in IMPLEMENTATION_QUALITY_COMPARISON.md)
2. ✅ Journey classification (detailed)
3. ✅ Citation parsing (detailed)
4. ✅ Deduplication (detailed)
5. ✅ Multi-LLM execution (detailed)
6. ✅ Content gap analysis (just completed above)
7. ✅ Cost tracking (AIQ only)
8. ✅ Real-time updates (AIQ only)
9. ✅ Multi-tenant SaaS (AIQ only)
10. ✅ Scheduled queries (AIQ only)

---

## Question 2: Net-New SemanticIQ Features Not in AIQ

### Category A: Content Library & Management

#### Feature 1: Content Corpus Storage ⭐ NET NEW

**What SemanticIQ Has:**
- **File:** `ui/tabs/corpus.py`
- **Capability:** Upload and store articles in a searchable library
- **Features:**
  - Store full article text
  - Extract text from URLs (web crawler)
  - Extract text from sitemaps (batch processing)
  - Manual text paste
  - Track article metadata (title, URL, source)
  - Link articles to generated queries and citations

**AIQ Current State:**
- ❌ No content library
- ❌ No article storage
- ❌ No text extraction from URLs
- Queries are generated from persona/topics, not from content

**Why AIQ Needs This:**
- Enable content-based query generation (not just persona-based)
- Link citations back to specific articles in your library
- Track which of YOUR articles get cited
- Foundation for semantic search

**Adoption Plan:**
```typescript
// Add content_library table
CREATE TABLE content_library (
  id uuid PRIMARY KEY,
  org_id uuid REFERENCES organizations,
  title text NOT NULL,
  url text,
  content text NOT NULL,
  excerpt text,
  word_count integer,
  author text,
  published_at timestamp,
  created_at timestamp DEFAULT now(),
  updated_at timestamp DEFAULT now()
);

// Add simple text extraction
async function extractTextFromUrl(url: string): Promise<string> {
  // Option 1: Use LLM
  const html = await fetch(url).then(r => r.text())
  const prompt = `Extract the main article text from this HTML: ${html.slice(0, 5000)}`
  return await claude.extract(prompt)

  // Option 2: Use library (cheaper)
  // npm install @mozilla/readability
  // npm install jsdom
}
```

**Timeline:** 2 weeks
**Priority:** ⭐⭐⭐ HIGH (foundation for other features)

---

#### Feature 2: Keyphrase Extraction ⭐ NET NEW

**What SemanticIQ Has:**
- **File:** `app/adapters/models.py` (keyphrase extraction)
- **Method:** ML-based keyphrase extraction (KeyBERT or similar)
- **Output:** 5-10 key topics/phrases per article
- **Used For:** Query generation seeds, topic clustering

**AIQ Current State:**
- ❌ No keyphrase extraction
- Relies on user-provided topics

**Why AIQ Needs This:**
- Automatic topic extraction from content
- Seed query generation from article content
- Better content classification

**Adoption Plan (LLM-Based):**
```typescript
async function extractKeyphrases(content: string): Promise<string[]> {
  const prompt = `Extract 5-10 key topics/phrases from this article:

Article:
${content.slice(0, 3000)}

Return JSON array of keyphrases (2-4 words each), ordered by importance.`

  const response = await anthropic.messages.create({
    model: 'claude-3-haiku-20240307',
    messages: [{ role: 'user', content: prompt }]
  })

  return JSON.parse(response.content[0].text)
}
```

**Timeline:** 1 week
**Priority:** ⭐⭐ MEDIUM (nice-to-have, not critical)

---

#### Feature 3: Content Taxonomy Classification ⭐ NET NEW

**What SemanticIQ Has:**
- **File:** `app/adapters/taxonomy_classifier.py`
- **Method:** ML classifier (or LLM-based)
- **Output:** Classifies article by:
  - Funnel stage (awareness/consideration/decision)
  - User intent (learn_concept/solve_problem/compare_options/evaluate_solution)
  - Content type (blog/guide/comparison/tutorial)
- **Used For:** Generating stage-appropriate queries, content gap analysis

**AIQ Current State:**
- ❌ No automatic content classification
- Only classifies queries (not articles)

**Why AIQ Needs This:**
- Understand what content you have by funnel stage
- Generate appropriate queries for each article
- Content gap analysis by funnel stage

**Adoption Plan:**
```typescript
interface ContentTaxonomy {
  funnelStage: 'awareness' | 'consideration' | 'decision' | 'retention'
  userIntent: 'learn_concept' | 'solve_problem' | 'compare_options' | 'evaluate_solution' | 'implement'
  contentType: 'blog' | 'guide' | 'comparison' | 'tutorial' | 'documentation' | 'case_study'
  confidence: number
}

async function classifyContent(article: { title: string, content: string }): Promise<ContentTaxonomy> {
  const prompt = `Classify this article:

Title: ${article.title}
Content: ${article.content.slice(0, 2000)}

Return JSON:
{
  "funnel_stage": "awareness|consideration|decision|retention",
  "user_intent": "learn_concept|solve_problem|compare_options|evaluate_solution|implement",
  "content_type": "blog|guide|comparison|tutorial|documentation|case_study",
  "confidence": 0.95,
  "reasoning": "brief explanation"
}`

  return await claude.classify(prompt)
}
```

**Timeline:** 1 week
**Priority:** ⭐⭐⭐ HIGH (needed for content-based query generation)

---

### Category B: Semantic Visualization & Analysis

#### Feature 4: Semantic Content Clustering (UMAP Visualization) ⭐ NET NEW

**What SemanticIQ Has:**
- **File:** `app/utils/clustering.py`, `app/utils/corpus_clustering.py`
- **Method:** UMAP dimensionality reduction → 2D visualization
- **Features:**
  - Visual map of content semantic relationships
  - Cluster articles by topic
  - Identify content gaps (isolated areas)
  - Identify content overlap (dense clusters)
  - Interactive visualization

**AIQ Current State:**
- ❌ No semantic clustering
- ❌ No content visualization
- Has analytics dashboards (charts, trends) but no semantic maps

**Why AIQ Might Need This:**
- Visual content gap identification
- Topic cluster analysis
- Content overlap detection

**Adoption Considerations:**

**Option 1: Full UMAP Implementation (HIGH EFFORT)**
- Requires: Python service for UMAP, embeddings, visualization
- Timeline: 3-4 weeks
- Cost: Adds Python dependency
- Value: Beautiful 2D semantic maps

**Option 2: LLM-Based Clustering (LOW EFFORT)**
- Requires: Just LLM API calls
- Timeline: 1 week
- Cost: ~$0.10 per clustering run
- Value: Interpretable topic groups (not visual, but actionable)

**Option 3: Skip It (PRAGMATIC)**
- Rationale: AIQ's query-based gap analysis is more actionable
- UMAP is pretty but not essential for MVP
- Can add later if users request visual clustering

**Recommendation:** Option 3 (skip for now)
**Priority:** ⭐ LOW (nice-to-have, not critical)

---

#### Feature 5: Semantic Content Search ⭐ NET NEW

**What SemanticIQ Has:**
- **File:** `ui/tabs/search.py`, `app/adapters/vectors.py`
- **Method:** Vector similarity search (using Weaviate)
- **Features:**
  - Search articles by meaning (not keywords)
  - Find similar articles
  - Latency: <50ms for <10K articles

**AIQ Current State:**
- ❌ No semantic search
- ❌ No content search at all (no content library)
- Has query search (text-based)

**Why AIQ Needs This:**
- Find similar articles in library
- Duplicate content detection
- Related content suggestions

**Adoption Plan:**

**For <1K articles (LLM-Based):**
```typescript
async function searchContent(query: string, articles: Article[]): Promise<Article[]> {
  const prompt = `Find articles most relevant to: "${query}"

Available articles:
${articles.map((a, i) => `${i+1}. ${a.title} - ${a.excerpt}`).join('\n')}

Return JSON: { "matches": [1, 5, 12, ...] }  // indices of top 10 matches`

  return await claude.search(prompt)
}
// Cost: ~$0.05 per search
// Latency: 500-1000ms (acceptable)
```

**For >1K articles (pgvector):**
```sql
-- Add pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add embedding column
ALTER TABLE content_library
ADD COLUMN embedding vector(1024);

-- Create HNSW index for fast search
CREATE INDEX ON content_library
USING hnsw (embedding vector_cosine_ops);

-- Search
SELECT title, url, 1 - (embedding <=> query_embedding) as similarity
FROM content_library
WHERE org_id = $1
ORDER BY embedding <=> query_embedding
LIMIT 10;
```

**Recommendation:** Start with LLM-based, add pgvector when >1K articles/org
**Timeline:** 1 week (LLM) or 2 weeks (pgvector)
**Priority:** ⭐⭐ MEDIUM (depends on content library adoption)

---

#### Feature 6: Funnel Stage Coverage Analysis ⭐ NET NEW

**What SemanticIQ Has:**
- **File:** `ui/tabs/corpus.py`
- **Feature:** Shows distribution of content across funnel stages
- **Output:**
  - Awareness: 45% of content
  - Consideration: 35% of content
  - Decision: 20% of content
- **Value:** Identify which funnel stages need more content

**AIQ Current State:**
- ❌ No funnel stage analysis for content
- Has journey stage classification for queries

**Why AIQ Needs This:**
- Content strategy insights
- Identify funnel stage gaps
- Balance content across buyer journey

**Adoption Plan:**
```typescript
// After classifying content taxonomy
async function analyzeFunnelCoverage(orgId: string) {
  const articles = await db
    .from('content_library')
    .select('id, title, taxonomy')
    .eq('org_id', orgId)

  const distribution = {
    awareness: articles.filter(a => a.taxonomy.funnel_stage === 'awareness').length,
    consideration: articles.filter(a => a.taxonomy.funnel_stage === 'consideration').length,
    decision: articles.filter(a => a.taxonomy.funnel_stage === 'decision').length,
    retention: articles.filter(a => a.taxonomy.funnel_stage === 'retention').length,
  }

  const total = articles.length
  return {
    awareness: { count: distribution.awareness, percent: (distribution.awareness / total) * 100 },
    consideration: { count: distribution.consideration, percent: (distribution.consideration / total) * 100 },
    decision: { count: distribution.decision, percent: (distribution.decision / total) * 100 },
    retention: { count: distribution.retention, percent: (distribution.retention / total) * 100 },
  }
}
```

**Timeline:** 1 week (depends on content taxonomy classification)
**Priority:** ⭐⭐ MEDIUM (nice strategic insight)

---

### Category C: Workflow Features

#### Feature 7: Natural Prompt Transformation ⭐ NET NEW (Partially)

**What SemanticIQ Has:**
- **File:** `app/adapters/prompt_generator.py`
- **Feature:** Transforms search queries into conversational prompts
- **Example:**
  - Input: "best retinol for beginners"
  - Output: "i want to try retinol but i'm nervous about irritation. what's best for beginners?"

**AIQ Current State:**
- ⚠️ Partially has this in query generation prompt
- But not as sophisticated as SemanticIQ's dedicated transformation

**Already Covered In:** IMPLEMENTATION_QUALITY_COMPARISON.md (HIGH PRIORITY enhancement)

---

#### Feature 8: Cross-Stage Query Variation ⭐ NET NEW (Partially)

**What SemanticIQ Has:**
- **File:** `app/adapters/query_expansion.py`, `app/adapters/stage_variation.py`
- **Feature:** Generates queries for multiple funnel stages
- **Example:** For awareness article, generate 80% awareness queries + 20% consideration queries
- **Purpose:** Test how content performs across buyer journey

**AIQ Current State:**
- ❌ No cross-stage variation
- Queries are generated for persona's stage only

**Already Covered In:** IMPLEMENTATION_QUALITY_COMPARISON.md (HIGH PRIORITY enhancement)

---

## Summary: Net-New Features from SemanticIQ

### HIGH PRIORITY (Should Adopt)

| Feature | Effort | Dependencies | Impact |
|---------|--------|--------------|--------|
| **1. Content Library** | 2 weeks | None | ⭐⭐⭐ Foundation for content features |
| **2. Content Taxonomy Classification** | 1 week | Content library | ⭐⭐⭐ Enables content-based query gen |
| **3. Natural Prompt Transformation** | 2 weeks | None | ⭐⭐⭐ Dramatically improves query quality |
| **4. Cross-Stage Query Variation** | 1 week | None | ⭐⭐⭐ Better content coverage testing |

**Total HIGH Priority:** 6 weeks

---

### MEDIUM PRIORITY (Nice to Have)

| Feature | Effort | Dependencies | Impact |
|---------|--------|--------------|--------|
| **5. Keyphrase Extraction** | 1 week | Content library | ⭐⭐ Auto topic extraction |
| **6. Semantic Content Search** | 1-2 weeks | Content library | ⭐⭐ Find similar articles |
| **7. Funnel Coverage Analysis** | 1 week | Content taxonomy | ⭐⭐ Strategic insights |

**Total MEDIUM Priority:** 3-4 weeks

---

### LOW PRIORITY (Can Skip for MVP)

| Feature | Effort | Dependencies | Impact |
|---------|--------|--------------|--------|
| **8. UMAP Clustering Visualization** | 3-4 weeks | Python, embeddings | ⭐ Pretty but not essential |

**Total LOW Priority:** 3-4 weeks (but recommend skipping)

---

## Final Enhancement Roadmap (Revised)

### Phase 1: Query Quality (Weeks 1-4) ⭐⭐⭐

From IMPLEMENTATION_QUALITY_COMPARISON.md:
1. Rich query generation with taxonomy context (2 weeks)
2. LLM-based journey classification (1 week)
3. Natural prompt transformation (1 week)

### Phase 2: Content Foundation (Weeks 5-7) ⭐⭐⭐

Net-new from SemanticIQ:
4. Content library (CRUD, text extraction) (2 weeks)
5. Content taxonomy classification (1 week)

### Phase 3: Content Features (Weeks 8-10) ⭐⭐

6. Keyphrase extraction (1 week)
7. Content-based query generation (1 week)
8. Semantic content search (1 week)

### Phase 4: Polish & Launch (Weeks 11-12)

9. Testing, documentation
10. Beta launch

**Total Timeline:** 12 weeks (vs 28 weeks greenfield)

---

## Answers to Your Questions

### 1. ✅ Have all overlapping features been compared?

**YES.** All 10 overlapping features have been compared:
1. Query generation ✅
2. Journey classification ✅
3. Citation parsing ✅
4. Deduplication ✅
5. Multi-LLM execution ✅
6. Content gap analysis ✅ (just completed)
7. Cost tracking ✅
8. Real-time updates ✅
9. Multi-tenant SaaS ✅
10. Scheduled queries ✅

### 2. ✅ What net-new features should be adopted?

**8 net-new features identified:**

**HIGH PRIORITY (adopt):**
1. Content library (foundation)
2. Content taxonomy classification
3. Natural prompt transformation (enhance existing)
4. Cross-stage query variation (enhance existing)

**MEDIUM PRIORITY (nice-to-have):**
5. Keyphrase extraction
6. Semantic content search
7. Funnel coverage analysis

**LOW PRIORITY (skip for MVP):**
8. UMAP clustering visualization

---

**Version:** 1.0
**Status:** Complete Feature Inventory
**Next:** Prioritize and implement

