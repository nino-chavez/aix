# AIQ Product Unification Plan
**Blending Brownfield AIQ + SemanticIQ Intent + Accenture Strategy**

**Version:** 1.0.0
**Date:** 2025-10-25
**Role:** Product Owner Strategy
**Purpose:** Define systematic approach to unifying SemanticIQ enhancements with AIQ brownfield implementation while delivering Accenture Song service generation value

---

## Executive Summary

**Challenge:** We have three dimensions to balance:
1. **Brownfield AIQ** - 80% complete, working Next.js stack with multi-LLM execution
2. **SemanticIQ Intent** - Superior query generation (9/10 vs 6/10), rich taxonomy context
3. **Accenture Positioning** - Internal consulting platform, AEO Readiness Score, $475k-$1.45M service generation

**Product Owner Decision:**
**Incremental value delivery, not "big bang" unification.**

We will deliver in **value slices** that:
- Start with existing AIQ foundation (fast time-to-value)
- Layer in SemanticIQ intent progressively (quality improvement)
- Validate strategic positioning early (consultant feedback loops)

**First Feature:**
**AEO Readiness Score Calculation (using existing data)**
- Week 1-2 delivery
- Uses working AIQ multi-LLM execution
- Uses existing citation data
- Enables first consultant assessment
- Validates strategic positioning

**Then Enhance:**
**Query Generation Quality (SemanticIQ approach)**
- Week 2-3 delivery
- Improves future assessments
- Doesn't block initial value
- Progressive quality improvement

---

## Strategic Framework: The Three Dimensions

### Dimension 1: Brownfield AIQ (What We Have)

**Working Infrastructure (✅ 80% complete):**
```
✅ Multi-LLM Execution
   - 4 providers (Claude, GPT-4, Gemini, Perplexity)
   - Concurrent execution (Promise.all)
   - Streaming support (Server-Sent Events)
   - Cost tracking per provider

✅ Citation Tracking
   - 4 citation formats parsed
   - Domain extraction & normalization
   - Position tracking
   - Deduplication

✅ Multi-Tenant SaaS
   - 40+ RLS policies (data isolation)
   - Organizations + teams + roles
   - API key encryption (AES-256-GCM)

✅ Cost Management
   - Budget enforcement with alerts
   - Per-provider breakdowns
   - Forecasting utilities

✅ Real-Time Updates
   - Batch progress tracking
   - WebSocket subscriptions
```

**Implementation Gaps (❌ Need to build):**
```
❌ AEO Readiness Score Calculation
❌ Competitive Benchmarking
❌ Enhanced Query Generation (SemanticIQ quality)
❌ Content Library CRUD
❌ White-Label PDF Reporting
❌ Consultant Multi-Client Dashboard
```

**Product Owner Assessment:**
- Strong foundation, proven architecture
- Significant existing value (multi-LLM, citations, cost tracking)
- Missing the "consultant value layer" (scoring, reporting, dashboard)

---

### Dimension 2: SemanticIQ Intent (What We Want)

**Not "lift and shift" Python code → Intent-driven enhancements**

**Core Intent: Superior Query Generation**
```python
# SemanticIQ Approach (conceptual, not literal translation)
query_generation:
  - Rich taxonomy context (funnel stage + intent + content type)
  - Multiple variations per query (2-3 natural phrasings)
  - Cross-stage variation (80% primary, 20% adjacent stages)
  - Natural language transformation (human-like prompts)

Result: 9/10 query quality vs AIQ's current 6/10
```

**Key SemanticIQ Patterns to Adopt (Intent, not implementation):**

1. **Query Classification Taxonomy**
   ```typescript
   interface QueryTaxonomy {
     funnelStage: 'awareness' | 'consideration' | 'decision'
     userIntent: 'informational' | 'navigational' | 'transactional'
     contentType: 'how-to' | 'comparison' | 'definition' | 'review'
     complexity: 'basic' | 'intermediate' | 'advanced'
   }
   ```

2. **Multi-Variation Query Generation**
   ```typescript
   // Instead of single query:
   "What is the best CRM for small business?"

   // Generate 2-3 variations:
   [
     "What is the best CRM for small business?",
     "Which CRM software should a small business use?",
     "Top CRM solutions for small companies"
   ]
   ```

3. **Funnel Stage Intelligence**
   ```typescript
   // Awareness stage (80%)
   "What is AEO optimization?"

   // Cross-stage (20% consideration)
   "How to improve AEO readiness score?"
   ```

4. **Content-Based Query Derivation**
   ```typescript
   // Analyze existing client content
   // Generate queries content SHOULD answer
   // Identify gaps (queries without content)
   ```

**Product Owner Assessment:**
- SemanticIQ's query generation is significantly better
- Taxonomy context enriches scoring (not just counts, but quality)
- Content-based query derivation creates better gap analysis
- Don't need Python code - need the INTENT translated to TypeScript

---

### Dimension 3: Accenture Positioning (What We're Building For)

**Strategic Positioning (from 00_STRATEGIC_OVERVIEW.md):**
```
Internal Consulting Platform (NOT client-facing SaaS)
├── Free diagnostic tool for consultants
├── Revenue from service engagements ($475k-$1.45M)
├── Competitive differentiation: "We don't just show problems, we fix them"
└── Market opportunity: AI search drives 77% of queries

Core Framework: AEO Readiness Score (0-100)
├── Visibility Score (30% weight)
├── Content Readiness (25% weight)
├── Data Quality (25% weight)
└── AI Optimization (20% weight)

Service Generation Model:
├── Phase 1: Assessment ($15-25k, 1-2 weeks)
├── Phase 2: Strategy ($50-200k, 2-4 weeks)
├── Phase 3: Content Production ($100-300k, 6-12 weeks)
├── Phase 4: Technical Implementation ($75-150k, 4-8 weeks)
└── Phase 5: Ongoing Optimization ($150-500k/year retainer)
```

**Consultant Workflow (Must Support):**
```
1. Consultant logs into AIQ
2. Creates new client assessment
3. Inputs client domain + competitors
4. AIQ runs multi-LLM queries
5. AIQ calculates AEO Readiness Score (0-100)
6. AIQ generates competitive benchmark (#X of N)
7. AIQ identifies service gaps ($100k-$300k opportunity)
8. Consultant reviews results
9. Consultant generates white-label PDF report
10. Consultant presents to client
11. Client approves service engagement
```

**Product Owner Assessment:**
- Success = consultant generates assessment in < 2 hours
- Value = assessment reveals $475k-$1.45M service opportunities
- Strategic = internal platform, not SaaS product
- Critical = AEO score must be credible, defensible, actionable

---

## Product Unification Strategy

### Principle 1: Value Slices, Not Big Bang

**Anti-Pattern (DON'T DO):**
```
❌ Week 1-8: Unify SemanticIQ + AIQ architectures
❌ Week 9-12: Build AEO scoring on unified system
❌ Week 13-16: Build consultant features
❌ Result: No value delivered until week 16
```

**Value Slice Pattern (DO THIS):**
```
✅ Week 1-2: AEO Score (uses existing AIQ data)
   → Consultant can generate first assessment
   → Validates strategic positioning
   → Identifies what data quality issues exist

✅ Week 2-3: Enhanced Query Generation (SemanticIQ intent)
   → Improves FUTURE assessments
   → Doesn't block Week 1-2 delivery
   → Can A/B test query quality improvements

✅ Week 3: Competitive Benchmarking (uses Week 1-2 scores)
   → Adds competitive context
   → Reveals #X of N positioning
   → Creates urgency for clients

✅ Week 4: White-Label Reporting (packages Weeks 1-3)
   → Professional deliverable
   → Consultant can present to client
   → Completes Phase 1 offering
```

---

### Principle 2: Leverage Existing, Layer New

**What We Don't Rebuild:**
- Multi-LLM execution (working, proven)
- Citation tracking (working, proven)
- Cost management (working, proven)
- Multi-tenant SaaS (working, proven)

**What We Build New:**
- AEO score calculation (new algorithm)
- Query taxonomy classification (SemanticIQ intent)
- Competitive analysis (new service)
- White-label reporting (new deliverable)

**What We Enhance:**
- Query generation (adopt SemanticIQ patterns)
- Citation analysis (add taxonomy context)
- Content gap detection (content-based derivation)

---

### Principle 3: Intent-Driven, Not Implementation-Driven

**SemanticIQ Unification Approach:**

**DON'T:**
- ❌ Port Python code to TypeScript line-by-line
- ❌ Replicate SemanticIQ's file structure
- ❌ Import SemanticIQ's dependencies

**DO:**
- ✅ Extract query generation INTENT (taxonomy, variations, natural language)
- ✅ Implement in TypeScript with AIQ patterns (services, types, tests)
- ✅ Use AIQ's existing LLM clients (Anthropic SDK for Claude)
- ✅ Leverage AIQ's cost tracking (already built)

**Example - Query Generation:**

**SemanticIQ Intent (Python concept):**
```python
# app/adapters/query_expansion.py
def expand_query(base_query, taxonomy_context):
    variations = []
    for stage in taxonomy_context.funnel_stages:
        for intent in taxonomy_context.intents:
            variation = llm.generate_variation(base_query, stage, intent)
            variations.append(variation)
    return variations
```

**AIQ Implementation (TypeScript intent):**
```typescript
// lib/services/query-generation-service.ts
interface QueryTaxonomy {
  funnelStage: 'awareness' | 'consideration' | 'decision'
  userIntent: 'informational' | 'navigational' | 'transactional'
  contentType: string
}

async function generateQueryVariations(
  baseQuery: string,
  taxonomy: QueryTaxonomy
): Promise<string[]> {
  const anthropic = createAnthropicClient() // AIQ's existing client

  const prompt = `Generate 2-3 natural language variations of this query:
  Base query: "${baseQuery}"
  Funnel stage: ${taxonomy.funnelStage}
  User intent: ${taxonomy.userIntent}
  Content type: ${taxonomy.contentType}

  Requirements:
  - Natural, human-like phrasing
  - Appropriate for ${taxonomy.funnelStage} stage
  - Variations should feel distinct but semantically similar`

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }]
  })

  return parseVariations(response.content)
}
```

**Why This Approach:**
- Uses AIQ's existing Anthropic client (no new dependencies)
- Follows AIQ's service pattern (lib/services/)
- Leverages AIQ's cost tracking (already instrumented)
- Implements SemanticIQ's INTENT (taxonomy-driven variations)
- Written in TypeScript (AIQ's language)

---

## The First Feature: Product Owner Decision

### Feature 1: AEO Readiness Score Calculation

**Why This First:**
1. **Immediate Consultant Value** - First assessment in < 2 hours
2. **Validates Strategic Positioning** - Is 0-100 score compelling?
3. **Uses Existing Infrastructure** - Multi-LLM execution already works
4. **Enables Phase 1 Service** - $15-25k assessment offering
5. **Identifies Data Quality Issues** - What query data do we need?

**What We're Building:**
```typescript
// lib/services/aeo-score-service.ts

interface AEOScore {
  overall: number              // 0-100
  visibility: number           // 30% weight
  contentReadiness: number     // 25% weight
  dataQuality: number          // 25% weight
  aiOptimization: number       // 20% weight
  status: 'critical' | 'needsImprovement' | 'good' | 'excellent'
  trend?: 'up' | 'down' | 'stable'
}

async function calculateAEOScore(
  organizationId: string
): Promise<AEOScore> {
  // 1. Fetch existing LLM query data (already in database)
  const queries = await getOrganizationQueries(organizationId)

  // 2. Calculate Visibility Score (30%)
  const visibilityScore = calculateVisibilityScore({
    citationRate: queries.filter(q => q.citations.length > 0).length / queries.length,
    mentionFrequency: queries.reduce((sum, q) => sum + q.citations.length, 0) / queries.length,
    competitivePosition: 0, // TODO: Week 3 (need competitor data)
    platformCoverage: countPlatforms(queries)
  })

  // 3. Calculate Content Readiness Score (25%)
  const contentReadinessScore = calculateContentReadinessScore({
    structuredData: 0, // TODO: Week 5-7 (need crawler)
    factualDensity: 0, // TODO: Week 5-7 (need content analysis)
    crawlability: 0,   // TODO: Week 5-7 (need robots.txt check)
    contentGaps: 0     // TODO: Week 8-10 (need gap analysis)
  })

  // 4. Calculate Data Quality Score (25%)
  const dataQualityScore = calculateDataQualityScore({
    sourceAuthority: 0,      // TODO: Week 5-7 (need Moz/Ahrefs API)
    citationDiversity: countUniqueDomains(queries),
    informationAccuracy: 100, // Default: assume accurate
    knowledgeBase: 0         // TODO: future phase
  })

  // 5. Calculate AI Optimization Score (20%)
  const aiOptimizationScore = calculateAIOptimizationScore({
    semanticMarkup: 0,   // TODO: Week 5-7 (need crawler)
    faqCoverage: 0,      // TODO: Week 8-10 (need FAQ detection)
    multimodalContent: 0, // TODO: future phase
    responseQuality: 0   // TODO: Week 8-10 (need LLM evaluation)
  })

  // 6. Calculate weighted average
  const overall =
    (visibilityScore * 0.30) +
    (contentReadinessScore * 0.25) +
    (dataQualityScore * 0.25) +
    (aiOptimizationScore * 0.20)

  // 7. Determine status
  const status =
    overall >= 76 ? 'excellent' :
    overall >= 51 ? 'good' :
    overall >= 26 ? 'needsImprovement' :
    'critical'

  return {
    overall: Math.round(overall),
    visibility: Math.round(visibilityScore),
    contentReadiness: Math.round(contentReadinessScore),
    dataQuality: Math.round(dataQualityScore),
    aiOptimization: Math.round(aiOptimizationScore),
    status
  }
}
```

**Week 1-2 Deliverable:**
```
✅ AEO Score Calculation Service (lib/services/aeo-score-service.ts)
✅ Unit Tests (90%+ coverage)
✅ Integration Tests (API route)
✅ Basic Dashboard Display (components/dashboard/ScoreCard.tsx)
✅ Consultant can view first AEO score

⚠️ Limitations (acceptable for Week 1-2):
- Visibility score only (other scores default to 0 or 50)
- No competitive benchmarking yet (Week 3)
- No white-label report yet (Week 4)
- Query quality still 6/10 (enhanced Week 2-3)
```

**Value Delivered:**
- Consultant can generate first assessment
- Validates strategic positioning (is score compelling?)
- Identifies what data we're missing (content gaps, authority, etc.)
- Unblocks Week 3 competitive benchmarking

---

### Feature 2: Enhanced Query Generation (SemanticIQ Intent - Split into Week 2 & 3)

**Why Second:**
1. **Improves Future Assessments** - Better query quality = better scores
2. **Doesn't Block Week 1-2** - Can work in parallel
3. **A/B Testable** - Can compare old vs. new queries
4. **Addresses Known Gap** - Current queries are 6/10, need 9/10

**Note:** Archive analysis revealed this should be TWO distinct features:
- **Week 2:** Query Generation with Rich Taxonomy Context
- **Week 3:** Natural Prompt Transformation + Cross-Stage Variation

---

#### Week 2: Query Generation with Rich Taxonomy Context

**SemanticIQ Intent (Stage 2): Rich Context Query Generation**

```typescript
// lib/services/query-generation-service.ts

interface QueryTaxonomy {
  funnelStage: 'awareness' | 'consideration' | 'decision'
  userIntent: 'informational' | 'navigational' | 'transactional'
  contentType: 'how-to' | 'comparison' | 'definition' | 'review' | 'guide'
}

async function generateQueriesWithTaxonomy(
  context: string,
  taxonomy: QueryTaxonomy,
  count: number = 50
): Promise<string[]> {
  const anthropic = createAnthropicClient()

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

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }]
  })

  return JSON.parse(response.content[0].text)
}

async function classifyQuery(query: string): Promise<QueryTaxonomy> {
  const anthropic = createAnthropicClient()

  const prompt = `Classify this query:
  Query: "${query}"

  Return JSON:
  {
    "funnel_stage": "awareness|consideration|decision",
    "user_intent": "informational|navigational|transactional",
    "content_type": "how-to|comparison|definition|review|guide"
  }`

  const response = await anthropic.messages.create({
    model: 'claude-3-5-haiku-20241022', // Cheaper model for classification
    max_tokens: 200,
    messages: [{ role: 'user', content: prompt }]
  })

  return JSON.parse(response.content[0].text)
}
```

**Week 2 Deliverable:**
```
✅ Query Taxonomy Service (classify queries by funnel/intent/type)
✅ Rich Context Query Generation (taxonomy-driven prompts)
✅ Automated Prompt Discovery (100-200 queries per domain)
✅ Unit Tests (90%+ coverage)
✅ Integration with existing LLM execution

Result: Query quality improves from 6/10 to 8/10 (not yet 9/10 - need Week 3)
```

---

#### Week 3: Natural Prompt Transformation + Cross-Stage Variation

**SemanticIQ Intent (Stage 3 & 4): Human-Like Conversational Prompts**

**Critical Insight from Archive:** This is a SEPARATE feature from query generation. Transform search-style queries into natural, conversational prompts that people actually type into ChatGPT/Claude.

```typescript
// lib/services/prompt-transformation-service.ts

async function transformToNaturalPrompts(
  queries: string[],
  taxonomy: QueryTaxonomy,
  variationsPerQuery: number = 2
): Promise<string[]> {
  const anthropic = createAnthropicClient()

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

  const response = await anthropic.messages.create({
    model: 'claude-3-5-sonnet-20241022',
    max_tokens: 3000,
    messages: [{ role: 'user', content: prompt }]
  })

  return JSON.parse(response.content[0].text).flat()
}

// Cross-stage variation (80/20 allocation)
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

  // Generate queries for adjacent stages (20%)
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

function getAdjacentStages(stage: FunnelStage): FunnelStage[] {
  const stages = ['awareness', 'consideration', 'decision']
  const idx = stages.indexOf(stage)
  const adjacent = []
  if (idx > 0) adjacent.push(stages[idx - 1])
  if (idx < stages.length - 1) adjacent.push(stages[idx + 1])
  return adjacent as FunnelStage[]
}
```

**Week 3 Deliverable:**
```
✅ Natural Prompt Transformation (search → conversational)
✅ Cross-Stage Query Variation (80% primary, 20% adjacent)
✅ Funnel-stage appropriate language (awareness/consideration/decision)
✅ Persona-rich, casual prompts
✅ Unit Tests (90%+ coverage)
✅ A/B test: transformed prompts vs. search-style queries

Result: Query quality improves to 9/10 (matches SemanticIQ)
```

**SemanticIQ Intent Adopted (NOT implementation):**
- ✅ Taxonomy-driven classification (funnel + intent + content type)
- ✅ Multi-variation generation (2-3 per base query)
- ✅ Natural language transformation (human-like phrasing) **[NEW - Week 3]**
- ✅ Cross-stage variation (80/20 allocation) **[NEW - Week 3]**
- ✅ Automated discovery (100-200 queries)
- ❌ Python query_expansion.py (rewritten in TypeScript)
- ❌ SemanticIQ's LLM clients (use AIQ's Anthropic client)
- ❌ SemanticIQ's file structure (use AIQ's patterns)

---

### Feature 3: Competitive Benchmarking

**Why Third:**
1. **Builds on Week 1-2 Scores** - Uses AEO score calculation
2. **Creates Urgency** - "#7 of 10 brands" motivates action
3. **Enables Service Upsell** - "Close gap to #1 = $300k engagement"

**What We're Building:**
```typescript
// lib/services/competitive-analysis-service.ts

interface CompetitiveBenchmark {
  clientScore: number
  competitorScores: CompetitorScore[]
  marketPosition: number        // #X of N brands
  gapToAverage: number          // Points to industry average
  gapToLeader: number           // Points to #1 competitor
  shareOfVoice: number          // % of total citations
  recommendations: string[]
}

async function benchmarkCompetitors(
  organizationId: string,
  competitorDomains: string[]
): Promise<CompetitiveBenchmark> {
  // 1. Calculate client's AEO score (Week 1-2 service)
  const clientScore = await calculateAEOScore(organizationId)

  // 2. Calculate competitor scores (run same queries for each)
  const competitorScores = await Promise.all(
    competitorDomains.map(async domain => {
      // Run multi-LLM queries for competitor domain
      const queries = await executeQueriesForDomain(domain)
      const score = await calculateAEOScoreFromQueries(queries)
      return { domain, score }
    })
  )

  // 3. Calculate market position
  const allScores = [
    { domain: 'client', score: clientScore.overall },
    ...competitorScores.map(c => ({ domain: c.domain, score: c.score.overall }))
  ].sort((a, b) => b.score - a.score)

  const marketPosition = allScores.findIndex(s => s.domain === 'client') + 1

  // 4. Calculate gaps
  const average = allScores.reduce((sum, s) => sum + s.score, 0) / allScores.length
  const leader = allScores[0].score

  const gapToAverage = average - clientScore.overall
  const gapToLeader = leader - clientScore.overall

  // 5. Calculate share of voice
  const totalCitations = allScores.reduce((sum, s) => sum + s.citations, 0)
  const clientCitations = allScores.find(s => s.domain === 'client')?.citations || 0
  const shareOfVoice = (clientCitations / totalCitations) * 100

  return {
    clientScore: clientScore.overall,
    competitorScores,
    marketPosition,
    gapToAverage,
    gapToLeader,
    shareOfVoice,
    recommendations: generateRecommendations(gapToLeader, gapToAverage)
  }
}
```

**Week 3 Deliverable:**
```
✅ Competitive Analysis Service (benchmarking algorithm)
✅ Multi-competitor query execution (reuse Week 1-2 multi-LLM)
✅ Market position calculation (#X of N brands)
✅ Gap analysis (to average, to leader)
✅ Share of voice calculation (citation %)
✅ Dashboard visualization (bar charts, rankings)
✅ Unit + Integration tests

Result: Consultant sees "#7 of 10 brands, 36 points behind leader"
```

---

### Feature 4: White-Label PDF Reporting

**Why Fourth:**
1. **Professional Deliverable** - Consultant can present to client
2. **Packages Week 1-3 Value** - Score + competitive analysis
3. **Completes Phase 1 Offering** - $15-25k assessment product
4. **Validates Accenture Positioning** - Internal tool → client report

**What We're Building:**
```typescript
// lib/services/report-generator.ts

interface ReportData {
  client: {
    name: string
    domain: string
    industry: string
  }
  score: AEOScore
  competitive: CompetitiveBenchmark
  recommendations: Recommendation[]
  generatedAt: Date
}

async function generateWhiteLabelReport(
  organizationId: string,
  reportData: ReportData
): Promise<Buffer> {
  // Option 1: React-PDF (programmatic)
  const pdf = await generatePDFWithReactPDF(reportData)

  // Option 2: Puppeteer (HTML → PDF)
  // const pdf = await generatePDFWithPuppeteer(reportData)

  return pdf
}

async function generatePDFWithReactPDF(data: ReportData): Promise<Buffer> {
  const MyDocument = (
    <Document>
      {/* Page 1: Executive Summary */}
      <Page size="A4">
        <View style={styles.header}>
          <Image src="/accenture-song-logo.png" />
          <Text>AEO Readiness Assessment</Text>
        </View>

        <View style={styles.scoreCard}>
          <Text style={styles.scoreNumber}>{data.score.overall}</Text>
          <Text style={styles.scoreLabel}>AEO Readiness Score</Text>
          <Text style={styles.scoreStatus}>{data.score.status}</Text>
        </View>

        <View style={styles.competitivePosition}>
          <Text>Market Position: #{data.competitive.marketPosition} of {data.competitive.competitorScores.length + 1} brands</Text>
          <Text>Gap to Leader: {data.competitive.gapToLeader} points</Text>
        </View>
      </Page>

      {/* Page 2: Score Breakdown */}
      <Page size="A4">
        <ScoreBreakdownPage data={data.score} />
      </Page>

      {/* Pages 3-6: Dimension Deep Dives */}
      <Page size="A4"><VisibilityDeepDive score={data.score.visibility} /></Page>
      <Page size="A4"><ContentDeepDive score={data.score.contentReadiness} /></Page>
      <Page size="A4"><DataQualityDeepDive score={data.score.dataQuality} /></Page>
      <Page size="A4"><AIOptimizationDeepDive score={data.score.aiOptimization} /></Page>

      {/* Page 7: Competitive Landscape */}
      <Page size="A4">
        <CompetitiveAnalysisPage data={data.competitive} />
      </Page>

      {/* Pages 8-10: Recommendations */}
      <Page size="A4">
        <RecommendationsPage recommendations={data.recommendations} />
      </Page>

      {/* Page 11: Next Steps */}
      <Page size="A4">
        <NextStepsPage serviceOfferings={mapRecommendationsToServices(data.recommendations)} />
      </Page>
    </Document>
  )

  return await pdf(MyDocument).toBuffer()
}
```

**Week 4 Deliverable:**
```
✅ Report Generation Service (React-PDF or Puppeteer)
✅ 11-page white-label template (Accenture Song branding)
✅ Charts and visualizations (gauge charts, bar charts)
✅ API route: POST /api/reports/generate
✅ Report generation in < 30 seconds
✅ PDF download from dashboard
✅ Unit + Integration tests

Result: Consultant can download professional PDF report for client
```

---

## Phased Unification Roadmap

### Architecture Decision: LLM-Native First ⭐ EXPLICIT FROM ARCHIVE

**Critical Insight from Feature Intent Mapping:**
> "The Shocking Truth: 11 features analyzed, 10/11 work perfectly with LLM API calls (no ML infrastructure)"

**Decision:**
- **Phases 1-4 (Weeks 1-12): 100% LLM-native**
  - All features use LLM API calls (Anthropic Claude)
  - NO embeddings, NO ML infrastructure, NO Python service
  - NO vector database (pgvector deferred)
- **Phase 5 (Weeks 13-16): Evaluate adding ML/embeddings IF:**
  - >1K articles per organization
  - LLM search latency >2 seconds
  - LLM costs >$200/month/org

**Benefits:**
- ✅ Simpler architecture (TypeScript monolith only)
- ✅ Faster development (no Python integration)
- ✅ Lower costs initially (LLM-native cheaper at small scale)
- ✅ Can add ML/embeddings later when scale proves need

---

### Phase 1: AEO Readiness Score MVP (Weeks 1-4)

**Value Proposition:** Consultant can generate professional client assessment in < 2 hours

**Features:**
- Week 1-2: **AEO Score Calculation** (uses existing AIQ data)
- Week 2: **Query Generation with Rich Taxonomy** (SemanticIQ intent Stage 2)
- Week 3: **Natural Prompt Transformation + Cross-Stage Variation** (SemanticIQ intent Stage 3 & 4)
- Week 3: **Competitive Benchmarking** (uses Week 1-2 scores)
- Week 4: **White-Label PDF Reporting** (packages everything)

**SemanticIQ Unification (Intent-Driven):**
- ✅ Query taxonomy classification (funnel + intent + content type)
- ✅ Multi-variation generation (2-3 per query)
- ✅ Natural prompt transformation (search → conversational) **[NEW]**
- ✅ Cross-stage query variation (80/20 allocation) **[NEW]**
- ✅ Automated prompt discovery (100-200 queries)
- ⚠️ Content-based query derivation (deferred to Phase 3 - requires Content Library)

**Accenture Positioning:**
- ✅ Enables Phase 1 service offering ($15-25k assessments)
- ✅ Internal platform (consultant users only)
- ✅ AEO framework (0-100 score with 4 dimensions)
- ✅ Service generation (assessment reveals opportunities)

---

### Phase 2: Content Foundation (Weeks 5-7) ⭐ NEW PHASE

**Value Proposition:** Foundation for content-based features and query generation

**Features:**
- Week 5-6: **Content Library CRUD** (upload, extract, store articles)
- Week 7: **Content Taxonomy Classification + Keyphrase Extraction** (classify articles, extract topics)

**SemanticIQ Unification (Intent-Driven):**
- ✅ Content library management (upload, URL extraction, storage) **[NEW - HIGH PRIORITY]**
- ✅ Content taxonomy classification (classify articles by funnel/intent/type) **[NEW]**
- ✅ Keyphrase extraction (LLM-based, 5-10 topics per article) **[NEW]**

**Implementation Details:**

**Week 5-6: Content Library CRUD**
```typescript
// Supabase table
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

// Text extraction (LLM-based for simplicity)
async function extractTextFromUrl(url: string): Promise<string> {
  const html = await fetch(url).then(r => r.text())
  const prompt = `Extract main article text from this HTML: ${html.slice(0, 5000)}`
  return await anthropic.extract(prompt)
}
```

**Week 7: Content Classification + Keyphrase Extraction**
```typescript
// Content taxonomy (different from query taxonomy)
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

  Return JSON with funnel_stage, user_intent, content_type, confidence, reasoning`
  return await anthropic.classify(prompt)
}

async function extractKeyphrases(content: string): Promise<string[]> {
  const prompt = `Extract 5-10 key topics/phrases from this article: ${content.slice(0, 3000)}`
  return await anthropic.extractKeyphrases(prompt)
}
```

**Accenture Positioning:**
- ✅ Foundation for content-based assessments
- ✅ Enables content gap analysis (Phase 3)
- ✅ Supports Phase 3 service ($100-300k content production)

---

### Phase 3: Source Intelligence + Content Features (Weeks 8-10) ⚠️ MODIFIED

**Value Proposition:** Technical infrastructure analysis + content-based insights

**Features:**
- Week 8: **Source Authority Analysis** (Moz/Ahrefs API integration)
- Week 9: **AI Crawler Analytics** (bot access, robots.txt)
- Week 10: **Content-Based Query Generation** (generate queries FROM content library) **[CHANGED from Structured Data Audit]**

**SemanticIQ Unification (Intent-Driven):**
- ✅ Content-based query derivation (analyze existing content, generate "should answer" queries) **[NEW]**
- ✅ Topic cluster analysis (group related queries)
- ✅ Competitor coverage analysis (queries competitors answer, client doesn't)

**Implementation Details:**

**Week 10: Content-Based Query Generation**
```typescript
// Generate queries FROM content library (not just personas)
async function generateQueriesFromContent(articleId: string): Promise<string[]> {
  const article = await db.content_library.findById(articleId)
  const taxonomy = article.taxonomy // from Week 7 classification
  const keyphrases = article.keyphrases // from Week 7 extraction

  // Use Week 2 query generation with article context
  const queries = await generateQueriesWithTaxonomy(
    keyphrases.join(', '),
    taxonomy,
    100
  )

  // Use Week 3 transformation
  const prompts = await transformToNaturalPrompts(queries, taxonomy, 2)

  return prompts
}
```

**Accenture Positioning:**
- ✅ Enables Phase 2 service ($50-200k strategy)
- ✅ Enables Phase 3 service ($100-300k content production)
- ✅ Enables Phase 4 service ($75-150k technical implementation)

---

### Phase 4: ROI Measurement (Weeks 11-12) ⚠️ MODIFIED

**Value Proposition:** Prove business impact, justify retainers, strategic insights

**Features:**
- Week 11: **GA4 Integration + Structured Data Audit** (track AI traffic + technical SEO) **[Structured Data moved from Week 10]**
- Week 12: **Consultant Dashboard + Funnel Coverage Analysis** (multi-client management + content distribution insights) **[Funnel Coverage ADDED]**

**SemanticIQ Unification:**
- ✅ Funnel coverage analysis (show content distribution by stage) **[NEW - MEDIUM PRIORITY]**

**Accenture Positioning:**
- ✅ Enables Phase 5 service ($150-500k/year retainer)
- ✅ Consultant scalability (10+ clients per consultant)
- ✅ Strategic insights (content gaps by funnel stage)

---

### Phase 5: Content Generation + Polish (Weeks 13-16) ✅ MOSTLY UNCHANGED

**Value Proposition:** Enable end-to-end service delivery

**Features:**
- Week 13-14: **Content Generation Integration** (native Claude/GPT-4 or Writesonic)
- Week 15-16: **Testing, QA, Launch Prep** (comprehensive validation)

**SemanticIQ Unification (Intent-Driven):**
- ✅ Content classification (taxonomy-based) - Already in Phase 2
- ✅ Content-query linking (which content answers which queries)
- ✅ Content optimization scoring (AEO readiness)

**Accenture Positioning:**
- ✅ Enables Phase 3 service execution ($100-300k content production)
- ✅ End-to-end service delivery (Assess → Strategy → Create → Optimize)

---

## Product Owner Prioritization Framework

### How to Decide What to Build When

**3-Dimensional Scoring:**
```
Score = (Accenture Service Value × 40%) +
        (Brownfield Leverage × 35%) +
        (SemanticIQ Enhancement × 25%)
```

**Example: AEO Score Calculation**
```
Accenture Service Value: 10/10 (unlocks Phase 1, $15-25k)
Brownfield Leverage: 10/10 (uses existing multi-LLM, citations)
SemanticIQ Enhancement: 3/10 (doesn't use SemanticIQ features yet)

Score = (10 × 0.40) + (10 × 0.35) + (3 × 0.25) = 8.25/10
Priority: CRITICAL (build first)
```

**Example: Enhanced Query Generation**
```
Accenture Service Value: 8/10 (improves assessment quality)
Brownfield Leverage: 7/10 (uses existing LLM clients)
SemanticIQ Enhancement: 10/10 (adopts taxonomy, variations, discovery)

Score = (8 × 0.40) + (7 × 0.35) + (10 × 0.25) = 8.15/10
Priority: HIGH (build second)
```

**Example: Content Library CRUD**
```
Accenture Service Value: 6/10 (enables Phase 3, but can use external tools initially)
Brownfield Leverage: 5/10 (mostly new functionality)
SemanticIQ Enhancement: 7/10 (content-query linking, classification)

Score = (6 × 0.40) + (5 × 0.35) + (7 × 0.25) = 5.90/10
Priority: MEDIUM (defer to Phase 5)
```

---

## Success Criteria: How Do We Know It's Working?

### Week 1-2: AEO Score Calculation

**Technical Success:**
- [ ] AEO score calculated correctly (weighted average verified)
- [ ] Unit tests passing (90%+ coverage)
- [ ] Integration tests passing (API route)
- [ ] Dashboard displays score

**Business Success:**
- [ ] Consultant can generate first assessment
- [ ] Score ranges make sense (0-25 critical, 26-50 needs improvement, etc.)
- [ ] Consultants find score credible (feedback)

**Strategic Success:**
- [ ] Validates strategic positioning (internal platform, not SaaS)
- [ ] Identifies data gaps (what's missing for full score?)

---

### Week 2-3: Enhanced Query Generation

**Technical Success:**
- [ ] Query classification working (funnel/intent/content type)
- [ ] Query variations natural (human-like)
- [ ] Automated discovery generates 100-200 queries

**Quality Success:**
- [ ] Query quality improves from 6/10 to 9/10
- [ ] A/B test shows new queries > old queries
- [ ] Consultant feedback: queries feel comprehensive

**Strategic Success:**
- [ ] SemanticIQ intent adopted (taxonomy, variations)
- [ ] Implemented in TypeScript (AIQ patterns)
- [ ] Uses existing AIQ infrastructure (Anthropic client)

---

### Week 3: Competitive Benchmarking

**Technical Success:**
- [ ] Competitive scores calculated (5-10 competitors)
- [ ] Market position accurate (#X of N brands)
- [ ] Gap analysis working (to average, to leader)

**Business Success:**
- [ ] Consultants use competitive data in sales
- [ ] "Behind leader" creates urgency
- [ ] Recommendations map to service offerings

---

### Week 4: White-Label PDF Reporting

**Technical Success:**
- [ ] PDF generates in < 30 seconds
- [ ] Accenture Song branding applied
- [ ] Charts render correctly

**Business Success:**
- [ ] Consultant can present report to client
- [ ] Report quality: 90%+ consultant satisfaction
- [ ] Completes Phase 1 offering ($15-25k assessment)

**Strategic Success:**
- [ ] First client engagement generated
- [ ] Assessment reveals $475k-$1.45M opportunity
- [ ] Validates strategic positioning (internal tool → client deliverable)

---

## Conclusion: Product Owner Decision

**First Feature:**
**AEO Readiness Score Calculation (Week 1-2)**

**Rationale:**
1. ✅ Immediate consultant value (first assessment)
2. ✅ Validates strategic positioning (0-100 score compelling?)
3. ✅ Leverages brownfield AIQ (multi-LLM, citations working)
4. ✅ Enables Phase 1 service ($15-25k offering)
5. ✅ Doesn't block SemanticIQ enhancements (Week 2-3)

**Unification Approach:**
- **Incremental value slices**, not big bang
- **Leverage existing AIQ foundation** (multi-LLM, citations, RLS)
- **Adopt SemanticIQ intent** (taxonomy, variations, not Python code)
- **Validate Accenture positioning** early (consultant feedback)

**16-Week Roadmap (Reconciled with Archive Analysis):**
- **Phase 1 (Weeks 1-4):** AEO Score MVP → First assessments
  - Week 1-2: AEO Score Calculation
  - Week 2: Rich Taxonomy Query Generation
  - Week 3: Natural Prompts + Cross-Stage Variation + Competitive Benchmarking
  - Week 4: White-Label PDF Reporting
- **Phase 2 (Weeks 5-7):** Content Foundation → Content-based features **[NEW PHASE]**
  - Week 5-6: Content Library CRUD
  - Week 7: Content Classification + Keyphrase Extraction
- **Phase 3 (Weeks 8-10):** Source Intelligence + Content Features → Technical + content opportunities **[MODIFIED]**
  - Week 8: Source Authority Analysis
  - Week 9: AI Crawler Analytics
  - Week 10: Content-Based Query Generation
- **Phase 4 (Weeks 11-12):** ROI Tracking + Strategic Insights → Retainer justification **[ENHANCED]**
  - Week 11: GA4 Integration + Structured Data Audit
  - Week 12: Consultant Dashboard + Funnel Coverage Analysis
- **Phase 5 (Weeks 13-16):** Content Generation + Polish → End-to-end delivery
  - Week 13-14: Content Generation Integration
  - Week 15-16: Testing, QA, Launch Prep

**Key Reconciliation Changes:**
- ✅ Natural Prompt Transformation added as separate feature (Week 3)
- ✅ Cross-Stage Query Variation added (Week 3)
- ✅ Content Foundation phase added (Weeks 5-7) **[HIGH PRIORITY from archive]**
- ✅ Content Taxonomy Classification added (Week 7)
- ✅ Keyphrase Extraction added (Week 7)
- ✅ LLM-native architecture made explicit (defer embeddings)
- ✅ Content-Based Query Generation added (Week 10)
- ✅ Funnel Coverage Analysis added (Week 12)

**Success = Consultant generates assessment in < 2 hours revealing $475k-$1.45M opportunity**

---

**Document Version:** 2.0.0 (Reconciled with Archive Analysis)
**Product Owner:** Engineering Team Lead
**Status:** Reconciled - Ready for Gate 1 Approval
**Next Step:** Implement Feature 1 (AEO Score Calculation)
**Archive Documents Reviewed:**
- docs/strategy/archive/2025-10-22_FEATURE_INTENT_MAPPING.md
- docs/strategy/archive/2025-10-23_COMPLETE_FEATURE_COMPARISON.md
- docs/strategy/archive/2025-10-23_SEMANTICIQ_DEEP_DIVE.md
- docs/strategy/archive/PLATFORM_UNIFICATION_STRATEGY.md
