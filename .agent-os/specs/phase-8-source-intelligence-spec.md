# Phase 8: Source Intelligence - Specification

**Phase:** 8 of 11
**Duration:** 3-4 weeks
**Features:** 6
**Status:** PLANNING

---

## Overview

Source Intelligence adds technical diagnostic depth to AIQ's AEO Readiness Score by analyzing citation sources, backlink profiles, and structured data quality. This phase integrates with external SEO tools (Moz/Ahrefs) and provides insights into why brands appear (or don't appear) in AI-generated answers.

**Business Value:**
- Identifies technical SEO issues preventing AI visibility
- Provides data-driven recommendations for link building ($50k-$150k services)
- Validates structured data quality (Schema.org compliance)
- Tracks AI crawler behavior (which bots are accessing content)
- Analyzes citation diversity (unique domains citing brand)

**Strategic Alignment:**
- Complements Content Intelligence (Phase 7) with technical diagnostics
- Feeds into Data Quality dimension (25% of AEO Readiness Score)
- Enables $75k-$150k technical implementation services
- Differentiates AIQ from pure AI visibility tools

---

## Features

### 1. Source Authority Analysis 🎯 HIGH PRIORITY
**Purpose:** Integrate Moz/Ahrefs API to analyze domain authority of sites citing the brand

**Functionality:**
- Fetch domain authority (DA) scores for citing domains
- Calculate average DA of all citations
- Identify high-authority citation opportunities
- Track DA trends over time
- Compare against competitor citation sources

**Technical Approach:**
- Integrate Moz API (Domain Authority API)
- Alternative: Ahrefs API (Domain Rating)
- Fallback: Manual DA tracking (CSV upload)
- Store DA scores in `citation_sources` table
- Cache DA scores (30-day TTL)

**Database Schema:**
```sql
CREATE TABLE IF NOT EXISTS citation_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  domain_authority INTEGER, -- Moz DA (0-100)
  domain_rating INTEGER, -- Ahrefs DR (0-100)
  referring_domains INTEGER, -- Total backlinks
  organic_traffic INTEGER, -- Estimated monthly organic traffic
  trust_flow INTEGER, -- Majestic TF (0-100)
  citation_flow INTEGER, -- Majestic CF (0-100)
  spam_score INTEGER, -- Moz spam score (0-100)
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT unique_org_domain UNIQUE(organization_id, domain)
);

CREATE INDEX idx_citation_sources_org ON citation_sources(organization_id);
CREATE INDEX idx_citation_sources_domain_authority ON citation_sources(domain_authority DESC);
```

**API Integration:**
- **Moz API:** Links API → Domain Authority
- **Ahrefs API:** Domain Rating endpoint
- **Rate Limiting:** 100 req/day (Moz free tier), 500 req/day (Ahrefs starter)
- **Cost:** Moz Pro ($99/month), Ahrefs Lite ($129/month)

**Service Functions:**
- `fetchDomainAuthority(domain: string): Promise<number>` - Fetch DA from Moz
- `batchFetchDomainAuthority(domains: string[]): Promise<Record<string, number>>` - Batch fetch
- `updateCitationSourceAuthority(organizationId: string): Promise<void>` - Update all sources
- `analyzeCitationAuthority(organizationId: string): Promise<AuthorityAnalysis>` - Analyze

**Output:**
```typescript
interface AuthorityAnalysis {
  averageDA: number; // 0-100
  highAuthorityCount: number; // DA >= 70
  mediumAuthorityCount: number; // DA 40-69
  lowAuthorityCount: number; // DA < 40
  topSources: Array<{ domain: string; da: number }>;
  opportunities: string[]; // High-DA domains not yet citing
}
```

---

### 2. AI Crawler Analytics 🤖 MEDIUM PRIORITY
**Purpose:** Track which AI crawlers (GPTBot, Anthropic, Bard, etc.) are accessing content

**Functionality:**
- Log user-agent strings from web requests
- Identify AI crawler bots (GPTBot, Anthropic-AI, Google-Extended)
- Track crawler frequency by domain/URL
- Analyze crawler behavior patterns
- Identify blocked crawlers (robots.txt analysis)

**Technical Approach:**
- Server-side middleware to log User-Agent headers
- Parse User-Agent to identify AI crawlers
- Store crawler logs in `ai_crawler_logs` table
- Aggregate by crawler type, domain, date
- Analyze robots.txt to identify blocked crawlers

**Database Schema:**
```sql
CREATE TABLE IF NOT EXISTS ai_crawler_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  crawler_type TEXT NOT NULL, -- 'gptbot', 'anthropic-ai', 'google-extended', 'unknown'
  user_agent TEXT NOT NULL,
  url TEXT NOT NULL,
  ip_address TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_ai_crawler_logs_org ON ai_crawler_logs(organization_id);
CREATE INDEX idx_ai_crawler_logs_crawler ON ai_crawler_logs(crawler_type);
CREATE INDEX idx_ai_crawler_logs_timestamp ON ai_crawler_logs(timestamp DESC);
```

**Known AI Crawlers:**
- **GPTBot** (OpenAI): `Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.0; +https://openai.com/gptbot)`
- **Anthropic-AI** (Claude): `anthropic-ai`
- **Google-Extended** (Bard/Gemini): `Google-Extended`
- **PerplexityBot**: `PerplexityBot`
- **ClaudeBot**: `ClaudeBot`

**Service Functions:**
- `identifyCrawler(userAgent: string): string` - Identify crawler type
- `logCrawlerVisit(organizationId: string, userAgent: string, url: string): Promise<void>` - Log visit
- `analyzeCrawlerActivity(organizationId: string, days: number): Promise<CrawlerAnalysis>` - Analyze

**Output:**
```typescript
interface CrawlerAnalysis {
  totalVisits: number;
  byCrawler: Record<string, number>; // { gptbot: 150, anthropic-ai: 80, ... }
  topUrls: Array<{ url: string; visits: number }>;
  crawlerTrends: Array<{ date: string; crawler: string; visits: number }>;
  blockedCrawlers: string[]; // Crawlers blocked by robots.txt
}
```

**Challenge:** Requires client to add middleware to their site (AIQ SDK/script)

**Alternative Approach:**
- Provide JavaScript snippet to embed on client site
- Snippet sends crawler data to AIQ API endpoint
- AIQ aggregates and analyzes crawler data

---

### 3. Structured Data Audit 📊 HIGH PRIORITY
**Purpose:** Validate Schema.org markup quality on client websites

**Functionality:**
- Crawl client website and extract structured data (JSON-LD, Microdata, RDFa)
- Validate against Schema.org schemas
- Identify missing structured data opportunities
- Score structured data quality (0-100)
- Generate recommendations for improvement

**Technical Approach:**
- Use Google's Structured Data Testing Tool API (deprecated, need alternative)
- Alternative: Custom JSON-LD parser + validator
- Crawl pages and extract JSON-LD scripts
- Validate against Schema.org types
- Check for required properties

**Database Schema:**
```sql
CREATE TABLE IF NOT EXISTS structured_data_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  schema_type TEXT, -- 'Article', 'Product', 'Organization', etc.
  json_ld JSONB, -- Extracted JSON-LD data
  validation_errors JSONB DEFAULT '[]'::jsonb,
  validation_warnings JSONB DEFAULT '[]'::jsonb,
  quality_score INTEGER, -- 0-100
  last_audited TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_structured_data_audits_org ON structured_data_audits(organization_id);
CREATE INDEX idx_structured_data_audits_url ON structured_data_audits(url);
CREATE INDEX idx_structured_data_audits_schema_type ON structured_data_audits(schema_type);
```

**Service Functions:**
- `crawlAndExtractStructuredData(url: string): Promise<StructuredData[]>` - Extract JSON-LD
- `validateStructuredData(data: object, schemaType: string): Promise<ValidationResult>` - Validate
- `auditStructuredData(organizationId: string, urls: string[]): Promise<AuditResult>` - Audit
- `calculateStructuredDataScore(audit: AuditResult): number` - Score (0-100)

**Output:**
```typescript
interface StructuredDataAudit {
  totalPages: number;
  pagesWithStructuredData: number;
  coveragePercentage: number; // 0-100
  bySchemaType: Record<string, number>; // { Article: 50, Product: 20, ... }
  totalErrors: number;
  totalWarnings: number;
  qualityScore: number; // 0-100
  recommendations: string[];
}
```

**Scoring Algorithm:**
```typescript
qualityScore = (
  (pagesWithStructuredData / totalPages) * 40 + // Coverage (40%)
  ((1 - (totalErrors / totalPages)) * 30) + // Error-free (30%)
  ((1 - (totalWarnings / totalPages)) * 20) + // Warning-free (20%)
  (schemaTypeVariety / 5) * 10 // Variety (10%, max 5 types)
)
```

---

### 4. Citation Diversity Analysis 🌐 MEDIUM PRIORITY
**Purpose:** Analyze unique domains citing the brand vs competitors

**Functionality:**
- Count unique referring domains for brand
- Compare against competitors
- Identify citation diversity gaps
- Track new vs returning citation sources
- Analyze geographic diversity of citations

**Technical Approach:**
- Extract unique domains from query results (existing data)
- Count unique domains per brand
- Calculate diversity score (unique domains / total citations)
- Compare brand vs competitors
- Track over time

**Database Schema:**
```sql
-- Use existing query_results table, no new table needed
-- Add service functions to analyze existing data
```

**Service Functions:**
- `analyzeCitationDiversity(organizationId: string, days: number): Promise<DiversityAnalysis>` - Analyze
- `compareCompetitorDiversity(organizationId: string, competitorIds: string[]): Promise<CompetitorDiversityComparison>` - Compare

**Output:**
```typescript
interface CitationDiversityAnalysis {
  totalCitations: number;
  uniqueDomains: number;
  diversityScore: number; // 0-100 (uniqueDomains / totalCitations * 100)
  topDomains: Array<{ domain: string; citationCount: number }>;
  newDomains: string[]; // Domains citing for first time in period
  lostDomains: string[]; // Domains that stopped citing
  geographicDiversity: Record<string, number>; // { 'US': 50, 'UK': 20, ... }
}
```

**Scoring Algorithm:**
```typescript
diversityScore = (
  (uniqueDomains / totalCitations) * 50 + // Unique ratio (50%)
  Math.min(uniqueDomains / 50, 1) * 30 + // Absolute unique count (30%, max 50)
  (newDomains.length / 10) * 20 // New domain growth (20%, max 10 new)
)
```

---

### 5. Backlink Profile Analysis 🔗 LOW PRIORITY
**Purpose:** Analyze quality and quantity of backlinks to client website

**Functionality:**
- Fetch backlink data from Moz/Ahrefs
- Calculate total backlinks, referring domains
- Analyze anchor text distribution
- Identify toxic backlinks (high spam score)
- Track backlink growth over time

**Technical Approach:**
- Integrate Moz API (Link Explorer) or Ahrefs API (Backlinks endpoint)
- Fetch backlink data for client domain
- Analyze anchor text, link type (dofollow/nofollow)
- Calculate spam score for each backlink
- Store in `backlink_profiles` table

**Database Schema:**
```sql
CREATE TABLE IF NOT EXISTS backlink_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  domain TEXT NOT NULL,
  total_backlinks INTEGER,
  total_referring_domains INTEGER,
  dofollow_backlinks INTEGER,
  nofollow_backlinks INTEGER,
  anchor_text_distribution JSONB, -- { 'brand name': 50, 'keyword': 30, ... }
  toxic_backlinks INTEGER, -- Spam score > 60
  backlink_growth_30d INTEGER, -- Change in last 30 days
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_backlink_profiles_org ON backlink_profiles(organization_id);
CREATE INDEX idx_backlink_profiles_domain ON backlink_profiles(domain);
```

**Service Functions:**
- `fetchBacklinkProfile(domain: string): Promise<BacklinkProfile>` - Fetch from Moz/Ahrefs
- `analyzeBacklinkProfile(organizationId: string): Promise<BacklinkAnalysis>` - Analyze
- `compareCompetitorBacklinks(organizationId: string, competitorIds: string[]): Promise<BacklinkComparison>` - Compare

**Output:**
```typescript
interface BacklinkAnalysis {
  totalBacklinks: number;
  totalReferringDomains: number;
  dofollowPercentage: number; // 0-100
  toxicBacklinkPercentage: number; // 0-100
  anchorTextVariety: number; // 0-100 (higher = more diverse)
  backlinkQualityScore: number; // 0-100
  recommendations: string[];
}
```

---

### 6. Citation Quality Scoring 🏆 HIGH PRIORITY
**Purpose:** Score citations based on source authority, relevance, and context

**Functionality:**
- Score each citation based on multiple factors
- Weight by domain authority, relevance, context quality
- Identify high-quality vs low-quality citations
- Generate recommendations to improve citation quality
- Track citation quality over time

**Technical Approach:**
- Combine data from Source Authority Analysis
- Analyze citation context (surrounding text)
- Use LLM to evaluate citation relevance and context quality
- Calculate weighted citation quality score

**Database Schema:**
```sql
-- Add citation_quality_score to query_results table
ALTER TABLE query_results ADD COLUMN IF NOT EXISTS citation_quality_score INTEGER; -- 0-100

-- Add computed fields
ALTER TABLE query_results ADD COLUMN IF NOT EXISTS citation_context TEXT; -- Surrounding text
ALTER TABLE query_results ADD COLUMN IF NOT EXISTS citation_relevance_score INTEGER; -- 0-100
```

**Service Functions:**
- `scoreCitationQuality(citation: Citation): Promise<number>` - Score single citation
- `batchScoreCitations(organizationId: string): Promise<void>` - Score all citations
- `analyzeCitationQuality(organizationId: string): Promise<QualityAnalysis>` - Analyze

**Scoring Algorithm:**
```typescript
citationQualityScore = (
  domainAuthority * 0.40 + // Source authority (40%)
  relevanceScore * 0.30 + // Relevance to query (30%)
  contextQualityScore * 0.20 + // Context quality (20%)
  positionScore * 0.10 // Position in answer (10%)
)

// Position score: Higher if cited early in answer
positionScore = 100 - (position / totalCitations * 100)

// Relevance score: LLM-based evaluation
// Context quality score: LLM-based evaluation of surrounding text
```

**Output:**
```typescript
interface CitationQualityAnalysis {
  averageQualityScore: number; // 0-100
  highQualityCitations: number; // Score >= 70
  mediumQualityCitations: number; // Score 40-69
  lowQualityCitations: number; // Score < 40
  qualityByProvider: Record<string, number>; // { claude: 85, gpt4: 78, ... }
  topQualityCitations: Array<{ query: string; source: string; score: number }>;
  recommendations: string[];
}
```

---

## Implementation Plan

### Week 1: Source Authority + Structured Data
**Days 1-3: Source Authority Analysis**
- [ ] Research Moz API vs Ahrefs API (choose one)
- [ ] Create `citation_sources` table migration
- [ ] Implement Moz API integration service
- [ ] Create API route for domain authority lookup
- [ ] Test with sample domains
- [ ] Implement batch processing

**Days 4-5: Structured Data Audit**
- [ ] Create `structured_data_audits` table migration
- [ ] Implement JSON-LD extraction service
- [ ] Implement Schema.org validation
- [ ] Create structured data scoring algorithm
- [ ] Test with sample URLs

### Week 2: Citation Analysis
**Days 1-2: Citation Diversity Analysis**
- [ ] Implement citation diversity service (uses existing data)
- [ ] Create diversity scoring algorithm
- [ ] Add API route for diversity analysis
- [ ] Test with real query results

**Days 3-5: Citation Quality Scoring**
- [ ] Migrate `query_results` table (add quality fields)
- [ ] Implement LLM-based relevance scoring
- [ ] Implement context quality analysis
- [ ] Create citation quality scoring service
- [ ] Batch score existing citations

### Week 3: AI Crawlers + Backlinks
**Days 1-2: AI Crawler Analytics**
- [ ] Create `ai_crawler_logs` table migration
- [ ] Implement crawler identification service
- [ ] Create JavaScript snippet for client sites
- [ ] Create API endpoint for crawler data
- [ ] Build crawler analytics dashboard

**Days 3-5: Backlink Profile Analysis**
- [ ] Create `backlink_profiles` table migration
- [ ] Integrate Moz/Ahrefs backlink API
- [ ] Implement backlink analysis service
- [ ] Create backlink quality scoring
- [ ] Test with sample domains

### Week 4: Integration + Testing
**Days 1-2: Integration**
- [ ] Create source intelligence summary service
- [ ] Integrate with AEO Readiness Score (Data Quality dimension)
- [ ] Create API routes for all features
- [ ] Add to assessment workflow

**Days 3-5: Testing + Documentation**
- [ ] E2E testing of all source intelligence features
- [ ] Unit tests for all services
- [ ] Performance optimization
- [ ] Documentation
- [ ] Create audit log

---

## Technical Stack

**External APIs:**
- Moz API (Links API, Domain Authority)
- Ahrefs API (Domain Rating, Backlinks)
- Schema.org validator (custom implementation)

**LLM Integration:**
- Claude Sonnet 4.5 for relevance scoring
- Temperature 0 (deterministic)

**Database:**
- 4 new tables (citation_sources, ai_crawler_logs, structured_data_audits, backlink_profiles)
- 2 table migrations (query_results alterations)

---

## Cost Analysis

### External API Costs (Monthly)
- **Moz Pro:** $99/month (100 queries/day)
- **Ahrefs Lite:** $129/month (500 queries/day)
- **Choose:** Moz (cheaper, sufficient for MVP)

### LLM Costs (Monthly)
- **Citation relevance scoring:** ~$0.005 per citation
- **Context quality analysis:** ~$0.005 per citation
- **Estimated:** ~$50-100/month for 10,000 citations

### Development Cost
- **Time:** 3-4 weeks (~80-100 hours)
- **Cost:** ~$24,000-$30,000 @ $300/hour

---

## Success Criteria

### Functional Requirements
- [ ] Domain authority data fetched from Moz API
- [ ] Structured data extracted and validated
- [ ] Citation diversity calculated
- [ ] Citation quality scored (LLM-based)
- [ ] AI crawler activity tracked
- [ ] Backlink profiles analyzed
- [ ] All features integrated into assessment workflow

### Non-Functional Requirements
- [ ] Type-safe (0 TypeScript errors)
- [ ] API rate limits respected
- [ ] Caching for external API responses (30-day TTL)
- [ ] Error handling for API failures
- [ ] Tests passing (unit + E2E)

### Business Requirements
- [ ] Source intelligence data enhances AEO Readiness Score
- [ ] Recommendations identify $50k-$150k service opportunities
- [ ] Structured data audit provides actionable insights
- [ ] Citation quality analysis differentiates high/low-value citations

---

## Next Steps

1. **Choose API:** Moz vs Ahrefs (recommend Moz for cost)
2. **Create migrations:** 4 new tables
3. **Implement services:** 6 feature services
4. **Create API routes:** RESTful endpoints
5. **Test:** E2E + unit tests
6. **Integrate:** Add to assessment workflow
7. **Document:** Create audit log

---

**Status:** PLANNING COMPLETE
**Ready For:** Implementation (Week 1: Source Authority + Structured Data)
