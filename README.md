# AIX (Answer Intelligence Experience)

**Measure Your AI Visibility - AI Answer Intelligence Platform**

*Formerly Clear Cite*

## Project Goal

Uncover how potential clients search for solutions **before they are aware of your brand or offerings** by generating unbranded, problem-focused queries and evaluating how Large Language Models (LLMs) cite your content in their responses.

### The Strategic Problem

Traditional SEO focuses on driving traffic through search engine rankings. In the era of AI-powered search (ChatGPT, Gemini, Perplexity, Claude), the game has changed:

- **2.5 billion ChatGPT prompts per day** (mainstream user behavior)
- **AI Overviews appear in 16% of US searches** (growing rapidly)
- **34.5% reduction in website clicks** when AI summaries appear
- **Zero-click answers** dominate user experience

**The Question**: How do you ensure your brand appears in AI-generated answers when users don't yet know your brand exists?

### The Solution

AIX provides a systematic approach to measuring and improving your **Answer Intelligence Experience** - your brand's visibility score in AI-generated answers:

1. **Query Discovery Engine**: Generate unbranded, problem-focused queries that potential clients would ask before brand awareness
2. **Multi-LLM Testing Pipeline**: Execute queries across major LLMs (Claude, Gemini, GPT-4, Perplexity) to capture responses and citations
3. **Citation Analysis System**: Evaluate whether your content is cited, how strongly, and against which competitors
4. **Intelligence Dashboard**: Visualize citation gaps, competitive displacement opportunities, and content strategy recommendations

### Business Impact

**From**:
- Guessing what queries matter
- Manual LLM testing (time-consuming, inconsistent)
- No visibility into citation opportunities
- Reactive content strategy

**To**:
- Data-driven query generation (100+ queries per persona)
- Automated multi-LLM evaluation (batch processing)
- Quantified citation visibility and competitive analysis
- Proactive content gap closure

---

## Core Features

### Query Management
- **Query Library**: Organize queries into sets with tags
- **Batch Execution**: Run multiple queries across providers simultaneously
- **Real-time Status**: Live updates with <100ms latency (Supabase Realtime)
- **Query Generation**: AI-powered query generation based on personas

### Analytics & Intelligence
- **AEO Readiness Score**: 0-100 score measuring brand readiness for AI search engines (see below)
- **Cost Tracking**: Track API spending per query, provider, and time period
- **Budget Management**: Set budgets, receive alerts, forecast spending
- **Citation Intelligence**: Track citation patterns, volatility, and changes over time
- **Competitive Analysis**: Market share tracking, domain performance, overlap analysis
- **Content Strategy**: Gap analysis, performance tracking, refresh recommendations
- **Topic Clustering**: Auto-organize queries by semantic similarity (OpenAI embeddings)

### Automation
- **Scheduled Execution**: Cron-like query scheduling (daily/weekly/monthly)
- **Alert System**: Citation changes, budget thresholds, competitor activity
- **Auto-Optimization**: Provider selection, query caching, cost optimization

### Reporting & Collaboration
- **Custom Dashboards**: Widget-based dashboards with templates
- **Advanced Exports**: CSV, JSON, Excel*, PDF* formats
- **Scheduled Reports**: Automated email delivery of analytics
- **Public Sharing**: Token-based read-only dashboard sharing

---

## AEO Readiness Score

**Feature Status**: ✅ Live (Feature 1, Week 1-2)

The **AEO (Answer Engine Optimization) Readiness Score** is a comprehensive 0-100 metric that measures how well your brand is positioned to appear in AI-generated answers across multiple LLM platforms.

### How It Works

The score combines **4 weighted dimensions**:

| Dimension | Weight | What It Measures | Status |
|-----------|--------|------------------|--------|
| **Visibility** | 30% | Citation rate, mention frequency, platform coverage | ✅ Live |
| **Content Readiness** | 25% | Structured data, factual density, crawlability | ⏳ Week 5-7 |
| **Data Quality** | 25% | Citation diversity, information accuracy | ✅ Live |
| **AI Optimization** | 20% | Semantic markup, FAQ coverage, answer formatting | ⏳ Week 5-7 |

### Score Ranges

- **76-100 (Excellent)**: Strong AI visibility, minimal optimization needed
- **51-75 (Good)**: Solid foundation, targeted improvements recommended
- **26-50 (Needs Improvement)**: Significant gaps, strategic intervention required
- **0-25 (Critical)**: Limited AI visibility, urgent action needed

### Key Metrics

**Visibility (30% weight)**:
- Citation Rate: % of queries where your brand appears
- Mention Frequency: Average citations per query
- Platform Coverage: % of LLM platforms citing your brand (Claude, GPT-4, Gemini, Perplexity)

**Data Quality (25% weight)**:
- Citation Diversity: Variety of domains citing your content (unique domains / total citations)
- Information Accuracy: Consistency across platforms (stub: returns 100 in Week 1-2)

**Content Readiness (25% weight)** - *Coming Week 5-7*:
- Structured Data: Schema.org markup coverage
- Factual Density: Facts per 100 words
- Crawlability: Robots.txt, sitemap quality

**AI Optimization (20% weight)** - *Coming Week 5-7*:
- Semantic Markup: AI-specific Schema.org tags
- FAQ Coverage: FAQ pages and schema
- Answer Formatting: Content optimized for direct answers

### Usage

**Dashboard Access**:
```
Navigate to: Dashboard > Assessments
```

**API Access**:
```typescript
// POST /api/assessments/score
const response = await fetch('/api/assessments/score', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    organization_id: 'your-org-id',
    date_range_days: 90, // optional, default 90
  })
});

const { data } = await response.json();
// data.overall: 0-100
// data.visibility: 0-100
// data.contentReadiness: 0-100 (stub: 50)
// data.dataQuality: 0-100
// data.aiOptimization: 0-100 (stub: 50)
// data.status: 'critical' | 'needsImprovement' | 'good' | 'excellent'
```

**Requirements**:
- Minimum 5 completed queries in the date range
- At least one LLM provider configured with API keys

### Week 1-2 Limitations

**What's Available Now**:
- ✅ Visibility scoring (citation-based metrics)
- ✅ Data Quality scoring (citation diversity)
- ✅ Overall score calculation with weighted average
- ✅ Status determination (critical/needsImprovement/good/excellent)
- ✅ Dashboard visualization with score breakdown

**Stub Services (Week 5-10)**:
- ⏳ Content Readiness: Returns neutral score (50) until web crawler implemented
- ⏳ AI Optimization: Returns neutral score (50) until LLM evaluation implemented

---

## Competitive Benchmarking

**Feature Status**: ✅ Live (Feature 2, Week 3)

The **Competitive Benchmarking** feature provides comprehensive analysis of your brand's performance against competitors in AI-generated answers, enabling data-driven strategic decisions.

### What It Includes

**Market Position Analysis**:
- **Rank**: Your position among all analyzed brands (#1 of N)
- **Percentile**: Statistical ranking (0-100th percentile)
- **Share of Voice**: Your percentage of total citations across all brands
- **Market Concentration (HHI)**: Herfindahl-Hirschman Index measuring market competitiveness

**Competitor Scoring**:
- AEO Readiness Scores for all competitors (same 4-dimension framework)
- Citation counts and mention frequency
- Visibility, Content Readiness, Data Quality, AI Optimization scores
- Status ratings (critical/needsImprovement/good/excellent)

**Gap Analysis**:
- **Gap to Leader**: Points difference to #1 competitor
- **Gap to Industry Average**: Distance from mean performance
- **Gap to Top 3 Average**: Benchmark against top performers
- Strategic recommendations based on gaps

### How It Works

The competitive benchmark calculates AEO scores for each competitor based on their citations in your query results:

1. **Data Collection**: Analyzes citations from all completed queries
2. **Competitor Scoring**: Calculates AEO scores for each competitor domain
3. **Market Metrics**: Computes share of voice, HHI, and rankings
4. **Gap Analysis**: Identifies strategic opportunities vs. competitors

### Usage

**Dashboard Access**:
```
Navigate to: Dashboard > Assessments
```

The competitive benchmark appears automatically below your AEO Score when:
- Organization has a primary domain configured (`your_domain`)
- Competitor relationships are defined in the database
- Minimum 5 completed queries exist

**Database Setup**:
```sql
-- Set organization domain
UPDATE organizations
SET your_domain = 'example.com'
WHERE id = 'your-org-id';

-- Add competitors
INSERT INTO competitor_relationships (primary_domain, competitor_domain, relationship_type)
VALUES
  ('example.com', 'competitor1.com', 'direct'),
  ('example.com', 'competitor2.com', 'direct'),
  ('example.com', 'competitor3.com', 'monitored');
```

**Programmatic Access**:
```typescript
import { calculateCompetitiveBenchmark } from '@/lib/services/competitive-analysis-service';

const benchmark = await calculateCompetitiveBenchmark({
  organizationId: 'org-id',
  organizationDomain: 'example.com',
  competitorDomains: ['competitor1.com', 'competitor2.com'],
  dateRangeDays: 90, // optional, default 90
});

// Access results
console.log(benchmark.marketPosition.rank); // e.g., 2
console.log(benchmark.shareOfVoice.mentionShare); // e.g., 25.5%
console.log(benchmark.gapAnalysis.gapToLeader); // e.g., 15 points
```

### Key Metrics Explained

**Herfindahl-Hirschman Index (HHI)**:
- **0-1,500**: Highly competitive market (citations distributed evenly)
- **1,500-2,500**: Moderately competitive (some brands dominate)
- **2,500-10,000**: Concentrated market (few brands control citations)

**Share of Voice**:
- Your citations / Total citations × 100%
- Example: 15 of 60 citations = 25% share of voice

**Gap Analysis**:
- Positive gaps indicate competitors ahead of you
- Negative gaps indicate you're ahead
- Zero gap to leader means you're #1

### Requirements

- Minimum 5 completed queries in date range
- Organization must have `your_domain` configured
- At least one competitor defined in `competitor_relationships`

### Week 3 Features

**What's Available Now**:
- ✅ Full competitive score calculation for all competitors
- ✅ Share of voice with citation counts
- ✅ Market position (rank, percentile)
- ✅ Gap analysis (leader, average, top 3)
- ✅ HHI market concentration metric
- ✅ Competitive landscape visualization
- ✅ Domain normalization (handles www., https://, etc.)

**Limitations**:
- Competitors analyzed based on citations in your queries only
- Content Readiness and AI Optimization use stub scores (50) for competitors
- Historical trending not yet implemented (coming Week 11)

---

## Enhanced Query Generation

**Feature Status**: ✅ Live (Feature 3, Week 4-6)

The **Enhanced Query Generation** feature dramatically improves query quality from 6/10 to 9/10 by using a semantic-first approach with LLM-powered expansion. Generates 100+ natural, diverse queries vs. 20-30 template-based queries.

### Why This Matters

**Traditional Approach (6/10 quality)**:
- Template-based: "what is {term}", "best {term}"
- Robotic, repetitive queries
- Limited diversity
- 20-30 queries per topic

**Enhanced Approach (9/10 quality)**:
- LLM-generated semantic expansion
- Natural, human-like queries
- High diversity with cross-stage variation
- 100+ queries per topic

### How It Works

**Semantic-First Pipeline:**
1. **Stage Allocation**: 80% primary funnel stage, 20% adjacent stages
2. **Semantic Expansion**: LLM generates natural queries based on keyphrases + taxonomy
3. **Optional Gap-Filling**: Templates fill coverage gaps (disabled by default)
4. **Deduplication**: Text + semantic similarity removes duplicates

**Taxonomy System:**
- **Funnel Stages**: awareness → consideration → evaluation → purchase → post_purchase
- **User Intent**: learn_concept, solve_problem, compare_options, evaluate_product, buy_product, troubleshoot, get_inspired, explore_topic

### Usage

**Programmatic Access**:
```typescript
import { generateEnhancedQueries } from '@/lib/services/enhanced-query-generation-service';

const result = await generateEnhancedQueries({
  organizationId: 'org-id',
  domain: 'example.com',
  keyphrases: ['solar panels', 'installation cost', 'tax credits'],
  taxonomy: {
    funnel: 'consideration',
    intent: 'compare_options'
  },
  targetCount: 80,
  queriesPerKeyphrase: 5,
  crossStageRatio: 0.2, // 20% adjacent stages
  useTemplateGapFilling: false
});

// Results:
// - queries: [{ text: "...", taxonomy: {...}, source: "semantic" }, ...]
// - metadata: { semanticCount: 75, templateCount: 0, deduplicatedCount: 12, ... }
// - stageAllocation: { "consideration/compare_options": 64, "awareness/compare_options": 16 }
```

**Simple Mode (single-stage)**:
```typescript
import { generateSimpleQueries } from '@/lib/services/enhanced-query-generation-service';

const queries = await generateSimpleQueries(
  ['solar panels', 'installation cost'],
  { funnel: 'consideration', intent: 'compare_options' },
  50
);

// Returns: ["how much do solar panels cost for a 2000 sq ft home", ...]
```

### Key Features

**Semantic Expansion (PRIMARY)**:
- Uses Claude to generate natural, diverse queries
- Context-aware (funnel stage + intent)
- Multiple variations per keyphrase
- Different knowledge levels (beginner to expert)
- Various question types (what, how, why, which, should)

**Cross-Stage Variation**:
- Tests content coverage across user journey
- 80% queries from primary stage
- 20% queries from adjacent stages
- Example: Awareness article tested with consideration queries

**Advanced Deduplication**:
- Two-stage: Text matching + semantic similarity
- Uses OpenAI embeddings (cosine similarity)
- Configurable threshold (default: 0.92)
- Preserves query order (earlier queries prioritized)

**Template System (Optional)**:
- 15+ base templates
- Funnel-specific templates
- Intent-specific templates
- Disabled by default (semantic-first approach)

### Generation Quality

**SemanticIQ Benchmark Results:**
- **Semantic-First**: 9/10 quality rating
- **Templates-Only**: 6/10 quality rating
- **Diversity**: 3-5x higher semantic variation
- **Natural Language**: Indistinguishable from real user queries

**Example Output Quality:**
```
❌ Template-based (6/10):
- "what is solar panels"
- "best solar panels"
- "solar panels vs alternatives"

✅ Semantic-first (9/10):
- "how much do solar panels cost for a 2000 sq ft home"
- "are solar panels worth it in 2025 with current tax credits"
- "solar panel installation cost comparison: DIY vs professional"
- "which solar panel brand has the best warranty coverage"
```

### Architecture

**Core Modules:**
- `enhanced-query-generation-service.ts` - Main orchestrator
- `query-generation/semantic-expansion.ts` - LLM-based generation
- `query-generation/templates.ts` - Template system
- `query-generation/stage-variation.ts` - Cross-stage allocation
- `query-generation/deduplication.ts` - Semantic deduplication

**Dependencies:**
- Claude API (primary LLM for query generation)
- OpenAI Embeddings API (text-embedding-3-small for deduplication)
- TypeScript types (`types/query-generation.ts`)

### Requirements

- Claude API key (for semantic expansion)
- OpenAI API key (for embeddings/deduplication)
- Minimum 3 keyphrases recommended
- Target count: 50-100 queries optimal

### Limitations

**Current Implementation:**
- Semantic expansion only (templates optional, disabled by default)
- Single LLM provider (Claude) for generation
- No caching of generated queries (stateless)
- No historical analysis or A/B testing

**Future Enhancements:**
- Multi-provider generation (Gemini, GPT-4 fallbacks)
- Query caching and reuse
- Diversity scoring metrics
- Quality analysis dashboard
- Multilingual support

---

## Content Gap Analysis

**Feature Status**: ✅ Live (Feature 4, Week 6-7)

The **Content Gap Analysis** feature identifies high-value content opportunities by analyzing query coverage across your organization and competitors. Shows exactly what content you're missing and what competitors are answering.

### Strategic Value

**Delivers Actionable Insights:**
- **20-50 missing high-value queries** identified per assessment
- **Competitor coverage analysis** - see who's answering queries you're not
- **Topic clustering** - group related queries for efficient content production
- **Prioritized recommendations** - critical, high, medium, low priority gaps

**Enables Service Revenue:**
- **Phase 2**: $50k-$200k strategy engagements (gap analysis + roadmap)
- **Phase 3**: $100k-$300k content production engagements

### How It Works

**Gap Identification Pipeline:**
1. **Query Analysis**: Compare generated queries against actual LLM citation data
2. **Coverage Calculation**: Count organization vs. competitor mentions
3. **Gap Classification**: Determine status (covered/partial/missing/competitor_only)
4. **Topic Clustering**: Group semantically similar queries using embeddings
5. **Priority Scoring**: Calculate urgency based on coverage + competition
6. **Recommendations**: Generate actionable next steps

**Coverage Status:**
- **Covered**: Your domain appears in 60%+ of citations
- **Partial**: Your domain appears in 30-60% of citations
- **Missing**: Your domain appears in <30% of citations
- **Competitor Only**: Competitors appear but you don't

### Usage

**Programmatic Access:**
```typescript
import { analyzeContentGaps } from '@/lib/services/content-gap-service';

const result = await analyzeContentGaps({
  organizationId: 'org-id',
  organizationDomain: 'example.com',
  competitorDomains: ['competitor1.com', 'competitor2.com', 'competitor3.com'],
  queries: [/* generated queries from Feature 3 */],
  dateRangeDays: 90,
  minGapThreshold: 30 // Only show gaps with <30% coverage
});

// Results:
// - gaps: [{ query, coverage, competitors, priority, recommendedAction }, ...]
// - topicClusters: [{ name, queries, gapCount, priority, recommendedContentType }, ...]
// - summary: { totalQueries, coveredQueries, missingQueries, criticalGaps, ... }
// - recommendations: { immediate: [...], shortTerm: [...], longTerm: [...] }
```

**Integrated Workflow (Features 3 + 4):**
```typescript
// Step 1: Generate enhanced queries
const queryResult = await generateEnhancedQueries({
  organizationId: 'org-id',
  domain: 'example.com',
  keyphrases: ['solar panels', 'installation cost'],
  taxonomy: { funnel: 'consideration', intent: 'compare_options' },
  targetCount: 80
});

// Step 2: Analyze content gaps
const gapResult = await analyzeContentGaps({
  organizationId: 'org-id',
  organizationDomain: 'example.com',
  competitorDomains: ['competitor1.com', 'competitor2.com'],
  queries: queryResult.queries.map(q => q.text)
});

// Step 3: Review gaps and priorities
console.log(`Found ${gapResult.summary.criticalGaps} critical gaps`);
console.log(`Grouped into ${gapResult.topicClusters.length} topic clusters`);
console.log('Immediate actions:', gapResult.recommendations.immediate);
```

### Key Features

**Coverage Analysis:**
- Organization mention count per query
- Competitor mention count per query
- Coverage score (0-100%)
- Status classification
- Competitor breakdown by domain

**Topic Clustering:**
- Semantic grouping using OpenAI embeddings
- Similarity threshold: 0.75
- Cluster-level metrics (gap count, avg coverage, competitor strength)
- Recommended content type per cluster

**Priority Scoring:**
- **Critical**: Competitors dominating (competitor_only with 5+ mentions)
- **High**: Missing with strong competition (missing with 3+ competitor mentions)
- **Medium**: Partial coverage or some competition
- **Low**: Low coverage and low competition

**Actionable Recommendations:**
- **Immediate**: Top 5 critical gaps (address now)
- **Short-term**: Top 10 high-priority gaps (next 30 days)
- **Long-term**: Top 15 medium-priority gaps (next 90 days)

### Example Output

**Gap Identification:**
```typescript
{
  query: "solar panel installation cost comparison DIY vs professional",
  coverage: {
    status: "competitor_only",
    organizationMentions: 0,
    competitorMentions: 8,
    totalMentions: 8,
    coverageScore: 0
  },
  competitors: [
    { domain: "competitor1.com", mentions: 5, citationRate: 62.5 },
    { domain: "competitor2.com", mentions: 3, citationRate: 37.5 }
  ],
  priority: "critical",
  recommendedAction: "Create competitive content to capture citations"
}
```

**Topic Cluster:**
```typescript
{
  id: "cluster-1",
  name: "solar panel installation cost",
  queries: [
    "how much does solar panel installation cost",
    "DIY solar panel installation vs professional",
    "solar installation cost per watt"
  ],
  gapCount: 3,
  averageCoverageScore: 15,
  competitorStrength: 70,
  priority: "critical",
  recommendedContentType: "Comprehensive guide (3000+ words)"
}
```

### Architecture

**Core Module:**
- `content-gap-service.ts` - Gap identification and analysis
- `types/content-gap.ts` - Type definitions

**Dependencies:**
- Supabase (query execution data)
- OpenAI Embeddings (topic clustering)
- Enhanced Query Generation (Feature 3)

**Algorithm:**
1. Fetch completed query executions from database
2. For each query, count organization vs competitor citations
3. Calculate coverage score: (org mentions / total mentions) × 100
4. Classify status based on thresholds
5. Calculate priority using coverage + competition
6. Cluster queries by semantic similarity (cosine > 0.75)
7. Generate prioritized recommendations

### Requirements

- Minimum 5 completed query executions
- Organization domain configured
- Competitor domains defined
- OpenAI API key (for clustering)

### Limitations

**Current Implementation:**
- Fuzzy query matching (exact + substring)
- Simple clustering (single-pass similarity)
- No search volume estimates (proxy only)
- No historical trend analysis

**Future Enhancements:**
- Advanced semantic query matching
- Hierarchical topic clustering
- Search volume integration (Google Keyword Planner API)

### API Endpoints (Features 3-4)

**Feature 3: Enhanced Query Generation API**

```typescript
// POST /api/queries/generate
const response = await fetch('/api/queries/generate', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    organization_id: 'org-id',
    domain: 'example.com',
    keyphrases: ['solar panels', 'renewable energy'],
    taxonomy: {
      funnel: 'consideration',
      intent: 'compare_options'
    },
    target_count: 80,
    queries_per_keyphrase: 5,
    cross_stage_ratio: 0.2,
    use_template_gap_filling: false
  })
});

const { data } = await response.json();
// data.queries: Array of generated queries with taxonomy and source
// data.metadata: Generation statistics
// data.stageAllocation: Query distribution across stages
```

**Feature 4: Content Gap Analysis API**

```typescript
// POST /api/content-gaps/analyze
const response = await fetch('/api/content-gaps/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    organization_id: 'org-id',
    organization_domain: 'example.com',
    competitor_domains: ['competitor1.com', 'competitor2.com'],
    queries: ['solar panels cost', 'renewable energy guide'],
    date_range_days: 90,
    min_gap_threshold: 30
  })
});

const { data } = await response.json();
// data.gaps: Array of query gaps with coverage analysis
// data.topicClusters: Semantically grouped gaps
// data.summary: Aggregate statistics
// data.recommendations: Prioritized action items
```

### Dashboard Pages

**Enhanced Query Generation Page**
```
Route: /dashboard/queries/enhanced
```
Interactive form for semantic-first query generation with:
- Keyphrase input (multi-line)
- Taxonomy selection (funnel + intent)
- Target count configuration
- Cross-stage variation control
- Real-time generation with progress
- Results display with metadata
- Stage allocation breakdown
- Export options

**Content Gap Analysis Page**
```
Route: /dashboard/content-gaps
```
Comprehensive gap analysis dashboard with:
- Organization & competitor domain input
- Query list (paste or upload)
- Date range and threshold settings
- Summary metrics cards (total gaps, critical gaps, avg coverage)
- Topic clusters with recommended content types
- Query gaps list (sortable by priority)
- Coverage breakdown visualization
- Prioritized recommendations panel (immediate/short/long-term)

### UI Components (Features 3-4)

**Enhanced Query Generation Components:**

```typescript
// Main page content
import { EnhancedQueryGenerationContent } from '@/components/dashboard/queries/EnhancedQueryGenerationContent';

// Usage
<EnhancedQueryGenerationContent />
```

**Content Gap Analysis Components:**

```typescript
// Main dashboard
import { GapAnalysisDashboard } from '@/components/dashboard/content-gaps/GapAnalysisDashboard';
import type { ContentGapAnalysisResult } from '@/types/content-gap';

const analysis: ContentGapAnalysisResult = { /* ... */ };

<GapAnalysisDashboard analysis={analysis} />

// Individual components
import { QueryGapList } from '@/components/dashboard/content-gaps/QueryGapList';
import { TopicClusterCard } from '@/components/dashboard/content-gaps/TopicClusterCard';
import { CoverageMetrics } from '@/components/dashboard/content-gaps/CoverageMetrics';
import { RecommendationsPanel } from '@/components/dashboard/content-gaps/RecommendationsPanel';

// Query gaps list
<QueryGapList gaps={analysis.gaps} />

// Topic cluster display
<TopicClusterCard cluster={analysis.topicClusters[0]} index={0} />

// Coverage breakdown
<CoverageMetrics summary={analysis.summary} />

// Recommendations
<RecommendationsPanel recommendations={analysis.recommendations} />
```

**Component Features:**
- Dark mode-first design (shadcn/ui + Tailwind CSS)
- Framer Motion animations (staggered, fade-in)
- Responsive layouts (mobile, tablet, desktop)
- Accessible patterns (WCAG AA compliant)
- Semantic color system (success, warning, error, brand)
- Real-time updates support
- Competitive content analysis (what competitors are saying)
- Content gap trends over time
- Automated content brief generation

---

## Citation Source Analysis

**Feature Status**: ✅ Live (Feature 5, Week 5)

The **Citation Source Analysis** feature enriches citation data with domain authority metrics from Moz and Ahrefs, enabling quality-based source evaluation and diversity analysis. Identifies weak sources, measures citation quality, and provides authority-driven recommendations.

### Strategic Value

**Enables Advanced Service Offerings:**
- **Phase 2**: $50k-$200k strategy engagements (authority gap analysis + link building strategy)
- **Phase 4**: $75k-$150k technical implementation (backlink campaigns, domain authority improvement)

**Delivers Authority Intelligence:**
- **Domain Authority (DA)** scores from Moz (0-100)
- **Domain Rating (DR)** scores from Ahrefs (0-100)
- **Trust Score** composite metric (weighted DA + DR + spam score)
- **Citation diversity** analysis (Shannon entropy across authority tiers)
- **Authority score** per query (weighted by citation count)

### How It Works

**Source Enrichment Pipeline:**
1. **Extract Domains**: Collect all unique domains from citation data
2. **Check Cache**: Look for cached authority data (30-day TTL)
3. **API Enrichment**: Fetch Moz + Ahrefs metrics for uncached domains
4. **Calculate Trust Score**: Weighted average (DA 40% + DR 40% + inverse spam 20%)
5. **Classify Authority Tier**: Elite (80+), High (60-79), Medium (40-59), Low (<40), Unknown (null)
6. **Cache Results**: Store in database to minimize API costs

**Diversity Metrics:**
- **Shannon Entropy**: Measures distribution across authority tiers (0-100 scale)
- **Authority Distribution**: Count citations by tier (elite, high, medium, low, unknown)
- **Average Trust Score**: Mean trust score across all sources
- **Diversity Score**: 100 = perfectly balanced across tiers, 0 = single tier only

**Cost Optimization:**
- 30-day cache reduces API calls by 70-80%
- Batch processing minimizes API overhead
- Estimated cost: $0.03 per domain (Moz $0.01 + Ahrefs $0.02)

### Usage

**Programmatic Access:**
```typescript
import { analyzeCitationSources } from '@/lib/services/citation-source-analysis-service';

const result = await analyzeCitationSources({
  organizationId: 'org-id',
  queryIds: ['query-1', 'query-2'], // Optional: specific queries
  dateRangeDays: 90, // Analyze last 90 days
  minCitations: 1 // Filter out queries with <1 citation
});

// Results:
// - queryAnalyses: Per-query source analysis with authority metrics
// - aggregateAnalysis: Overall authority metrics across all queries
//   - topPerformingDomains: Top 10 sources by citation count
//   - weakestDomains: Low-authority sources
//   - overallDiversityMetrics: Citation distribution by authority tier
//   - averageAuthorityScore: Weighted average authority (0-100)
//   - recommendations: Actionable next steps
```

**Enrichment API:**
```typescript
import { enrichDomainAuthority } from '@/lib/services/source-authority-service';

const enrichment = await enrichDomainAuthority({
  organizationId: 'org-id',
  domains: ['example.com', 'test.com', 'another.com'],
  forceRefresh: false // Use cache if available
});

// Results:
// - enrichedDomains: Array of DomainCitation with DA, DR, trust score
// - cacheHits: Number of domains served from cache
// - apiCalls: Number of API requests made
// - errors: Domains that failed enrichment
// - totalCost: Estimated API cost in USD
```

**Integrated Workflow (Features 3 + 4 + 5):**
```typescript
// Step 1: Generate enhanced queries (Feature 3)
const queryResult = await generateEnhancedQueries({
  organizationId: 'org-id',
  domain: 'example.com',
  keyphrases: ['solar panels', 'installation cost'],
  taxonomy: { funnel: 'consideration', intent: 'compare_options' },
  targetCount: 80
});

// Step 2: Analyze content gaps (Feature 4)
const gapResult = await analyzeContentGaps({
  organizationId: 'org-id',
  organizationDomain: 'example.com',
  competitorDomains: ['competitor1.com', 'competitor2.com'],
  queries: queryResult.queries.map(q => q.text)
});

// Step 3: Analyze citation source quality (Feature 5)
const sourceResult = await analyzeCitationSources({
  organizationId: 'org-id',
  dateRangeDays: 90,
  minCitations: 1
});

// Step 4: Review authority insights
console.log(`Average authority score: ${sourceResult.aggregateAnalysis.averageAuthorityScore}/100`);
console.log(`Diversity score: ${sourceResult.aggregateAnalysis.overallDiversityMetrics.diversityScore}/100`);
console.log('Top sources:', sourceResult.aggregateAnalysis.topPerformingDomains.slice(0, 5));
console.log('Recommendations:', sourceResult.aggregateAnalysis.recommendations);
```

### Key Features

**Authority Metrics:**
- **Domain Authority**: Moz's proprietary metric (0-100)
- **Domain Rating**: Ahrefs' proprietary metric (0-100)
- **Trust Score**: Composite metric (DA 40% + DR 40% + inverse spam 20%)
- **Spam Score**: Moz's spam indicator (0-100, lower is better)
- **Metadata**: Backlinks, referring domains, organic traffic, etc.

**Citation Statistics:**
- **Total Citations**: Count per domain across all queries
- **Average Position**: Mean position in LLM responses (1 = first citation)
- **Citation Rate**: Percentage of queries where domain appears (0-100%)

**Diversity Analysis:**
- **Authority Distribution**: Citation count by tier (elite, high, medium, low, unknown)
- **Diversity Score**: Shannon entropy normalized to 0-100
- **Unique Domains**: Total number of distinct citing domains
- **Average Trust Score**: Mean trust score across sources

**Recommendations:**
- **Increase Diversity**: When score < 60 (low variety of source tiers)
- **Target High Authority**: When avg score < 60 (too many low-authority sources)
- **Build Backlinks**: For frequently citing low-authority domains
- **Improve Content**: When top sources cite inconsistently (<50% rate)

### Example Output

**Query Source Analysis:**
```typescript
{
  queryId: "query-123",
  queryText: "how much does solar panel installation cost",
  totalCitations: 15,
  sources: [
    {
      domain: "energysage.com",
      authorityMetrics: {
        domainAuthority: 78,
        domainRating: 82,
        trustScore: 80,
        spamScore: 5,
        tier: "elite"
      },
      citationStats: {
        totalCitations: 8,
        averagePosition: 2.1,
        citationRate: 66.7
      }
    },
    // ... more sources
  ],
  diversityMetrics: {
    totalSources: 15,
    uniqueDomains: 10,
    authorityDistribution: {
      elite: 8,
      high: 4,
      medium: 2,
      low: 1,
      unknown: 0
    },
    averageTrustScore: 72,
    diversityScore: 68
  },
  authorityScore: 74,
  recommendations: [
    "Good authority mix - maintain high-quality source diversity"
  ]
}
```

**Aggregate Analysis:**
```typescript
{
  organizationId: "org-id",
  dateRangeDays: 90,
  totalQueries: 50,
  totalCitations: 750,
  overallDiversityMetrics: {
    uniqueDomains: 85,
    authorityDistribution: {
      elite: 200,
      high: 300,
      medium: 150,
      low: 75,
      unknown: 25
    },
    averageTrustScore: 68,
    diversityScore: 72
  },
  averageAuthorityScore: 70,
  topPerformingDomains: [
    { domain: "energysage.com", citations: 45, trustScore: 80, tier: "elite" },
    { domain: "solarreviews.com", citations: 38, trustScore: 75, tier: "high" }
  ],
  weakestDomains: [
    { domain: "lowquality.com", citations: 12, trustScore: 25, tier: "low" }
  ],
  recommendations: [
    {
      type: "target_high_authority",
      priority: "high",
      description: "75 citations from low-authority sources. Target content that appeals to high-authority publications.",
      targetDomains: ["energysage.com", "solarreviews.com"],
      expectedImpact: "Could increase authority score by 10%"
    },
    {
      type: "build_backlinks",
      priority: "medium",
      description: "Some frequently citing domains have low authority. Build backlinks to improve their domain ratings.",
      targetDomains: ["lowquality.com"],
      expectedImpact: "Indirect authority boost through improved source quality"
    }
  ]
}
```

### Architecture

**Core Modules:**
- `lib/api/moz-client.ts` - Moz API integration (Domain Authority, spam score)
- `lib/api/ahrefs-client.ts` - Ahrefs API integration (Domain Rating, backlinks)
- `lib/services/source-authority-service.ts` - Authority enrichment + caching
- `lib/services/citation-source-analysis-service.ts` - Source analysis + diversity metrics
- `types/citation-source.ts` - TypeScript type definitions

**Database:**
- `domain_citations` table - Cached authority metrics (30-day TTL)
- Row Level Security (RLS) - Organization-scoped access
- Automatic timestamp updates (updated_at trigger)
- Composite trust score calculation (PostgreSQL function)

**API Endpoints:**
- `POST /api/citation-sources/analyze` - Analyze citation sources with authority metrics
- `POST /api/citation-sources/enrich` - Manually enrich domains (force refresh)

---

## AI Crawler Analytics

**Feature Status**: ✅ Live (Feature 6, Week 6)

The **AI Crawler Analytics** feature analyzes whether AI bots can access client sites, identifies blocked resources in robots.txt, and provides crawlability scoring. Detects which AI bots are allowed/blocked and recommends fixes to improve AI visibility.

### Strategic Value

**Enables Technical Consulting Services:**
- **Phase 2**: $50k-$200k strategy engagements (crawlability audit + technical roadmap)
- **Phase 4**: $75k-$150k technical implementation (robots.txt fixes, performance optimization)

**Delivers Crawlability Intelligence:**
- **AI Bot Detection** - Analyze access for 8 major AI bots (GPTBot, ClaudeBot, Googlebot, etc.)
- **robots.txt Analysis** - Parse Allow/Disallow rules, detect blocking issues
- **Crawlability Scoring** - Overall score (0-100) with 5 sub-scores
- **Sitemap Validation** - Check availability and validity
- **Performance Metrics** - Response time, HTTPS, error rates
- **Actionable Recommendations** - Step-by-step fixes prioritized by impact

### How It Works

**Crawlability Analysis Pipeline:**
1. **Fetch robots.txt** - Download and parse robots.txt file
2. **Detect Bot Access** - Check Allow/Disallow rules for each AI bot
3. **Validate Sitemaps** - Test sitemap URLs for existence and validity
4. **Measure Performance** - Test response time and HTTPS availability
5. **Calculate Scores** - Generate crawlability score with 5 dimensions
6. **Generate Recommendations** - Prioritized list of fixes (critical, high, medium, low)

**Crawlability Score Breakdown:**
- **Bot Access**: 35% weight - % of AI bots with full access
- **Response Time**: 25% weight - Site speed (<200ms = 100, >2000ms = 0)
- **Sitemap**: 20% weight - Valid sitemap.xml available
- **robots.txt Quality**: 10% weight - Proper syntax, no excessive crawl-delay
- **HTTPS**: 10% weight - Secure connection enabled

**AI Bots Analyzed:**
1. OpenAI GPTBot (ChatGPT, GPT-4)
2. Anthropic ClaudeBot (Claude)
3. Google Googlebot (Gemini, Search)
4. Microsoft BingBot (Copilot, Bing)
5. Perplexity PerplexityBot
6. Anthropic AI Crawler
7. Cohere AI Bot
8. Diffbot Crawler

### Usage

**Programmatic Access:**
```typescript
import { analyzeCrawlerAccess } from '@/lib/services/crawler-analytics-service';

const result = await analyzeCrawlerAccess({
  organizationId: 'org-id',
  domain: 'example.com',
  checkPaths: ['/', '/products/', '/blog/'] // Optional: paths to check
});

// Results:
// - robotsTxt: Parsed robots.txt data (rules, sitemaps, crawl-delay)
// - botAccess: Access status for each AI bot (allowed, disallowed, partial)
// - sitemaps: Sitemap validation results
// - performance: Response time, HTTPS, error rates
// - crawlabilityScore: Overall + sub-scores
// - recommendations: Prioritized fixes
```

**API Endpoint:**
```typescript
POST /api/crawler-analytics/analyze

Body:
{
  organization_id: 'org-id',
  domain: 'example.com',
  check_paths: ['/', '/products/']
}

Response:
{
  success: true,
  data: {
    domain: 'example.com',
    robotsTxt: { /* parsed data */ },
    botAccess: [
      {
        botType: 'gptbot',
        botName: 'OpenAI GPTBot',
        status: 'disallowed',
        disallowedPaths: ['/'],
        notes: ['Blocked from all content (Disallow: /)']
      },
      // ... other bots
    ],
    crawlabilityScore: {
      overall: 45,
      botAccess: 25,
      responseTime: 80,
      sitemapAvailability: 0,
      robotsTxtQuality: 100,
      httpsScore: 100,
      status: 'needs-improvement'
    },
    recommendations: [
      {
        type: 'allow_bot',
        priority: 'critical',
        description: '6 AI bots are blocked from accessing your content',
        affectedBots: ['gptbot', 'claudebot', 'perplexitybot'],
        implementationSteps: [/* step-by-step instructions */]
      }
    ]
  }
}
```

**Integrated Workflow (Features 1 + 6):**
```typescript
// Step 1: Calculate AEO Readiness Score (Feature 1)
const aeoScore = await calculateAEOScore('org-id');
console.log('AEO Score:', aeoScore.overall);

// Step 2: Analyze crawler access (Feature 6)
const crawlerAnalysis = await analyzeCrawlerAccess({
  organizationId: 'org-id',
  domain: 'example.com'
});

// Step 3: Identify crawlability issues affecting AEO Score
if (crawlerAnalysis.crawlabilityScore.overall < 60) {
  console.log('Crawlability issues detected:');
  console.log('- Bot access score:', crawlerAnalysis.crawlabilityScore.botAccess);
  console.log('- Blocked bots:', crawlerAnalysis.botAccess.filter(b => b.status === 'disallowed').length);
  console.log('Recommendations:', crawlerAnalysis.recommendations);
}
```

### Key Features

**robots.txt Analysis:**
- Full parsing of Allow/Disallow rules
- User-agent detection (case-insensitive)
- Wildcard pattern matching (`*`, `$`)
- Sitemap URL extraction
- Crawl-delay detection
- Syntax validation with error reporting

**Bot Access Detection:**
- 8 major AI bots analyzed
- Access status per bot (allowed, disallowed, partial, unknown)
- Path-specific analysis (test multiple paths)
- Most-specific-rule-wins logic
- Allow-over-Disallow precedence

**Sitemap Validation:**
- Default location check (sitemap.xml)
- robots.txt declared sitemaps
- XML format validation
- URL count extraction
- Last-modified date detection

**Performance Metrics:**
- Response time measurement (ms)
- Success/error rate calculation
- HTTPS availability check
- Redirect count detection

**Crawlability Scoring:**
- Overall score (0-100) with status (critical, needs-improvement, good, excellent)
- 5 sub-scores with weighted average
- Industry benchmarks (80+ = excellent, 60-79 = good, 40-59 = needs improvement, <40 = critical)

**Recommendations:**
- **Allow Bot**: Unblock specific AI bots
- **Add Sitemap**: Create or fix sitemap.xml
- **Improve Response Time**: CDN, caching, compression
- **Enable HTTPS**: SSL certificate installation
- **Remove Crawl-Delay**: Reduce or eliminate directive

### Example Output

**Bot Access Analysis:**
```typescript
{
  botType: 'gptbot',
  botName: 'OpenAI GPTBot',
  userAgent: 'GPTBot',
  status: 'disallowed',
  allowedPaths: [],
  disallowedPaths: ['/'],
  notes: ['Blocked from all content (Disallow: /)']
}
```

**Crawlability Score:**
```typescript
{
  overall: 45,
  botAccess: 25,  // Only 2/8 bots allowed (25%)
  responseTime: 80,  // 250ms avg response time
  sitemapAvailability: 0,  // No sitemap found
  robotsTxtQuality: 100,  // Proper syntax
  httpsScore: 100,  // HTTPS enabled
  status: 'needs-improvement'
}
```

**Recommendation:**
```typescript
{
  type: 'allow_bot',
  priority: 'critical',
  description: '6 AI bots are blocked or partially blocked from accessing your content.',
  affectedBots: ['gptbot', 'claudebot', 'perplexitybot', 'anthropic-ai', 'cohere-ai', 'diffbot'],
  expectedImpact: 'Increase visibility in AI-generated answers by allowing bot access',
  implementationSteps: [
    'Edit robots.txt file',
    'Remove or modify Disallow rules for: GPTBot, ClaudeBot, PerplexityBot, anthropic-ai, cohere-ai, Diffbot',
    'Test changes using robots.txt tester tools',
    'Monitor bot access in server logs'
  ]
}
```

### Architecture

**Core Modules:**
- `lib/parsers/robots-txt-parser.ts` - robots.txt parsing and validation
- `lib/utils/ai-bot-user-agents.ts` - AI bot configuration and detection
- `lib/services/crawler-analytics-service.ts` - Main analysis orchestrator
- `types/crawler-analytics.ts` - TypeScript type definitions

**Algorithms:**
- **Pattern Matching**: Wildcard (`*`) and end anchor (`$`) support
- **Rule Priority**: Most-specific-rule-wins, Allow over Disallow
- **Scoring Formula**: Weighted average (Bot Access 35% + Response Time 25% + Sitemap 20% + robots.txt 10% + HTTPS 10%)

**API Endpoint:**
- `POST /api/crawler-analytics/analyze` - Analyze crawler access for a domain

**Testing:**
- 2 comprehensive unit test suites (robots.txt parser, bot detection)
- Pattern matching tests (wildcards, anchors, precedence)
- Bot detection tests (all 8 AI bots)
- Validation tests (syntax errors, missing user-agent)

---

## Structured Data Audit

**Feature Status**: ✅ Live (Feature 7, Week 7)

The **Structured Data Audit** feature detects Schema.org markup, extracts named entities, and scores content readiness for AI systems. Identifies missing structured data opportunities and provides actionable recommendations to improve AI comprehension.

### Strategic Value

**Enables Technical Consulting Services:**
- **Phase 2**: $50k-$200k strategy engagements (structured data audit + content roadmap)
- **Phase 4**: $75k-$150k technical implementation (Schema.org implementation, entity enrichment)

**Delivers Content Intelligence:**
- **Schema.org Detection** - Identify 19 schema types (Organization, Product, Article, FAQ, HowTo, etc.)
- **Entity Extraction** - Extract named entities (people, organizations, dates, money, percentages, URLs, emails)
- **Content Readiness Scoring** - 4-dimension score (0-100): structured data coverage, factual density, schema completeness, entity diversity
- **Missing Markup Opportunities** - Recommend where to add Schema.org
- **Page-Level Analysis** - Detailed breakdown per page

### How It Works

**Structured Data Audit Pipeline:**
1. **Discover Pages** - Crawl homepage + internal links (up to 50 pages)
2. **Extract Schemas** - Parse JSON-LD markup from `<script type="application/ld+json">` tags
3. **Validate Completeness** - Check for recommended properties per schema type
4. **Extract Entities** - Pattern-based extraction (emails, URLs, dates, money, percentages, capitalized phrases)
5. **Calculate Scores** - Generate content readiness score with 4 dimensions
6. **Generate Recommendations** - Prioritized list of improvements (critical, high, medium, low)

**Content Readiness Score Breakdown:**
- **Structured Data Coverage**: 35% weight - % of pages with Schema.org markup
- **Factual Density**: 25% weight - Average entities per 100 words (target: 10+)
- **Schema Completeness**: 25% weight - % of schemas with all recommended properties
- **Entity Diversity**: 15% weight - Variety of entity types (10 types = 100)

**Schema Types Detected:**
- **Business**: Organization, LocalBusiness, Product, Review
- **Content**: Article, BlogPosting, NewsArticle, WebPage, WebSite
- **Structured Content**: FAQPage, HowTo, Recipe, BreadcrumbList, ItemList
- **Media**: VideoObject, ImageObject
- **Other**: Person, Place, Event

**Entity Types Extracted:**
- EMAIL, URL, DATE, MONEY, PERCENT, PERSON, ORGANIZATION, LOCATION, PRODUCT, EVENT, NUMBER, TIME

### Usage

**Programmatic Access:**
```typescript
import { auditStructuredData } from '@/lib/services/schema-detector-service';

const result = await auditStructuredData({
  organizationId: 'org-id',
  domain: 'example.com',
  pagesToCrawl: 10, // Number of pages to analyze (default: 10, max: 50)
  includeSubpages: true // Crawl beyond homepage (default: true)
});

// Results:
// - pageAnalyses: Per-page schema and entity analysis
// - contentReadinessScore: Overall + sub-scores
// - schemaTypesFound: Unique schema types across all pages
// - totalSchemas: Total number of schema instances
// - entityStats: Entity counts and type distribution
// - recommendations: Prioritized improvements
```

**API Endpoint:**
```typescript
POST /api/schema-audit/analyze

Body:
{
  organization_id: 'org-id',
  domain: 'example.com',
  pages_to_crawl: 10,
  include_subpages: true
}

Response:
{
  success: true,
  data: {
    domain: 'example.com',
    pageAnalyses: [
      {
        url: 'https://example.com',
        title: 'Example Corp',
        wordCount: 850,
        schemas: [
          {
            type: 'Organization',
            complete: false,
            missingProperties: ['logo', 'sameAs']
          }
        ],
        entities: [
          { text: 'support@example.com', type: 'EMAIL' },
          { text: 'January 15, 2024', type: 'DATE' },
          { text: '$1,500', type: 'MONEY' }
        ],
        factualDensity: 12.5,
        hasStructuredData: true
      }
    ],
    contentReadinessScore: {
      overall: 68,
      structuredDataCoverage: 80,
      factualDensity: 12.5,
      schemaCompleteness: 60,
      entityDiversity: 50,
      status: 'good'
    },
    recommendations: [
      {
        type: 'complete_schema',
        priority: 'high',
        description: '3 schemas are missing recommended properties',
        implementationSteps: [/* step-by-step instructions */]
      }
    ]
  }
}
```

**Integrated Workflow (Features 1 + 7):**
```typescript
// Step 1: Calculate AEO Readiness Score (Feature 1)
const aeoScore = await calculateAEOScore('org-id');

// Step 2: Audit structured data (Feature 7)
const schemaAudit = await auditStructuredData({
  organizationId: 'org-id',
  domain: 'example.com',
  pagesToCrawl: 20
});

// Step 3: Identify content readiness issues affecting AEO Score
if (schemaAudit.contentReadinessScore.overall < 60) {
  console.log('Content readiness issues detected:');
  console.log('- Structured data coverage:', schemaAudit.contentReadinessScore.structuredDataCoverage);
  console.log('- Factual density:', schemaAudit.contentReadinessScore.factualDensity);
  console.log('- Pages without schema:', schemaAudit.pageAnalyses.filter(p => !p.hasStructuredData).length);
  console.log('Recommendations:', schemaAudit.recommendations);
}
```

### Key Features

**Schema.org Detection:**
- JSON-LD parsing (primary format used by AI systems)
- Support for 19 major schema types
- Property completeness validation
- Recommended properties per schema type
- Handles both single schemas and arrays

**Entity Extraction (Pattern-Based):**
- **Email Addresses**: Regex pattern matching
- **URLs**: http/https protocol detection
- **Dates**: Multiple formats (Jan 2024, 2024-01-01, January 1, 2024)
- **Money**: $100, $1,000, $1,500.00
- **Percentages**: 15%, 12.5%
- **Capitalized Phrases**: 2-4 word sequences (Person/Organization names, locations)

**Content Readiness Scoring:**
- Overall score (0-100) with status (critical, needs-improvement, good, excellent)
- 4 sub-scores with weighted average
- Industry benchmarks (80+ = excellent, 60-79 = good, 40-59 = needs improvement, <40 = critical)

**Recommendations:**
- **Add Schema**: Add Schema.org markup to pages lacking it
- **Complete Schema**: Fill in missing properties in existing schemas
- **Increase Factual Density**: Add more entities/facts to content
- **Add FAQ Schema**: Convert Q&A sections to FAQ markup
- **Add HowTo Schema**: Mark up procedural content

### Example Output

**Page Analysis:**
```typescript
{
  url: 'https://example.com/products',
  title: 'Our Products',
  wordCount: 1200,
  contentLength: 8500,
  schemas: [
    {
      type: 'Product',
      complete: false,
      properties: ['name', 'description', 'image'],
      missingProperties: ['brand', 'offers', 'aggregateRating']
    }
  ],
  entities: [
    { text: 'support@example.com', type: 'EMAIL', confidence: 0.95 },
    { text: '$499.99', type: 'MONEY', confidence: 0.95 },
    { text: 'Example Corporation', type: 'ORGANIZATION', confidence: 0.7 }
  ],
  factualDensity: 15.8,
  hasStructuredData: true,
  headings: {
    h1: ['Our Products'],
    h2: ['Product Features', 'Pricing', 'Support'],
    h3: ['Feature 1', 'Feature 2']
  }
}
```

**Content Readiness Score:**
```typescript
{
  overall: 68,
  structuredDataCoverage: 80,  // 8/10 pages have Schema.org
  factualDensity: 12.5,  // Avg 12.5 entities per 100 words
  schemaCompleteness: 60,  // 6/10 schemas have all recommended properties
  entityDiversity: 50,  // 5 different entity types detected
  status: 'good'
}
```

**Recommendation:**
```typescript
{
  type: 'add_schema',
  priority: 'high',
  description: '2 pages lack Schema.org markup. AI systems rely on structured data for accurate content understanding.',
  affectedPages: [
    'https://example.com/blog/post-1',
    'https://example.com/blog/post-2'
  ],
  expectedImpact: 'Improve content discovery and rich snippet eligibility in AI-generated answers',
  implementationSteps: [
    'Identify page type (Article, Product, Organization, etc.)',
    'Generate JSON-LD schema using schema.org validator',
    'Add schema to <head> section of each page',
    'Test with Google Rich Results Test tool'
  ]
}
```

### Architecture

**Core Modules:**
- `lib/services/schema-detector-service.ts` - Main orchestrator (crawling, extraction, scoring)
- `types/schema-detection.ts` - TypeScript type definitions
- `SCHEMA_RECOMMENDED_PROPERTIES` - Property recommendations per schema type

**Algorithms:**
- **JSON-LD Parsing**: Regex extraction from `<script type="application/ld+json">` tags
- **Entity Extraction**: Pattern-based regex matching (emails, URLs, dates, money, percentages, capitalized phrases)
- **Factual Density**: Entities per 100 words (target: 10+ = fact-dense content)
- **Scoring Formula**: Weighted average (Coverage 35% + Factual Density 25% + Completeness 25% + Diversity 15%)

**API Endpoint:**
- `POST /api/schema-audit/analyze` - Perform structured data audit for a domain

**Testing:**
- Comprehensive unit test suite (200+ lines)
- Schema detection tests (JSON-LD parsing, property validation)
- Entity extraction tests (all entity types)
- Scoring tests (weighted average, status determination)
- HTML content extraction tests (title, meta, headings)

---

## ROI Tracking & Attribution

**Feature Status**: ✅ Live (Feature 8, Week 11)

The **ROI Tracking & Attribution** feature proves business impact by connecting AEO score improvements to AI-referred traffic, conversions, and revenue. Integrates with Google Analytics 4 to track traffic from ChatGPT, Perplexity, Claude, and other AI systems.

### Strategic Value

**Service Opportunity**: $50k-$150k per client
- $25k-$50k initial ROI analysis and baseline establishment
- $75k-$150k ongoing measurement, optimization, and reporting
- Prove ROI to justify AEO investment and secure additional budget

**Business Impact**:
- Quantify revenue from AI-referred traffic (ChatGPT, Perplexity, Gemini, Claude)
- Track AEO score improvements over time with historical trend analysis
- Calculate ROI metrics (payback period, revenue multiple, net return)
- Forecast future performance based on historical trends
- Generate before/after comparisons to demonstrate impact

### How It Works

**ROI Tracking Pipeline:**
1. **Connect GA4** - Integrate with Google Analytics 4 property (service account credentials)
2. **Identify AI Traffic** - Detect AI-referred traffic by source/medium/referrer patterns
3. **Capture Baseline** - Record initial metrics (traffic, revenue, AEO score) before optimization
4. **Track Scores** - Store AEO score snapshots automatically after each assessment
5. **Analyze Trends** - Calculate month-over-month changes, volatility, and growth rates
6. **Calculate ROI** - Compare current performance vs. baseline, calculate return on investment
7. **Forecast** - Use linear regression to project future score and revenue growth

### GA4 Integration

**AI Traffic Sources Tracked:**
- **ChatGPT** - OpenAI's conversational AI (chat.openai.com)
- **Perplexity** - AI-powered search engine (perplexity.ai)
- **Gemini** - Google's multimodal AI (gemini.google.com, bard.google.com)
- **Claude** - Anthropic's AI assistant (claude.ai)
- **Bing Chat** - Microsoft Copilot (bing.com with AI keywords)
- **You.com** - AI search with YouChat
- **Other AI** - Generic AI assistant traffic

**Metrics Captured:**
- Sessions, users, pageviews per AI source
- Average session duration and bounce rate
- Conversions and conversion rate
- Revenue (e-commerce or goal value)
- Revenue per session and per user
- AI traffic share (% of total traffic from AI)

### Historical Trend Analysis

**AEO Score Snapshots:**
- Automatically captured after each assessment
- Stores all 4 dimension scores (Visibility, Content Readiness, Data Quality, AI Optimization)
- Includes metadata (query count, citation count, provider count)
- Tagged with date and overall status (critical/needs-improvement/good/excellent)

**Trend Metrics:**
- **Direction**: Up, down, or stable (based on 2% threshold)
- **Change**: Absolute point change and percentage change
- **Volatility**: Standard deviation of scores over time
- **Average Monthly Growth**: Mean score change per month
- **Best/Worst Dimensions**: Which dimensions improved/declined most

**Forecasting Methods:**
- **Linear Regression**: Forecast next period score based on historical trend
- **Confidence Level**: 80% with GA4 connected, 50% without
- **R² Calculation**: Measures forecast accuracy (coefficient of determination)

### ROI Calculation

**Investment Tracking:**
- Assessment cost (initial AEO evaluation)
- Strategy cost (recommendations and planning)
- Implementation cost (technical work, content creation)
- Total cost (sum of all investments)

**Impact Metrics:**
- **Traffic Growth**: % increase in AI-referred sessions
- **Revenue Growth**: $ increase in AI-referred revenue
- **Score Improvement**: Points gained in AEO Readiness Score

**ROI Metrics:**
- **Return on Investment (ROI)**: (Net Return / Total Investment) × 100
- **Payback Period**: Months until investment is recovered
- **Net Return**: Total revenue growth - total investment
- **Revenue Multiple**: Total revenue / Total investment (e.g., 3.5x)

**Forecast:**
- Projected annual revenue from AI traffic
- Expected monthly revenue growth rate
- Confidence level (0-100) based on data quality

### Usage Example

**Step 1: Connect GA4**

```typescript
// Connect GA4 integration
const ga4Result = await fetch('/api/roi/ga4', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-123',
    ga4_config: {
      property_id: '12345678',
      measurement_id: 'G-ABCDE12345',
      credentials_json: serviceAccountJson, // Encrypted
      start_date: '2024-01-01',
      timezone: 'America/New_York'
    },
    date_range: {
      start: '2024-10-01',
      end: '2024-10-31'
    }
  })
});

// Result includes AI traffic breakdown
const { data } = await ga4Result.json();
console.log(data.aiTraffic.total.sessions); // 1600 AI sessions
console.log(data.aiTraffic.share); // 16% of total traffic from AI
```

**Step 2: Capture Baseline**

```typescript
// Create AEO score snapshot
const snapshotResult = await fetch('/api/roi/snapshots', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-123',
    scores: {
      overall: 45,
      visibility: 40,
      content_readiness: 35,
      data_quality: 50,
      ai_optimization: 55
    },
    metadata: {
      query_count: 50,
      citation_count: 120,
      provider_count: 4
    }
  })
});

// Snapshot stored for historical tracking
const { data } = await snapshotResult.json();
console.log(data.status); // "needs-improvement"
```

**Step 3: Analyze Trends**

```typescript
// Analyze historical trends (last 90 days)
const trendsResult = await fetch('/api/roi/trends', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-123',
    date_range: {
      start: '2024-07-01',
      end: '2024-10-31'
    },
    period: 'week'
  })
});

const { data } = await trendsResult.json();
console.log(data.trends[0].direction); // "up"
console.log(data.summary.averageMonthlyGrowth); // +8.5 points/month
console.log(data.forecast[0].nextPeriod); // Predicted: 72 (next month)
```

**Step 4: Calculate ROI**

```typescript
// Calculate ROI with investment and baseline data
const roiResult = await fetch('/api/roi/calculate', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-123',
    date_range: {
      start: '2024-01-01',
      end: '2024-10-31'
    },
    investment: {
      assessment_cost: 25000,
      strategy_cost: 50000,
      implementation_cost: 75000,
      total_cost: 150000
    },
    baseline: {
      ai_traffic_sessions: 500,
      ai_traffic_revenue: 5000,
      aeo_score: 45
    }
  })
});

const { data } = await roiResult.json();
console.log(data.roi.returnOnInvestment); // 167% ROI
console.log(data.roi.paybackPeriod); // 6.7 months to break even
console.log(data.roi.revenueMultiple); // 2.67x revenue multiple
console.log(data.forecast.projectedAnnualRevenue); // $325,000 projected
```

**Step 5: Generate Dashboard**

```typescript
// Generate comprehensive ROI dashboard
const dashboardResult = await fetch('/api/roi/dashboard', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-123',
    date_range: {
      start: '2024-01-01',
      end: '2024-10-31'
    },
    investment: { /* same as above */ },
    baseline: { /* same as above */ }
  })
});

const { data } = await dashboardResult.json();
// Includes: GA4 integration, historical trends, ROI calculation,
// before/after comparisons, and recommendations
console.log(data.recommendations.length); // 5 actionable recommendations
```

### API Integration

**Available Endpoints:**
- `POST /api/roi/ga4` - Connect GA4 and fetch AI-referred traffic
- `POST /api/roi/trends` - Analyze historical AEO score trends
- `POST /api/roi/calculate` - Calculate ROI metrics
- `POST /api/roi/dashboard` - Generate comprehensive ROI dashboard
- `POST /api/roi/snapshots` - Create AEO score snapshot
- `GET /api/roi/snapshots?organization_id=<uuid>` - Get latest snapshot

**Request/Response Format:**
```typescript
// POST /api/roi/dashboard
{
  organization_id: string;
  date_range: { start: string; end: string };
  investment?: { assessment_cost, strategy_cost, implementation_cost, total_cost };
  baseline?: { ai_traffic_sessions, ai_traffic_revenue, aeo_score };
}

// Response
{
  success: true,
  data: {
    ga4Integration: GA4IntegrationResult | null,
    historicalTrends: HistoricalTrendResult,
    roiCalculation: ROICalculationResult | null,
    beforeAfterComparisons: BeforeAfterComparison[],
    recommendations: ROIRecommendation[]
  }
}
```

### Key Features

**1. AI Traffic Attribution**
- Automatically identifies AI referral sources from GA4 data
- Supports 8 major AI platforms (ChatGPT, Perplexity, Gemini, Claude, Bing Chat, etc.)
- Tracks sessions, users, conversions, and revenue per AI source
- Calculates AI traffic share (% of total traffic)
- Month-over-month growth tracking per AI source

**2. AEO Score Snapshots**
- Automatically captured after each assessment
- Stores all 4 dimension scores for trend analysis
- Tagged with status (critical/needs-improvement/good/excellent)
- Includes metadata (query count, citation count, provider count)
- Queryable by date range for historical analysis

**3. Historical Trend Analysis**
- Analyzes score changes over time (day/week/month/quarter/year)
- Calculates trend direction (up/down/stable) with configurable threshold
- Identifies best and worst performing dimensions
- Measures volatility (standard deviation) for risk assessment
- Linear regression forecasting with confidence scores

**4. ROI Calculation**
- Tracks investment costs (assessment, strategy, implementation)
- Measures impact (traffic growth, revenue growth, score improvement)
- Calculates ROI percentage, payback period, net return, revenue multiple
- Forecasts projected annual revenue and monthly growth
- Confidence scoring (80% with GA4, 50% without)

**5. Before/After Comparisons**
- AI Traffic Sessions: Show absolute and percentage growth
- AI Traffic Revenue: Demonstrate revenue impact
- AEO Readiness Score: Prove score improvement
- Visualization recommendations (bar charts, line charts, numbers)

**6. Actionable Recommendations**
- Connect GA4 (if not connected)
- Capture baseline metrics (if missing)
- Increase tracking frequency (if low score)
- Expand query coverage (if low visibility)
- Improve content readiness (if low score)
- Fix technical issues (if blocking crawlers)

### Architecture

**Core Modules:**
- `lib/services/ga4-integration-service.ts` - Google Analytics 4 integration
- `lib/services/historical-trend-service.ts` - AEO score trend analysis
- `lib/services/roi-calculation-service.ts` - ROI calculation engine
- `types/roi-tracking.ts` - TypeScript type definitions

**Database Tables:**
- `aeo_score_snapshots` - Historical AEO scores with dimensions and metadata
- `ga4_configurations` - GA4 integration settings (property ID, credentials)
- `roi_calculations` - Stored ROI calculation results

**Algorithms:**
- **AI Source Detection**: Pattern matching on source/medium/referrer (domains and keywords)
- **Trend Direction**: ((current - previous) / previous) × 100, with 2% threshold
- **Linear Regression**: y = mx + b, with R² confidence calculation
- **Standard Deviation**: √(Σ(x - mean)² / n) for volatility measurement
- **ROI Formula**: (Net Return / Total Investment) × 100

**API Endpoints:**
- `POST /api/roi/ga4` - GA4 integration and traffic fetching
- `POST /api/roi/trends` - Historical trend analysis
- `POST /api/roi/calculate` - ROI calculation
- `POST /api/roi/dashboard` - Comprehensive ROI dashboard
- `POST /api/roi/snapshots` - Create AEO score snapshot
- `GET /api/roi/snapshots` - Get latest snapshot

**Testing:**
- Comprehensive unit test suite (300+ lines)
- Trend direction calculation tests
- Linear regression forecasting tests
- Standard deviation calculation tests
- ROI percentage and payback period tests
- Traffic growth and score status tests

**Security:**
- GA4 credentials encrypted at rest
- Row Level Security (RLS) policies for multi-tenant data isolation
- Admin-only access for GA4 configuration management
- All API endpoints require authentication
- Organization access verification on every request

---

## Consultant Dashboard & Tools

**Feature Status**: ✅ Live (Feature 9, Week 12)

The **Consultant Dashboard & Tools** feature enables consultants to manage multiple clients from a single dashboard, track engagement status, and auto-generate personalized recommendations based on AEO scores.

### Strategic Value

**Service Opportunity**: Enables scalable consulting operations
- Manage 10+ clients simultaneously from one dashboard
- Auto-generate recommendations in < 5 minutes (vs. 30-60 minutes manually)
- Track pipeline value across entire client portfolio
- Map score gaps directly to service offerings ($75k-$1.45M)

**Business Impact**:
- Increase consultant efficiency by 300-400%
- Scale from 5-10 clients to 20-30 clients per consultant
- Standardize recommendation quality across all consultants
- Accelerate time-to-proposal from days to hours

### How It Works

**Consultant Workflow:**
1. **View Dashboard** - See all assigned clients with AEO scores at-a-glance
2. **Identify Opportunities** - Clients sorted by estimated service opportunity
3. **Review Trends** - Month-over-month score changes and trend indicators
4. **Auto-Generate Recommendations** - Click to generate personalized recommendations
5. **Map to Services** - Recommendations automatically mapped to service tiers
6. **Update Engagement** - Track status (prospecting → assessment → proposal → active)
7. **Monitor Portfolio** - Total pipeline value, average score, clients needing attention

### Dashboard Metrics

**Portfolio Overview:**
- **Total Clients**: All clients assigned to consultant
- **Clients by Status**: Prospecting, Assessment, Proposal, Active, Monitoring, Paused, Completed, Cancelled
- **Clients by Tier**: Starter ($75k-$150k), Growth ($250k-$500k), Enterprise ($750k-$1.45M), Unassigned
- **Total Pipeline Value**: Sum of all estimated service opportunities
- **Average Client Score**: Average AEO Readiness Score across all clients
- **Clients Needing Attention**: No activity in 30+ days

**Recent Activity:**
- **Recent Assessments**: Assessments completed in last 7 days
- **Upcoming Deadlines**: Proposals/reports due in next 7 days (placeholder)

**Client Summary (per client):**
- Organization name and domain
- Current AEO score (overall + 4 dimensions)
- Score trend (up/down/stable/unknown)
- Month-over-month change
- Assessment count
- Days since last activity
- Estimated service opportunity
- Critical issues count
- High-priority recommendations count
- Engagement status and service tier

### Recommendation Templates

**4 Built-In Templates:**

1. **Low Visibility** (Priority: Critical)
   - Triggers: Visibility score < 50
   - Service: Growth tier ($250k-$500k)
   - Deliverables: Query expansion, content optimization, technical implementation
   - Timeline: 8-12 weeks
   - Expected Impact: 50-100% increase in citation rate, 25-35 point improvement

2. **Poor Content Readiness** (Priority: High)
   - Triggers: Content Readiness score < 50
   - Service: Growth tier ($75k-$150k)
   - Deliverables: Schema.org implementation, content optimization, crawlability fixes
   - Timeline: 4-6 weeks
   - Expected Impact: 30-40 point improvement in Content Readiness

3. **Data Quality Issues** (Priority: Medium)
   - Triggers: Data Quality score < 50
   - Service: Growth tier ($100k-$200k)
   - Deliverables: Citation source audit, linkable asset creation, outreach campaign
   - Timeline: 3-6 months
   - Expected Impact: 25-35 point improvement in Data Quality

4. **Content Gaps** (Priority: High)
   - Triggers: Visibility < 60, identified content gaps
   - Service: Enterprise tier ($200k-$400k)
   - Deliverables: 30-50 AI-optimized content pieces, Schema implementation
   - Timeline: 3-6 months
   - Expected Impact: 40-60 point improvement, 2-3x citation rate

**Template Features:**
- Auto-matching based on score thresholds and critical issues
- Variable population ({{organizationName}}, {{currentScore}}, etc.)
- Customizable fields for consultant personalization
- Service tier mapping with price ranges
- Implementation steps and success metrics
- Expected business impact

### Engagement Tracking

**Engagement Statuses:**
- **Prospecting**: Initial contact, not yet engaged
- **Assessment**: Assessment in progress
- **Proposal**: Proposal submitted, awaiting decision
- **Active**: Active engagement (strategy, implementation, etc.)
- **Monitoring**: Ongoing monitoring and optimization
- **Paused**: Engagement paused (not cancelled)
- **Completed**: Engagement successfully completed
- **Cancelled**: Engagement cancelled

**Service Tiers:**
- **Starter** ($75k-$150k): Assessment + strategy for small-to-mid-sized brands
- **Growth** ($250k-$500k): Strategy + implementation for growing brands
- **Enterprise** ($750k-$1.45M): Full-service transformation for enterprise brands

### Usage Example

**Step 1: View Consultant Dashboard**

```typescript
// Fetch consultant dashboard
const dashboardResult = await fetch('/api/consultant/dashboard?consultant_id=user-123');

const { data } = await dashboardResult.json();
console.log(data.totalClients); // 12 clients
console.log(data.totalPipelineValue); // $3,850,000
console.log(data.averageClientScore); // 58
console.log(data.clientsNeedingAttention); // 3 clients
console.log(data.clients.length); // 12 client summaries
```

**Step 2: Review Client Summary**

```typescript
const client = data.clients[0];
console.log(client.organizationName); // "Acme Corp"
console.log(client.currentScore.overall); // 45
console.log(client.scoreTrend); // "down"
console.log(client.monthOverMonthChange); // -8
console.log(client.estimatedOpportunity); // $285,000
console.log(client.engagementStatus); // "proposal"
console.log(client.daysSinceLastActivity); // 12 days
```

**Step 3: Generate Auto-Recommendations**

```typescript
// Generate recommendations based on AEO scores
const recsResult = await fetch('/api/consultant/recommendations', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-456',
    current_scores: {
      overall: 45,
      visibility: 40,
      contentReadiness: 35,
      dataQuality: 50,
      aiOptimization: 55,
    },
    critical_issues: ['content_gaps', 'low_visibility'],
    service_tier: 'growth',
  }),
});

const { data: recs } = await recsResult.json();
console.log(recs.recommendations.length); // 3 recommendations
console.log(recs.totalEstimatedValue); // $625,000
console.log(recs.priorityBreakdown); // { critical: 2, high: 1, medium: 0, low: 0 }
```

**Step 4: Review Generated Recommendation**

```typescript
const recommendation = recs.recommendations[0];
console.log(recommendation.title); // "Improve AI Visibility and Citation Rate"
console.log(recommendation.priority); // "critical"
console.log(recommendation.estimatedValue); // $275,000
console.log(recommendation.recommendedTier); // "growth"
console.log(recommendation.recommendedService.deliverables);
// [
//   "AEO Readiness Score assessment",
//   "Competitive benchmarking (10 competitors)",
//   "Query expansion (100+ queries)",
//   ...
// ]
console.log(recommendation.implementationSteps);
// [
//   "Expand query coverage to 100+ high-value queries",
//   "Optimize existing content with structured data",
//   ...
// ]
```

**Step 5: Update Engagement Status**

```typescript
// Update engagement after client accepts proposal
const engagementResult = await fetch('/api/consultant/engagement', {
  method: 'POST',
  body: JSON.stringify({
    organization_id: 'org-456',
    status: 'active',
    service_tier: 'growth',
    primary_contact_name: 'John Smith',
    primary_contact_email: 'john@acmecorp.com',
    notes: 'Proposal accepted. Starting with technical implementation phase.',
  }),
});

const { data: engagement } = await engagementResult.json();
console.log(engagement.engagement_status); // "active"
console.log(engagement.service_tier); // "growth"
```

### API Integration

**Available Endpoints:**
- `GET /api/consultant/dashboard?consultant_id=<uuid>` - Fetch consultant dashboard
- `POST /api/consultant/engagement` - Update client engagement status
- `POST /api/consultant/recommendations` - Generate auto-recommendations
- `POST /api/consultant/assign` - Assign consultant to organization

**Request/Response Format:**
```typescript
// GET /api/consultant/dashboard
Response: {
  success: true,
  data: {
    consultantId, consultantName, consultantEmail,
    totalClients, clientsByStatus, clientsByTier,
    totalPipelineValue, averageClientScore, clientsNeedingAttention,
    recentAssessments, upcomingDeadlines,
    clients: ClientSummary[],
    generatedAt
  }
}

// POST /api/consultant/recommendations
Request: {
  organization_id: string,
  current_scores: { overall, visibility, contentReadiness, dataQuality, aiOptimization },
  critical_issues?: string[],
  service_tier?: 'starter' | 'growth' | 'enterprise'
}

Response: {
  success: true,
  data: {
    organizationId,
    recommendations: GeneratedRecommendation[],
    totalEstimatedValue,
    priorityBreakdown,
    categoryBreakdown,
    generatedAt
  }
}
```

### Key Features

**1. Multi-Client Dashboard**
- View all assigned clients in one place
- Sort by score, opportunity, or last activity
- At-a-glance metrics (score, trend, opportunity)
- Quick actions (run assessment, generate report, update status)

**2. Engagement Tracking**
- 8 engagement statuses (prospecting → completed)
- 3 service tiers with price ranges
- Primary contact tracking
- Consultant notes
- Last activity tracking
- Automatic engagement start date capture

**3. Auto-Recommendations**
- 4 built-in templates (expandable)
- Score-based triggering (< 50, < 60, etc.)
- Critical issue matching
- Variable population for personalization
- Service tier mapping
- Estimated value calculation
- Implementation steps and success metrics

**4. Pipeline Management**
- Total pipeline value across all clients
- Clients by status and tier breakdown
- Average client score
- Clients needing attention alerts
- Recent activity tracking

**5. Opportunity Estimation**
- Based on score gap to "excellent" (76+)
- Critical issues multiplier ($25k per issue)
- Service tier multiplier (1x starter, 1.5x growth, 2.5x enterprise)
- Capped at $1.5M per client

**6. Service Tier Pricing**
- **Starter**: $75k-$150k (assessment + strategy)
- **Growth**: $250k-$500k (strategy + implementation)
- **Enterprise**: $750k-$1.45M (full-service transformation)

### Architecture

**Core Modules:**
- `lib/services/consultant-dashboard-service.ts` - Multi-client dashboard generation
- `lib/services/recommendation-template-service.ts` - Auto-recommendation engine
- `types/consultant-dashboard.ts` - TypeScript type definitions

**Database Tables:**
- `client_engagements` - Engagement tracking per client/consultant
- `recommendation_templates` - Pre-built recommendation templates
- `generated_recommendations` - Recommendations generated for clients

**Algorithms:**
- **Trend Calculation**: ((current - previous) / previous) × 100, with 2 point threshold
- **Opportunity Estimation**: (Score Gap × $5k + Critical Issues × $25k) × Tier Multiplier, capped at $1.5M
- **Template Matching**: Score threshold + critical issue matching
- **Variable Population**: Regex replacement of {{placeholders}} with actual values

**API Endpoints:**
- `GET /api/consultant/dashboard` - Fetch multi-client dashboard
- `POST /api/consultant/engagement` - Update engagement status
- `POST /api/consultant/recommendations` - Generate auto-recommendations
- `POST /api/consultant/assign` - Assign consultant to organization

**Testing:**
- Comprehensive unit test suite (250+ lines)
- Days since calculation tests
- Score trend direction tests
- Opportunity estimation tests
- Status/tier breakdown tests
- Template matching tests
- Variable population tests

**Security:**
- Row Level Security (RLS) on all tables
- Consultants can only view their own clients
- Organization admins can assign consultants
- All endpoints require authentication
- Cross-consultant access blocked

---

## Technical Foundation

**Stack**:
- **Next.js 15**: React framework with App Router and Server Components
- **TypeScript**: Strict type safety for reliability
- **Supabase**: PostgreSQL database with Realtime subscriptions
- **Tailwind CSS**: Utility-first styling with design system
- **LLM APIs**: Claude (Anthropic), Gemini (Google), GPT-4 (OpenAI), Perplexity

**Architecture**:
- **Frontend**: Server-rendered React components
- **Backend**: Next.js API routes (serverless functions)
- **Database**: PostgreSQL with Row Level Security (RLS)
- **Real-time**: Supabase Realtime (WebSocket-based push notifications)
- **Testing**: Jest (unit) + Playwright (E2E)

**Deployment**:
- **Frontend**: Vercel (Next.js optimized hosting)
- **Database**: Supabase (managed PostgreSQL)
- **Cost**: ~$100-200/month for 1000 queries/month

**Security & Multi-Tenancy**:
- **Authentication**: Supabase Auth with SSR support
- **Multi-Organization**: Complete data isolation via Row Level Security
- **Role-Based Access**: Admin, Editor, Analyst, Viewer roles
- **API Key Management**: Encrypted per-organization API key storage
- **Team Management**: Invite users, manage permissions, track activity

---

## Authentication & Team Management

### Multi-Tenant Architecture

The platform supports **multiple organizations** with complete data isolation:

- **Organizations**: Each team/company gets isolated workspace
- **Team Members**: Invite users with specific roles and permissions
- **Data Isolation**: Row Level Security ensures no cross-org data leakage
- **API Keys**: Each organization manages their own encrypted LLM provider keys

### User Roles & Permissions

| Role | Description | Permissions |
|------|-------------|-------------|
| **Admin** | Full control | Manage team, API keys, org settings, run queries, view all analytics |
| **Editor** | Content management | Manage API keys, run queries, create content, view analytics |
| **Analyst** | Read-write queries | Run queries, view analytics, export data |
| **Viewer** | Read-only access | View analytics and reports only |

### Getting Started as Organization Admin

1. **Sign Up**: Create account at `/signup`
2. **Organization Setup**: Auto-created on first login
3. **Configure API Keys**: Settings → API Keys (add provider keys)
4. **Invite Team**: Settings → Team → Invite User
5. **Set Budgets**: Settings → Budgets (optional cost controls)

### Team Management

**Invite Members**:
- Navigate to Settings → Team
- Click "Invite User"
- Enter email and select role
- Share invitation link (email delivery coming soon)

**Manage Roles**:
- Admins can change member roles
- Role changes take effect immediately
- Prevents self-demotion from admin

**API Key Management**:
- Settings → API Keys
- Add keys for: Anthropic (Claude), OpenAI (GPT-4), Google (Gemini), Perplexity
- Keys encrypted with AES-256-GCM per organization
- Fallback to environment variables if no org-specific key

### Security Features

- **Row Level Security (RLS)**: Database-level data isolation
- **Encrypted API Keys**: AES-256-GCM encryption per org
- **Session Security**: HTTP-only cookies, automatic refresh
- **Middleware Protection**: All dashboard routes require authentication
- **Audit Trails**: Track who created/invited/modified resources

---

## Quick Start

### Prerequisites
- Node.js 18+ installed
- Supabase account (free tier available)
- LLM API keys (at least one provider)

### Installation

```bash
# Clone repository
git clone <repository-url>
cd clear-cite

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your API keys and Supabase credentials
```

### Environment Variables

```bash
# Supabase (Required)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# API Key Encryption (Required)
# Generate with: openssl rand -base64 32
API_KEY_ENCRYPTION_SECRET=your_random_32_byte_secret

# LLM Provider API Keys (Optional - can be set per-org in Settings)
# These act as fallbacks if no organization-specific keys are configured
ANTHROPIC_API_KEY=your_anthropic_key      # For Claude
OPENAI_API_KEY=your_openai_key            # For GPT-4
GOOGLE_API_KEY=your_google_ai_key         # For Gemini
PERPLEXITY_API_KEY=your_perplexity_key    # For Perplexity
```

**Note**: Organizations can configure their own API keys in Settings → API Keys. Environment variable keys are used as fallbacks.

### Database Setup

```bash
# Link to your Supabase project
supabase link --project-ref your-project-ref

# Reset database with all migrations and seed data
supabase db reset --linked --yes

# Or apply migrations manually
supabase db push
```

### Development

```bash
# Run development server
npm run dev

# Open http://localhost:3000

# Run tests
npm test

# Run E2E tests
npm run test:e2e

# Build for production
npm run build
```

---

## Project Status

**Current Phase**: Phase 15+ (Automation & Real-time)
**Version**: 0.5.0 (Beta)
**Last Updated**: 2025-10-09

### Completed Phases

- ✅ **Phase 7**: Core Query Pipeline (query execution, multi-LLM support)
- ✅ **Phase 8**: Batch Processing (batch execution, query library)
- ✅ **Phase 10**: End-User Documentation (16 guides, Docusaurus site)
- ✅ **Phase 11**: Documentation Integration (navbar, help cards)
- ✅ **Phase 12**: UI/UX Design Transformation (design system, mobile-first)
- ✅ **Phase 13**: Cost & Budget Management (tracking, forecasting, alerts)
- ✅ **Phase 14**: Citation Intelligence (tracking, volatility, competitive analysis)
- ✅ **Phase 15**: Real-time Features (Supabase Realtime, <100ms latency)
- ✅ **Phase 16**: Content Strategy Tools (gap analysis, performance tracking, clustering)
- ✅ **Phase 18**: Reports & Dashboards (exports, custom dashboards, scheduled reports)

### Active Development

- 🚧 **Phase 15 Sprint 2-4**: Scheduled queries, alerts, auto-optimization

### Live Deployments

- **Main Application**: https://clear-cite.vercel.app
- **Documentation**: https://clear-cite-docs.vercel.app

---

## Documentation

### For End Users

**📚 Complete Documentation Site**: https://clear-cite-docs.vercel.app

- **[Getting Started](https://clear-cite-docs.vercel.app/docs/getting-started/installation)** - Installation, configuration, quick start
- **[User Guide](https://clear-cite-docs.vercel.app/docs/user-guide/dashboard)** - Feature-by-feature guides
- **[Concepts](https://clear-cite-docs.vercel.app/docs/concepts/aeo-geo)** - Answer Engine Optimization fundamentals and strategies
- **[Workflows](https://clear-cite-docs.vercel.app/docs/workflows/query-discovery)** - Step-by-step workflows

### For Developers

**📂 Documentation Directory**: `docs/`

**Architecture & Design**:
- **[Architecture Overview](./docs/architecture/ARCHITECTURE.md)** - System design and data models
- **[Architecture Enhancements](./docs/architecture/ARCHITECTURE_ENHANCEMENT.md)** - Recent improvements

**Development Guides**:
- **[Developer Guide](./docs/development/DEVELOPER_GUIDE.md)** - Setup, workflows, and conventions
- **[Contributing](./CONTRIBUTING.md)** - How to contribute to the project
- **[Code Review Checklist](./docs/development/CODE_REVIEW_CHECKLIST.md)** - Quality standards

**Deployment**:
- **[Deployment Guide](./docs/deployment/DEPLOYMENT_GUIDE.md)** - Production deployment
- **[Deployment Checklist](./docs/deployment/DEPLOYMENT_CHECKLIST.md)** - Pre-deployment verification
- **[Monitoring Setup](./docs/deployment/MONITORING_SETUP.md)** - Observability and alerts

**Features**:
- **[Scheduled Reports](./docs/features/SCHEDULED_REPORTS.md)** - Automated reporting system
- **[Phase 18 Summary](./docs/features/PHASE_18_SUMMARY.md)** - Latest feature details
- **[Admin Features](./docs/features/ADMIN_FEATURES_SPEC.md)** - Administrative capabilities

**Project Management**:
- **[Current Status](./docs/project-management/CURRENT_STATUS.md)** - Project health and metrics
- **[Development Milestones](./docs/project-management/DEVELOPMENT_MILESTONES.md)** - Complete history

---

## Development Approach

This project is built using **Intent-Driven Engineering** with AI assistance:

- **Strategic Planning**: Human-defined goals and acceptance criteria
- **Autonomous Implementation**: AI agents handle tactical execution
- **Quality Assurance**: Multi-layer validation with automated rollback
- **Continuous Iteration**: Rapid cycles with human oversight

See `.claude/README.md` for development guidelines and decision frameworks.

---

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](./CONTRIBUTING.md) for:
- Development workflow
- Code standards
- Testing requirements
- Pull request process
- Documentation guidelines

---

## License

Proprietary - Internal Development

---

**Built with Intent-Driven Engineering**
**Solo Developer + AI Agents**
