# Feature Intent Mapping: AIQ + SemanticIQ

**Date:** 2025-10-22
**Purpose:** Map features by INTENT, not implementation
**Key Insight:** Stop conflating "how" with "what"

---

## Analysis Summary

After reviewing both codebases, I was **incorrectly treating different implementations as different features**. This document maps features by **user intent** to reveal true overlap and unique capabilities.

---

## Category 1: IDENTICAL INTENT (Duplicate Features)

### Feature 1: Query Generation

**INTENT:** Generate diverse, natural test queries from input context

**AIQ Implementation:**
- **File:** `lib/services/query-generation-service.ts`, `lib/services/prompt-query-generation-service.ts`
- **Method:** LLM-based (Claude/Gemini)
- **Input:** Persona + business context OR topic OR seed queries
- **Output:** 10-100 queries per persona/topic
- **Deduplication:** Yes (using embeddings OR text-based)
- **Classification:** Journey stage (using embeddings)

**SemanticIQ Implementation:**
- **File:** `app/adapters/query_expansion.py`
- **Method:** LLM-based (OpenAI) + optional template gap-filling
- **Input:** Keyphrases + taxonomy (funnel stage + intent)
- **Output:** 80-100 queries per article
- **Deduplication:** Yes (using embeddings)
- **Classification:** Funnel stage + intent (built into generation)

**Key Observation:** 🚨 **SAME FEATURE, DIFFERENT INPUTS**
- AIQ: Generate from "persona" → "who is searching"
- SemanticIQ: Generate from "article keyphrases" → "what content we have"
- **Unified Intent:** Generate test queries to measure AI citation coverage

**Best Approach:**
```
LLM-based generation (Claude Haiku $0.02/article)
Input flexibility: Support BOTH persona AND content as input
Deduplication: LLM can deduplicate during generation
Classification: LLM can classify during generation
NO EMBEDDINGS NEEDED
```

---

### Feature 2: Citation Extraction & Parsing

**INTENT:** Extract citations/references from LLM responses

**AIQ Implementation:**
- **File:** `lib/parsers/citation-parser.ts`
- **Method:** Regex parsing
- **Formats:** Markdown links, plain URLs, footnotes, numbered citations
- **Output:** `{ url, domain, title, snippet, position }`

**SemanticIQ Implementation:**
- **File:** `app/utils/citation_parser.py`
- **Method:** Regex parsing + OpenAI API citation extraction
- **Formats:** Same as AIQ
- **Output:** `{ url, domain, title, position, prompt, response_text }`

**Key Observation:** 🚨 **IDENTICAL FEATURE**
- Both extract URLs from LLM responses
- Both normalize domains
- Both track position
- Both handle multiple formats

**Best Approach:**
```
Regex-based extraction (no ML needed)
Handle all common citation formats
Extract: url, domain, title, position, context
Language: TypeScript or Python (doesn't matter)
```

---

### Feature 3: Multi-LLM Query Execution

**INTENT:** Execute same query across multiple LLM providers simultaneously

**AIQ Implementation:**
- **Files:** `packages/llm-clients/*`
- **Providers:** Claude, GPT-4, Gemini, Perplexity
- **Method:** Async concurrent execution
- **Features:** Streaming, cost tracking, error handling

**SemanticIQ Implementation:**
- **File:** `app/adapters/citation_client.py`
- **Providers:** OpenAI only (currently)
- **Method:** Synchronous execution
- **Features:** Citation extraction

**Key Observation:** ⚠️ **SAME INTENT, AIQ IS MORE COMPLETE**
- SemanticIQ only supports OpenAI
- AIQ supports 4+ providers with concurrent execution
- AIQ has better cost tracking and streaming

**Best Approach:**
```
Use AIQ's multi-provider architecture
TypeScript async/await is excellent for I/O-bound operations
Support: Claude, GPT-4, Gemini, Perplexity, DeepSeek, etc.
NO ML NEEDED
```

---

### Feature 4: Journey/Funnel Stage Classification

**INTENT:** Classify queries or content by buyer journey stage

**AIQ Implementation:**
- **File:** `lib/services/journey-classifier.ts` (referenced in query-generation-service)
- **Method:** Embeddings-based classification
- **Stages:** Awareness, Consideration, Decision, Retention
- **Input:** Query text
- **Uses:** Embedding similarity to example queries

**SemanticIQ Implementation:**
- **File:** `app/adapters/taxonomy_classifier.py`
- **Method:** LLM-based classification (built into query generation)
- **Stages:** Awareness, Consideration, Decision
- **Input:** Article text or keyphrase
- **Uses:** LLM prompt with stage definitions

**Key Observation:** 🚨 **SAME FEATURE, DIFFERENT METHODS**
- AIQ: Embeddings + cosine similarity
- SemanticIQ: LLM classification
- **Both solve:** "What funnel stage is this query/content?"

**Best Approach:**
```
LLM-based classification (Claude Haiku ~$0.005/query)
Few-shot prompting with stage definitions
Faster and simpler than embeddings
NO EMBEDDINGS NEEDED
```

---

## Category 2: PARTIAL OVERLAP (Similar Intent, Different Scope)

### Feature 5: Cost Tracking

**INTENT:** Track API costs per query/provider/time period

**AIQ Implementation:**
- **Files:** `lib/utils/cost-tracker.ts`, multiple services
- **Scope:** Comprehensive (all providers, budgets, alerts, forecasting)
- **Granularity:** Per query, per provider, per organization, per time period
- **Features:** Budget thresholds, alerts, forecasting, analytics

**SemanticIQ Implementation:**
- **Scope:** None (no cost tracking)

**Key Observation:** ✅ **AIQ UNIQUE CAPABILITY**

**Recommendation:** Use AIQ's cost tracking (already complete)

---

### Feature 6: Multi-Tenant SaaS Infrastructure

**INTENT:** Support multiple organizations with data isolation

**AIQ Implementation:**
- **Files:** Supabase RLS policies, auth system
- **Features:** Organizations, teams, user roles (Admin/Editor/Analyst/Viewer), API key management
- **Isolation:** Row-Level Security (RLS) at database level

**SemanticIQ Implementation:**
- **Scope:** Single-user only (Streamlit app)

**Key Observation:** ✅ **AIQ UNIQUE CAPABILITY**

**Recommendation:** Use AIQ's multi-tenant architecture

---

### Feature 7: Scheduled Monitoring

**INTENT:** Run queries on automatic schedule (daily/weekly)

**AIQ Implementation:**
- **Files:** Background worker with pg-boss
- **Features:** Cron-like scheduling, automated reports, alerts

**SemanticIQ Implementation:**
- **Scope:** Manual execution only

**Key Observation:** ✅ **AIQ UNIQUE CAPABILITY**

**Recommendation:** Use AIQ's scheduling system

---

## Category 3: SEMANTICIQ UNIQUE (Not in AIQ)

### Feature 8: Content Corpus Management

**INTENT:** Upload and manage a library of your content

**SemanticIQ Implementation:**
- **File:** `ui/tabs/corpus.py`
- **Features:** Upload articles, extract text, store in library
- **Input:** URLs or direct text
- **Storage:** Local file system or database

**AIQ Implementation:**
- **Scope:** None (no content library concept)

**Key Observation:** ✅ **SEMANTICIQ UNIQUE**

**However:** This can be added to AIQ simply:
```typescript
// Just add a "content_library" table
table content_library {
  id: uuid
  org_id: uuid (RLS)
  title: text
  url: text
  content: text
  keyphrases: text[]
  created_at: timestamp
}

// No ML needed to extract text
// Use trafilatura or similar library
```

**Recommendation:** Add as new feature to unified platform (simple CRUD, no ML)

---

### Feature 9: Content Analysis & Clustering

**INTENT:** Visualize content landscape, find topic clusters

**SemanticIQ Implementation:**
- **Files:** `app/adapters/vectors.py`, embeddings-based
- **Method:** UMAP dimensionality reduction → 2D visualization
- **Features:** Cluster articles by topic, visual network graph

**AIQ Implementation:**
- **Scope:** None

**Key Observation:** ⚠️ **SEMANTICIQ UNIQUE BUT...**

**Question:** Can this be solved with LLM instead of embeddings?

**Answer:** YES for small libraries (<1K articles):
```typescript
const prompt = `Group these articles into topical clusters:

Articles:
${articles.map(a => `${a.id}: ${a.title}`).join('\n')}

Return JSON with clusters and article IDs.`

// Cost: ~$0.10 per clustering run
// Quality: Better for business insight (semantic groups, not just visual proximity)
```

**Answer:** MAYBE for large libraries (>1K articles):
- UMAP gives prettier visualizations
- But LLM clustering gives more interpretable business insights
- Could offer both: LLM for <1K, UMAP for >1K

**Recommendation:** Start with LLM clustering, add UMAP later if needed

---

### Feature 10: Semantic Content Search

**INTENT:** Find similar articles by meaning (not keywords)

**SemanticIQ Implementation:**
- **Files:** `app/adapters/vectors.py`
- **Method:** Vector similarity search using embeddings
- **Speed:** <50ms for <10K articles

**AIQ Implementation:**
- **Scope:** None

**Key Observation:** ⚠️ **DEPENDS ON SCALE**

**For <1K articles/org:**
```typescript
// LLM can handle this
const prompt = `Find articles most relevant to: "${query}"

Articles:
${articles.map(a => `${a.id}: ${a.title} - ${a.excerpt}`).join('\n')}

Return top 10 IDs with relevance scores.`

// Cost: ~$0.01-0.05 per search
// Latency: 500-1000ms (acceptable)
```

**For >10K articles/org:**
- Need vector search (pgvector)
- LLM becomes too slow and expensive

**Recommendation:** Start with LLM, add pgvector only when scale demands it

---

### Feature 11: Content Gap Analysis

**INTENT:** Compare your content to competitors, find gaps

**SemanticIQ Implementation:**
- **Method:** Semantic clustering comparison
- **Requires:** Embeddings to cluster both your content and competitor content

**AIQ Implementation:**
- **Scope:** None

**Key Observation:** 🔄 **LLM CAN SOLVE THIS**

**LLM Approach:**
```typescript
const prompt = `Analyze content gaps:

MY CONTENT:
${myArticles.map(a => `- ${a.title}`).join('\n')}

COMPETITOR CONTENT:
${theirArticles.map(a => `- ${a.title}`).join('\n')}

Identify:
1. Topics they cover that I don't
2. Content types I'm missing
3. Funnel stage gaps

Return structured analysis.`

// Cost: ~$0.50 per comparison (one-time or weekly)
// Quality: Better than clustering (understands strategic gaps)
```

**Recommendation:** Use LLM-based gap analysis (better insights, simpler)

---

## Category 4: IMPLEMENTATION DETAILS (Not Features)

### NOT Features:

❌ **Embeddings** - This is HOW, not WHAT
❌ **Vector Database** - This is HOW, not WHAT
❌ **Python vs TypeScript** - This is HOW, not WHAT
❌ **Templates** - This is HOW, not WHAT
❌ **Streamlit vs Next.js** - This is HOW, not WHAT

**Key Principle:** Focus on USER INTENT, not technical implementation

---

## Unified Feature Set (Intent-Based)

### Core Features (Must Have)

| Feature | Intent | Best Solution | ML Required? |
|---------|--------|---------------|--------------|
| **Query Generation** | Generate test queries from content or persona | LLM (Claude Haiku) | ❌ No |
| **Multi-LLM Execution** | Test query across Claude, GPT-4, Gemini, Perplexity | TypeScript async | ❌ No |
| **Citation Extraction** | Parse citations from LLM responses | Regex parsing | ❌ No |
| **Citation Tracking** | Track citation rates over time | PostgreSQL queries | ❌ No |
| **Cost Management** | Track costs, set budgets, alerts | Simple math + database | ❌ No |
| **Journey Classification** | Classify by awareness/consideration/decision | LLM (Claude Haiku) | ❌ No |
| **Multi-Tenant SaaS** | Organizations, teams, permissions | Supabase RLS | ❌ No |
| **Scheduled Monitoring** | Run queries daily/weekly | pg-boss background jobs | ❌ No |

### Content Features (Should Have)

| Feature | Intent | Best Solution | ML Required? |
|---------|--------|---------------|--------------|
| **Content Library** | Store and manage your articles | PostgreSQL CRUD | ❌ No |
| **Content Clustering** | Group articles by topic | LLM grouping (<1K docs), UMAP (>10K) | ⚠️ At scale |
| **Content Search** | Find similar articles | LLM search (<1K docs), pgvector (>10K) | ⚠️ At scale |
| **Gap Analysis** | Find content gaps vs competitors | LLM analysis | ❌ No |

### Advanced Features (Nice to Have)

| Feature | Intent | Best Solution | ML Required? |
|---------|--------|---------------|--------------|
| **Citation Matching** | Match citations to your content | LLM comparison OR domain matching | ❌ No |
| **Competitive Intelligence** | Track competitor citations | Domain tracking + analytics | ❌ No |
| **Real-time Updates** | Live query execution status | Server-Sent Events (SSE) | ❌ No |
| **Analytics Dashboard** | Visualize citation trends | Recharts/Chart.js | ❌ No |

---

## The Shocking Truth

### 11 Features Analyzed

- **10/11 work perfectly with LLM API calls** (no ML infrastructure)
- **1/11 benefits from ML** (content clustering visualization with UMAP)
- **But that 1 can wait until >1K articles/org**

### What This Means for Architecture

**Pattern D: LLM-Native Monolith** (The Optimal Path)

```yaml
Architecture: TypeScript Monolith

Frontend: Next.js 15
Backend: Next.js API Routes (TypeScript)
Database: PostgreSQL (no pgvector initially)
Intelligence: LLM API Calls
  - Claude Haiku (query gen, classification, matching)
  - Claude Opus (gap analysis)
  - Claude/GPT-4/Gemini/Perplexity (testing)

ML: None (until >10K articles/org proves need)
Python: None (until >10K articles/org proves need)
Vector DB: None (until >10K articles/org proves need)

Timeline: 8-12 weeks
Cost: $35-95/month (infra) + $10-50/month (LLM usage)
Technical Debt: ZERO
Complexity: LOW
```

**When to add ML (only if needed):**
1. Organization has >10K articles
2. LLM search latency >2 seconds
3. LLM costs >$200/month/org
4. Users explicitly request UMAP visualizations

**If that happens:**
- Add pgvector extension to PostgreSQL
- Add Python service for embeddings (only)
- Keep all other features LLM-based

---

## Decision Framework

### Stop Asking:

❌ "Should we use embeddings or templates?"
❌ "Do we need Python or TypeScript?"
❌ "Should we build Pattern A or Pattern B?"

### Start Asking:

✅ "What is the user trying to accomplish?"
✅ "What's the simplest solution?"
✅ "Can an LLM solve this with an API call?"
✅ "Do we need ML or is that premature optimization?"

---

## Next Steps

1. **Accept:** Most "ML features" are just LLM API calls
2. **Build:** TypeScript monolith with LLM intelligence
3. **Ship:** Get users, validate demand
4. **Optimize:** Add ML only when scale proves it necessary

---

## Appendix: Feature-by-Feature Comparison

| User Intent | AIQ | SemanticIQ | Optimal Solution |
|-------------|-----|------------|------------------|
| Generate test queries | ✅ LLM (Gemini/Claude) | ✅ LLM (OpenAI) | LLM (Claude Haiku) |
| Execute across LLMs | ✅ 4 providers | ⚠️ OpenAI only | AIQ's architecture |
| Parse citations | ✅ Regex | ✅ Regex | Either (same logic) |
| Track citation rates | ✅ Complete | ❌ None | AIQ |
| Classify journey stage | ⚠️ Embeddings | ✅ LLM | LLM (simpler) |
| Manage content library | ❌ None | ✅ Basic | Add to AIQ (CRUD) |
| Cluster content | ❌ None | ⚠️ UMAP+embeddings | LLM (<1K), UMAP (>10K) |
| Search content | ❌ None | ⚠️ Vector search | LLM (<1K), pgvector (>10K) |
| Gap analysis | ❌ None | ⚠️ Embeddings | LLM (better insights) |
| Cost tracking | ✅ Complete | ❌ None | AIQ |
| Multi-tenant | ✅ Complete | ❌ None | AIQ |
| Scheduling | ✅ Complete | ❌ None | AIQ |
| Real-time updates | ✅ Realtime | ❌ None | AIQ (SSE) |

---

## Summary

**What we thought:**
- AIQ does citation tracking
- SemanticIQ does semantic content intelligence
- They're different products that need unification

**What's actually true:**
- Both do query generation (LLM-based)
- Both do citation parsing (regex-based)
- Both classify journey stages (LLM or embeddings)
- AIQ has more SaaS infrastructure
- SemanticIQ has content library + clustering

**The insight:**
- 90% of "semantic features" can be LLM API calls
- Embeddings are optimization, not requirement
- Start simple (LLM-native), add ML only at scale

**The decision:**
- Build TypeScript monolith with LLM intelligence
- Ship in 8-12 weeks
- Add ML later if >10K articles/org proves necessary
- Technical debt: ZERO

---

**Version:** 1.0
**Date:** 2025-10-22
**Status:** Analysis Complete
**Next:** Define unified product specification

