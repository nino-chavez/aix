# Profound Integration Strategy
**Information Architecture & Product Roadmap**

**Version:** 1.0.0
**Date:** 2025-11-21
**Status:** Strategic Planning

---

## Executive Summary

This document outlines a dual-track strategy for leveraging Profound's AI Agent Analytics data:

1. **Track A:** Integrate Profound into AIQ to create a comprehensive AEO platform combining synthetic testing with real-world validation
2. **Track B:** Build a standalone AI Traffic Analytics platform for a different market segment

### Key Insight: The Synthetic-Real Gap

**AIQ (Synthetic):** Proactive simulation - "What *would* AI say?"
**Profound (Real):** Reactive measurement - "What *did* AI actually say?"

**Together:** Complete AEO visibility - predict, measure, optimize, validate.

---

## Part 1: AIQ + Profound Integration

### 1.1 Data Architecture Analysis

#### Profound Data Model

```
Organization (Multi-tenant isolation via API key)
├── Categories (Datasets for filtering)
├── Visibility Reports
│   ├── Company rankings by visibility score
│   ├── Trends over time (daily granularity)
│   ├── Topic and prompt type analysis
│   ├── Platform-specific performance
│   └── Regional visibility breakdown
├── Sentiment Analysis
│   ├── Company sentiment rankings
│   └── Theme-based sentiment distribution
├── Citation Reports
│   ├── Domain citation frequency
│   └── Share of voice metrics
├── Raw Prompt/Answer Data
│   └── Unprocessed AI responses
└── Agent Activity Logs
    ├── Total log counts (filtered)
    └── Bot citation tracking
```

#### AIQ Data Model (Current)

```
Organization (Supabase RLS multi-tenant)
├── Users (Role-based access)
├── API Keys (Per-org encrypted LLM credentials)
├── Queries (Consultant-created test queries)
│   ├── Query execution results
│   ├── Multi-LLM responses
│   └── Citation tracking
├── Cost Tracking
└── Analytics (Query performance)
```

#### Integration Data Model (Proposed)

```
Organization
├── AIQ Data (Synthetic Testing)
│   ├── Test Queries (Consultant-created)
│   ├── Predicted Responses (Multi-LLM)
│   ├── Expected Citations
│   └── Baseline Scores
└── Profound Data (Real-World Validation)
    ├── Actual Agent Traffic
    ├── Real User Questions
    ├── Actual Citations
    └── Production Performance
```

### 1.2 Enhanced AIQ Features

#### Feature 1: Real-World Validation Dashboard

**Problem Solved:** Consultants can simulate queries but don't know if their predictions match reality.

**Solution:**
- Side-by-side comparison: AIQ synthetic queries vs Profound real queries
- Validation scoring: How accurate were our test queries?
- Gap analysis: What are users asking that we didn't test?

**Data Sources:**
- AIQ: `/queries`, `/query_results`
- Profound: `/v1/prompts/answers`, `/v1/logs/raw`

**Metrics:**
- Query prediction accuracy rate
- Citation prediction accuracy rate
- Coverage score (% of real queries we tested)

**UI Components:**
```
┌─────────────────────────────────────────┐
│ Validation Dashboard                     │
├─────────────────────────────────────────┤
│                                          │
│  Prediction Accuracy: 87%  ↑ +5%        │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━     │
│                                          │
│  ┌──────────────┬──────────────┐        │
│  │  Predicted   │    Actual    │        │
│  ├──────────────┼──────────────┤        │
│  │ 12 citations │ 10 citations │ ✓      │
│  │ Positive     │ Positive     │ ✓      │
│  │ #3 rank      │ #4 rank      │ ~      │
│  └──────────────┴──────────────┘        │
│                                          │
│  Untested Real Queries (23)              │
│  • "What are the best..."               │
│  • "How does X compare to..."           │
│  • "Why should I choose..."             │
│                                          │
└─────────────────────────────────────────┘
```

**Implementation:**
- Database: New `validation_reports` table linking AIQ queries to Profound data
- API: Server Action to fetch Profound data and compare
- Caching: 24-hour cache for Profound data (rate limit: 600/hr)

---

#### Feature 2: AI Agent Traffic Analytics

**Problem Solved:** Clients don't know which AI agents are crawling their site or what they're indexing.

**Solution:**
- Real-time bot activity monitoring
- Crawler identification (ChatGPT-User, Claude-Web, Gemini-Bot, etc.)
- Content indexing patterns

**Data Sources:**
- Profound: `/v1/logs/raw/bots`

**Metrics:**
- Bot visit frequency by agent type
- Pages crawled per agent
- Crawl depth and patterns
- Time since last crawl

**UI Components:**
```
┌─────────────────────────────────────────┐
│ AI Agent Traffic                         │
├─────────────────────────────────────────┤
│                                          │
│  Active AI Crawlers (Last 30 Days)       │
│                                          │
│  ● ChatGPT-User     1,247 visits  ━━━━━ │
│  ● Claude-Web         892 visits  ━━━━  │
│  ● Gemini-Bot         634 visits  ━━━   │
│  ● Perplexity         421 visits  ━━    │
│                                          │
│  Most Indexed Pages                      │
│  1. /products/overview    347 crawls     │
│  2. /about                289 crawls     │
│  3. /blog/guide           156 crawls     │
│                                          │
│  Crawl Health                            │
│  Last ChatGPT crawl: 2 hours ago   ✓    │
│  Last Claude crawl:  6 hours ago   ✓    │
│  Last Gemini crawl:  3 days ago    ⚠    │
│                                          │
└─────────────────────────────────────────┘
```

**Business Value:**
- Identify crawl gaps (agents not visiting)
- Optimize content for most active crawlers
- Monitor crawl frequency changes
- Alert on crawler access issues

---

#### Feature 3: Citation Source Verification

**Problem Solved:** AIQ predicts citations, but consultants can't verify if they're happening in production.

**Solution:**
- Real citation tracking from Profound
- Citation gap analysis (predicted vs actual)
- Competitive citation benchmarking

**Data Sources:**
- AIQ: Citation data from query results
- Profound: `/v1/reports/citations`

**Metrics:**
- Citation accuracy rate (predicted vs actual)
- Share of voice (actual)
- Citation growth over time
- Competitive positioning

**UI Components:**
```
┌─────────────────────────────────────────┐
│ Citation Verification                    │
├─────────────────────────────────────────┤
│                                          │
│  Predicted Citations  │  Actual Citations│
│  ─────────────────────┼─────────────────│
│         85            │        72        │
│                       │   -13 gap  ⚠     │
│                                          │
│  Citation Sources (Real)                 │
│  yoursite.com/products    24 citations   │
│  yoursite.com/about       18 citations   │
│  yoursite.com/blog        15 citations   │
│                                          │
│  Competitive Share of Voice              │
│  #1 competitor.com         34%           │
│  #2 yoursite.com           28%  ← YOU    │
│  #3 other.com              19%           │
│                                          │
└─────────────────────────────────────────┘
```

**Business Value:**
- Validate AEO optimization recommendations
- Prove ROI with real citation data
- Identify content that's under-performing vs predictions

---

#### Feature 4: Real User Question Intelligence

**Problem Solved:** Consultants create test queries based on assumptions, not real user behavior.

**Solution:**
- Access to actual questions users are asking AI
- Topic clustering and trend analysis
- Query recommendation engine for better test coverage

**Data Sources:**
- Profound: `/v1/prompts/answers` (raw questions)

**Metrics:**
- Top question categories
- Question volume trends
- Question sentiment distribution
- Untested question coverage

**UI Components:**
```
┌─────────────────────────────────────────┐
│ Real User Questions                      │
├─────────────────────────────────────────┤
│                                          │
│  Top Question Categories (Last 30 Days)  │
│                                          │
│  Pricing & Costs        1,247 questions  │
│  Product Comparison       892 questions  │
│  Features & Benefits      634 questions  │
│  Customer Support         421 questions  │
│                                          │
│  Trending Questions (↑ This Week)        │
│  • "How much does X cost compared to..." │
│  • "What are the pros and cons of..."    │
│  • "Is X better than Y for..."           │
│                                          │
│  Recommended Test Queries                │
│  Based on real questions you haven't     │
│  tested yet:                             │
│  [ + Add ] "What's the ROI of X vs Y?"   │
│  [ + Add ] "How long does setup take?"   │
│                                          │
└─────────────────────────────────────────┘
```

**Business Value:**
- Data-driven query creation (not assumptions)
- Identify blind spots in test coverage
- Align content strategy with actual user intent

---

#### Feature 5: Enhanced AEO Readiness Score

**Problem Solved:** Current AEO score is based on synthetic testing only, not real-world performance.

**Solution:**
- Dual scoring system: Predicted Score + Actual Score
- Real-world validation of 4 dimensions
- Before/after measurement with real traffic

**Current Score Dimensions:**
1. Visibility (30%) - Brand mention frequency
2. Content Readiness (25%) - Quality of citations
3. Data Quality (25%) - Structured data optimization
4. AI Optimization (20%) - Technical AEO factors

**Enhanced Score with Profound:**
```
Dimension              | Predicted | Actual | Variance
-----------------------|-----------|--------|----------
Visibility (30%)       |    85     |   78   |   -7
Content Readiness (25%)|    72     |   69   |   -3
Data Quality (25%)     |    91     |   88   |   -3
AI Optimization (20%)  |    68     |   74   |   +6
-----------------------|-----------|--------|----------
TOTAL SCORE           |    79     |   76   |   -3
```

**Metrics:**
- Predicted vs Actual score variance
- Real visibility growth over time
- Actual citation improvement
- Real share of voice movement

**UI Components:**
```
┌─────────────────────────────────────────┐
│ AEO Readiness Score                      │
├─────────────────────────────────────────┤
│                                          │
│  Overall Score: 76/100 (Good)            │
│  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │
│  Predicted: 79  │  Variance: -3 points  │
│                                          │
│  Dimension Breakdown                     │
│                                          │
│  Visibility (30%)                        │
│  Predicted: 85 ━━━━━━━━━━━━━━━━━━       │
│  Actual:    78 ━━━━━━━━━━━━━━━          │
│              Real-world gap: -7 points   │
│                                          │
│  Content Readiness (25%)                 │
│  Predicted: 72 ━━━━━━━━━━━━━━           │
│  Actual:    69 ━━━━━━━━━━━━             │
│              Real-world gap: -3 points   │
│                                          │
│  [View Full Report] [Track Progress]     │
│                                          │
└─────────────────────────────────────────┘
```

**Business Value:**
- Prove AEO optimization ROI with real data
- Identify prediction vs reality gaps
- Track real improvement over time
- Justify service fees with measurable results

---

#### Feature 6: Competitive Intelligence Enhancement

**Problem Solved:** AIQ shows competitive benchmarking from synthetic queries, but not real market position.

**Solution:**
- Real share of voice from Profound
- Actual sentiment vs predicted
- Competitive citation tracking

**Data Sources:**
- AIQ: Competitive analysis from multi-LLM queries
- Profound: `/v1/reports/visibility`, `/v1/reports/sentiment`, `/v1/reports/citations`

**Metrics:**
- Real share of voice by competitor
- Sentiment distribution (actual)
- Citation frequency rank
- Visibility score rank

**UI Components:**
```
┌─────────────────────────────────────────┐
│ Competitive Intelligence                 │
├─────────────────────────────────────────┤
│                                          │
│  Share of Voice (Real AI Responses)      │
│                                          │
│  Rank | Brand          | SoV | Change   │
│  ─────┼────────────────┼─────┼─────────│
│   #1  │ Competitor A   | 34% │ +2%  ↑  │
│   #2  │ Your Brand     | 28% │ +5%  ↑  │
│   #3  │ Competitor B   | 19% │ -3%  ↓  │
│   #4  │ Competitor C   | 12% │ -1%  ↓  │
│                                          │
│  Sentiment Analysis (Real)               │
│  Your Brand:     78% positive  ━━━━━━━  │
│  Competitor A:   82% positive  ━━━━━━━━ │
│  Competitor B:   65% positive  ━━━━━    │
│                                          │
│  [View Detailed Analysis]                │
│                                          │
└─────────────────────────────────────────┘
```

**Business Value:**
- Real market positioning data (not simulated)
- Track competitive movement over time
- Identify competitor strengths/weaknesses
- Data-driven competitive strategy

---

### 1.3 Integration Architecture

#### Phase 1: Foundation (Weeks 1-2)

**Goal:** Establish Profound API integration infrastructure

**Deliverables:**
1. Profound API client library (`lib/api/profound/`)
   - Authentication handling
   - Rate limiting (600/hr)
   - Error handling and retries
   - Response caching (24hr TTL)

2. Database schema updates
   ```sql
   -- Store Profound API credentials
   CREATE TABLE profound_integrations (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     organization_id UUID NOT NULL REFERENCES organizations(id),
     api_key_encrypted TEXT NOT NULL,
     api_key_hash TEXT NOT NULL,
     is_active BOOLEAN DEFAULT true,
     created_at TIMESTAMPTZ DEFAULT NOW(),
     updated_at TIMESTAMPTZ DEFAULT NOW()
   );

   -- Cache Profound data for rate limiting
   CREATE TABLE profound_data_cache (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     organization_id UUID NOT NULL REFERENCES organizations(id),
     endpoint TEXT NOT NULL,
     params JSONB NOT NULL,
     response JSONB NOT NULL,
     cached_at TIMESTAMPTZ DEFAULT NOW(),
     expires_at TIMESTAMPTZ NOT NULL
   );

   -- Map AIQ queries to Profound data
   CREATE TABLE validation_reports (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     organization_id UUID NOT NULL REFERENCES organizations(id),
     query_id UUID REFERENCES queries(id),
     profound_category_id TEXT NOT NULL,
     predicted_metrics JSONB NOT NULL,
     actual_metrics JSONB NOT NULL,
     variance_analysis JSONB NOT NULL,
     generated_at TIMESTAMPTZ DEFAULT NOW()
   );
   ```

3. API key management UI
   - Settings → Integrations → Profound API
   - Encrypted storage (reuse existing encryption infrastructure)
   - Connection testing

**Technical Stack:**
- API Client: TypeScript with Zod validation
- Caching: Redis-compatible cache (Vercel KV)
- Encryption: AES-256-GCM (existing infrastructure)

**Testing:**
- Unit tests for API client
- Integration tests for cache layer
- E2E test for API key configuration

---

#### Phase 2: Real-World Validation (Weeks 3-4)

**Goal:** Launch validation dashboard comparing synthetic vs real data

**Deliverables:**
1. Data synchronization service
   - Periodic fetch from Profound (respect rate limits)
   - Map Profound data to AIQ queries
   - Calculate variance metrics

2. Validation Dashboard UI
   - Prediction accuracy scoring
   - Gap analysis visualization
   - Untested query recommendations

3. Background worker job
   - Scheduled sync (daily)
   - Alert on significant variances
   - Update validation reports

**Technical Stack:**
- Worker: Railway deployment (existing)
- Scheduling: Node-cron
- Notifications: Email (Resend) + in-app

**Testing:**
- Unit tests for variance calculations
- Integration tests for data mapping
- E2E test for dashboard workflow

---

#### Phase 3: AI Agent Traffic (Weeks 5-6)

**Goal:** Launch AI crawler monitoring and analytics

**Deliverables:**
1. Bot activity tracking
   - Fetch from `/v1/logs/raw/bots`
   - Identify crawler types
   - Track crawl patterns

2. Agent Traffic Dashboard
   - Active crawler list
   - Crawl frequency charts
   - Content indexing heatmap

3. Crawler health alerts
   - Alert on missing crawlers
   - Alert on crawl frequency drops
   - Recommendations for optimization

**Technical Stack:**
- Charts: Recharts (existing)
- Heatmap: D3.js or custom SVG
- Alerts: Real-time via Supabase Realtime

**Testing:**
- Unit tests for crawler identification
- Integration tests for log parsing
- E2E test for dashboard

---

#### Phase 4: Citation & Question Intelligence (Weeks 7-8)

**Goal:** Launch citation verification and real question analytics

**Deliverables:**
1. Citation tracking
   - Real citation data from Profound
   - Citation gap analysis
   - Share of voice calculation

2. Question intelligence
   - Real user question extraction
   - Topic clustering (NLP)
   - Query recommendation engine

3. Enhanced dashboards
   - Citation verification view
   - Real questions explorer
   - Query suggestion widget

**Technical Stack:**
- NLP: OpenAI embeddings for clustering
- Storage: Vector database (Supabase pgvector)
- UI: Shadcn/ui components

**Testing:**
- Unit tests for clustering algorithm
- Integration tests for citation matching
- E2E test for question explorer

---

#### Phase 5: Enhanced AEO Score (Weeks 9-10)

**Goal:** Launch dual scoring system with real-world validation

**Deliverables:**
1. Dual score calculation
   - Predicted score (existing)
   - Actual score (from Profound)
   - Variance analysis by dimension

2. Score tracking
   - Historical score tracking
   - Before/after comparison
   - ROI measurement

3. Enhanced score report
   - Side-by-side score display
   - Dimension-level variance
   - Improvement recommendations

**Technical Stack:**
- Score calculation: PostgreSQL functions
- Time-series: Optimized for trend analysis
- Reporting: PDF generation (existing)

**Testing:**
- Unit tests for score algorithms
- Integration tests for historical tracking
- E2E test for score report

---

#### Phase 6: Competitive Intelligence (Weeks 11-12)

**Goal:** Launch real competitive analytics

**Deliverables:**
1. Competitive data integration
   - Share of voice tracking
   - Sentiment comparison
   - Citation ranking

2. Competitive dashboard
   - Market position visualization
   - Trend analysis
   - Competitive alerts

3. White-label reporting enhancement
   - Include real competitive data
   - Before/after competitive position
   - Market movement analysis

**Technical Stack:**
- Data visualization: Recharts
- PDF generation: Existing infrastructure
- Alerts: Supabase Realtime

**Testing:**
- Unit tests for competitive metrics
- Integration tests for data aggregation
- E2E test for competitive dashboard

---

### 1.4 Business Impact for AIQ

**Service Tier Enhancements:**

| Tier | Current Value | Enhanced with Profound | New Value Prop |
|------|---------------|------------------------|----------------|
| **Starter** ($75k-$150k) | Synthetic testing only | + Real-world validation | "Predict AND verify" |
| **Growth** ($250k-$500k) | Multi-LLM testing | + Agent traffic analytics | "Know how AI sees you" |
| **Enterprise** ($750k-$1.45M) | Full AEO suite | + Real competitive intelligence | "Dominate AI visibility" |

**ROI Proof Points:**
- Before: "Our model predicts 85% visibility"
- After: "Real data shows 78% visibility, up from 45% pre-engagement"

**Consultant Workflow Enhancement:**
```
1. Create synthetic queries (AIQ)
2. Run multi-LLM tests (AIQ)
3. Generate predicted AEO score (AIQ)
4. ✨ Validate with real data (Profound)
5. ✨ Show actual performance (Profound)
6. Optimize based on gaps (AIQ)
7. ✨ Prove improvement (Profound)
8. Generate white-label report (AIQ + Profound)
```

---

## Part 2: Standalone Profound Application

### 2.1 Market Analysis

**AIQ Market:**
- Target: Enterprise consultants
- Positioning: Internal consulting platform
- Price: $475k-$1.45M engagements
- Model: Service delivery tool

**Standalone Market (Proposed):**
- Target: In-house marketing teams, SEO agencies, content strategists
- Positioning: AI Traffic Analytics SaaS
- Price: $99-$999/month subscription
- Model: Self-service SaaS product

**Key Difference:** Different buyer, different use case, no overlap.

---

### 2.2 Product Concept: "Agentic" (AI Traffic Analytics)

**Tagline:** "Google Analytics for AI Agents"

**Problem Statement:**
Marketing teams and SEO professionals are flying blind in the AI era. They don't know:
- Which AI agents are crawling their site
- What questions users are asking AI about their brand
- How often they're cited in AI responses
- How they rank vs competitors in AI visibility

**Solution:**
Real-time AI traffic analytics platform that shows:
1. Which AI crawlers visit your site
2. What real users are asking AI about your topic
3. How often you're cited in AI responses
4. Your competitive position in AI visibility

---

### 2.3 Core Features

#### Dashboard 1: AI Crawler Analytics

**Purpose:** Understand which AI agents are indexing your content

**Metrics:**
- Active crawler identification (ChatGPT, Claude, Gemini, Perplexity)
- Visit frequency and patterns
- Pages indexed by each agent
- Crawl depth analysis
- Time since last crawl
- Crawl health score

**Widgets:**
```
┌─────────────────────────────────────────┐
│ Active AI Crawlers (30 Days)            │
├─────────────────────────────────────────┤
│ ChatGPT-User    ████████████  1,247     │
│ Claude-Web      ████████      892       │
│ Gemini-Bot      ██████        634       │
│ Perplexity      ████          421       │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Crawl Activity Timeline                  │
├─────────────────────────────────────────┤
│ [7-day chart showing crawler visits]     │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Most Indexed Pages                       │
├─────────────────────────────────────────┤
│ /products/overview      347 crawls       │
│ /about                  289 crawls       │
│ /blog/seo-guide         156 crawls       │
└─────────────────────────────────────────┘
```

**User Value:**
- Identify crawler gaps (agents not visiting)
- Optimize for most active crawlers
- Monitor indexing health
- Alert on crawler access issues

---

#### Dashboard 2: AI Citation Tracker

**Purpose:** Track when and how you're cited in AI responses

**Metrics:**
- Total citation count
- Citation growth/decline
- Share of voice vs competitors
- Citation sources (which URLs)
- Platform breakdown (ChatGPT vs Claude vs Gemini)
- Citation sentiment

**Widgets:**
```
┌─────────────────────────────────────────┐
│ Citation Overview                        │
├─────────────────────────────────────────┤
│ Total Citations (30 Days): 1,247         │
│ ↑ +23% vs previous period                │
│                                          │
│ Share of Voice: 28%                      │
│ Rank: #2 of 8 competitors                │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Citation Trend                           │
├─────────────────────────────────────────┤
│ [30-day line chart]                      │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Top Cited Pages                          │
├─────────────────────────────────────────┤
│ yoursite.com/products    247 citations   │
│ yoursite.com/blog        189 citations   │
│ yoursite.com/about       156 citations   │
└─────────────────────────────────────────┘
```

**Alerts:**
- Citation count drops significantly
- Competitor overtakes you
- New citation source discovered
- Negative sentiment detected

---

#### Dashboard 3: Question Intelligence

**Purpose:** Understand what users are asking AI about your industry

**Metrics:**
- Top question categories
- Question volume trends
- Related questions to your brand
- Question sentiment
- Unanswered questions (no citation opportunities)

**Widgets:**
```
┌─────────────────────────────────────────┐
│ Top Question Categories                  │
├─────────────────────────────────────────┤
│ Pricing & Costs        1,247 questions   │
│ Product Comparison       892 questions   │
│ Features & Benefits      634 questions   │
│ Customer Support         421 questions   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Trending Questions (↑ This Week)         │
├─────────────────────────────────────────┤
│ • "How much does X cost compared to Y?"  │
│ • "What are the pros and cons of X?"     │
│ • "Is X better than Y for small teams?"  │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Citation Opportunities                   │
├─────────────────────────────────────────┤
│ Questions where you're NOT cited:        │
│ • "What's the best X for startups?"      │
│   Cited: competitor.com                  │
│   [Create Content] [Optimize Page]       │
└─────────────────────────────────────────┘
```

**User Value:**
- Data-driven content strategy
- Identify citation gaps
- Understand user intent
- Competitive intelligence

---

#### Dashboard 4: Competitive Benchmarking

**Purpose:** See how you stack up vs competitors in AI visibility

**Metrics:**
- Share of voice ranking
- Citation frequency vs competitors
- Sentiment comparison
- Visibility score (0-100)
- Competitive movement (weekly/monthly)

**Widgets:**
```
┌─────────────────────────────────────────┐
│ Market Position                          │
├─────────────────────────────────────────┤
│ Rank | Brand        | Share | Change    │
│ ─────┼──────────────┼───────┼──────────│
│  #1  │ Competitor A │  34%  │ +2%  ↑   │
│  #2  │ YOUR BRAND   │  28%  │ +5%  ↑   │
│  #3  │ Competitor B │  19%  │ -3%  ↓   │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Visibility Score vs Competitors          │
├─────────────────────────────────────────┤
│ YOUR BRAND        78 ████████████        │
│ Competitor A      85 ██████████████      │
│ Competitor B      72 ███████████         │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Competitive Alerts                       │
├─────────────────────────────────────────┤
│ ⚠ Competitor B gained 5 points this week │
│ ✓ You moved up 1 rank position           │
└─────────────────────────────────────────┘
```

---

#### Dashboard 5: AI SEO Optimization

**Purpose:** Actionable recommendations to improve AI visibility

**Features:**
- AEO health score
- Technical optimization checklist
- Content recommendations
- Citation gap analysis
- Crawler accessibility audit

**Widgets:**
```
┌─────────────────────────────────────────┐
│ AEO Health Score: 78/100 (Good)          │
├─────────────────────────────────────────┤
│ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━       │
│                                          │
│ Crawler Access        ✓ Excellent        │
│ Citation Quality      ⚠ Needs Work       │
│ Content Coverage      ✓ Good             │
│ Competitive Position  ✓ Good             │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│ Recommended Actions                      │
├─────────────────────────────────────────┤
│ 1. ⚠ Create content for "best X for Y"  │
│    Impact: High | Effort: Medium         │
│    [View Details] [Mark Done]            │
│                                          │
│ 2. ⚠ Optimize /pricing for citations     │
│    Impact: Medium | Effort: Low          │
│    [View Details] [Mark Done]            │
└─────────────────────────────────────────┘
```

---

### 2.4 End-User Use Cases

#### Use Case 1: SEO Manager at SaaS Company

**Persona:** Sarah, SEO Manager at mid-size B2B SaaS

**Problem:**
- Company invests heavily in traditional SEO
- Rankings are good, but traffic is plateauing
- Doesn't know if AI is cannibalizing search traffic
- Competitors mentioned in ChatGPT, they're not

**How Agentic Helps:**
1. **Discovery:** Sees that ChatGPT rarely cites her company (12% share of voice)
2. **Analysis:** Competitors rank higher because they have dedicated comparison pages
3. **Action:** Creates "X vs Y" comparison content
4. **Measurement:** Citations increase 45% in 30 days
5. **Reporting:** Shows CMO that AI visibility improved

**Value:** Quantifiable AI visibility improvement, data-driven content strategy

---

#### Use Case 2: Digital Marketing Agency

**Persona:** Mike, Agency Owner with 20 clients

**Problem:**
- Clients asking about "AI SEO" and "ChatGPT optimization"
- No tools to measure or improve AI visibility
- Can't prove ROI for AEO work
- Needs scalable solution for multiple clients

**How Agentic Helps:**
1. **Multi-client dashboard:** Monitor all 20 clients in one view
2. **White-label reporting:** Send branded monthly AI visibility reports
3. **Competitive tracking:** Show clients how they rank vs competitors
4. **Alert system:** Get notified when client citations drop
5. **Content recommendations:** Automated suggestions for each client

**Value:** New service offering, recurring revenue, client retention

---

#### Use Case 3: Content Strategist at Enterprise

**Persona:** Jennifer, Content Strategy Lead at Fortune 500

**Problem:**
- Creating content based on gut feel and Google search data
- Doesn't know what questions people are asking AI
- Traditional SEO tools don't show AI query intent
- Needs to justify content investments to executives

**How Agentic Helps:**
1. **Question intelligence:** See 1000s of real questions users asked AI
2. **Gap analysis:** Identify topics they're not covering
3. **Trend tracking:** Spot emerging questions before competitors
4. **ROI measurement:** Show increased citations = content working
5. **Executive reporting:** Data-driven content strategy presentations

**Value:** Better content strategy, prove content ROI, competitive advantage

---

#### Use Case 4: E-commerce Brand Manager

**Persona:** Alex, Brand Manager at D2C brand

**Problem:**
- Shoppers asking AI "best X for Y" - brand not appearing
- Losing sales to competitors mentioned in AI responses
- Amazon reviews cited, but brand's site is not
- Needs to improve brand awareness in AI era

**How Agentic Helps:**
1. **Citation audit:** Discover they're rarely cited for product categories
2. **Competitor analysis:** See that competitors have better product descriptions
3. **Content optimization:** Optimize product pages for AI citations
4. **Question tracking:** See what shoppers are asking about product category
5. **Share of voice:** Track brand visibility vs competitors

**Value:** Increased AI-driven traffic, better brand positioning, competitive intelligence

---

#### Use Case 5: PR/Communications Manager

**Persona:** Rachel, Head of Communications at startup

**Problem:**
- Journalists asking AI for expert sources
- Competitors mentioned as thought leaders, they're not
- Spent money on PR, can't measure AI visibility impact
- Needs to track brand sentiment in AI responses

**How Agentic Helps:**
1. **Sentiment tracking:** Monitor how AI describes the brand
2. **Citation tracking:** See when media coverage leads to AI citations
3. **Thought leadership:** Identify topics where they could be cited
4. **Crisis monitoring:** Alert on negative sentiment in AI responses
5. **PR ROI:** Prove press coverage → increased AI visibility

**Value:** Measure PR impact, improve thought leadership, crisis management

---

### 2.5 Pricing Model (SaaS)

#### Tier 1: Starter ($99/month)
- 1 domain
- AI crawler tracking
- Citation monitoring
- Basic competitive analysis (3 competitors)
- Email reports (monthly)
- 6-month data retention

**Target:** Small businesses, solo marketers, agencies testing the product

---

#### Tier 2: Professional ($299/month)
- 3 domains
- Advanced crawler analytics
- Real-time citation tracking
- Full competitive analysis (10 competitors)
- Question intelligence
- White-label reporting
- Slack/email alerts
- 12-month data retention
- API access (1000 calls/month)

**Target:** SEO agencies, mid-size marketing teams, consultants

---

#### Tier 3: Enterprise ($999/month)
- Unlimited domains
- Multi-user access (role-based)
- Advanced question intelligence
- Custom competitive sets
- Priority support
- Unlimited API access
- 24-month data retention
- Custom integrations
- Dedicated success manager

**Target:** Enterprise brands, large agencies, enterprise SaaS companies

---

#### Add-ons:
- **White-label:** $199/month (remove branding, custom domain)
- **Additional domains:** $49/month per domain
- **Historical data:** $299 one-time (import 12+ months historical)
- **Custom reports:** $99/month (scheduled custom reports)

---

### 2.6 Technical Architecture (Standalone)

#### Tech Stack

**Frontend:**
- Next.js 15 (App Router)
- TypeScript strict mode
- Tailwind CSS + shadcn/ui
- Recharts for data visualization

**Backend:**
- Next.js API Routes
- Supabase PostgreSQL (multi-tenant with RLS)
- Supabase Realtime (alerts)
- Redis (Vercel KV) for caching

**External APIs:**
- Profound API (primary data source)
- OpenAI (question clustering, NLP)

**Deployment:**
- Vercel (frontend + serverless functions)
- Supabase (database + auth)
- Railway (background workers)

**Monitoring:**
- Sentry (error tracking)
- PostHog (product analytics)
- LogRocket (session replay)

---

#### Database Schema

```sql
-- Organizations (multi-tenant)
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  plan_tier TEXT NOT NULL DEFAULT 'starter',
  profound_api_key_encrypted TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Domains
CREATE TABLE domains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  domain TEXT NOT NULL,
  is_primary BOOLEAN DEFAULT false,
  profound_category_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Competitors
CREATE TABLE competitors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  domain_id UUID REFERENCES domains(id),
  competitor_domain TEXT NOT NULL,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- AI Crawler Activity (cached from Profound)
CREATE TABLE crawler_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES domains(id),
  crawler_type TEXT NOT NULL, -- ChatGPT, Claude, Gemini, etc.
  visit_count INTEGER NOT NULL,
  pages_crawled JSONB,
  last_crawl_at TIMESTAMPTZ,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Citations (cached from Profound)
CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES domains(id),
  cited_url TEXT NOT NULL,
  citation_count INTEGER NOT NULL,
  platform TEXT NOT NULL, -- ChatGPT, Claude, etc.
  sentiment TEXT, -- positive, neutral, negative
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Questions (cached from Profound)
CREATE TABLE questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES domains(id),
  question_text TEXT NOT NULL,
  question_embedding VECTOR(1536), -- OpenAI embedding
  category TEXT,
  ask_count INTEGER DEFAULT 1,
  is_cited BOOLEAN DEFAULT false,
  first_seen_at TIMESTAMPTZ DEFAULT NOW()
);

-- Share of Voice (calculated)
CREATE TABLE share_of_voice (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID NOT NULL REFERENCES domains(id),
  competitor_id UUID REFERENCES competitors(id),
  share_percentage DECIMAL(5,2) NOT NULL,
  rank INTEGER,
  period_start TIMESTAMPTZ NOT NULL,
  period_end TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alerts
CREATE TABLE alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id),
  domain_id UUID REFERENCES domains(id),
  alert_type TEXT NOT NULL, -- citation_drop, crawler_missing, rank_change
  severity TEXT NOT NULL, -- info, warning, critical
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

#### Background Workers

**Worker 1: Data Sync (Hourly)**
- Fetch latest data from Profound API
- Update crawler activity, citations, questions
- Calculate share of voice
- Generate alerts on significant changes

**Worker 2: Question Clustering (Daily)**
- Extract new questions
- Generate embeddings (OpenAI)
- Cluster similar questions
- Categorize by topic

**Worker 3: Report Generation (Weekly)**
- Generate weekly summary reports
- Email to users
- White-label for agencies

**Worker 4: Competitive Analysis (Daily)**
- Fetch competitor data
- Calculate relative rankings
- Track competitive movement
- Generate competitive alerts

---

### 2.7 Go-to-Market Strategy

#### Phase 1: Beta (Month 1-2)
- Launch with 20 beta users
- Pricing: Free during beta
- Goal: Validate product-market fit, gather feedback
- Marketing: LinkedIn outreach, SEO communities

#### Phase 2: Launch (Month 3-4)
- Public launch with 3 pricing tiers
- Marketing: Product Hunt, SEO blogs, Twitter
- Partnerships: SEO tool integrations (SEMrush, Ahrefs)
- Goal: 100 paying customers

#### Phase 3: Growth (Month 5-12)
- Agency partnerships (white-label)
- Content marketing (AI SEO guides)
- Webinars and demos
- Goal: 1000 paying customers, $500k ARR

---

### 2.8 Differentiation vs Competitors

| Feature | Agentic | Google Analytics | SEMrush/Ahrefs | Profound Direct |
|---------|---------|------------------|----------------|-----------------|
| AI crawler tracking | ✓ | ✗ | ✗ | ✓ |
| Real AI questions | ✓ | ✗ | ✗ | ✓ |
| Citation tracking | ✓ | ✗ | Partial | ✓ |
| Share of voice | ✓ | ✗ | ✓ (search) | ✓ |
| Question clustering | ✓ | ✗ | ✗ | ✗ |
| Competitive benchmarking | ✓ | ✗ | ✓ | ✗ |
| Self-service SaaS | ✓ | ✓ | ✓ | ✗ |
| White-label | ✓ | ✗ | ✗ | ✗ |
| Price | $99-$999/mo | Free | $99-$499/mo | Enterprise |

**Key Differentiator:** Only tool that combines AI crawler data, citation tracking, and question intelligence in one self-service platform.

---

## Part 3: Implementation Roadmap

### Option A: Integrate First (AIQ Enhancement)

**Rationale:** Prove value with existing customer base before building standalone

**Timeline:** 12 weeks
**Investment:** Existing team, no new hires needed
**Risk:** Low (enhancing existing product)
**Upside:** Immediate revenue increase, better AEO scores, competitive advantage

**Phases:**
1. Foundation (Weeks 1-2)
2. Validation Dashboard (Weeks 3-4)
3. Agent Traffic (Weeks 5-6)
4. Citation & Questions (Weeks 7-8)
5. Enhanced Score (Weeks 9-10)
6. Competitive Intelligence (Weeks 11-12)

**Success Metrics:**
- 80% of AIQ customers adopt Profound integration
- 20% increase in average engagement value
- 95% validation accuracy rate
- 50% reduction in prediction variance

---

### Option B: Standalone First (New Product)

**Rationale:** Capture broader market, new revenue stream, faster growth

**Timeline:** 16 weeks
**Investment:** 2-3 additional engineers, 1 designer
**Risk:** Medium (new product, new market)
**Upside:** New market, recurring SaaS revenue, scale potential

**Phases:**
1. MVP Development (Weeks 1-6)
   - Core dashboards
   - Profound API integration
   - Basic competitive analysis
2. Beta Launch (Weeks 7-10)
   - 20 beta users
   - Feedback iteration
   - Pricing validation
3. Public Launch (Weeks 11-14)
   - Marketing campaign
   - Sales automation
   - Customer onboarding
4. Growth (Weeks 15-16)
   - Agency partnerships
   - White-label setup
   - Scale infrastructure

**Success Metrics:**
- 100 paying customers by Month 4
- $30k MRR by Month 6
- 70% monthly retention rate
- 4.5+ product rating

---

### Option C: Parallel Development (Both)

**Rationale:** Maximize opportunity, faster time-to-market for both

**Timeline:** 16 weeks parallel
**Investment:** 4-5 engineers, 1 designer, 1 PM
**Risk:** High (resource intensive, context switching)
**Upside:** Capture both markets simultaneously, shared infrastructure

**Phases:**
- **Team A (AIQ Integration):** Follow Option A timeline
- **Team B (Standalone):** Follow Option B timeline
- **Shared:** API client, database schemas, UI components

**Success Metrics:**
- Both products hit individual success metrics
- 30% code reuse between products
- Shared Profound API costs
- Unified go-to-market for enterprise

---

## Part 4: Recommendations

### Recommended Approach: **Option A (AIQ Integration First)**

**Why:**

1. **Proven Customer Base:** AIQ already has paying customers at high ticket prices
2. **Immediate Value:** Enhance existing product vs building new from scratch
3. **Lower Risk:** Integration vs new product development
4. **Higher Margins:** Service business (AIQ) vs SaaS (standalone)
5. **Validation:** Prove Profound data value before building standalone
6. **Strategic:** Aligns with AIQ's consultant-mediated positioning

**Next Steps:**

1. **Week 1:** Secure Profound API access, set up test environment
2. **Week 2:** Build API client library, database schema
3. **Week 3-4:** Launch validation dashboard with 1-2 pilot customers
4. **Week 5-8:** Roll out to all AIQ customers, gather feedback
5. **Week 9-12:** Complete all 6 feature phases
6. **Week 13-16:** Evaluate standalone opportunity based on learnings

**Decision Point (Week 12):**
After AIQ integration is complete, evaluate standalone product:
- If AIQ customers love Profound data → Build standalone
- If demand from non-AIQ users → Build standalone
- If integration is "nice-to-have" → Deprioritize standalone

---

### Alternative: **Option C (Parallel) IF...**

Consider parallel development if:
- Strong market demand signals for standalone (pre-sales, waitlist)
- Additional engineering resources available
- Want to capture broader market before competitors
- Can secure dedicated team for standalone (no context switching)

**Success Criteria for Parallel:**
- Dedicated teams (no shared engineers)
- Strong PM to coordinate shared infrastructure
- Clear API client ownership
- Unified Profound cost management

---

## Appendix A: Cost Analysis

### AIQ Integration Costs (Option A)

**One-Time:**
- Development: $0 (existing team)
- Infrastructure setup: $500
- **Total:** $500

**Monthly Recurring:**
- Profound API (per org): ~$200/month (600 calls/hr = ~14k calls/day)
- Additional database storage: $50/month
- Worker compute: $100/month
- **Total per customer:** ~$350/month

**Revenue Impact:**
- Service tier increase: +$50k-$100k per engagement
- ROI: 140x-280x monthly cost

---

### Standalone Costs (Option B)

**One-Time:**
- Development (16 weeks, 3 engineers): $120k
- Design and branding: $15k
- Marketing and launch: $10k
- **Total:** $145k

**Monthly Recurring:**
- Profound API (all customers): $2k-$10k (scales with usage)
- Infrastructure (Vercel, Supabase): $500-$2k
- Support and operations: $5k
- **Total:** $7.5k-$17k/month

**Revenue Projections:**
- Month 4: $10k MRR (100 customers × $99)
- Month 12: $50k MRR (500 customers × avg $100)
- Break-even: Month 6

---

## Appendix B: Technical Dependencies

### Profound API Rate Limits

**Constraint:** 600 requests/hour per API key

**Implications:**
- Need caching layer (24-hour TTL minimum)
- Batch requests where possible
- Async background workers for data sync
- Per-organization API keys for AIQ integration

**Mitigation:**
- Redis cache for repeated queries
- Scheduled sync (not real-time)
- Smart cache invalidation
- Rate limit monitoring and alerting

---

### Data Freshness

**Profound Data Delay:** Unknown (need to verify with Profound)

**Assumptions:**
- Crawler activity: Daily updates
- Citations: Near real-time
- Questions: Daily updates
- Competitive data: Daily updates

**Impact:**
- Not suitable for real-time alerting (< 1 hour)
- Suitable for daily/weekly reporting
- Need to set user expectations on data freshness

---

## Appendix C: Open Questions

1. **Profound API Coverage:**
   - What domains/industries does Profound track?
   - Is custom domain onboarding required?
   - What's the historical data availability?

2. **Data Completeness:**
   - Does Profound track ALL AI platforms or subset?
   - How comprehensive is question data?
   - Competitive data requirements?

3. **Commercial Terms:**
   - API pricing structure (per call, per month, per domain?)
   - Enterprise pricing for high-volume usage?
   - White-label partnership opportunities?

4. **Technical Details:**
   - Real-time vs batch data delivery?
   - Webhook support for alerts?
   - Historical data import process?

**Action:** Schedule call with Profound to clarify.

---

**End of Document**

**Next Steps:**
1. Review and approve integration strategy
2. Secure Profound API access
3. Begin Phase 1 development (Weeks 1-2)
4. Pilot with 2-3 AIQ customers
5. Gather feedback and iterate
6. Evaluate standalone opportunity (Week 12)
