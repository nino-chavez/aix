# AIQ Enhancement Implementation Roadmap

**Date:** 2025-10-23
**Status:** Ready for Implementation
**Timeline:** 12 weeks to production-ready GEO platform
**Approach:** Enhance AIQ with SemanticIQ's superior features + GEO capabilities

---

## Executive Summary

This roadmap defines the implementation plan for enhancing AIQ with:
1. **SemanticIQ's superior query generation** (9/10 vs 6/10)
2. **SemanticIQ's unique content features** (content library, taxonomy classification)
3. **GEO platform capabilities** (competitive benchmarking, share of voice, visibility tracking)

**Strategic Decision:** Keep AIQ's Next.js/TypeScript stack and working features (multi-LLM, cost tracking, SaaS infrastructure), enhance with semantic intelligence and GEO capabilities.

**Key Validation:** Code audit confirms AIQ is 80-85% complete with production-ready database schemas for most features. Implementation gaps are primarily in service layer and UI, not architecture.

---

## Foundation Documents

This roadmap synthesizes analysis from:

### Strategic Analysis
- **[README.md](./README.md)** - Master unification strategy (feature-driven approach)
- **[FEATURE_INTENT_MAPPING.md](./FEATURE_INTENT_MAPPING.md)** - Feature overlap by user intent
- **[IMPLEMENTATION_QUALITY_COMPARISON.md](./IMPLEMENTATION_QUALITY_COMPARISON.md)** - Quality scores (AIQ vs SemanticIQ)
- **[COMPLETE_FEATURE_COMPARISON.md](./COMPLETE_FEATURE_COMPARISON.md)** - Complete feature inventory

### Code Validation
- **AIQ_IMPLEMENTATION_ANALYSIS.md** - Actual code audit (868 lines)
  - 80-85% feature complete
  - 8 database tables with schemas but no implementation
  - 40 migrations, 25+ tables production-ready
  - 19 test files (coverage ~10%, needs improvement)

- **SEMANTICIQ_DEEP_DIVE.md** - SemanticIQ code analysis (796 lines)
  - Query generation: `app/adapters/query_expansion.py` (355 lines)
  - Natural prompt transformation: `app/adapters/prompt_generator.py` (281 lines)
  - Cross-stage variation: `app/adapters/stage_variation.py` (183 lines)
  - Taxonomy classification: `app/adapters/taxonomy_classifier.py` (265 lines)

### Market Validation
- **Profound GEO Guide** - Market requirements (https://www.tryprofound.com/guides/generative-engine-optimization-geo-guide-2025)
  - 1B+ daily ChatGPT prompts
  - 71% of Americans use AI search for purchase research
  - $75k-150k annual GEO budgets (mid-market)
  - Core metrics: visibility score, citation authority, sentiment, share of voice

---

## Current State Assessment

### What's Working (Production-Ready) ✅

From code audit of `/Users/nino/Workspace/02-local-dev/apps/aiq`:

1. **Multi-LLM Execution** - `lib/api/llm-client-factory.ts`
   - 4 providers: Claude, GPT-4, Gemini, Perplexity
   - Concurrent execution via Promise.all
   - Streaming support
   - Per-provider cost tracking

2. **Citation Tracking** - `lib/parsers/citation-parser.ts` (264 lines)
   - 4 citation formats: markdown, plain URLs, footnotes, numbered
   - Domain extraction and normalization
   - Position tracking
   - Deduplication

3. **Cost Management** - `lib/utils/cost-tracker.ts`
   - Database: `cost_tracking` table + materialized views
   - Budget enforcement with alerts
   - Forecasting utilities
   - Per-provider breakdowns

4. **Multi-Tenant SaaS** - Supabase RLS
   - 40+ Row-Level Security policies
   - Organizations + teams + user roles
   - API key encryption (AES-256-GCM)
   - Complete data isolation

5. **Real-Time Updates** - `/api/stream/query-status/[queryId]/route.ts`
   - Server-Sent Events (SSE)
   - Batch progress tracking
   - WebSocket subscriptions

### Implementation Gaps (Database-Only) ❌

From code audit, these have **database schemas but no service/UI**:

1. **Competitive Analysis** - 4 tables created, zero implementation
   - `domain_citations` (schema exists)
   - `competitor_relationships` (schema exists)
   - `market_share_snapshots` (schema exists)
   - `citation_overlaps` (schema exists)
   - Route stub: `/dashboard/analytics/competitive` (empty)

2. **Content Library** - Table exists, zero CRUD
   - `content_assets` (schema exists)
   - No API routes at `/api/content/*`
   - No service layer
   - No UI forms/tables

3. **Citation Intelligence** - Partial service, no UI
   - `citation_snapshots` (schema exists, partial service)
   - `citation_changes` (schema exists, partial service)
   - `citation_volatility` (schema exists, zero service)
   - No volatility analysis UI

4. **Query Generation** - Works but basic (6/10 quality)
   - `lib/services/llm-generator.ts`
   - Simple prompt: "Generate queries for ${personaTitle}"
   - No taxonomy context
   - Keyword-based journey classification (fragile)
   - No cross-stage variation

### SemanticIQ's Superior Implementations

From code audit of `/Users/nino/Workspace/02-local-dev/semanticiq`:

1. **Query Generation (9/10)** - `app/adapters/query_expansion.py`
   - Rich taxonomy context (funnel stage + intent + content type)
   - Multiple variations per query (2-3 variations)
   - Semantic deduplication (0.92 threshold)
   - Template gap-filling (optional)

2. **Natural Prompt Transformation** - `app/adapters/prompt_generator.py`
   - Converts search queries to conversational prompts
   - Funnel-stage-specific phrasing
   - Casual language (lowercase "i", contractions)
   - Example: "best retinol for beginners" → "i want to try retinol but i'm nervous about irritation. what's best for beginners?"

3. **Cross-Stage Variation** - `app/adapters/stage_variation.py`
   - 80% primary stage, 20% adjacent stages
   - Tests content across buyer journey
   - Intentional cross-stage query allocation

4. **Taxonomy Classification (9/10)** - `app/adapters/taxonomy_classifier.py`
   - LLM-based classification (not keyword heuristics)
   - Funnel stage + intent + content type
   - Confidence scoring
   - Fallback to heuristics if LLM fails

### GEO Requirements (Profound Analysis)

Market demands these capabilities:

1. **Visibility Tracking** - ✅ AIQ has (multi-LLM execution)
2. **Citation Authority** - 🟡 Partial (citations tracked, no authority scoring)
3. **Share of Voice** - ❌ Not implemented (competitive benchmarking gap)
4. **Sentiment Analysis** - ❌ Not implemented (new feature needed)
5. **Competitive Benchmarking** - ❌ Database shell only
6. **Query Testing at Scale** - 🟡 Works but needs better generation (SemanticIQ's approach)
7. **Content-Based Testing** - ❌ No content library

---

## Implementation Plan: 12-Week Roadmap

### Phase 1: Query Quality Enhancement (Weeks 1-4) ⭐⭐⭐

**Goal:** Adopt SemanticIQ's superior query generation (9/10 vs 6/10)

**Impact:** Dramatically improves query quality and diversity (GEO requirement: "test 20-30 prompts daily per topic")

#### Week 1-2: Rich Query Generation

**Reference:** SemanticIQ `app/adapters/query_expansion.py` (lines 40-142)

**Tasks:**

1. **Enhance generation prompt with taxonomy context**
   - File: `lib/services/llm-generator.ts`
   - Before:
     ```typescript
     const prompt = `Generate ${count} queries for a ${personaTitle}`
     ```
   - After:
     ```typescript
     const prompt = `Generate ${count} queries for a ${personaTitle}

     Context:
     - Funnel stage: ${funnelStage}  // awareness/consideration/decision
     - User intent: ${intent}         // learn_concept/compare_options/evaluate_solution
     - Key topics: ${keyphrases.join(', ')}

     Generate queries that:
     1. Reflect different user knowledge levels (beginner to expert)
     2. Capture different question types (what, how, why, which, should)
     3. Include related terms and synonyms
     4. Match this funnel stage and intent

     Return JSON array with structured queries.`
     ```

2. **Add keyphrase extraction for topics**
   - File: `lib/services/keyphrase-extractor.ts` (NEW)
   - Reference: SemanticIQ `app/adapters/models.py` (lines 85-105)
   - Use LLM-based extraction (not ML):
     ```typescript
     async function extractKeyphrases(content: string): Promise<string[]> {
       const prompt = `Extract 5-10 key topics/phrases from this content:

       ${content.slice(0, 3000)}

       Return JSON array of keyphrases (2-4 words each), ordered by importance.`

       return await anthropic.extract(prompt)
     }
     ```

3. **Generate multiple variations per topic**
   - Add `variationsPerTopic` parameter (default: 2-3)
   - Generate diverse angles on same topic
   - Cost: +$0.01-0.02 per article (acceptable)

**Validation:**
- [ ] Query diversity score improves from ~45% to >65%
- [ ] Journey stage accuracy improves from ~60% to >90%
- [ ] Queries include beginner/intermediate/expert levels
- [ ] Multiple question types (what/how/why/which/should)
- [ ] Tests pass: `npm test lib/services/llm-generator.test.ts`

---

#### Week 3: LLM-Based Journey Classification

**Reference:** SemanticIQ `app/adapters/taxonomy_classifier.py` (lines 45-98)

**Tasks:**

1. **Replace keyword heuristics with LLM classification**
   - File: `lib/services/journey-classifier.ts` (REFACTOR)
   - Current approach (4/10):
     ```typescript
     // AIQ current: keyword matching (fragile)
     if (query.includes('compare') || query.includes('best')) return 'decision'
     if (query.includes('how to')) return 'consideration'
     return 'awareness'
     ```
   - New approach (9/10):
     ```typescript
     async function classifyJourneyStage(query: string): Promise<{
       stage: JourneyStage
       intent: UserIntent
       confidence: number
     }> {
       const prompt = `Classify this search query by buyer journey:

       Query: "${query}"

       Return JSON:
       {
         "funnel_stage": "awareness|consideration|decision|retention",
         "user_intent": "learn_concept|solve_problem|compare_options|evaluate_solution",
         "confidence": 0.0-1.0,
         "reasoning": "brief explanation"
       }

       Definitions:
       - awareness: User discovering problem/topic
       - consideration: User exploring solutions
       - decision: User ready to choose specific solution
       - retention: Existing user optimizing usage`

       return await anthropic.classify(prompt, { model: 'claude-3-haiku-20240307' })
     }
     ```

2. **Classify during generation (not after)**
   - Reference: SemanticIQ's approach of baking classification into generation prompt
   - Update generation prompt to output structured JSON with classification
   - Eliminates need for separate classification step

3. **Add confidence scoring**
   - Track classification confidence
   - Flag low-confidence classifications for review
   - Store confidence in `llm_queries.metadata->classification_confidence`

**Validation:**
- [ ] Classification accuracy >90% (manual review of 100 queries)
- [ ] Confidence scores correlate with accuracy
- [ ] Classification cost <$0.01 per query
- [ ] Tests pass: `npm test lib/services/journey-classifier.test.ts`

---

#### Week 4: Natural Prompt Transformation + Cross-Stage Variation

**Reference:**
- SemanticIQ `app/adapters/prompt_generator.py` (lines 30-180)
- SemanticIQ `app/adapters/stage_variation.py` (lines 45-120)

**Tasks:**

1. **Natural prompt transformation**
   - File: `lib/services/prompt-transformer.ts` (NEW)
   - Transform search queries to conversational prompts:
     ```typescript
     async function transformToNaturalPrompts(
       queries: string[],
       taxonomy: { funnelStage: string, intent: string }
     ): Promise<string[]> {
       const prompt = `Transform these search queries into natural, conversational prompts
       that sound like real people typing into ChatGPT or Claude.

       Funnel stage: ${taxonomy.funnelStage}

       Rules:
       1. Add realistic persona details (e.g., "my skin is dry", "i'm on a budget")
       2. Use casual language (lowercase "i", contractions like "i'm", "don't")
       3. Match the funnel stage:
          - awareness: "i've heard about...", "what is..."
          - consideration: "i'm trying to decide...", "which one..."
          - decision: "i'm about to buy...", "any concerns with..."
       4. Keep core question intact but make it natural
       5. Return 2-3 variations per query for diversity

       Queries:
       ${queries.map((q, i) => `${i+1}. ${q}`).join('\n')}

       Return JSON array of natural prompts.`

       return await anthropic.transform(prompt)
     }
     ```

2. **Cross-stage query variation**
   - File: `lib/services/stage-allocator.ts` (NEW)
   - Generate queries for adjacent funnel stages:
     ```typescript
     interface StageAllocation {
       primary: { stage: 'awareness', count: 64 }    // 80%
       adjacent: [
         { stage: 'consideration', count: 16 }       // 20%
       ]
     }

     function distributeStageAllocation(
       primaryStage: FunnelStage,
       totalCount: number,
       crossStageRatio: number = 0.2
     ): StageAllocation {
       // Allocate 80% to primary, 20% to adjacent stages
       // Tests content performance across buyer journey
     }
     ```

3. **Integration with query generation flow**
   - Update `generateQueries()` to support cross-stage allocation
   - Add `transformToNatural` parameter (default: true)
   - Store original + transformed in database

**Validation:**
- [ ] Natural prompts sound human (manual review of 50 prompts)
- [ ] Cross-stage queries generated (80/20 split verified)
- [ ] Transformation preserves core intent
- [ ] Cost per article: <$0.05 (acceptable for GEO use case)
- [ ] Tests pass: `npm test lib/services/prompt-transformer.test.ts`

---

### Phase 2: Content Foundation (Weeks 5-7) ⭐⭐⭐

**Goal:** Build content library infrastructure (GEO requirement: "content-based testing")

**Impact:** Enables content-based query generation, citation attribution, content gap analysis

#### Week 5: Content Library CRUD

**Reference:**
- Existing schema: `supabase/migrations/20251010220000_create_content_strategy.sql` (lines 10-35)
- SemanticIQ UI: `ui/tabs/corpus.py`

**Tasks:**

1. **Content library service layer**
   - File: `lib/services/content-library-service.ts` (NEW)
   - Functions:
     ```typescript
     class ContentLibraryService {
       async createArticle(data: CreateArticleInput): Promise<Article>
       async updateArticle(id: string, data: UpdateArticleInput): Promise<Article>
       async deleteArticle(id: string): Promise<void>
       async getArticle(id: string): Promise<Article>
       async listArticles(orgId: string, filters?: ArticleFilters): Promise<Article[]>
       async searchArticles(orgId: string, query: string): Promise<Article[]>
       async extractTextFromUrl(url: string): Promise<{ title: string, content: string }>
       async bulkImportFromSitemap(sitemapUrl: string, orgId: string): Promise<ImportResult>
     }
     ```

2. **Text extraction from URLs**
   - Option 1: LLM-based extraction (simple, expensive)
     ```typescript
     async function extractTextFromUrl(url: string): Promise<{ title: string, content: string }> {
       const html = await fetch(url).then(r => r.text())
       const prompt = `Extract the article title and main content from this HTML:

       ${html.slice(0, 10000)}

       Return JSON: { "title": "...", "content": "..." }`

       return await anthropic.extract(prompt)
     }
     ```
   - Option 2: Library-based extraction (fast, cheap)
     ```bash
     npm install @mozilla/readability jsdom
     ```
     ```typescript
     import { Readability } from '@mozilla/readability'
     import { JSDOM } from 'jsdom'

     async function extractTextFromUrl(url: string) {
       const html = await fetch(url).then(r => r.text())
       const dom = new JSDOM(html, { url })
       const reader = new Readability(dom.window.document)
       const article = reader.parse()

       return {
         title: article.title,
         content: article.textContent,
         excerpt: article.excerpt
       }
     }
     ```
   - **Recommendation:** Use Option 2 (library-based) for cost efficiency

3. **API routes**
   - File: `app/api/content/route.ts` (NEW)
     - POST `/api/content` - Create article
     - GET `/api/content` - List articles (with filters)
     - GET `/api/content/[id]` - Get single article
     - PATCH `/api/content/[id]` - Update article
     - DELETE `/api/content/[id]` - Delete article
   - File: `app/api/content/extract/route.ts` (NEW)
     - POST `/api/content/extract` - Extract text from URL
   - File: `app/api/content/import/route.ts` (NEW)
     - POST `/api/content/import` - Bulk import from sitemap

4. **UI components**
   - File: `app/dashboard/content-library/page.tsx` (UPDATE - route exists, empty)
   - Components:
     - `<ContentLibraryTable>` - List articles with filters
     - `<AddArticleDialog>` - Create new article (URL or text)
     - `<ArticleEditor>` - Edit article metadata
     - `<BulkImportDialog>` - Import from sitemap
   - Features:
     - Upload via URL (with text extraction)
     - Paste text directly
     - Bulk import from sitemap
     - Search/filter by title, URL, date
     - Delete articles

**Validation:**
- [ ] Can create articles via URL (text extracted automatically)
- [ ] Can create articles via direct text paste
- [ ] Can bulk import from sitemap (tested with 10+ articles)
- [ ] Can edit article metadata
- [ ] Can delete articles
- [ ] Can search/filter articles
- [ ] Text extraction accuracy >90% (manual review of 20 articles)
- [ ] Tests pass: `npm test lib/services/content-library-service.test.ts`

---

#### Week 6: Content Taxonomy Classification

**Reference:** SemanticIQ `app/adapters/taxonomy_classifier.py` (lines 100-180)

**Tasks:**

1. **Content classification service**
   - File: `lib/services/content-classifier.ts` (NEW)
   - Classify articles by taxonomy:
     ```typescript
     interface ContentTaxonomy {
       funnelStage: 'awareness' | 'consideration' | 'decision' | 'retention'
       userIntent: 'learn_concept' | 'solve_problem' | 'compare_options' | 'evaluate_solution' | 'implement'
       contentType: 'blog' | 'guide' | 'comparison' | 'tutorial' | 'documentation' | 'case_study'
       confidence: number
     }

     async function classifyContent(article: {
       title: string
       content: string
     }): Promise<ContentTaxonomy> {
       const prompt = `Classify this article by taxonomy:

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

       return await anthropic.classify(prompt, { model: 'claude-3-haiku-20240307' })
     }
     ```

2. **Auto-classify on article creation**
   - Update `ContentLibraryService.createArticle()` to auto-classify
   - Store taxonomy in `content_assets.metadata->taxonomy`
   - Add manual override option in UI

3. **Batch classification for existing articles**
   - File: `scripts/classify-content.ts` (NEW)
   - Classify all existing articles without taxonomy
   - Progress tracking + error handling
   - Cost estimation before running

**Validation:**
- [ ] Classification accuracy >85% (manual review of 50 articles)
- [ ] Auto-classification works on article creation
- [ ] Can manually override classification
- [ ] Batch classification script works for existing articles
- [ ] Cost per article: <$0.02 (acceptable)
- [ ] Tests pass: `npm test lib/services/content-classifier.test.ts`

---

#### Week 7: Content-Based Query Generation

**Reference:** SemanticIQ `app/adapters/query_expansion.py` (lines 40-100)

**Tasks:**

1. **Generate queries FROM content (not personas)**
   - File: `lib/services/content-query-generator.ts` (NEW)
   - New generation method:
     ```typescript
     async function generateQueriesFromContent(article: Article): Promise<GeneratedQuery[]> {
       // Step 1: Extract keyphrases
       const keyphrases = await extractKeyphrases(article.content)

       // Step 2: Use taxonomy from article classification
       const taxonomy = article.metadata.taxonomy

       // Step 3: Generate queries with rich context
       const prompt = `Generate 20-30 search queries that would lead to this article:

       Article: ${article.title}
       Key topics: ${keyphrases.join(', ')}
       Funnel stage: ${taxonomy.funnelStage}
       User intent: ${taxonomy.userIntent}

       Generate queries that:
       1. Match the ${taxonomy.funnelStage} stage
       2. Reflect ${taxonomy.userIntent} intent
       3. Use different knowledge levels (beginner to expert)
       4. Include different question types (what, how, why, which, should)

       Return JSON array of queries.`

       const queries = await anthropic.generate(prompt)

       // Step 4: Link queries to article
       return queries.map(q => ({
         ...q,
         source: 'content',
         sourceId: article.id,
         sourceType: 'article'
       }))
     }
     ```

2. **UI integration**
   - Add "Generate Queries" button to content library
   - Generate queries for single article or bulk
   - Preview queries before saving
   - Link queries to source article

3. **Query execution with content attribution**
   - When query is generated from content, track source
   - After execution, check if source article was cited
   - Calculate "citation rate" for each article
   - Display in content library: "This article was cited in 15/50 queries (30%)"

**Validation:**
- [ ] Can generate queries from article content
- [ ] Generated queries match article funnel stage
- [ ] Query quality comparable to persona-based generation
- [ ] Citation attribution works (queries linked to source articles)
- [ ] Citation rate calculated correctly
- [ ] Tests pass: `npm test lib/services/content-query-generator.test.ts`

---

#### Week 7 (continued): Hybrid Content Search

**Reference:**
- Supabase hybrid search docs: https://supabase.com/docs/guides/ai/hybrid-search
- TigerData article: Architectural patterns (RRF, keyword + vector fusion)

**Context:**
After evaluating TigerData's pg_textsearch (BM25) extension, **it's NOT available in Supabase**. However, Supabase has native hybrid search using:
- **tsvector** (PostgreSQL full-text search with ts_rank)
- **pgvector** (semantic vector search)
- **Reciprocal Rank Fusion (RRF)** for combining results

**Decision:** Use Supabase native hybrid search instead of LLM-based search approach.

**Benefits:**
- Zero API costs (vs $0.05/search for LLM approach)
- <50ms latency (vs 500-1000ms for LLM)
- Production-ready (vs preview for TigerData)
- Good enough for <10K articles (AIQ's scale)
- Better than single-method search (keyword OR semantic)

**Tasks:**

1. **Database schema updates**
   - File: `supabase/migrations/20251024000000_add_hybrid_search.sql` (NEW)
   - Add full-text search column + index:
     ```sql
     -- Add tsvector column for full-text search
     -- Weighted: title gets higher priority (A) than content (B)
     ALTER TABLE content_library
     ADD COLUMN fts tsvector
     GENERATED ALWAYS AS (
       setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
       setweight(to_tsvector('english', coalesce(content, '')), 'B')
     ) STORED;

     -- Create GIN index for fast text search
     CREATE INDEX content_library_fts_idx
     ON content_library
     USING GIN (fts);

     -- Add vector column (if not exists from Week 6)
     ALTER TABLE content_library
     ADD COLUMN IF NOT EXISTS embedding vector(1024);

     -- Create HNSW index for vector similarity search
     CREATE INDEX content_library_embedding_idx
     ON content_library
     USING hnsw (embedding vector_ip_ops);
     ```

2. **Hybrid search database function**
   - Same migration file, add RRF function:
     ```sql
     CREATE OR REPLACE FUNCTION hybrid_search(
       query_text TEXT,
       query_embedding vector(1024),
       org_id UUID,
       match_limit INT DEFAULT 10
     )
     RETURNS TABLE (
       id UUID,
       title TEXT,
       url TEXT,
       content TEXT,
       similarity FLOAT,
       match_type TEXT
     ) AS $$
     BEGIN
       RETURN QUERY
       WITH semantic_search AS (
         SELECT
           c.id,
           ROW_NUMBER() OVER (ORDER BY c.embedding <#> query_embedding) AS rank
         FROM content_library c
         WHERE c.org_id = hybrid_search.org_id
         ORDER BY c.embedding <#> query_embedding
         LIMIT 20
       ),
       keyword_search AS (
         SELECT
           c.id,
           ROW_NUMBER() OVER (
             ORDER BY ts_rank_cd(c.fts, websearch_to_tsquery('english', query_text)) DESC
           ) AS rank
         FROM content_library c
         WHERE c.org_id = hybrid_search.org_id
           AND c.fts @@ websearch_to_tsquery('english', query_text)
         ORDER BY ts_rank_cd(c.fts, websearch_to_tsquery('english', query_text)) DESC
         LIMIT 20
       )
       SELECT
         c.id,
         c.title,
         c.url,
         c.content,
         -- Reciprocal Rank Fusion scoring
         (COALESCE(1.0 / (50 + s.rank), 0.0) +
          COALESCE(1.0 / (50 + k.rank), 0.0)) AS similarity,
         CASE
           WHEN s.rank IS NOT NULL AND k.rank IS NOT NULL THEN 'both'
           WHEN s.rank IS NOT NULL THEN 'semantic'
           ELSE 'keyword'
         END AS match_type
       FROM content_library c
       LEFT JOIN semantic_search s ON c.id = s.id
       LEFT JOIN keyword_search k ON c.id = k.id
       WHERE (s.id IS NOT NULL OR k.id IS NOT NULL)
         AND c.org_id = hybrid_search.org_id
       ORDER BY similarity DESC
       LIMIT match_limit;
     END;
     $$ LANGUAGE plpgsql;
     ```

3. **Search service implementation**
   - File: `lib/services/search-service.ts` (NEW)
   - Implements hybrid search with embedding generation:
     ```typescript
     import { createServerSupabaseClient } from '@/lib/database/server'
     import { generateEmbedding } from '@/lib/api/embeddings-client'

     interface HybridSearchResult {
       id: string
       title: string
       url: string
       content: string
       similarity: number
       matchType: 'semantic' | 'keyword' | 'both'
     }

     export class SearchService {
       /**
        * Search content library using hybrid search (tsvector + pgvector + RRF)
        * Zero API costs, <50ms latency
        */
       async searchContent(
         query: string,
         orgId: string,
         limit: number = 10
       ): Promise<HybridSearchResult[]> {
         const supabase = createServerSupabaseClient()

         // Generate embedding for semantic component
         const queryEmbedding = await generateEmbedding(query)

         // Call hybrid search function
         const { data, error } = await supabase.rpc('hybrid_search', {
           query_text: query,
           query_embedding: queryEmbedding,
           org_id: orgId,
           match_limit: limit
         })

         if (error) throw error

         return data as HybridSearchResult[]
       }

       /**
        * Find similar articles to a given article
        */
       async findSimilarArticles(
         articleId: string,
         orgId: string,
         limit: number = 5
       ): Promise<HybridSearchResult[]> {
         const supabase = createServerSupabaseClient()

         // Get article's embedding and title
         const { data: article } = await supabase
           .from('content_library')
           .select('embedding, title, content')
           .eq('id', articleId)
           .single()

         if (!article) throw new Error('Article not found')

         // Search using article's embedding and title/content
         return this.searchContent(
           `${article.title} ${article.content.slice(0, 500)}`,
           orgId,
           limit + 1 // +1 to exclude self
         ).then(results =>
           results.filter(r => r.id !== articleId).slice(0, limit)
         )
       }
     }
     ```

4. **API routes**
   - File: `app/api/content/search/route.ts` (NEW)
     ```typescript
     import { SearchService } from '@/lib/services/search-service'
     import { createServerSupabaseClient } from '@/lib/database/server'

     export async function GET(request: Request) {
       const { searchParams } = new URL(request.url)
       const query = searchParams.get('q')
       const limit = parseInt(searchParams.get('limit') || '10')

       if (!query) {
         return Response.json({ error: 'Query required' }, { status: 400 })
       }

       const supabase = createServerSupabaseClient()
       const { data: { user } } = await supabase.auth.getUser()

       if (!user) {
         return Response.json({ error: 'Unauthorized' }, { status: 401 })
       }

       // Get user's org
       const { data: profile } = await supabase
         .from('user_profiles')
         .select('default_org_id')
         .eq('id', user.id)
         .single()

       const searchService = new SearchService()
       const results = await searchService.searchContent(
         query,
         profile.default_org_id,
         limit
       )

       return Response.json({ results })
     }
     ```

5. **UI integration**
   - Update content library page with search:
     ```typescript
     // app/dashboard/content-library/page.tsx
     'use client'

     import { useState } from 'react'
     import { SearchService } from '@/lib/services/search-service'

     export default function ContentLibraryPage() {
       const [searchQuery, setSearchQuery] = useState('')
       const [searchResults, setSearchResults] = useState([])

       async function handleSearch(query: string) {
         const response = await fetch(`/api/content/search?q=${encodeURIComponent(query)}`)
         const { results } = await response.json()
         setSearchResults(results)
       }

       return (
         <div>
           <SearchBar
             value={searchQuery}
             onChange={setSearchQuery}
             onSearch={handleSearch}
             placeholder="Search articles by keyword or meaning..."
           />

           <SearchResults
             results={searchResults}
             showMatchType={true} // Show 'semantic', 'keyword', or 'both'
           />
         </div>
       )
     }
     ```

6. **Embedding generation on article creation**
   - Update `ContentLibraryService.createArticle()`:
     ```typescript
     async createArticle(data: CreateArticleInput): Promise<Article> {
       // 1. Create article
       const article = await db.from('content_library').insert({
         title: data.title,
         content: data.content,
         url: data.url,
         org_id: data.orgId
       }).select().single()

       // 2. Generate embedding asynchronously
       // Note: fts column auto-generated via GENERATED ALWAYS
       const embedding = await generateEmbedding(
         `${article.title}\n\n${article.content}`
       )

       // 3. Update with embedding
       await db.from('content_library')
         .update({ embedding })
         .eq('id', article.id)

       return article
     }
     ```

**Validation:**
- [ ] Hybrid search returns relevant results (manual review of 20 queries)
- [ ] Keyword matches work (e.g., "pricing" finds articles with exact term)
- [ ] Semantic matches work (e.g., "cost" finds articles about "pricing")
- [ ] RRF fusion improves results (compare to keyword-only or semantic-only)
- [ ] Search latency <100ms (test with 100+ articles)
- [ ] Find similar articles works
- [ ] Match type displayed correctly (semantic/keyword/both)
- [ ] Tests pass: `npm test lib/services/search-service.test.ts`

**Cost Savings:**
- Before (LLM-based search): $0.05/search × 100 searches/day = $150/month per org
- After (Supabase hybrid): $0.00 (zero API costs)
- **Savings: $150/month per org**

**Note on BM25:**
TigerData's pg_textsearch (BM25 algorithm) is superior to PostgreSQL's native tsvector ranking, BUT it's not available in Supabase and requires separate TigerData Cloud infrastructure. For AIQ's scale (<10K articles per org), tsvector is sufficient. Only revisit BM25 if search quality becomes a user complaint.

---

### Phase 3: GEO Platform Features (Weeks 8-10) ⭐⭐

**Goal:** Complete GEO requirements (competitive benchmarking, share of voice, sentiment)

**Impact:** Enables full GEO use case ($75k-150k annual budgets)

#### Week 8: Competitive Benchmarking & Share of Voice

**Reference:**
- Existing schema: `supabase/migrations/20251011000000_create_competitive_analysis.sql`
- Profound GEO guide: "track share of voice vs competitors"

**Tasks:**

1. **Competitive analysis service**
   - File: `lib/services/competitive-analysis-service.ts` (UPDATE - minimal service exists)
   - Implement:
     ```typescript
     class CompetitiveAnalysisService {
       // Share of Voice calculation
       async calculateShareOfVoice(
         orgId: string,
         competitorDomains: string[],
         dateRange: DateRange
       ): Promise<ShareOfVoiceResult> {
         // Count citations for org domain vs competitor domains
         // Calculate percentage share
         // Track trends over time
       }

       // Market concentration (HHI)
       async calculateMarketConcentration(
         queries: string[],
         dateRange: DateRange
       ): Promise<MarketConcentrationResult> {
         // Herfindahl-Hirschman Index
         // Measures market concentration (0-10000)
         // >2500 = highly concentrated
       }

       // Citation overlap analysis
       async analyzeCitationOverlap(
         domain1: string,
         domain2: string
       ): Promise<CitationOverlapResult> {
         // Jaccard similarity of cited queries
         // Co-occurrence patterns
         // Competitive gaps
       }

       // Competitor relationship mapping
       async mapCompetitorRelationships(
         orgId: string,
         competitorDomains: string[]
       ): Promise<CompetitorMap> {
         // Which competitors appear together?
         // Which queries do they dominate?
         // Opportunity identification
       }
     }
     ```

2. **API routes**
   - File: `app/api/competitive/share-of-voice/route.ts` (NEW)
   - File: `app/api/competitive/market-concentration/route.ts` (NEW)
   - File: `app/api/competitive/overlap/route.ts` (NEW)
   - File: `app/api/competitive/relationships/route.ts` (NEW)

3. **UI implementation**
   - File: `app/dashboard/analytics/competitive/page.tsx` (UPDATE - empty route)
   - Components:
     - `<ShareOfVoiceChart>` - Stacked bar chart (your domain vs competitors)
     - `<MarketConcentrationGauge>` - HHI score visualization
     - `<CompetitorOverlapMatrix>` - Heatmap of citation overlaps
     - `<CompetitorRelationshipGraph>` - Network graph of competitor relationships
   - Features:
     - Add competitors (by domain)
     - Date range filtering
     - Export competitive reports
     - Benchmark against industry averages

**Validation:**
- [ ] Share of voice calculated correctly (manual verification)
- [ ] HHI score matches expected concentration
- [ ] Citation overlap analysis identifies competitive gaps
- [ ] Competitor relationships visualized clearly
- [ ] Can add/remove competitors
- [ ] Can export competitive reports (CSV/PDF)
- [ ] Tests pass: `npm test lib/services/competitive-analysis-service.test.ts`

---

#### Week 9: Citation Intelligence & Volatility

**Reference:** Existing schema: `supabase/migrations/20251009000000_create_citation_tracking.sql`

**Tasks:**

1. **Citation volatility service**
   - File: `lib/services/citation-volatility-service.ts` (UPDATE - partial service exists)
   - Implement:
     ```typescript
     class CitationVolatilityService {
       // Track citation stability over time
       async calculateVolatility(
         domainOrUrl: string,
         dateRange: DateRange
       ): Promise<VolatilityMetrics> {
         // Standard deviation of citation rate
         // Volatility score (0-100)
         // Trend direction (up/down/stable)
       }

       // Detect citation changes
       async detectCitationChanges(
         queryId: string
       ): Promise<CitationChange[]> {
         // Compare current citations vs previous
         // Identify: added, removed, changed position
         // Flag significant changes
       }

       // Citation authority scoring
       async scoreCitationAuthority(
         domain: string
       ): Promise<AuthorityScore> {
         // Citation frequency
         // Citation position (earlier = better)
         // Citation consistency
         // Authority score (0-100)
       }
     }
     ```

2. **Citation change detection (background job)**
   - File: `worker/jobs/detect-citation-changes.ts` (NEW)
   - Run daily via pg-boss
   - Compare current citations vs snapshots
   - Create `citation_changes` records
   - Send alerts for significant changes

3. **UI implementation**
   - File: `app/dashboard/analytics/citations/page.tsx` (UPDATE)
   - Add new sections:
     - `<CitationVolatilityChart>` - Volatility over time
     - `<CitationChangesTable>` - Recent changes (added/removed/position changed)
     - `<CitationAuthorityScorecard>` - Authority metrics
   - Features:
     - Filter by domain/query
     - Trend visualization
     - Alerts for volatility spikes
     - Export citation reports

**Validation:**
- [ ] Volatility calculation matches expected behavior
- [ ] Citation changes detected correctly (manual verification)
- [ ] Authority scores correlate with citation patterns
- [ ] Background job runs daily without errors
- [ ] Alerts triggered for significant changes
- [ ] Tests pass: `npm test lib/services/citation-volatility-service.test.ts`

---

#### Week 10: GEO Score & Sentiment Analysis

**Reference:** Profound GEO guide - "visibility score" and "sentiment index"

**Tasks:**

1. **GEO score calculation**
   - File: `lib/services/geo-score-service.ts` (NEW)
   - Unified GEO score (0-100):
     ```typescript
     interface GEOScore {
       overall: number  // 0-100
       components: {
         visibility: number      // Citation rate across LLMs
         authority: number       // Citation position + consistency
         diversity: number       // Number of unique queries cited
         sentiment: number       // Positive mentions / total mentions
         shareOfVoice: number   // vs competitors
       }
       trend: 'up' | 'down' | 'stable'
       recommendations: string[]
     }

     async function calculateGEOScore(
       orgId: string,
       dateRange: DateRange
     ): Promise<GEOScore> {
       // Weighted average of components:
       // - Visibility: 30%
       // - Authority: 25%
       // - Diversity: 20%
       // - Sentiment: 15%
       // - Share of Voice: 10%
     }
     ```

2. **Sentiment analysis**
   - File: `lib/services/sentiment-analyzer.ts` (NEW)
   - Analyze LLM responses for sentiment:
     ```typescript
     async function analyzeSentiment(
       responseText: string,
       brandName: string
     ): Promise<SentimentResult> {
       const prompt = `Analyze the sentiment towards "${brandName}" in this LLM response:

       ${responseText}

       Return JSON:
       {
         "sentiment": "positive|neutral|negative",
         "confidence": 0.95,
         "reasoning": "brief explanation",
         "score": 0.75  // -1.0 to 1.0 (negative to positive)
       }`

       return await anthropic.analyze(prompt, { model: 'claude-3-haiku-20240307' })
     }
     ```

3. **GEO dashboard**
   - File: `app/dashboard/geo/page.tsx` (NEW)
   - Main GEO scorecard:
     - Overall GEO score (large number + trend)
     - Component breakdown (5 sub-scores)
     - Recommendations (AI-generated)
     - Historical trend chart
   - Features:
     - Date range comparison (this month vs last month)
     - Benchmark against industry averages (if available)
     - Export GEO reports (PDF with charts)

**Validation:**
- [ ] GEO score calculated correctly (manual verification)
- [ ] Component scores match expected values
- [ ] Sentiment analysis accuracy >80% (manual review of 50 responses)
- [ ] Recommendations are actionable
- [ ] Trend calculations correct
- [ ] GEO dashboard displays all metrics
- [ ] Tests pass: `npm test lib/services/geo-score-service.test.ts`

---

### Phase 4: Testing, Polish & Launch (Weeks 11-12)

**Goal:** Achieve production-ready quality, comprehensive testing, beta launch

#### Week 11: Testing & Quality Assurance

**Current State:** 19 test files (~10% coverage)
**Target:** 80%+ coverage, all critical flows tested

**Tasks:**

1. **Unit tests for new services**
   - Query generation service (all variations)
   - Content library service (CRUD operations)
   - Competitive analysis service (calculations)
   - GEO score service (score calculations)
   - Sentiment analyzer (accuracy)
   - Target: 90% coverage for business logic

2. **Integration tests**
   - File: `__tests__/integration/query-generation-flow.test.ts` (NEW)
   - File: `__tests__/integration/content-library-flow.test.ts` (NEW)
   - File: `__tests__/integration/competitive-analysis-flow.test.ts` (NEW)
   - File: `__tests__/integration/geo-scoring-flow.test.ts` (NEW)
   - Test complete workflows end-to-end

3. **E2E tests (Playwright)**
   - File: `__tests__/e2e/query-generation.spec.ts` (NEW)
   - File: `__tests__/e2e/content-library.spec.ts` (NEW)
   - File: `__tests__/e2e/competitive-analysis.spec.ts` (NEW)
   - File: `__tests__/e2e/geo-dashboard.spec.ts` (NEW)
   - Test critical user journeys:
     - Sign up → add content → generate queries → execute → view results
     - Add competitors → view share of voice → export report
     - View GEO dashboard → understand score → take action

4. **Performance testing**
   - Query generation: <2s for 20 queries
   - Content classification: <1s per article
   - Competitive analysis: <3s for 5 competitors
   - GEO score calculation: <5s
   - Database queries optimized (no N+1 queries)

5. **Security audit**
   - RLS policies verified for all new tables
   - API key encryption tested
   - Input validation on all API routes
   - Rate limiting on expensive operations
   - SQL injection prevention verified

**Validation:**
- [ ] Test coverage >80% (npm run test:coverage)
- [ ] All integration tests pass
- [ ] All E2E tests pass (npm run test:e2e)
- [ ] Performance targets met
- [ ] Security audit passes
- [ ] No TypeScript errors (npm run type-check)
- [ ] Build succeeds (npm run build)
- [ ] Lighthouse score >90 (performance, accessibility)

---

#### Week 12: Documentation & Beta Launch

**Tasks:**

1. **User documentation**
   - File: `documentation/docs/user-guide/query-generation.md` (NEW)
   - File: `documentation/docs/user-guide/content-library.md` (NEW)
   - File: `documentation/docs/user-guide/competitive-analysis.md` (NEW)
   - File: `documentation/docs/user-guide/geo-dashboard.md` (NEW)
   - Covers:
     - Getting started guide
     - Feature walkthroughs (with screenshots)
     - Best practices for GEO
     - Troubleshooting

2. **Developer documentation**
   - File: `documentation/docs/api/query-generation-api.md` (NEW)
   - File: `documentation/docs/api/content-library-api.md` (NEW)
   - File: `documentation/docs/architecture/query-pipeline.md` (NEW)
   - File: `documentation/docs/architecture/geo-scoring.md` (NEW)
   - Covers:
     - API endpoints (with examples)
     - Data models
     - Architecture diagrams
     - Extension points

3. **Marketing materials**
   - Landing page copy
   - Feature comparison table (AIQ vs Profound)
   - Case studies (if available)
   - Pricing page

4. **Beta launch checklist**
   - [ ] Staging environment deployed and tested
   - [ ] Production environment ready (Vercel + Supabase)
   - [ ] Monitoring setup (error tracking, analytics)
   - [ ] Backup strategy configured
   - [ ] Support channels ready (email, chat)
   - [ ] Beta user list prepared (10-20 users)
   - [ ] Feedback collection process defined
   - [ ] Onboarding flow polished
   - [ ] Billing setup (Stripe integration)
   - [ ] Legal: Terms of Service, Privacy Policy

5. **Beta launch**
   - Invite 10 beta users (week 1)
   - Collect feedback via weekly surveys
   - Fix critical bugs immediately
   - Plan public launch for week 4 after beta

**Validation:**
- [ ] Documentation complete and reviewed
- [ ] All beta launch checklist items completed
- [ ] Beta users successfully onboarded
- [ ] No critical bugs in first week
- [ ] Feedback collected and prioritized
- [ ] Public launch plan finalized

---

## Success Metrics

### Phase 1: Query Quality (Weeks 1-4)
- [ ] Query diversity score: >65% (from ~45%)
- [ ] Journey classification accuracy: >90% (from ~60%)
- [ ] Natural language score: >85% (human evaluation)
- [ ] Query quality rating: 9/10 (from 6/10)

### Phase 2: Content Foundation (Weeks 5-7)
- [ ] Content library: >50 articles uploaded (beta users)
- [ ] Taxonomy classification accuracy: >85%
- [ ] Content-based query generation working
- [ ] Citation attribution: 100% of queries linked to sources

### Phase 3: GEO Features (Weeks 8-10)
- [ ] Competitive analysis working for 5+ competitors
- [ ] Share of voice calculated correctly
- [ ] GEO score calculated and displayed
- [ ] Sentiment analysis accuracy: >80%

### Phase 4: Launch (Weeks 11-12)
- [ ] Test coverage: >80%
- [ ] All E2E tests passing
- [ ] 10 beta users onboarded
- [ ] Zero critical bugs in week 1
- [ ] Documentation complete
- [ ] Public launch ready

---

## Cost Analysis

### Development Cost (12 weeks)
- Engineering time: 12 weeks × 40 hours = 480 hours
- At $150/hour (senior full-stack): $72,000
- OR: 1 engineer full-time for 3 months

### Infrastructure Cost (Monthly)
- Vercel (Pro): $20/month
- Supabase (Pro): $25/month
- **Total: $45/month**

### LLM Usage Cost (Per Organization, Monthly)
Assumptions: 100 articles, 30 queries/day

**One-Time Setup Costs:**
- Query generation: $2 (one-time per article)
- Content classification: $2 (one-time per article)
- Keyphrase extraction: $1 (one-time per article)
- Embedding generation: $0.10 (one-time per article for hybrid search)
- **Total: ~$5.10 per article (one-time)**

**Recurring Monthly Costs:**
- Journey classification: $4.50/month (30 queries/day × $0.005)
- Sentiment analysis: $4.50/month (30 queries/day × $0.005)
- GEO score calculation: $1/month (daily calculation)
- Natural prompt transformation: $6/month (30 queries/day × $0.02)
- Content search: $0/month ✅ **SAVED $150/month** (hybrid search vs LLM-based)
- **Total: ~$16/month per org**

**Cost Savings from Hybrid Search:**
- Original plan: LLM-based search at $0.05/search × 100 searches/day = $150/month
- Hybrid search: $0 (uses Supabase native tsvector + pgvector)
- **Net savings: $150/month per org** 🎉

### Total Cost (First Year, 10 Orgs)
- Development: $72,000 (one-time)
- Infrastructure: $540/year
- LLM usage: ~$1,920/year (10 orgs × $16/month)
- One-time setup: $510 (10 orgs × 100 articles × $0.051/article)
- **Total: ~$75,000**
- **Savings vs original plan: $1,600/year** (from hybrid search)

### Revenue Potential (10 Beta Customers)
- GEO platform pricing: $500-1,500/month
- Conservative: $500/month × 10 customers = $5,000/month = $60,000/year
- **ROI: Break even in ~15 months**

---

## Risk Mitigation

### Technical Risks

1. **LLM API costs higher than expected**
   - Mitigation: Implement strict cost tracking and alerts
   - Fallback: Cache common queries, use cheaper models for non-critical tasks
   - Monitoring: Weekly cost review for first 3 months

2. **Query quality not meeting expectations**
   - Mitigation: A/B test AIQ vs SemanticIQ prompts with real users
   - Fallback: Hybrid approach (use both, let users choose)
   - Validation: Manual review of 100+ queries before launch

3. **Performance issues with LLM calls**
   - Mitigation: Implement aggressive caching, batch processing
   - Fallback: Async job processing for bulk operations
   - Monitoring: P95 latency tracking, alerts for >5s

4. **Database schema changes needed**
   - Mitigation: All schemas already exist (40 migrations reviewed)
   - Fallback: Use JSONB metadata columns for flexibility
   - Risk: LOW (schemas are production-ready)

### Product Risks

1. **Beta users don't see value**
   - Mitigation: Weekly feedback sessions, rapid iteration
   - Pivot: Focus on most valuable features (competitive analysis, GEO score)
   - Validation: Net Promoter Score (NPS) target: >40

2. **Competitors (Profound) dominate market**
   - Mitigation: Differentiate on real-time execution, cost tracking, open-source potential
   - Strategy: Focus on mid-market (Profound targets enterprise)
   - Monitoring: Competitive analysis of feature gaps

3. **Market education required (GEO is new)**
   - Mitigation: Educational content, case studies, webinars
   - Strategy: Partner with SEO agencies, content strategists
   - Timeline: Expect 6-12 months for market adoption

---

## Next Steps

### Immediate (This Week)
1. [ ] Review and approve this roadmap
2. [ ] Assign engineering resources (1 full-time engineer minimum)
3. [ ] Set up project tracking (Linear, Jira, or GitHub Projects)
4. [ ] Create Phase 1 detailed task breakdown

### Week 1 (Phase 1 Start)
1. [ ] Kickoff meeting with team
2. [ ] Set up development environment
3. [ ] Create feature branch: `feature/query-quality-enhancement`
4. [ ] Start Week 1 tasks (rich query generation)

### Monthly
1. [ ] Phase completion reviews (end of weeks 4, 7, 10, 12)
2. [ ] Demo to stakeholders
3. [ ] Cost review (LLM usage, infrastructure)
4. [ ] Adjust timeline if needed

---

## Appendix: Code References

### AIQ Codebase
**Base Path:** `/Users/nino/Workspace/02-local-dev/apps/aiq`

**Core Files to Enhance:**
- `lib/services/llm-generator.ts` (query generation - needs enhancement)
- `lib/services/journey-classifier.ts` (classification - needs refactor)
- `lib/parsers/citation-parser.ts` (citation parsing - solid, minor enhancements)
- `lib/api/llm-client-factory.ts` (multi-LLM execution - keep as is)
- `lib/utils/cost-tracker.ts` (cost tracking - keep as is)

**Database Schemas (Production-Ready):**
- `supabase/migrations/20251010220000_create_content_strategy.sql` (content_assets table)
- `supabase/migrations/20251011000000_create_competitive_analysis.sql` (4 competitive tables)
- `supabase/migrations/20251009000000_create_citation_tracking.sql` (citation intelligence)

**Empty Routes to Implement:**
- `app/dashboard/content-library/page.tsx`
- `app/dashboard/analytics/competitive/page.tsx`
- `app/dashboard/content-strategy/performance/page.tsx`
- `app/dashboard/content-strategy/gaps/page.tsx`

### SemanticIQ Codebase
**Base Path:** `/Users/nino/Workspace/02-local-dev/semanticiq`

**Key Files to Reference:**
- `app/adapters/query_expansion.py` (lines 40-355) - Query generation (9/10)
- `app/adapters/prompt_generator.py` (lines 30-281) - Natural transformation
- `app/adapters/stage_variation.py` (lines 45-183) - Cross-stage allocation
- `app/adapters/taxonomy_classifier.py` (lines 45-265) - LLM classification
- `app/adapters/models.py` (lines 85-105) - Keyphrase extraction (ML-based, use LLM instead)

---

## Document Version

**Version:** 1.0
**Date:** 2025-10-23
**Status:** Ready for Implementation
**Owner:** Engineering Team
**Next Review:** After Phase 1 Completion (Week 4)

---

**Contributors:**
- Strategic Analysis: Prior sessions (Feature Intent Mapping, Implementation Quality Comparison)
- Code Validation: AIQ Implementation Analysis (868 lines), SemanticIQ Deep Dive (796 lines)
- Market Validation: Profound GEO Guide (2025)
- Implementation Plan: This document

**Related Documents:**
- [README.md](./README.md) - Master unification strategy
- [FEATURE_INTENT_MAPPING.md](./FEATURE_INTENT_MAPPING.md) - Feature overlap analysis
- [IMPLEMENTATION_QUALITY_COMPARISON.md](./IMPLEMENTATION_QUALITY_COMPARISON.md) - Quality comparison (AIQ vs SemanticIQ)
- [COMPLETE_FEATURE_COMPARISON.md](./COMPLETE_FEATURE_COMPARISON.md) - Complete feature inventory
- AIQ_IMPLEMENTATION_ANALYSIS.md - Code audit (actual implementation status)
- SEMANTICIQ_DEEP_DIVE.md - SemanticIQ code analysis (superior implementations)
