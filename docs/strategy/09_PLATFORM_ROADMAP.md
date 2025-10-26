# AIQ Platform Roadmap
**16-Week Implementation Plan**

**Version:** 1.0
**Date:** 2025-10-25
**Classification:** Internal - Implementation
**Purpose:** Define technical development roadmap for AIQ platform

---

## Executive Summary

**Goal:** Build internal platform enabling consultants to generate $475k-$1.45M AEO service engagements

**Timeline:** 16 weeks (5 phases) to production-ready platform

**Investment:** $72,000 development + $45/month infrastructure

**Approach:**
- Keep AIQ's working Next.js/TypeScript stack (80-85% complete)
- Enhance with SemanticIQ's superior query generation (9/10 vs. 6/10)
- Add consultant-focused features (assessment generation, white-label reports)

**Success Criteria:**
- Phase 1 (Week 4): Generate first AEO Readiness Score assessment
- Phase 4 (Week 12): Platform ready for pilot (3-5 consultants)
- Phase 5 (Week 16): Production launch with 10+ consultants

---

## Current State

### What's Already Built ✅

**Multi-LLM Execution** (`lib/api/llm-client-factory.ts`)
- 4 providers: Claude, GPT-4, Gemini, Perplexity
- Concurrent execution (Promise.all)
- Streaming support
- Per-provider cost tracking

**Citation Tracking** (`lib/parsers/citation-parser.ts`)
- 4 citation formats parsed
- Domain extraction and normalization
- Position tracking
- Deduplication

**Cost Management** (`lib/utils/cost-tracker.ts`)
- Budget enforcement with alerts
- Forecasting utilities
- Per-provider breakdowns

**Multi-Tenant SaaS** (Supabase RLS)
- 40+ Row-Level Security policies
- Organizations + teams + user roles
- API key encryption (AES-256-GCM)
- Complete data isolation

**Real-Time Updates** (Server-Sent Events)
- Batch progress tracking
- WebSocket subscriptions

### Implementation Gaps ❌

**Need to Build:**
1. AEO Readiness Score calculation engine
2. Competitive benchmarking service
3. Content library CRUD
4. Enhanced query generation (adopt SemanticIQ's approach)
5. White-label PDF reporting
6. Consultant multi-client dashboard
7. Content generation integration

**Status:** 80-85% complete, need 15-20% to reach MVP

---

## 16-Week Implementation Plan

### Phase 1: AEO Readiness Score MVP (Weeks 1-4)

**Goal:** Generate first professional client assessment report in < 2 hours

**Priority:** ⭐⭐⭐ CRITICAL (enables Phase 1 service offering)

#### Week 1-2: Score Calculation Engine

**Build:**
1. **Overall AEO Score Algorithm** (`lib/services/aeo-score-service.ts`)
   ```typescript
   interface AEOScore {
     overall: number  // 0-100
     visibility: number      // 30% weight
     contentReadiness: number // 25% weight
     dataQuality: number     // 25% weight
     aiOptimization: number  // 20% weight
     status: 'critical' | 'needs-improvement' | 'good' | 'excellent'
     trend: 'up' | 'down' | 'stable'
   }

   async function calculateAEOScore(orgId: string): Promise<AEOScore>
   ```

2. **Visibility Score Calculation**
   - Citation rate (% of queries with mentions)
   - Mention frequency (average per query)
   - Competitive position (#X of N brands)
   - Multi-platform coverage (# of LLMs)

3. **Content Readiness Score**
   - Structured data coverage (Schema.org detection)
   - Factual density (entities per page)
   - Crawlability (AI bot access)
   - Content gaps (missing queries vs. competitors)

4. **Data Quality Score**
   - Source authority (Domain Rating via Moz/Ahrefs API)
   - Citation diversity (unique source count)
   - Information accuracy (hallucination detection)
   - Knowledge base coverage

5. **AI Optimization Score**
   - Semantic markup (HTML5, entity tagging)
   - FAQ coverage (high-value prompts answered)
   - Multi-modal content (images, videos indexed)
   - Response quality (answer completeness)

**Validation:**
- [ ] Calculate score for test organization
- [ ] Verify weighted average formula
- [ ] Confirm score ranges (0-25 critical, 26-50 needs improvement, etc.)
- [ ] Test with 5+ sample organizations

---

#### Week 3: Competitive Benchmarking

**Build:**
1. **Competitor Analysis Service** (`lib/services/competitive-analysis-service.ts`)
   ```typescript
   async function benchmarkCompetitors(
     orgId: string,
     competitorDomains: string[]
   ): Promise<CompetitiveBenchmark> {
     // Run same AEO score calculation for each competitor
     // Compare scores across 4 dimensions
     // Calculate market position (#X of N)
     // Identify gaps (points to leader, points to average)
   }
   ```

2. **Share of Voice Calculation**
   - Citation count (org vs. competitors)
   - Mention share (% of total mentions)
   - Market concentration (HHI index)

3. **Gap Analysis**
   - Gap to industry average
   - Gap to #1 competitor
   - Gap to top 3 average

**Validation:**
- [ ] Benchmark 3 brands in same industry
- [ ] Verify competitive position accurate (#X of N)
- [ ] Confirm gap calculations correct

---

#### Week 4: White-Label PDF Reporting

**Build:**
1. **Report Generation Service** (`lib/services/report-generator.ts`)
   - Integrate React-PDF or Puppeteer
   - Template: 11-page white-label PDF (Accenture Song branding)
   - Charts: Gauge charts for scores, bar charts for competitive comparison

2. **Report Template Structure**
   - Page 1: Executive summary (overall score)
   - Page 2: Score breakdown (4 sub-scores)
   - Pages 3-6: Dimension deep dives
   - Page 7: Competitive landscape
   - Pages 8-10: Recommendations
   - Page 11: Next steps (proposed engagement)

3. **API Route** (`app/api/reports/generate/route.ts`)
   ```typescript
   POST /api/reports/generate
   Body: { orgId, competitorDomains, includeRecommendations }
   Response: PDF file download
   ```

**Validation:**
- [ ] Generate PDF for test org in < 30 seconds
- [ ] Verify branding (Accenture Song logo, colors)
- [ ] Charts render correctly
- [ ] PDF is executive-ready quality

---

**Phase 1 Success Criteria:**
- [ ] Calculate AEO Readiness Score for any organization
- [ ] Benchmark vs. 5-10 competitors
- [ ] Generate white-label PDF report in < 30 min
- [ ] Consultant can complete full assessment in < 2 hours

**Service Impact:** Enables Phase 1 service offering ($15-25k assessments)

---

### Phase 2: Source Intelligence (Weeks 5-7)

**Goal:** Identify citation sources and technical infrastructure issues

**Priority:** ⭐⭐⭐ HIGH (enables Phase 2 & 4 service offerings)

#### Week 5: Citation Source Analysis

**Build:**
1. **Source Authority Service** (`lib/services/source-authority-service.ts`)
   - Integrate Moz API (Domain Authority, Page Authority)
   - Integrate Ahrefs API (Domain Rating, Referring Domains)
   - Cache results (API costs)

2. **Citation Source Enrichment**
   - Extract domains from all citations
   - Query Moz/Ahrefs for authority metrics
   - Store in `domain_citations` table
   - Calculate citation diversity metrics

**Validation:**
- [ ] Enrich 100+ citation sources
- [ ] Verify DA/DR accuracy (spot-check 10 domains)
- [ ] Cache working (< $5/assessment in API costs)

---

#### Week 6: AI Crawler Analytics

**Build:**
1. **Crawler Access Analysis** (`lib/services/crawler-analytics-service.ts`)
   - Detect AI bot access (GPTBot, ClaudeBot, GoogleBot, PerplexityBot)
   - Parse robots.txt (check Allow/Disallow rules)
   - Analyze CDN performance for AI agents
   - Identify blocked resources

2. **Crawlability Scoring**
   - Bot access: 0-100 (% of bots allowed)
   - Response time: 0-100 (target <200ms)
   - Sitemap availability: Boolean
   - Overall crawlability score: Weighted average

**Validation:**
- [ ] Analyze 5 client domains
- [ ] Identify blocked AI bots
- [ ] Recommend robots.txt fixes

---

#### Week 7: Structured Data Audit

**Build:**
1. **Schema Detector** (`lib/services/schema-detector-service.ts`)
   - Crawl client site (homepage + 10-20 pages)
   - Detect Schema.org markup (Organization, Product, Article, FAQ, HowTo)
   - Extract entities (named entities, facts)
   - Calculate entity density

2. **Content Readiness Audit**
   - Structured data coverage: % of pages with Schema
   - Factual density: Entities per page
   - Missing markup opportunities

**Validation:**
- [ ] Detect Schema.org on 10+ test sites
- [ ] Extract entities from content
- [ ] Generate structured data recommendations

---

**Phase 2 Success Criteria:**
- [ ] Identify 15+ technical optimization opportunities per assessment
- [ ] Enrich citation sources with authority metrics
- [ ] Detect Schema.org coverage and gaps
- [ ] AI crawler access analysis working

**Service Impact:** Enables Phase 2 ($50-200k strategy) and Phase 4 ($75-150k technical implementation)

---

### Phase 3: Gap Analysis & Discovery (Weeks 8-10)

**Goal:** Show clients what they're missing (high-value content gaps)

**Priority:** ⭐⭐ MEDIUM-HIGH (enables Phase 2 & 3 service offerings)

#### Week 8-9: Enhanced Query Generation

**Build:**
1. **Adopt SemanticIQ's Query Generation** (`lib/services/query-generation-service.ts`)
   - Rich taxonomy context (funnel stage + intent + content type)
   - Multiple variations per query (2-3)
   - Natural language transformation
   - Cross-stage variation (80% primary, 20% adjacent)

2. **Automated Prompt Discovery**
   - Generate 100-200 queries per client (vs. current 20-30)
   - Segment by funnel stage (awareness/consideration/decision)
   - Estimate search volume (proxy metrics)
   - Prioritize by impact

**Reference:** SemanticIQ `app/adapters/query_expansion.py` (355 lines)

**Validation:**
- [ ] Query quality improves from 6/10 to 9/10
- [ ] Generate 100+ queries per assessment
- [ ] Natural language prompts sound human
- [ ] Funnel stage classification >90% accurate

---

#### Week 10: Content Gap Analysis

**Build:**
1. **Gap Identification Service** (`lib/services/content-gap-service.ts`)
   - Compare client's content vs. generated queries
   - Identify missing high-value queries
   - Competitor coverage analysis (queries they answer, client doesn't)
   - Topic cluster analysis (group related queries)

2. **Content Gap Report**
   - 20-50 missing high-value queries
   - Search volume estimates
   - Competitor coverage (who's answering these)
   - Recommended content pieces

**Validation:**
- [ ] Identify 20+ content gaps per assessment
- [ ] Prioritize by search volume + competition
- [ ] Generate content production plan

---

**Phase 3 Success Criteria:**
- [ ] Discover 20+ high-value missing queries per assessment
- [ ] Query generation quality: 9/10 (from 6/10)
- [ ] Automated prompt discovery working
- [ ] Content gap analysis with recommendations

**Service Impact:** Enables Phase 2 ($50-200k strategy) and Phase 3 ($100-300k content production)

---

### Phase 4: ROI Measurement & Consulting Tools (Weeks 11-12)

**Goal:** Prove business impact, enable scalable consulting operations

**Priority:** ⭐⭐ MEDIUM (enables Phase 5 service offering + consultant efficiency)

#### Week 11: ROI Tracking & Attribution

**Build:**
1. **GA4 Integration** (`lib/services/ga4-integration-service.ts`)
   - Track AI-referred traffic (referral source: ChatGPT, Perplexity)
   - Conversion rate for AI traffic
   - Revenue per AI-referred visitor
   - Before/after comparison

2. **Historical Trend Analysis**
   - Store AEO scores over time
   - Calculate month-over-month changes
   - Trend visualization (up/down/stable)
   - Forecast future performance

**Validation:**
- [ ] Connect to test GA4 property
- [ ] Track AI-referred traffic
- [ ] Calculate ROI metrics

---

#### Week 12: Consultant Dashboard & Tools

**Build:**
1. **Multi-Client Consultant Dashboard** (`app/dashboard/consultant/page.tsx`)
   - View all assigned clients
   - Client AEO scores at-a-glance
   - Engagement status tracking
   - Quick access to reports

2. **Recommendation Template Library**
   - Pre-built recommendations for common gaps
   - Customizable templates
   - Auto-populate based on scores
   - Map to service offerings

**Validation:**
- [ ] Consultant can manage 10+ clients from one dashboard
- [ ] Recommendations auto-generated based on scores
- [ ] Report generation time < 30 min

---

**Phase 4 Success Criteria:**
- [ ] GA4 integration working
- [ ] Historical trend analysis
- [ ] Multi-client consultant dashboard
- [ ] Recommendation template library

**Service Impact:** Enables Phase 5 ($150-500k/year retainers) + consultant scalability

---

### Phase 5: Content Generation & Polish (Weeks 13-16)

**Goal:** Enable end-to-end service delivery (Assess → Strategy → Create → Optimize)

**Priority:** ⭐ NICE-TO-HAVE (enables Phase 3 service offering, but can use external tools initially)

#### Week 13-14: Content Generation Integration

**Build:**
1. **Evaluate Content Generation Partnerships**
   - Writesonic API (speed, volume, AEO optimization)
   - Native Claude/GPT-4 workflows (custom, high-quality)
   - Hybrid approach decision

2. **Content Brief Generator** (`lib/services/content-brief-service.ts`)
   - Auto-generate from gap analysis
   - Include: Target query, funnel stage, key topics, word count, format
   - Export to content production tool

**Recommendation:** Start with native Claude/GPT-4, add Writesonic later if needed

**Validation:**
- [ ] Generate content brief from gap analysis
- [ ] Claude/GPT-4 content creation working
- [ ] Content quality >85% (manual review)

---

#### Week 15-16: Testing, QA, & Launch Prep

**Build:**
1. **Comprehensive Testing**
   - Unit tests: 80%+ coverage (lib/services/*)
   - Integration tests: End-to-end flows
   - E2E tests: Critical user journeys (Playwright)
   - Performance testing: < 2 hour assessment generation

2. **Documentation**
   - Consultant training guide
   - Platform user manual
   - API documentation
   - Troubleshooting guide

3. **Launch Preparation**
   - Staging environment
   - Production deployment checklist
   - Monitoring and alerting setup
   - Backup and rollback plan

**Validation:**
- [ ] All tests passing (type-check, tests, build, lint)
- [ ] Test coverage >80%
- [ ] Documentation complete
- [ ] Staging environment validated

---

**Phase 5 Success Criteria:**
- [ ] Content generation working (native or partnership)
- [ ] All tests passing
- [ ] Documentation complete
- [ ] Platform ready for pilot launch

**Service Impact:** Enables Phase 3 ($100-300k content production)

---

## Technology Stack

### Frontend
- **Next.js 15** (App Router, React Server Components)
- **React 19**
- **TypeScript** (strict mode)
- **Tailwind CSS** + shadcn/ui

### Backend
- **Next.js API Routes** (serverless functions)
- **Server Actions** (mutations)
- **Edge & Serverless** runtimes

### Database
- **Supabase PostgreSQL**
- **Row Level Security** (multi-tenancy)
- **Realtime subscriptions** (WebSocket)

### External APIs
- **Anthropic** (Claude - query generation, classification)
- **OpenAI** (GPT-4 - fallback)
- **Google AI** (Gemini - multi-LLM tracking)
- **Perplexity** (AI search tracking)
- **Moz/Ahrefs** (Domain Authority metrics)

### Infrastructure
- **Vercel** (hosting - $20/month)
- **Supabase** (database + auth - $25/month)
- **Total:** $45/month

---

## Development Resources

### Team Requirements

**Weeks 1-12 (Critical Path):**
- 1 senior full-stack engineer (full-time)
- 480 hours total

**Weeks 13-16 (Nice-to-Have):**
- 1 senior full-stack engineer (full-time)
- OR: Defer and use external content tools

**Total Investment:** $72,000 (at $150/hour loaded cost)

---

## Risk Mitigation

### Technical Risks

**Risk: LLM API costs higher than expected**
- **Mitigation:** Strict cost tracking, caching, cheaper models for non-critical
- **Impact:** LOW (costs absorbed in service pricing)

**Risk: Query quality doesn't improve to 9/10**
- **Mitigation:** A/B test AIQ vs. SemanticIQ prompts, hybrid approach
- **Impact:** MEDIUM (affects client trust in assessments)

**Risk: Performance issues with LLM calls**
- **Mitigation:** Aggressive caching, batch processing, async jobs
- **Impact:** LOW (2-hour target has buffer)

### Business Risks

**Risk: Consultants don't adopt platform**
- **Mitigation:** Training program, success stories, executive mandate
- **Impact:** HIGH (platform unused = $72k wasted)

**Risk: Assessment quality not consultant-ready**
- **Mitigation:** Extensive QA, manual review gates, pilot with friendly consultants
- **Impact:** MEDIUM (delays launch, affects credibility)

---

## Success Metrics

### Phase 1 (Week 4)
- [ ] AEO Readiness Score calculated correctly
- [ ] White-label PDF report generated
- [ ] Consultant completes assessment in < 2 hours

### Phase 4 (Week 12)
- [ ] Platform ready for pilot (3-5 consultants)
- [ ] All core features working (assessment, benchmarking, reporting)
- [ ] Test coverage >80%

### Phase 5 (Week 16)
- [ ] Production launch
- [ ] 10+ consultants trained
- [ ] First 5 client assessments completed

### 90 Days Post-Launch
- [ ] 50+ assessments generated
- [ ] 70%+ conversion to service engagements
- [ ] $5.25M+ pipeline created (7 engagements × $750k)

---

## Next Steps

### Immediate (This Week)
1. [ ] Executive approval of roadmap
2. [ ] Assign 1 senior full-stack engineer
3. [ ] Set up project tracking (Linear/Jira)
4. [ ] Week 1 kickoff: AEO Score calculation

### Week 1 Tasks
1. [ ] Create `lib/services/aeo-score-service.ts`
2. [ ] Implement visibility score calculation
3. [ ] Implement content readiness score
4. [ ] Write unit tests (target 90%+ coverage)

### Monthly Reviews
- [ ] Week 4: Phase 1 demo (AEO Score MVP)
- [ ] Week 7: Phase 2 demo (Source intelligence)
- [ ] Week 10: Phase 3 demo (Gap analysis)
- [ ] Week 12: Phase 4 demo (ROI tracking)
- [ ] Week 16: Production launch

---

## Conclusion

The AIQ Platform Roadmap delivers a **production-ready consultant platform in 16 weeks** for $72,000.

**Key Milestones:**
- Week 4: First assessment generated
- Week 12: Pilot launch (3-5 consultants)
- Week 16: Production launch (10+ consultants)
- Month 6: 50+ assessments, $5M+ pipeline

**Strategic Value:**
- Enables $475k-$1.45M service engagements
- Scales consultant capacity 3-5x
- Creates competitive differentiation
- Builds proprietary IP

**ROI:** 72x return (7 engagements × $750k = $5.25M from $72k investment)

---

**Document Status:** ✅ Platform roadmap complete
**Owner:** Engineering Team
**Related Documents:**
- [08_TECHNICAL_ARCHITECTURE.md](./08_TECHNICAL_ARCHITECTURE.md) - Platform capabilities and tech stack
- [09_FEATURE_PRIORITIES.md](./09_FEATURE_PRIORITIES.md) - Feature tiers and build sequence
- [11_UAT_FRAMEWORK.md](./11_UAT_FRAMEWORK.md) - Testing and validation approach
