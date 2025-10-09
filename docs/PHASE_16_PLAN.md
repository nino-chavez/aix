# Phase 16: Content Strategy Tools

**Duration:** 3 weeks (15 working days)
**Status:** 🚧 In Progress
**Priority:** 🟠 High - Core content strategist persona needs

---

## Overview

Phase 16 delivers powerful content strategy tools that help content teams identify opportunities, track performance, and organize their work strategically. This phase directly addresses the Content Strategist persona's primary pain points: manual competitive analysis, difficulty identifying trending topics, and lack of content recommendations.

### Key Features

1. **Content Gap Analysis** - Identify high-value content opportunities
2. **Content Performance Tracking** - Link content to citation results
3. **Topic Clustering** - Organize queries by semantic similarity

### Value Proposition

> "Transform citation data into actionable content roadmaps. Know exactly what content to create, when to update existing content, and which topics deserve focus."

---

## Sprint 1: Content Gap Analysis (Days 1-5)

**Goal:** Build a system that identifies content opportunities based on citation gaps

### Feature Requirements

**Core Functionality:**
- Identify queries where user has 0 citations but competitors do
- Calculate opportunity scores based on multiple factors
- Suggest content types (blog post, guide, comparison, FAQ)
- Prioritize gaps by estimated impact
- Filter by difficulty level

**Scoring Algorithm:**
```typescript
Priority Score = (
  (Competitor Citation Count × 2) +      // Higher competitor presence = bigger opportunity
  (Query Frequency × 1.5) +              // More frequent queries = more valuable
  (Domain Relevance Score × 1) -         // Topic fit for your domain
  (Difficulty Score × 0.5)               // Lower difficulty = easier win
)
```

**Difficulty Calculation:**
```typescript
Difficulty = {
  'low': competitor_avg_position > 5 && competitor_count < 3,
  'medium': competitor_avg_position 3-5 || competitor_count 3-5,
  'high': competitor_avg_position < 3 && competitor_count > 5
}
```

### Database Schema

```sql
-- Track competitive citation data for gap analysis
CREATE TABLE IF NOT EXISTS citation_gaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,
  query_text TEXT NOT NULL,
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,

  -- Your performance
  your_citations INTEGER DEFAULT 0,
  your_avg_position DECIMAL(4, 2),
  your_last_cited TIMESTAMP,

  -- Competitor performance
  competitor_citations INTEGER DEFAULT 0,
  competitor_avg_position DECIMAL(4, 2),
  top_competitor_domain TEXT,

  -- Opportunity metrics
  opportunity_score DECIMAL(8, 2) NOT NULL,
  difficulty TEXT CHECK (difficulty IN ('low', 'medium', 'high')),
  estimated_value INTEGER, -- 1-100 scale

  -- Content suggestions
  suggested_content_type TEXT, -- blog_post, guide, comparison, faq, tutorial
  suggested_topics JSONB DEFAULT '[]'::jsonb,

  -- Metadata
  analyzed_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_org_query UNIQUE (org_id, query_text)
);

CREATE INDEX idx_citation_gaps_org ON citation_gaps(org_id);
CREATE INDEX idx_citation_gaps_opportunity ON citation_gaps(org_id, opportunity_score DESC);
CREATE INDEX idx_citation_gaps_difficulty ON citation_gaps(org_id, difficulty);

-- Track gap analysis runs
CREATE TABLE IF NOT EXISTS gap_analysis_runs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,
  query_count INTEGER NOT NULL,
  gaps_found INTEGER NOT NULL,
  total_opportunity_score DECIMAL(10, 2),
  run_at TIMESTAMP DEFAULT NOW(),
  filters JSONB, -- Applied filters during analysis
  metadata JSONB
);
```

### Service Implementation

**File:** `lib/services/content-gap-analyzer.ts`

**Key Methods:**
```typescript
class ContentGapAnalyzer {
  // Analyze all queries for content gaps
  async analyzeContentGaps(params: {
    orgId: string;
    queryIds?: string[]; // Optional: specific queries
    minCompetitorCitations?: number; // Default: 1
    includeZeroCitations?: boolean; // Default: true
  }): Promise<ContentGap[]>

  // Calculate opportunity score for a single query
  async calculateOpportunityScore(params: {
    yourCitations: number;
    competitorCitations: number;
    competitorAvgPosition: number;
    queryFrequency: number;
  }): Promise<number>

  // Suggest content type based on query intent
  async suggestContentType(queryText: string): Promise<ContentType>

  // Get prioritized content recommendations
  async getContentRecommendations(params: {
    orgId: string;
    limit?: number;
    minOpportunityScore?: number;
    difficulty?: Difficulty;
  }): Promise<ContentRecommendation[]>
}
```

### UI Components

**File:** `components/content-strategy/ContentGapAnalysis.tsx`

**Features:**
- Table view of content gaps sorted by opportunity score
- Filter by difficulty level (low, medium, high)
- Filter by content type suggestion
- Search/filter by keyword
- Export to CSV for content calendar planning
- "Add to content calendar" action

**File:** `app/dashboard/content-strategy/gaps/page.tsx`

**Layout:**
```
┌─────────────────────────────────────────────────────────┐
│ Content Gap Analysis                                     │
├─────────────────────────────────────────────────────────┤
│ Filters: [Difficulty ▼] [Content Type ▼] [Search...]   │
├─────────────────────────────────────────────────────────┤
│ Opportunity │ Query            │ Competitors │ Difficulty│
│ Score       │                  │ Citing      │           │
├─────────────┼──────────────────┼─────────────┼───────────┤
│ 92          │ best seo tools   │ 8 domains   │ Medium    │
│             │ → Blog Post      │ Avg pos: 3  │           │
│             │ [Create Content] │             │           │
├─────────────┼──────────────────┼─────────────┼───────────┤
│ 87          │ cms comparison   │ 5 domains   │ Low       │
│             │ → Comparison     │ Avg pos: 4  │           │
│             │ [Create Content] │             │           │
└─────────────┴──────────────────┴─────────────┴───────────┘
```

### Server Actions

**File:** `app/actions/content-gaps.ts`

```typescript
export async function analyzeContentGaps(params: {
  orgId: string;
  queryIds?: string[];
}): Promise<{ success: boolean; gaps?: ContentGap[]; error?: string }>

export async function getContentGapRecommendations(params: {
  orgId: string;
  limit?: number;
  difficulty?: Difficulty;
}): Promise<{ success: boolean; recommendations?: ContentRecommendation[]; error?: string }>

export async function exportContentGaps(params: {
  orgId: string;
  format: 'csv' | 'json';
}): Promise<{ success: boolean; data?: string; error?: string }>
```

---

## Sprint 2: Content Performance Tracking (Days 6-9)

**Goal:** Link content assets to citation results and track performance over time

### Feature Requirements

**Core Functionality:**
- Register content URLs (blog posts, guides, product pages)
- Tag content with target queries it should rank for
- Track citation rate (citations received / target queries)
- Detect content decay (declining citations over time)
- Recommend content refreshes
- Show top-performing and underperforming content

**Citation Rate Calculation:**
```typescript
Citation Rate = (Queries where content is cited / Total target queries) × 100

Performance Trend = {
  'trending_up': current_citations > (last_month_citations * 1.1),
  'stable': current_citations within ±10% of last_month,
  'trending_down': current_citations < (last_month_citations * 0.9),
  'decaying': consecutive months of decline
}
```

### Database Schema

```sql
-- Content assets (blog posts, guides, pages)
CREATE TABLE IF NOT EXISTS content_assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,

  -- Content details
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  content_type TEXT CHECK (content_type IN ('blog_post', 'guide', 'product_page', 'faq', 'comparison', 'tutorial')),

  -- Publishing info
  published_at TIMESTAMP,
  last_updated_at TIMESTAMP,
  author_id UUID,

  -- Target queries this content should rank for
  target_queries TEXT[] DEFAULT '{}',
  primary_topic TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_org_url UNIQUE (org_id, url)
);

CREATE INDEX idx_content_assets_org ON content_assets(org_id);
CREATE INDEX idx_content_assets_type ON content_assets(org_id, content_type);
CREATE INDEX idx_content_assets_topic ON content_assets(org_id, primary_topic);

-- Content performance snapshots (weekly/monthly)
CREATE TABLE IF NOT EXISTS content_performance_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID REFERENCES content_assets(id) ON DELETE CASCADE,

  -- Performance metrics
  total_citations INTEGER DEFAULT 0,
  unique_queries_cited INTEGER DEFAULT 0,
  citation_rate DECIMAL(5, 2), -- percentage
  avg_citation_position DECIMAL(4, 2),

  -- Trends
  trend TEXT CHECK (trend IN ('trending_up', 'stable', 'trending_down', 'decaying')),
  trend_percentage DECIMAL(5, 2), -- % change from previous snapshot

  -- Last citation info
  last_cited_query TEXT,
  last_cited_at TIMESTAMP,

  -- Snapshot metadata
  snapshot_date DATE NOT NULL,
  snapshot_type TEXT CHECK (snapshot_type IN ('weekly', 'monthly')),

  CONSTRAINT unique_content_snapshot UNIQUE (content_id, snapshot_date, snapshot_type)
);

CREATE INDEX idx_performance_snapshots_content ON content_performance_snapshots(content_id, snapshot_date DESC);

-- Content refresh recommendations
CREATE TABLE IF NOT EXISTS content_refresh_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_id UUID REFERENCES content_assets(id) ON DELETE CASCADE,

  -- Recommendation details
  reason TEXT CHECK (reason IN ('decaying_citations', 'outdated_stats', 'competitor_outranking', 'seasonal_update', 'topic_gap')),
  priority TEXT CHECK (priority IN ('low', 'medium', 'high', 'urgent')),

  -- Suggested actions
  suggested_actions JSONB DEFAULT '[]'::jsonb,
  estimated_impact TEXT, -- Description of expected improvement

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  dismissed_at TIMESTAMP,
  completed_at TIMESTAMP
);

CREATE INDEX idx_refresh_recommendations_content ON content_refresh_recommendations(content_id, priority);
```

### Service Implementation

**File:** `lib/services/content-performance-tracker.ts`

**Key Methods:**
```typescript
class ContentPerformanceTracker {
  // Register a content asset
  async registerContent(params: {
    orgId: string;
    url: string;
    title: string;
    contentType: ContentType;
    targetQueries: string[];
  }): Promise<ContentAsset>

  // Create performance snapshot
  async createPerformanceSnapshot(params: {
    contentId: string;
    snapshotType: 'weekly' | 'monthly';
  }): Promise<PerformanceSnapshot>

  // Calculate citation rate for content
  async calculateCitationRate(contentId: string): Promise<number>

  // Detect content decay
  async detectContentDecay(contentId: string): Promise<boolean>

  // Generate refresh recommendations
  async generateRefreshRecommendations(contentId: string): Promise<RefreshRecommendation[]>

  // Get top performing content
  async getTopPerformingContent(params: {
    orgId: string;
    limit: number;
  }): Promise<ContentPerformance[]>
}
```

### UI Components

**File:** `components/content-strategy/ContentPerformanceTable.tsx`

**File:** `app/dashboard/content-strategy/performance/page.tsx`

**Layout:**
```
┌───────────────────────────────────────────────────────────┐
│ Content Performance Dashboard                              │
├───────────────────────────────────────────────────────────┤
│ Total Content: 45 │ Avg Citation Rate: 67% │ Trending ↑: 12│
├───────────────────────────────────────────────────────────┤
│ Content Title       │ Type      │ Citations │ Rate │ Trend │
├─────────────────────┼───────────┼───────────┼──────┼───────┤
│ Best SEO Tools 2025 │ Blog Post │ 23        │ 78%  │ ↑ +12%│
│ [View Details]      │           │           │      │       │
├─────────────────────┼───────────┼───────────┼──────┼───────┤
│ CMS Comparison Guide│ Guide     │ 18        │ 72%  │ → 0%  │
│ [View Details]      │           │           │      │       │
├─────────────────────┼───────────┼───────────┼──────┼───────┤
│ WordPress Tutorial  │ Tutorial  │ 8         │ 34%  │ ↓ -8% │
│ [Refresh Needed]    │           │           │      │⚠️     │
└─────────────────────┴───────────┴───────────┴──────┴───────┘
```

---

## Sprint 3: Topic Clustering (Days 10-14)

**Goal:** Automatically group queries by semantic similarity for better organization

### Feature Requirements

**Core Functionality:**
- Auto-cluster queries using embeddings (OpenAI or Claude)
- Generate topic labels using AI
- Manual topic assignment override
- Topic-level analytics (citations, trends, performance)
- Cross-topic insights
- Drill down from topic to individual queries

**Clustering Algorithm:**
```typescript
1. Generate embeddings for all queries (OpenAI text-embedding-3-small)
2. Apply k-means clustering (k = auto-detect using elbow method)
3. Generate topic labels using Claude based on query clusters
4. Calculate topic-level metrics (citations, avg position, etc.)
5. Identify trending topics (growth rate)
```

### Database Schema

```sql
-- Topics (semantic clusters of queries)
CREATE TABLE IF NOT EXISTS query_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  org_id UUID NOT NULL,

  -- Topic details
  name TEXT NOT NULL,
  description TEXT,
  emoji TEXT, -- Visual identifier
  color TEXT, -- Hex color for charts

  -- Auto-generated or manual
  is_auto_generated BOOLEAN DEFAULT true,
  cluster_method TEXT, -- 'kmeans', 'hierarchical', 'manual'

  -- Topic metrics
  query_count INTEGER DEFAULT 0,
  total_citations INTEGER DEFAULT 0,
  avg_citation_rate DECIMAL(5, 2),

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_org_topic_name UNIQUE (org_id, name)
);

CREATE INDEX idx_query_topics_org ON query_topics(org_id);

-- Query to topic mapping
CREATE TABLE IF NOT EXISTS query_topic_assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,
  topic_id UUID REFERENCES query_topics(id) ON DELETE CASCADE,

  -- Assignment details
  confidence_score DECIMAL(4, 3), -- 0-1 for auto-assignments
  is_manual BOOLEAN DEFAULT false,
  assigned_by UUID, -- User who manually assigned
  assigned_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_query_topic UNIQUE (query_id, topic_id)
);

CREATE INDEX idx_topic_assignments_query ON query_topic_assignments(query_id);
CREATE INDEX idx_topic_assignments_topic ON query_topic_assignments(topic_id);

-- Topic embeddings (for clustering)
CREATE TABLE IF NOT EXISTS query_embeddings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  query_id UUID REFERENCES llm_queries(id) ON DELETE CASCADE,

  -- Embedding data
  embedding_model TEXT NOT NULL, -- 'text-embedding-3-small', 'claude-embed', etc.
  embedding_vector VECTOR(1536), -- pgvector extension for similarity search

  -- Metadata
  created_at TIMESTAMP DEFAULT NOW(),

  CONSTRAINT unique_query_embedding UNIQUE (query_id, embedding_model)
);

CREATE INDEX idx_query_embeddings_query ON query_embeddings(query_id);
-- Vector similarity index (requires pgvector extension)
-- CREATE INDEX idx_query_embeddings_vector ON query_embeddings USING ivfflat (embedding_vector vector_cosine_ops);

-- Topic performance snapshots
CREATE TABLE IF NOT EXISTS topic_performance_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID REFERENCES query_topics(id) ON DELETE CASCADE,

  -- Performance metrics
  query_count INTEGER NOT NULL,
  total_citations INTEGER NOT NULL,
  avg_citation_rate DECIMAL(5, 2),
  trending_direction TEXT CHECK (trending_direction IN ('up', 'down', 'stable')),

  -- Snapshot metadata
  snapshot_date DATE NOT NULL,

  CONSTRAINT unique_topic_snapshot UNIQUE (topic_id, snapshot_date)
);

CREATE INDEX idx_topic_snapshots_topic ON topic_performance_snapshots(topic_id, snapshot_date DESC);
```

### Service Implementation

**File:** `lib/services/topic-clustering-service.ts`

**Key Methods:**
```typescript
class TopicClusteringService {
  // Generate embeddings for queries
  async generateEmbeddings(params: {
    queryIds: string[];
    model?: 'openai' | 'claude';
  }): Promise<QueryEmbedding[]>

  // Cluster queries using k-means
  async clusterQueries(params: {
    orgId: string;
    numClusters?: number; // Auto-detect if not provided
    method?: 'kmeans' | 'hierarchical';
  }): Promise<QueryTopic[]>

  // Generate topic label using AI
  async generateTopicLabel(queryTexts: string[]): Promise<{
    name: string;
    description: string;
    emoji: string;
  }>

  // Get topics with metrics
  async getTopicsWithMetrics(orgId: string): Promise<TopicWithMetrics[]>

  // Find similar queries (using embeddings)
  async findSimilarQueries(params: {
    queryId: string;
    limit?: number;
  }): Promise<SimilarQuery[]>

  // Manually assign query to topic
  async assignQueryToTopic(params: {
    queryId: string;
    topicId: string;
    userId: string;
  }): Promise<void>
}
```

**Note on pgvector:**
```typescript
// If pgvector extension is available, use it for fast similarity search
// Otherwise, fall back to in-memory cosine similarity calculation
async function findSimilarByEmbedding(embedding: number[], limit: number) {
  // With pgvector:
  const { data } = await supabase.rpc('match_queries', {
    query_embedding: embedding,
    match_threshold: 0.7,
    match_count: limit
  });

  // Without pgvector (fallback):
  const allEmbeddings = await getAllEmbeddings();
  const similarities = allEmbeddings.map(e => ({
    queryId: e.query_id,
    similarity: cosineSimilarity(embedding, e.embedding_vector)
  }));
  return similarities.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
}
```

### UI Components

**File:** `components/content-strategy/TopicClusters.tsx`

**File:** `app/dashboard/content-strategy/topics/page.tsx`

**Layout:**
```
┌─────────────────────────────────────────────────────────┐
│ Topic Clusters                    [Auto-Cluster Queries]│
├─────────────────────────────────────────────────────────┤
│ 🔧 SEO Tools (23 queries)         Citations: 156 │ ↑ +8%│
│    - best seo tools, top seo software, ...             │
│    [View Details] [Edit Topic]                         │
├─────────────────────────────────────────────────────────┤
│ 📝 Content Management (18 queries) Citations: 98 │ → 0% │
│    - cms comparison, wordpress vs webflow, ...         │
│    [View Details] [Edit Topic]                         │
├─────────────────────────────────────────────────────────┤
│ 📊 Analytics (12 queries)         Citations: 67  │ ↑ +12%│
│    - google analytics alternatives, ...                │
│    [View Details] [Edit Topic]                         │
└─────────────────────────────────────────────────────────┘
```

---

## Technical Decisions

### Embedding Model Selection

**🟡 CURRENT: No clustering/embeddings**

**🟢 BETTER: OpenAI text-embedding-3-small**
- Cost: $0.02 / 1M tokens (very cheap)
- Dimensions: 1536 (good balance)
- Performance: Fast, reliable
- Stack fit: ⭐⭐⭐⭐ Easy API integration

**🔵 BEST: Voyage AI embeddings**
- Specialized for semantic search
- Better quality for clustering
- Slightly more expensive
- Migration: Easy swap, same vector dimension

**Decision: Start with BETTER (OpenAI)**
- Proven, cheap, fast
- Can upgrade to BEST later if needed

---

### Clustering Method

**🟡 CURRENT: Manual tagging only**

**🟢 BETTER: K-means clustering**
- Simple, fast, interpretable
- Works well for 100-1000 queries
- Easy to implement
- Elbow method for optimal k

**🔵 BEST: Hierarchical clustering + HDBSCAN**
- Better for variable-density clusters
- Auto-detects number of clusters
- More robust to outliers
- Migration: Keep embeddings, swap algorithm

**Decision: Start with BETTER (k-means)**
- Simpler to explain to users
- Good enough for current scale
- Can enhance later

---

### Vector Storage

**🟡 CURRENT: No vector storage**

**🟢 BETTER: JSONB column in Supabase**
- No extension required
- Works immediately
- In-memory similarity calculation
- Good for <10k queries

**🔵 BEST: pgvector extension**
- Native vector similarity search
- Indexed lookups (fast)
- Scales to millions of vectors
- Migration: Enable extension, create index

**Decision: Start with BETTER (JSONB)**
- Works out of the box
- No Supabase config changes
- Can upgrade to pgvector when scale demands it
- Document upgrade path in code

---

## Success Metrics

### Sprint 1: Content Gap Analysis
- ✅ Identify 50+ content gaps
- ✅ Opportunity scores calculated accurately
- ✅ Content type suggestions make sense
- ✅ Export to CSV works

### Sprint 2: Content Performance Tracking
- ✅ Track 20+ content assets
- ✅ Citation rates calculate correctly
- ✅ Trend detection identifies decay
- ✅ Refresh recommendations are actionable

### Sprint 3: Topic Clustering
- ✅ Cluster queries into 5-10 meaningful topics
- ✅ Topic labels are descriptive and accurate
- ✅ Similar query search works well (<1s response)
- ✅ Manual topic assignment overrides work

---

## Dependencies

**Required:**
- Phase 14 Sprint 2 (Competitive Intelligence) - Provides competitor citation data
- Phase 14 Sprint 1 (Citation Tracking) - Provides historical citation data

**Optional but enhances:**
- OpenAI API key (for embeddings) - Can use Claude as fallback
- pgvector extension (for fast similarity search) - Can use in-memory as fallback

---

## File Structure

```
Phase 16 Files (~3,500 lines total):

Database:
├── supabase/migrations/
│   ├── 20251009160000_create_content_gaps.sql (300 lines)
│   ├── 20251009170000_create_content_assets.sql (350 lines)
│   └── 20251009180000_create_topic_clustering.sql (400 lines)

Services:
├── lib/services/
│   ├── content-gap-analyzer.ts (450 lines)
│   ├── content-performance-tracker.ts (500 lines)
│   └── topic-clustering-service.ts (550 lines)

Server Actions:
├── app/actions/
│   ├── content-gaps.ts (200 lines)
│   ├── content-performance.ts (180 lines)
│   └── topic-clustering.ts (220 lines)

UI Components:
├── components/content-strategy/
│   ├── ContentGapAnalysis.tsx (280 lines)
│   ├── ContentPerformanceTable.tsx (250 lines)
│   └── TopicClusters.tsx (320 lines)

Pages:
└── app/dashboard/content-strategy/
    ├── gaps/page.tsx (200 lines)
    ├── performance/page.tsx (180 lines)
    └── topics/page.tsx (220 lines)
```

---

## Next Steps

1. **Sprint 1 (Days 1-5):** Content Gap Analysis
2. **Sprint 2 (Days 6-9):** Content Performance Tracking
3. **Sprint 3 (Days 10-14):** Topic Clustering
4. **Polish & Testing (Day 15):** Integration testing, documentation

Ready to start Sprint 1: Content Gap Analysis?
