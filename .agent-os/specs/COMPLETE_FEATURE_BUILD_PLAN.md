# Complete Feature Build Plan
**All Missing Features: SemanticIQ + Competitive + Strategic**

**Date:** 2025-10-26
**Version:** 1.0
**Status:** Gate 1 Specification
**Timeline:** 12-16 weeks to feature-complete platform

---

## Executive Summary

This plan consolidates ALL missing features from three sources:
1. **SemanticIQ enhancements** (superior query generation, content intelligence)
2. **Competitive intelligence** (features that beat Profound AI, Rankability, etc.)
3. **Strategic documents** (consultant scalability, ROI justification)

**Total Features:** 35 features across 6 phases
**Timeline:** 12-16 weeks (3-4 months)
**Result:** Best-in-class AEO platform with unique competitive advantages

---

## Phase Breakdown

| Phase | Duration | Features | Value Unlock |
|-------|----------|----------|--------------|
| **Phase 6: White-Label Reporting** | 2-3 weeks | 1 feature | Enable professional client deliverables |
| **Phase 7: Content Intelligence** | 4-5 weeks | 7 features | SemanticIQ-quality content analysis |
| **Phase 8: Source Intelligence** | 3-4 weeks | 6 features | Technical diagnostic depth |
| **Phase 9: Consultant Scalability** | 2-3 weeks | 5 features | 3-5x consultant productivity |
| **Phase 10: ROI & Analytics** | 2-3 weeks | 6 features | Enterprise credibility |
| **Phase 11: Competitive Advantages** | 3-4 weeks | 10 features | Beat Profound AI |

**Total:** 12-16 weeks for all 35 features

---

## Phase 6: White-Label Reporting (Weeks 17-19)

**Goal:** Enable professional client presentations

**Duration:** 2-3 weeks
**Priority:** ⭐⭐⭐ CRITICAL (blocks Phase 1 service delivery)

### Features (1)

#### 6.1 White-Label PDF Report Generation

**What:** Auto-generate 11-page executive-ready PDF reports with Accenture Song branding

**Deliverables:**
- PDF generation engine (React-PDF or Puppeteer)
- 11-page template (customizable branding)
- Charts and visualizations (gauge charts, bar charts, trends)
- Export in < 30 seconds
- Email delivery option

**Template Structure:**
1. Page 1: Executive Summary (overall score, competitive position)
2. Page 2: Score Breakdown (4 dimensions with gauge charts)
3. Pages 3-6: Dimension Deep Dives (visibility, content, data quality, AI optimization)
4. Page 7: Competitive Landscape (bar chart, share of voice)
5. Pages 8-10: Recommendations (prioritized action plan)
6. Page 11: Next Steps (proposed engagement, pricing)

**Technical Approach:**
- **Option A:** React-PDF (pure JavaScript, faster)
- **Option B:** Puppeteer (HTML → PDF, more flexible)
- **Recommendation:** React-PDF for speed, Puppeteer if complex charts needed

**Files:**
```
lib/services/report-generation-service.ts  (PDF generation logic)
lib/templates/aeo-assessment-report.tsx    (React-PDF template)
app/api/reports/generate/route.ts          (API endpoint)
components/reports/report-preview.tsx       (Preview before download)
```

**Validation:**
- [ ] PDF generates in < 30 seconds
- [ ] All charts render correctly
- [ ] Branding (logo, colors) applied
- [ ] Responsive to different data sets
- [ ] Mobile-friendly preview

**Service Impact:** Enables $15-25k assessments with professional deliverable

---

## Phase 7: Content Intelligence (Weeks 20-24)

**Goal:** SemanticIQ-quality content analysis and query generation

**Duration:** 4-5 weeks
**Priority:** ⭐⭐⭐ HIGH (enables $100-300k content production services)

### Features (7)

#### 7.1 Content Library CRUD

**What:** Manage client content library (upload, extract, store, search)

**Deliverables:**
- Upload articles (text, URL, file)
- Auto-extract text from URLs (web crawler/scraper)
- Store with metadata (title, URL, author, publish date, word count)
- Bulk import from sitemap
- Search and filtering
- Link content to queries and citations

**Database Schema:**
```sql
CREATE TABLE content_library (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  title TEXT NOT NULL,
  url TEXT,
  content TEXT NOT NULL,
  word_count INTEGER,
  author TEXT,
  publish_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Files:**
```
lib/services/content-library-service.ts
lib/utils/text-extractor.ts (URL → text)
app/api/content-library/route.ts
app/(auth)/content-library/page.tsx
components/content-library/content-upload-form.tsx
components/content-library/content-list.tsx
```

**Validation:**
- [ ] Upload works (text, URL, file)
- [ ] URL extraction works for major CMS (WordPress, Shopify, custom)
- [ ] Bulk import from sitemap (< 1 min for 100 URLs)
- [ ] Search returns relevant results
- [ ] RLS enforced (multi-tenant isolation)

**Effort:** 2 weeks

---

#### 7.2 Content Taxonomy Classification

**What:** Classify articles by funnel stage, intent, content type

**Deliverables:**
- LLM-based classification (Claude Haiku for cost)
- Classify by:
  - Funnel stage (awareness/consideration/decision)
  - User intent (informational/navigational/transactional)
  - Content type (how-to/comparison/definition/review/listicle)
  - Complexity (basic/intermediate/advanced)
- Confidence scoring (high/medium/low)
- Batch classification (process 100+ articles)

**Technical Approach:**
```typescript
interface ContentTaxonomy {
  funnelStage: 'awareness' | 'consideration' | 'decision';
  userIntent: 'informational' | 'navigational' | 'transactional';
  contentType: 'how-to' | 'comparison' | 'definition' | 'review' | 'listicle' | 'other';
  complexity: 'basic' | 'intermediate' | 'advanced';
  confidence: 'high' | 'medium' | 'low';
  topics: string[]; // extracted key topics
}

async function classifyContent(content: string): Promise<ContentTaxonomy>
```

**Cost:** ~$0.005 per article (Claude Haiku)

**Files:**
```
lib/services/content-taxonomy-service.ts
lib/api/claude-taxonomy-client.ts (LLM prompts)
```

**Validation:**
- [ ] Classification accuracy >85% (manual review of 100 articles)
- [ ] Batch processing works (100 articles in < 5 min)
- [ ] Cost under control (< $0.01 per article)

**Effort:** 1 week

---

#### 7.3 Natural Prompt Transformation

**What:** Transform search-style queries into conversational prompts

**Deliverables:**
- Separate LLM call after query generation
- Transform examples:
  - "best CRM for small business" → "I'm a small business owner looking for a CRM. What's the best option that won't break the bank?"
  - "how to implement DevOps" → "My team wants to adopt DevOps practices but we're not sure where to start. Can you help?"
- Persona-rich, casual language
- Funnel-stage appropriate phrasing
- Preserve query intent

**Technical Approach:**
```typescript
interface PromptTransformation {
  original: string;
  transformed: string;
  funnelStage: string;
  persona?: string;
}

async function transformToNaturalPrompt(
  query: string,
  funnelStage: string
): Promise<PromptTransformation>
```

**Files:**
```
lib/services/prompt-transformation-service.ts
lib/prompts/natural-transformation-prompts.ts
```

**Validation:**
- [ ] Transformed prompts sound natural (human review)
- [ ] Intent preserved (awareness → awareness, not decision)
- [ ] Batch processing works (100 queries in < 3 min)

**Effort:** 2 weeks

---

#### 7.4 Cross-Stage Query Variation

**What:** Generate queries across buyer journey stages (80% primary, 20% adjacent)

**Deliverables:**
- Allocate 80% to primary funnel stage
- Allocate 20% to adjacent stages
  - Awareness → 20% consideration
  - Consideration → 10% awareness + 10% decision
  - Decision → 20% consideration
- Test content performance across journey
- Identify cross-stage content opportunities

**Technical Approach:**
```typescript
interface CrossStageConfig {
  primaryStage: 'awareness' | 'consideration' | 'decision';
  primaryAllocation: number; // 0.8 (80%)
  adjacentAllocation: number; // 0.2 (20%)
}

async function generateCrossStageQueries(
  baseQueries: string[],
  config: CrossStageConfig
): Promise<{ stage: string; query: string }[]>
```

**Files:**
```
lib/services/cross-stage-variation-service.ts
```

**Validation:**
- [ ] Allocation is correct (80/20 split)
- [ ] Adjacent stages make sense (no awareness → decision jumps)
- [ ] Can toggle on/off per assessment

**Effort:** 1 week

---

#### 7.5 Keyphrase Extraction

**What:** Auto-extract 5-10 key topics from articles

**Deliverables:**
- LLM-based extraction (Claude Haiku)
- Extract 5-10 keyphrases per article
- Rank by relevance
- Seed for content-based query generation

**Technical Approach:**
```typescript
interface KeyphraseExtraction {
  keyphrases: string[];
  relevanceScores: number[]; // 0-100
  extractionMethod: 'llm' | 'ml';
}

async function extractKeyphrases(content: string): Promise<KeyphraseExtraction>
```

**Alternative:** KeyBERT (ML) if LLM quality insufficient

**Files:**
```
lib/services/keyphrase-extraction-service.ts
```

**Validation:**
- [ ] Extracts relevant keyphrases (manual review)
- [ ] Cost under control (< $0.01 per article)
- [ ] Batch processing works

**Effort:** 1 week

---

#### 7.6 Content-Based Query Generation

**What:** Generate queries FROM existing content (vs. persona-based)

**Deliverables:**
- Analyze client content library
- Generate queries content SHOULD answer
- Identify gaps (queries without corresponding content)
- Link queries to source articles
- Citation attribution tracking

**Technical Approach:**
```typescript
interface ContentBasedQuery {
  query: string;
  sourceArticle?: string; // If content exists
  gap: boolean; // True if no content for this query
  funnelStage: string;
  relevanceScore: number;
}

async function generateQueriesFromContent(
  articleId: string
): Promise<ContentBasedQuery[]>
```

**Files:**
```
lib/services/content-based-query-service.ts
```

**Validation:**
- [ ] Generates relevant queries (manual review)
- [ ] Identifies real gaps (queries without content)
- [ ] Links to source articles correctly

**Effort:** 2 weeks

---

#### 7.7 Funnel Coverage Analysis

**What:** Analyze content library coverage across buyer journey

**Deliverables:**
- Count articles by funnel stage
- Identify underserved stages (gaps)
- Recommend content production priorities
- Visualize funnel distribution (pie chart, bar chart)

**Technical Approach:**
```typescript
interface FunnelCoverageAnalysis {
  awareness: { count: number; percentage: number };
  consideration: { count: number; percentage: number };
  decision: { count: number; percentage: number };
  gaps: string[]; // Underserved stages
  recommendations: string[]; // What to create next
}

async function analyzeFunnelCoverage(
  organizationId: string
): Promise<FunnelCoverageAnalysis>
```

**Files:**
```
lib/services/funnel-coverage-service.ts
components/analytics/funnel-coverage-chart.tsx
```

**Validation:**
- [ ] Counts are accurate
- [ ] Gaps identified correctly
- [ ] Recommendations make sense

**Effort:** 1 week

---

**Phase 7 Total:** 4-5 weeks, 7 features

**Service Impact:** Enables $100-300k content production with SemanticIQ-quality analysis

---

## Phase 8: Source Intelligence (Weeks 25-28)

**Goal:** Technical diagnostic depth (beat Profound AI's shallow analysis)

**Duration:** 3-4 weeks
**Priority:** ⭐⭐⭐ HIGH (enables $75-150k technical implementation services)

### Features (6)

#### 8.1 Source Authority Analysis (Moz/Ahrefs API)

**What:** Enrich citation sources with authority metrics

**Deliverables:**
- Integrate Moz API (Domain Authority, Page Authority)
- Integrate Ahrefs API (Domain Rating, Referring Domains)
- Cache results (reduce API costs)
- Calculate citation quality score
- Source authority distribution chart

**Database Schema:**
```sql
CREATE TABLE domain_authority (
  id UUID PRIMARY KEY,
  domain TEXT NOT NULL UNIQUE,
  moz_da INTEGER, -- Domain Authority (0-100)
  moz_pa INTEGER, -- Page Authority (0-100)
  ahrefs_dr INTEGER, -- Domain Rating (0-100)
  ahrefs_backlinks INTEGER,
  cached_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Cost:** ~$0.10-0.50 per assessment (50-100 domains, cached)

**Files:**
```
lib/api/moz-client.ts
lib/api/ahrefs-client.ts
lib/services/source-authority-service.ts
```

**Validation:**
- [ ] Moz API integration works
- [ ] Ahrefs API integration works
- [ ] Caching reduces costs (< $0.50 per assessment)
- [ ] Authority scores accurate (spot-check 10 domains)

**Effort:** 3-5 days

---

#### 8.2 AI Crawler Analytics

**What:** Detect AI bot access and crawlability issues

**Deliverables:**
- Detect AI bot access:
  - GPTBot (OpenAI)
  - ClaudeBot (Anthropic)
  - GoogleBot-AI (Google)
  - PerplexityBot (Perplexity)
  - BingBot-AI (Microsoft)
- Parse robots.txt (identify blocked bots)
- Analyze CDN performance for AI agents
- Crawlability scoring (0-100)

**Technical Approach:**
```typescript
interface AIBotAccess {
  bot: 'GPTBot' | 'ClaudeBot' | 'GoogleBot-AI' | 'PerplexityBot' | 'BingBot-AI';
  allowed: boolean;
  blockedBy?: 'robots.txt' | 'firewall' | 'rate-limit';
  responseTime?: number; // milliseconds
}

interface CrawlabilityScore {
  overall: number; // 0-100
  botAccess: AIBotAccess[];
  robotsTxtIssues: string[];
  cdnPerformance: number; // 0-100
  recommendations: string[];
}

async function analyzeCrawlability(domain: string): Promise<CrawlabilityScore>
```

**Files:**
```
lib/services/crawler-analytics-service.ts
lib/utils/robots-txt-parser.ts
```

**Validation:**
- [ ] Detects all 5 AI bots
- [ ] Identifies robots.txt blocks correctly
- [ ] Performance scoring accurate

**Effort:** 1-2 weeks

---

#### 8.3 Structured Data Audit (Deep)

**What:** Comprehensive Schema.org markup analysis

**Deliverables:**
- Crawl client site (homepage + 20-50 pages)
- Detect Schema.org markup:
  - Organization
  - Product
  - Article
  - FAQ
  - HowTo
  - Review
  - BreadcrumbList
  - LocalBusiness
- Extract entities (named entities, facts)
- Calculate entity density (entities per 100 words)
- Missing markup opportunities
- Schema validation (errors, warnings)

**Technical Approach:**
```typescript
interface SchemaDetection {
  schemaTypes: string[]; // ['Organization', 'Product', 'Article']
  coverage: number; // Percentage of pages with Schema
  entities: { name: string; type: string }[];
  entityDensity: number; // Per 100 words
  missingOpportunities: string[];
  validationErrors: string[];
}

async function auditStructuredData(domain: string): Promise<SchemaDetection>
```

**Files:**
```
lib/services/schema-detector-service.ts
lib/utils/web-crawler.ts (crawl homepage + pages)
lib/utils/schema-validator.ts
```

**Validation:**
- [ ] Detects all major Schema types
- [ ] Extracts entities correctly
- [ ] Identifies missing opportunities
- [ ] Validation errors reported

**Effort:** 2-3 weeks

---

#### 8.4 Citation Diversity Analysis

**What:** Measure source diversity and identify over-reliance risks

**Deliverables:**
- Unique source count vs. total citations
- Source concentration (HHI index)
- Over-reliance warnings (> 30% from single source)
- Source type distribution (owned/earned/syndicated)

**Technical Approach:**
```typescript
interface CitationDiversityAnalysis {
  uniqueSources: number;
  totalCitations: number;
  diversityScore: number; // 0-100 (100 = perfect diversity)
  concentration: number; // HHI index
  overRelianceRisks: { domain: string; percentage: number }[];
  sourceTypes: {
    owned: number; // Client's own content
    earned: number; // Organic mentions
    syndicated: number; // Republished content
  };
}

async function analyzeCitationDiversity(
  organizationId: string
): Promise<CitationDiversityAnalysis>
```

**Files:**
```
lib/services/citation-diversity-service.ts
```

**Validation:**
- [ ] Diversity score calculation correct
- [ ] Over-reliance warnings accurate
- [ ] Source type classification works

**Effort:** 3-5 days

---

#### 8.5 Backlink Profile Analysis

**What:** Analyze inbound links to cited pages

**Deliverables:**
- Integrate with Ahrefs/Moz for backlink data
- Identify high-authority backlinks
- Find backlink gaps vs. competitors
- Backlink velocity (growth over time)

**Technical Approach:**
```typescript
interface BacklinkProfile {
  totalBacklinks: number;
  uniqueDomains: number;
  averageDA: number;
  topBacklinks: { domain: string; da: number; url: string }[];
  backlinksPerCitation: number;
  velocity: number; // Monthly growth rate
}

async function analyzeBacklinkProfile(
  citedUrls: string[]
): Promise<BacklinkProfile>
```

**Files:**
```
lib/services/backlink-analysis-service.ts
```

**Validation:**
- [ ] Backlink counts accurate
- [ ] Authority scores correct
- [ ] Velocity calculation works

**Effort:** 1 week

---

#### 8.6 Citation Quality Scoring

**What:** Composite score for citation source quality

**Deliverables:**
- Weighted scoring:
  - Domain Authority (30%)
  - Citation diversity (25%)
  - Backlink profile (25%)
  - Relevance (20%)
- Overall citation quality (0-100)
- Benchmarking vs. competitors

**Technical Approach:**
```typescript
interface CitationQualityScore {
  overall: number; // 0-100
  domainAuthority: number;
  diversity: number;
  backlinkProfile: number;
  relevance: number;
  competitiveBenchmark: {
    position: number; // #X of N
    gapToLeader: number;
    gapToAverage: number;
  };
}

async function calculateCitationQuality(
  organizationId: string
): Promise<CitationQualityScore>
```

**Files:**
```
lib/services/citation-quality-service.ts
```

**Validation:**
- [ ] Scoring formula makes sense
- [ ] Weights total 100%
- [ ] Benchmark comparison accurate

**Effort:** 3-5 days

---

**Phase 8 Total:** 3-4 weeks, 6 features

**Service Impact:** Enables $75-150k technical implementation with data-driven recommendations

---

## Phase 9: Consultant Scalability (Weeks 29-31)

**Goal:** 3-5x consultant productivity

**Duration:** 2-3 weeks
**Priority:** ⭐⭐ MEDIUM-HIGH (internal efficiency)

### Features (5)

#### 9.1 Multi-Client Consultant Dashboard UI

**What:** View all assigned clients at-a-glance

**Deliverables:**
- Dashboard page showing 10+ clients
- Client AEO scores summary (gauge charts)
- Engagement status tracking (active/paused/completed)
- Quick actions (generate report, view details, add note)
- Responsive design (mobile/tablet/desktop)

**UI Design:**
```
┌─────────────────────────────────────────────────┐
│ My Clients (12)                    [+ New Client]│
├─────────────────────────────────────────────────┤
│ ┌──────────────────┬──────────────────┐         │
│ │ Client A         │ AEO Score: 72    │         │
│ │ Engagement: ✅    │ Last Update: 2d  │         │
│ └──────────────────┴──────────────────┘         │
│ ┌──────────────────┬──────────────────┐         │
│ │ Client B         │ AEO Score: 58    │         │
│ │ Engagement: ⏸️     │ Last Update: 5d  │         │
│ └──────────────────┴──────────────────┘         │
│ ... (10 more clients)                           │
└─────────────────────────────────────────────────┘
```

**Files:**
```
app/(auth)/consultant/dashboard/page.tsx
components/consultant/client-card.tsx
components/consultant/engagement-status-badge.tsx
lib/services/consultant-service.ts
```

**Validation:**
- [ ] Shows all assigned clients
- [ ] Scores display correctly
- [ ] Quick actions work
- [ ] Responsive on mobile

**Effort:** 1-2 weeks

---

#### 9.2 Recommendation Template Library

**What:** Pre-built recommendations for common gaps

**Deliverables:**
- 20-30 pre-written recommendation templates
- Categories:
  - Low visibility (< 30)
  - Poor content readiness (< 40)
  - Weak data quality (< 50)
  - Missing AI optimization (< 60)
- Auto-populate based on scores
- Customizable templates (edit before adding to report)
- Map to service offerings (Phase 1-5)

**Template Structure:**
```typescript
interface RecommendationTemplate {
  id: string;
  category: 'visibility' | 'content' | 'data' | 'ai-optimization';
  trigger: { scoreRange: [number, number] }; // e.g., [0, 30]
  title: string;
  description: string;
  actionItems: string[];
  estimatedEffort: string; // e.g., "2-4 weeks"
  estimatedCost: string; // e.g., "$50-100k"
  servicePhase: number; // 1-5
  priority: 'critical' | 'high' | 'medium' | 'low';
}
```

**Files:**
```
lib/templates/recommendation-templates.ts
lib/services/recommendation-service.ts
components/reports/recommendation-selector.tsx
```

**Validation:**
- [ ] Templates auto-populate correctly
- [ ] Can customize before adding
- [ ] Maps to correct service phase
- [ ] Junior consultants can produce senior-level assessments

**Effort:** 1 week

---

#### 9.3 Automated Report Scheduling

**What:** Schedule recurring reports (weekly/monthly)

**Deliverables:**
- Schedule reports for clients
- Frequency: daily/weekly/monthly
- Email delivery
- Report history (view/download past reports)
- Pause/resume schedules

**Database Schema:**
```sql
CREATE TABLE scheduled_reports (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  consultant_id UUID REFERENCES users(id),
  frequency TEXT CHECK (frequency IN ('daily', 'weekly', 'monthly')),
  day_of_week INTEGER, -- For weekly (0-6)
  day_of_month INTEGER, -- For monthly (1-31)
  timezone TEXT,
  recipients TEXT[], -- Email addresses
  format TEXT CHECK (format IN ('pdf', 'email', 'both')),
  last_sent TIMESTAMP,
  next_send TIMESTAMP,
  status TEXT CHECK (status IN ('active', 'paused', 'deleted')),
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Files:**
```
lib/services/scheduled-reports-service.ts
lib/cron/report-scheduler.ts (cron job)
app/api/scheduled-reports/route.ts
components/reports/schedule-form.tsx
```

**Validation:**
- [ ] Reports send on schedule
- [ ] Email delivery works
- [ ] Can pause/resume
- [ ] History tracked correctly

**Effort:** 1 week

---

#### 9.4 Client Assignment & Access Control

**What:** Manage which consultants can access which clients

**Deliverables:**
- Assign consultants to clients
- Access control (view/edit/admin)
- Client transfer between consultants
- Access audit log

**Database Schema:**
```sql
CREATE TABLE client_assignments (
  id UUID PRIMARY KEY,
  organization_id UUID REFERENCES organizations(id),
  consultant_id UUID REFERENCES users(id),
  access_level TEXT CHECK (access_level IN ('view', 'edit', 'admin')),
  assigned_at TIMESTAMP DEFAULT NOW(),
  assigned_by UUID REFERENCES users(id)
);
```

**Files:**
```
lib/services/client-assignment-service.ts
app/api/clients/assign/route.ts
components/admin/client-assignment-form.tsx
```

**Validation:**
- [ ] Assignment works
- [ ] Access control enforced (RLS)
- [ ] Transfer works
- [ ] Audit log tracked

**Effort:** 3-5 days

---

#### 9.5 Assessment Cloning & Templates

**What:** Clone assessments for similar clients

**Deliverables:**
- Clone assessment (queries, competitors, settings)
- Assessment templates (industry-specific)
- Quick setup for new clients (< 5 min)

**Technical Approach:**
```typescript
async function cloneAssessment(
  sourceAssessmentId: string,
  targetOrganizationId: string,
  overrides?: Partial<AssessmentConfig>
): Promise<Assessment>
```

**Files:**
```
lib/services/assessment-template-service.ts
app/api/assessments/clone/route.ts
components/assessments/clone-form.tsx
```

**Validation:**
- [ ] Clone works (all data copied)
- [ ] Templates save correctly
- [ ] Quick setup works (< 5 min)

**Effort:** 3-5 days

---

**Phase 9 Total:** 2-3 weeks, 5 features

**Service Impact:** 1 consultant manages 10+ clients (vs. 3-5 without dashboard)

---

## Phase 10: ROI & Analytics (Weeks 32-34)

**Goal:** Enterprise credibility with ROI proof

**Duration:** 2-3 weeks
**Priority:** ⭐⭐ MEDIUM (enables $150-500k/year retainers)

### Features (6)

#### 10.1 Hallucination Detection

**What:** Detect AI-generated misinformation about client

**Deliverables:**
- Fact-checking against client knowledge base
- Entity validation (names, dates, numbers)
- Misinformation count and severity
- Hallucination categories:
  - Factual errors
  - Outdated information
  - Missing context
  - Competitor confusion
- Alert system for critical hallucinations

**Technical Approach:**
```typescript
interface HallucinationDetection {
  totalHallucinations: number;
  severity: {
    critical: number; // Wrong facts
    high: number; // Outdated info
    medium: number; // Missing context
    low: number; // Minor errors
  };
  examples: {
    query: string;
    llm: string;
    hallucination: string;
    correction: string;
    severity: string;
  }[];
  recommendations: string[];
}

async function detectHallucinations(
  organizationId: string
): Promise<HallucinationDetection>
```

**Files:**
```
lib/services/hallucination-detection-service.ts
lib/api/fact-check-client.ts
```

**Validation:**
- [ ] Detects real hallucinations (manual review)
- [ ] Severity classification accurate
- [ ] Recommendations actionable

**Effort:** 2 weeks

---

#### 10.2 Revenue Attribution Calculator

**What:** Link visibility improvements to revenue

**Deliverables:**
- Connect visibility increase to traffic increase
- Estimate revenue per AI-referred visitor
- ROI calculator for client presentations
- Payback period calculations

**Technical Approach:**
```typescript
interface RevenueAttribution {
  visibilityIncrease: number; // Percentage
  trafficIncrease: number; // Estimated visits
  conversionRate: number; // From GA4 or estimate
  averageOrderValue: number; // From client or industry avg
  estimatedRevenue: number;
  investmentCost: number; // Service cost
  roi: number; // Percentage
  paybackPeriod: number; // Months
}

async function calculateRevenueAttribution(
  visibilityBefore: number,
  visibilityAfter: number,
  clientMetrics: {
    conversionRate?: number;
    averageOrderValue?: number;
  }
): Promise<RevenueAttribution>
```

**Files:**
```
lib/services/revenue-attribution-service.ts
components/analytics/roi-calculator.tsx
```

**Validation:**
- [ ] Calculations accurate
- [ ] Industry averages reasonable
- [ ] Visualization compelling

**Effort:** 1 week

---

#### 10.3 Trend Forecasting

**What:** Predict future AEO scores based on historical data

**Deliverables:**
- Linear regression for score trends
- 3-month, 6-month, 12-month forecasts
- Confidence intervals
- Visualize forecast with historical data

**Technical Approach:**
```typescript
interface TrendForecast {
  historical: { date: string; score: number }[];
  forecast: {
    date: string;
    predictedScore: number;
    confidenceInterval: [number, number];
  }[];
  growthRate: number; // Monthly percentage
  projectedScore6Months: number;
  projectedScore12Months: number;
}

async function forecastTrend(
  organizationId: string,
  timeframe: '3m' | '6m' | '12m'
): Promise<TrendForecast>
```

**Files:**
```
lib/services/trend-forecasting-service.ts
lib/utils/linear-regression.ts
components/analytics/forecast-chart.tsx
```

**Validation:**
- [ ] Forecast calculation correct
- [ ] Visualization clear
- [ ] Confidence intervals reasonable

**Effort:** 1 week

---

#### 10.4 Competitive Intelligence Alerts

**What:** Alert when competitors change position

**Deliverables:**
- Monitor competitor AEO scores
- Alert on significant changes (> 10 points)
- Competitor move analysis (gained/lost queries)
- Share of voice changes

**Technical Approach:**
```typescript
interface CompetitiveAlert {
  competitor: string;
  changeType: 'score_increase' | 'score_decrease' | 'rank_change' | 'sov_change';
  magnitude: number;
  details: string;
  impact: 'critical' | 'high' | 'medium' | 'low';
  recommendations: string[];
}

async function checkCompetitiveAlerts(
  organizationId: string
): Promise<CompetitiveAlert[]>
```

**Files:**
```
lib/services/competitive-alerts-service.ts
lib/cron/competitive-monitoring.ts
app/api/competitive-alerts/route.ts
```

**Validation:**
- [ ] Alerts trigger correctly
- [ ] Impact classification accurate
- [ ] Recommendations actionable

**Effort:** 3-5 days

---

#### 10.5 Performance Benchmarking

**What:** Compare client performance to industry averages

**Deliverables:**
- Industry-specific benchmarks (SaaS, e-commerce, professional services, etc.)
- Percentile ranking (top 10%, 25%, 50%, etc.)
- Gap to industry leader
- Peer group comparison (similar company size/revenue)

**Technical Approach:**
```typescript
interface IndustryBenchmark {
  industry: string;
  clientScore: number;
  industryAverage: number;
  industryMedian: number;
  percentileRank: number; // 0-100
  topPerformer: number;
  bottomPerformer: number;
  peerGroup: {
    averageScore: number;
    clientRank: number;
    totalPeers: number;
  };
}

async function benchmarkAgainstIndustry(
  organizationId: string,
  industry: string
): Promise<IndustryBenchmark>
```

**Files:**
```
lib/services/industry-benchmark-service.ts
lib/data/industry-benchmarks.ts (industry averages)
```

**Validation:**
- [ ] Industry averages realistic
- [ ] Percentile calculation correct
- [ ] Peer group makes sense

**Effort:** 1 week

---

#### 10.6 Impact Storytelling Templates

**What:** Pre-written narratives for different score improvements

**Deliverables:**
- Templates for:
  - Score increase (10 → 30, 30 → 50, 50 → 70, 70 → 85)
  - Competitive position change (#8 → #3)
  - Revenue attribution ($0 → $50k monthly)
- Before/after visuals
- Client testimonial templates

**Technical Approach:**
```typescript
interface ImpactStory {
  template: string;
  beforeScore: number;
  afterScore: number;
  narrative: string; // Auto-populated
  visuals: { type: 'chart' | 'metric' | 'quote'; data: unknown }[];
}

async function generateImpactStory(
  beforeScore: number,
  afterScore: number,
  templateType: string
): Promise<ImpactStory>
```

**Files:**
```
lib/templates/impact-story-templates.ts
lib/services/impact-storytelling-service.ts
components/reports/impact-story.tsx
```

**Validation:**
- [ ] Templates compelling
- [ ] Auto-population works
- [ ] Visuals render correctly

**Effort:** 3-5 days

---

**Phase 10 Total:** 2-3 weeks, 6 features

**Service Impact:** Justifies $150-500k/year retainers with ROI proof

---

## Phase 11: Competitive Advantages (Weeks 35-38)

**Goal:** Features that beat Profound AI and all competitors

**Duration:** 3-4 weeks
**Priority:** ⭐ NICE-TO-HAVE (market differentiation)

### Features (10)

#### 11.1 Agent Analytics (CDN Integration)

**What:** Track AI agent behavior via CDN logs

**Deliverables:**
- Integrate with Cloudflare/Fastly/Akamai
- Track AI bot requests:
  - Request frequency
  - Pages visited
  - Response times
  - Error rates
- Identify crawl patterns
- Optimization recommendations

**Technical Approach:**
```typescript
interface AgentAnalytics {
  bot: string;
  requestCount: number;
  pagesVisited: string[];
  averageResponseTime: number;
  errorRate: number;
  crawlPattern: {
    frequency: 'hourly' | 'daily' | 'weekly';
    peakTimes: string[];
  };
  recommendations: string[];
}

async function analyzeAgentBehavior(
  cdnLogs: CDNLog[]
): Promise<AgentAnalytics[]>
```

**Files:**
```
lib/integrations/cloudflare-client.ts
lib/services/agent-analytics-service.ts
```

**Validation:**
- [ ] CDN integration works
- [ ] Bot detection accurate
- [ ] Recommendations actionable

**Effort:** 2-3 weeks

---

#### 11.2 Shopping Optimization (ChatGPT Shopping)

**What:** Optimize for ChatGPT Shopping integration

**Deliverables:**
- Track product mentions in ChatGPT Shopping
- Product schema validation
- Price comparison analysis
- Shopping-specific recommendations

**Technical Approach:**
```typescript
interface ShoppingOptimization {
  productMentions: number;
  productSchema: {
    detected: boolean;
    errors: string[];
  };
  priceComparison: {
    clientPrice: number;
    competitorPrices: number[];
    position: number;
  };
  recommendations: string[];
}

async function optimizeForShopping(
  organizationId: string
): Promise<ShoppingOptimization>
```

**Files:**
```
lib/services/shopping-optimization-service.ts
```

**Validation:**
- [ ] Product mentions tracked
- [ ] Schema validation accurate
- [ ] Price comparison correct

**Effort:** 1-2 weeks

---

#### 11.3 Prompt Volumes Dataset

**What:** Estimate search volume for prompts

**Deliverables:**
- Integrate with:
  - Google Search Console (organic search volume)
  - Ahrefs (keyword difficulty, search volume)
  - SEMrush (keyword volume estimates)
- Estimate AI search volume (proxy metrics)
- Prioritize high-volume queries

**Technical Approach:**
```typescript
interface PromptVolume {
  query: string;
  organicSearchVolume?: number; // From GSC/Ahrefs
  estimatedAIVolume: number; // Proxy calculation
  difficulty: number; // 0-100
  priority: 'high' | 'medium' | 'low';
}

async function estimatePromptVolume(
  queries: string[]
): Promise<PromptVolume[]>
```

**Files:**
```
lib/api/gsc-client.ts (Google Search Console)
lib/api/ahrefs-volume-client.ts
lib/services/prompt-volume-service.ts
```

**Validation:**
- [ ] Volume estimates reasonable
- [ ] Prioritization makes sense
- [ ] Integration works

**Effort:** 2 weeks

---

#### 11.4 Multi-Tag Support

**What:** Tag queries with multiple dimensions (vs. Profound's single tag)

**Deliverables:**
- Tag queries with:
  - Product line (CRM, Analytics, HR, etc.)
  - Target audience (SMB, Mid-market, Enterprise)
  - Funnel stage (Awareness, Consideration, Decision)
  - Strategic initiative (Q1 Campaign, Rebranding, Product Launch)
- Multi-dimensional filtering
- Cross-tab analysis

**Database Schema:**
```sql
CREATE TABLE query_tags (
  id UUID PRIMARY KEY,
  query_id UUID REFERENCES queries(id),
  tag_type TEXT, -- 'product_line', 'audience', 'funnel', 'initiative'
  tag_value TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Files:**
```
lib/services/query-tagging-service.ts
components/queries/tag-selector.tsx
```

**Validation:**
- [ ] Multiple tags per query works
- [ ] Filtering by multiple dimensions works
- [ ] Cross-tab analysis accurate

**Effort:** 3-5 days

---

#### 11.5 Real-Time Monitoring Dashboard

**What:** Live dashboard showing AI search activity

**Deliverables:**
- Real-time query execution status
- Live citation count
- Real-time score updates
- WebSocket-based updates (< 1s latency)

**Technical Approach:**
```typescript
interface RealTimeUpdate {
  queryId: string;
  status: 'running' | 'completed' | 'failed';
  citations: number;
  timestamp: string;
}

// WebSocket subscription
const subscription = supabase
  .channel('query-updates')
  .on('postgres_changes', { event: 'UPDATE', table: 'queries' }, (payload) => {
    // Update UI in real-time
  })
  .subscribe();
```

**Files:**
```
app/(auth)/monitoring/page.tsx
components/monitoring/real-time-dashboard.tsx
lib/realtime/query-subscription.ts
```

**Validation:**
- [ ] Updates in < 1s
- [ ] WebSocket stable
- [ ] UI responsive

**Effort:** 1 week

---

#### 11.6 Competitive Share of Voice Trending

**What:** Track share of voice changes over time

**Deliverables:**
- Weekly/monthly share of voice snapshots
- Trend visualization (line chart)
- Identify inflection points (major changes)
- Competitor movement analysis

**Technical Approach:**
```typescript
interface ShareOfVoiceTrend {
  date: string;
  shareOfVoice: number; // Percentage
  competitors: {
    domain: string;
    shareOfVoice: number;
  }[];
  change: number; // vs. previous period
  inflectionPoints: {
    date: string;
    event: string; // e.g., "Competitor B dropped 15%"
  }[];
}

async function trackShareOfVoice(
  organizationId: string,
  timeframe: '7d' | '30d' | '90d'
): Promise<ShareOfVoiceTrend[]>
```

**Files:**
```
lib/services/share-of-voice-tracking-service.ts
components/analytics/sov-trend-chart.tsx
```

**Validation:**
- [ ] Trend calculation correct
- [ ] Inflection points detected
- [ ] Visualization clear

**Effort:** 1 week

---

#### 11.7 Query Performance Benchmarking

**What:** Compare query performance across LLMs

**Deliverables:**
- Citation rate by LLM (which LLM cites you most?)
- Response quality by LLM
- Cost per citation by LLM
- LLM-specific recommendations

**Technical Approach:**
```typescript
interface LLMPerformanceBenchmark {
  llm: 'claude' | 'gpt4' | 'gemini' | 'perplexity';
  citationRate: number; // Percentage of queries with citations
  averageCitationPosition: number;
  costPerCitation: number; // USD
  responseQuality: number; // 0-100
  recommendations: string[];
}

async function benchmarkLLMPerformance(
  organizationId: string
): Promise<LLMPerformanceBenchmark[]>
```

**Files:**
```
lib/services/llm-performance-service.ts
components/analytics/llm-benchmark-chart.tsx
```

**Validation:**
- [ ] Citation rates accurate
- [ ] Cost calculations correct
- [ ] Recommendations actionable

**Effort:** 1 week

---

#### 11.8 Automated Competitive Monitoring

**What:** Daily monitoring of competitor changes

**Deliverables:**
- Daily automated scans (vs. manual)
- Email alerts on major changes
- Competitor content analysis (new content detected)
- Competitive gap alerts

**Technical Approach:**
```typescript
interface CompetitiveMonitoring {
  lastScan: string;
  nextScan: string;
  changes: {
    competitor: string;
    changeType: 'new_content' | 'score_change' | 'rank_change';
    details: string;
    impact: 'critical' | 'high' | 'medium' | 'low';
  }[];
  alerts: string[]; // Email alert messages
}

// Cron job: runs daily at 6am
async function monitorCompetitors(): Promise<void>
```

**Files:**
```
lib/cron/competitive-monitoring.ts
lib/services/competitive-scanning-service.ts
```

**Validation:**
- [ ] Daily scans run
- [ ] Alerts sent correctly
- [ ] Changes detected accurately

**Effort:** 1 week

---

#### 11.9 Historical Data Export

**What:** Export all data for client (vs. Profound's 2-month limit)

**Deliverables:**
- Export all historical data:
  - Queries (100,000+ rows)
  - Citations (1,000,000+ rows)
  - Scores (daily snapshots)
- Export formats: CSV, JSON, Excel
- Scheduled exports (weekly/monthly)

**Technical Approach:**
```typescript
interface DataExport {
  format: 'csv' | 'json' | 'xlsx';
  tables: ('queries' | 'citations' | 'scores')[];
  dateRange: { from: string; to: string };
  downloadUrl: string; // S3 presigned URL
}

async function exportHistoricalData(
  organizationId: string,
  config: DataExport
): Promise<{ downloadUrl: string }>
```

**Files:**
```
lib/services/data-export-service.ts
lib/utils/csv-generator.ts
lib/utils/excel-generator.ts
```

**Validation:**
- [ ] Export works for large datasets (1M+ rows)
- [ ] All formats work
- [ ] Scheduled exports run

**Effort:** 1 week

---

#### 11.10 Advanced Filtering & Segmentation

**What:** Complex filtering beyond single-tag limitation

**Deliverables:**
- Filter by multiple dimensions simultaneously:
  - Product line AND audience AND funnel
  - Date range AND score range AND LLM
- Save filter presets
- Share filters with team

**Technical Approach:**
```typescript
interface AdvancedFilter {
  dimensions: {
    productLines?: string[];
    audiences?: string[];
    funnelStages?: string[];
    llms?: string[];
    scoreRange?: [number, number];
    dateRange?: { from: string; to: string };
  };
  logic: 'AND' | 'OR';
}

async function applyAdvancedFilter(
  organizationId: string,
  filter: AdvancedFilter
): Promise<Query[]>
```

**Files:**
```
lib/services/advanced-filtering-service.ts
components/queries/advanced-filter-builder.tsx
```

**Validation:**
- [ ] Complex filters work
- [ ] Performance acceptable (< 2s)
- [ ] Presets save correctly

**Effort:** 1 week

---

**Phase 11 Total:** 3-4 weeks, 10 features

**Service Impact:** Market-leading platform that beats Profound AI on every dimension

---

## Summary: Complete Feature Build Plan

### Timeline Summary

| Phase | Duration | Features | Priority | Value |
|-------|----------|----------|----------|-------|
| **Phase 6: White-Label Reporting** | 2-3 weeks | 1 | ⭐⭐⭐ CRITICAL | Professional deliverables |
| **Phase 7: Content Intelligence** | 4-5 weeks | 7 | ⭐⭐⭐ HIGH | SemanticIQ-quality |
| **Phase 8: Source Intelligence** | 3-4 weeks | 6 | ⭐⭐⭐ HIGH | Technical depth |
| **Phase 9: Consultant Scalability** | 2-3 weeks | 5 | ⭐⭐ MEDIUM-HIGH | 3-5x productivity |
| **Phase 10: ROI & Analytics** | 2-3 weeks | 6 | ⭐⭐ MEDIUM | Enterprise credibility |
| **Phase 11: Competitive Advantages** | 3-4 weeks | 10 | ⭐ NICE-TO-HAVE | Market leadership |

**Total Duration:** 16-22 weeks (4-5.5 months)
**Total Features:** 35 features

### Recommended Sequence

**Fastest Path to Revenue (12 weeks):**
1. Phase 6: White-Label Reporting (2-3 weeks) - Enable professional assessments
2. Phase 7: Content Intelligence (4-5 weeks) - Enable $100-300k content services
3. Phase 9: Consultant Scalability (2-3 weeks) - 3-5x productivity
4. Phase 8: Source Intelligence (3-4 weeks, parallel) - Enable technical services

**Full Feature-Complete (16 weeks):**
All phases 6-11

**Market-Leading Platform (22 weeks):**
All phases including Phase 11 (competitive advantages)

---

## Dependencies Map

```
Phase 6 (White-Label)
  └─ No dependencies (can start immediately)

Phase 7 (Content Intelligence)
  ├─ 7.1 Content Library (foundation)
  ├─ 7.2 Content Taxonomy (depends on 7.1)
  ├─ 7.3 Natural Prompt Transformation (parallel to 7.1-7.2)
  ├─ 7.4 Cross-Stage Variation (parallel to 7.3)
  ├─ 7.5 Keyphrase Extraction (depends on 7.1)
  ├─ 7.6 Content-Based Query Gen (depends on 7.1, 7.2, 7.5)
  └─ 7.7 Funnel Coverage (depends on 7.2)

Phase 8 (Source Intelligence)
  └─ All features can run in parallel

Phase 9 (Consultant Scalability)
  └─ All features can run in parallel

Phase 10 (ROI & Analytics)
  └─ All features can run in parallel

Phase 11 (Competitive Advantages)
  └─ All features can run in parallel
```

---

## Cost Estimates

### Development Cost

**Total Engineering Time:** 16-22 weeks
**Cost:** $240k-330k (at $150/hour loaded cost)

### Operational Cost

**LLM API Costs:**
- Content classification: $0.005/article (Claude Haiku)
- Query generation: $0.01/query batch
- Natural transformation: $0.005/query

**Third-Party APIs:**
- Moz: $99-179/month
- Ahrefs: $99-999/month (depends on tier)
- Google Search Console: Free
- CDN analytics: Included in CDN plan

**Total Monthly OpEx:** $200-1,200/month (depends on usage + API tiers)

---

## Success Criteria

**Phase 6:**
- [ ] PDF reports generate in < 30 seconds
- [ ] All charts render correctly
- [ ] Branding applied consistently

**Phase 7:**
- [ ] Query quality 9/10 (manual review)
- [ ] Content library handles 1,000+ articles
- [ ] Classification accuracy >85%

**Phase 8:**
- [ ] Source authority data enriched for 100% of citations
- [ ] Crawler analytics detects all 5 AI bots
- [ ] Structured data audit identifies 10+ opportunities per site

**Phase 9:**
- [ ] Consultant dashboard shows 10+ clients
- [ ] Recommendations auto-populate correctly
- [ ] Report scheduling works reliably

**Phase 10:**
- [ ] Hallucination detection finds real issues
- [ ] ROI calculator compelling to clients
- [ ] Forecasting accurate (< 10% error)

**Phase 11:**
- [ ] Agent analytics working for Cloudflare
- [ ] Multi-tag filtering works
- [ ] Real-time dashboard updates in < 1s

---

## Next Steps

**Option 1: Start Immediately with Phase 6** (Recommended)
- Begin white-label PDF reporting (2-3 weeks)
- Unblocks professional assessments
- Lowest risk, highest immediate value

**Option 2: Parallel Development**
- Phase 6 (white-label) + Phase 8 (source intelligence) in parallel
- 2 engineers working simultaneously
- Faster completion (3-4 weeks vs. 5-7 weeks)

**Option 3: Full Sprint (16-week commitment)**
- Dedicate 1-2 engineers for 4 months
- Complete phases 6-10 (skip phase 11)
- Feature-complete platform for all 5 service phases

---

**Decision Required:** Which phase(s) should we start with?

1. **Phase 6 only** (white-label reporting, 2-3 weeks)
2. **Phases 6+7** (white-label + content intelligence, 6-8 weeks)
3. **Phases 6+7+8** (add source intelligence, 9-12 weeks)
4. **All phases 6-10** (full feature-complete, 16 weeks)
5. **All phases 6-11** (market-leading platform, 22 weeks)
