# AIQ Service Framework
**AEO Readiness Score Methodology**

**Version:** 1.0
**Date:** 2025-10-25
**Classification:** Internal - Service Design
**Purpose:** Define the AEO Readiness Score framework and assessment methodology

---

## Executive Summary

The **AEO Readiness Score** is AIQ's core diagnostic framework—a Lighthouse-style assessment that scores client AI visibility readiness from 0-100 across 4 dimensions.

**Purpose:**
- Generate professional client assessments in < 2 hours
- Identify $475k-$1.45M service opportunities
- Create urgency through competitive benchmarking
- Prove engagement value with before/after tracking

**Framework:**
- Overall Score: 0-100 (weighted average of 4 sub-scores)
- 4 Sub-Scores: Visibility, Content Readiness, Data Quality, AI Optimization
- Color-Coded Status: Critical (0-25), Needs Improvement (26-50), Good (51-75), Excellent (76-100)
- Competitive Benchmarking: Client position vs. 5-10 competitors
- Actionable Recommendations: Prioritized by impact and effort

---

## The Lighthouse Model

### Why Lighthouse Works

**Google Lighthouse Success Factors:**
1. **Single numeric score** (0-100) with clear meaning
2. **Color-coded status** (red/yellow/green) for instant understanding
3. **Categorized sub-scores** (Performance, Accessibility, SEO, Best Practices)
4. **Actionable recommendations** with priority levels
5. **Before/after tracking** proves improvement
6. **Professional credibility** (Google-backed standard)

**AIQ Adaptation for AEO:**
Same psychological principles, applied to AI Answer Intelligence:
- Single overall score creates urgency ("We're only at 42/100")
- Sub-scores identify specific gaps ("Visibility is critical at 28/100")
- Competitive comparison motivates action ("We're #7, competitor is #2")
- Recommendations map directly to service offerings

---

## Overall AEO Readiness Score

### Score Calculation

**Weighted Average of 4 Sub-Scores:**

```
Overall Score = (Visibility × 30%) + (Content × 25%) + (Data × 25%) + (AI Optimization × 20%)
```

**Weighting Rationale:**
- **Visibility (30%):** Most important—directly measures AI presence
- **Content Readiness (25%):** Foundation for visibility improvements
- **Data Quality (25%):** Determines citation authority and trust
- **AI Optimization (20%):** Technical multiplier for other dimensions

### Score Ranges and Status

| Score Range | Status | Color | Meaning | Recommended Action |
|-------------|--------|-------|---------|-------------------|
| **76-100** | Excellent | 🟢 Green | Industry leader, ongoing optimization | Phase 5: Retainer ($150-300k/year) |
| **51-75** | Good | 🟡 Yellow | Competitive position, targeted improvements | Phases 3-4: Content + Technical ($175-450k) |
| **26-50** | Needs Improvement | 🟠 Orange | Significant gaps, strategic roadmap needed | Phases 2-5: Full engagement ($475k-$1.45M) |
| **0-25** | Critical | 🔴 Red | Urgent intervention, competitive risk | Phases 2-5: Comprehensive ($750k-$1.45M) |

---

## Sub-Score 1: Visibility Score (30% weight)

### What It Measures

**Client's presence in AI-generated answers across multiple LLM platforms.**

**Components:**
1. **Citation Rate** (40%): % of tracked queries where client is mentioned
2. **Mention Frequency** (30%): Average mentions per query (when cited)
3. **Competitive Position** (20%): Ranking vs. competitors in same queries
4. **Multi-Platform Coverage** (10%): # of LLM platforms where client appears

### Calculation Formula

```typescript
Visibility Score = (
  (Citation Rate / Industry Avg) × 40 +
  (Mention Frequency / Industry Avg) × 30 +
  (Competitive Position Score) × 20 +
  (Platform Coverage / 10) × 10
)

// Normalize to 0-100 scale
```

### Scoring Examples

**Example 1: Low Visibility (28/100)**
- Citation Rate: 15% (Industry avg: 45%) → 13.3 points
- Mention Frequency: 1.2 (Industry avg: 2.5) → 14.4 points
- Competitive Position: #8 of 10 → 4 points (20 × 0.2)
- Platform Coverage: 3 of 10 engines → 3 points
- **Total: 34.7 → Normalized to 28/100**

**Example 2: High Visibility (82/100)**
- Citation Rate: 65% (Industry avg: 45%) → 57.8 points
- Mention Frequency: 3.1 (Industry avg: 2.5) → 37.2 points
- Competitive Position: #2 of 10 → 16 points (20 × 0.8)
- Platform Coverage: 9 of 10 engines → 9 points
- **Total: 120 → Normalized to 82/100 (capped)**

### Service Opportunities

| Visibility Score | Gap | Service Offering | Value |
|-----------------|-----|------------------|-------|
| **0-25** | Critical invisibility | Content strategy + technical overhaul | $200-400k |
| **26-50** | Below industry average | Targeted content + optimization | $100-200k |
| **51-75** | Competitive position | Content refresh + ongoing optimization | $50-150k |
| **76-100** | Industry leader | Optimization retainer only | $150-300k/year |

---

## Sub-Score 2: Content Readiness (25% weight)

### What It Measures

**Client's content infrastructure preparedness for AI visibility.**

**Components:**
1. **Structured Data** (30%): Schema.org markup, entity coverage
2. **Factual Density** (25%): Entities per page, citation-worthy facts
3. **Crawlability** (25%): AI bot access, robots.txt, CDN configuration
4. **Content Gaps** (20%): Missing high-value queries vs. competitors

### Calculation Formula

```typescript
Content Readiness = (
  (Structured Data Score) × 30 +
  (Factual Density Score) × 25 +
  (Crawlability Score) × 25 +
  (Content Gap Score) × 20
)
```

### Component Scoring

**1. Structured Data (0-100)**
```typescript
// Check for Schema.org markup
const schemaTypes = ['Organization', 'Product', 'Article', 'FAQPage', 'HowTo']
const implementedTypes = detectSchemaTypes(clientDomain)
const schemaScore = (implementedTypes.length / schemaTypes.length) × 100

// Entity coverage
const entityDensity = extractEntities(content).length / content.words
const targetDensity = 0.05 // 5% of words should be named entities
const entityScore = Math.min((entityDensity / targetDensity) × 100, 100)

// Combined
Structured Data Score = (schemaScore × 0.6) + (entityScore × 0.4)
```

**2. Factual Density (0-100)**
```typescript
// Citation-worthy facts per page
const factsPerPage = countCitationFacts(content) // Numbers, dates, quotes, claims
const targetFacts = 15 // Benchmark: 15+ citable facts per article
const factScore = Math.min((factsPerPage / targetFacts) × 100, 100)

Factual Density Score = factScore
```

**3. Crawlability (0-100)**
```typescript
// AI bot access check
const botAccess = {
  GPTBot: checkRobotsTxt('GPTBot'),
  ClaudeBot: checkRobotsTxt('ClaudeBot'),
  GoogleBot: checkRobotsTxt('Googlebot'),
  PerplexityBot: checkRobotsTxt('PerplexityBot')
}
const accessScore = (allowedBots / 4) × 100

// CDN performance for AI agents
const cdnScore = checkCDNPerformance() // 0-100 based on response times

// Sitemap availability
const sitemapScore = hasSitemap() ? 100 : 0

Crawlability Score = (accessScore × 0.5) + (cdnScore × 0.3) + (sitemapScore × 0.2)
```

**4. Content Gap Score (0-100)**
```typescript
// High-value queries where client is missing
const totalHighValueQueries = identifyHighValueQueries(industry)
const queriesWithCoverage = totalHighValueQueries.filter(q =>
  clientHasContent(q)
)
const coverageRate = queriesWithCoverage.length / totalHighValueQueries.length

Content Gap Score = coverageRate × 100
```

### Service Opportunities

| Content Score | Gap | Service Offering | Value |
|--------------|-----|------------------|-------|
| **0-25** | No AEO infrastructure | Full content + technical buildout | $175-350k |
| **26-50** | Partial readiness | Structured data + content gaps | $100-200k |
| **51-75** | Good foundation | Content refresh + optimization | $50-100k |
| **76-100** | Excellent infrastructure | Minor tuning only | $25-50k |

---

## Sub-Score 3: Data Quality (25% weight)

### What It Measures

**Authority and trustworthiness of client's data sources and citations.**

**Components:**
1. **Source Authority** (35%): Domain rating, backlink profile strength
2. **Citation Diversity** (30%): Number of unique authoritative sources
3. **Information Accuracy** (20%): Hallucination detection, fact-checking
4. **Knowledge Base** (15%): Machine-readable facts, structured knowledge

### Calculation Formula

```typescript
Data Quality = (
  (Source Authority Score) × 35 +
  (Citation Diversity Score) × 30 +
  (Information Accuracy Score) × 20 +
  (Knowledge Base Score) × 15
)
```

### Component Scoring

**1. Source Authority (0-100)**
```typescript
// Domain Rating (Moz/Ahrefs)
const domainRating = getDomainRating(clientDomain) // 0-100
const targetDR = 50 // Benchmark: DR 50+ for authority
const drScore = Math.min((domainRating / targetDR) × 100, 100)

// Backlink profile
const backlinks = getBacklinkCount(clientDomain)
const targetBacklinks = 1000 // Benchmark: 1000+ referring domains
const backlinkScore = Math.min((backlinks / targetBacklinks) × 100, 100)

Source Authority Score = (drScore × 0.6) + (backlinkScore × 0.4)
```

**2. Citation Diversity (0-100)**
```typescript
// Unique authoritative sources citing client
const uniqueSources = getUniqueCitationSources(clientDomain)
const targetSources = 20 // Benchmark: 20+ unique authoritative sources
const diversityScore = Math.min((uniqueSources.length / targetSources) × 100, 100)

Citation Diversity Score = diversityScore
```

**3. Information Accuracy (0-100)**
```typescript
// Hallucination detection
const aiResponses = getAllAIResponses(clientQueries)
const hallucinationCount = detectHallucinations(aiResponses, clientKnowledgeBase)
const accuracyRate = 1 - (hallucinationCount / aiResponses.length)

Information Accuracy Score = accuracyRate × 100
```

**4. Knowledge Base (0-100)**
```typescript
// Machine-readable facts available
const hasStructuredKB = checkForKnowledgeBase() // Boolean
const kbCoverage = hasStructuredKB ?
  (kbEntities.length / expectedEntities.length) × 100 : 0

Knowledge Base Score = kbCoverage
```

### Service Opportunities

| Data Quality Score | Gap | Service Offering | Value |
|-------------------|-----|------------------|-------|
| **0-25** | Low authority, high risk | Data governance + enrichment | $150-300k |
| **26-50** | Limited trust signals | Backlink strategy + KB | $100-200k |
| **51-75** | Solid foundation | Authority building | $50-100k |
| **76-100** | High trust | Maintenance only | Included in retainer |

---

## Sub-Score 4: AI Optimization (20% weight)

### What It Measures

**Technical optimization specifically for AI engine consumption.**

**Components:**
1. **Semantic Markup** (35%): AI-friendly formatting, entity tagging
2. **FAQ Coverage** (30%): High-value prompts answered
3. **Multi-modal Content** (20%): Images, videos, rich media indexed
4. **Response Quality** (15%): Answer completeness, relevance

### Calculation Formula

```typescript
AI Optimization = (
  (Semantic Markup Score) × 35 +
  (FAQ Coverage Score) × 30 +
  (Multi-modal Score) × 20 +
  (Response Quality Score) × 15
)
```

### Component Scoring

**1. Semantic Markup (0-100)**
```typescript
// AI-optimized HTML tags
const semanticElements = [
  '<article>', '<section>', '<aside>', '<nav>',
  '<time>', '<address>', '<cite>', '<abbr>'
]
const implementedElements = detectSemanticHTML(clientPages)
const htmlScore = (implementedElements.length / semanticElements.length) × 100

// Entity tagging
const entityTags = countEntityTags(clientPages) // <span itemscope>, etc.
const targetTags = 50 // Benchmark: 50+ tagged entities per page
const entityTagScore = Math.min((entityTags / targetTags) × 100, 100)

Semantic Markup Score = (htmlScore × 0.5) + (entityTagScore × 0.5)
```

**2. FAQ Coverage (0-100)**
```typescript
// High-value prompts with dedicated FAQ answers
const highValuePrompts = identifyTopPrompts(industry, 50)
const promptsWithFAQ = highValuePrompts.filter(p =>
  clientHasFAQPage(p)
)
const faqCoverage = promptsWithFAQ.length / highValuePrompts.length

FAQ Coverage Score = faqCoverage × 100
```

**3. Multi-modal Content (0-100)**
```typescript
// Indexed images, videos, diagrams
const contentPieces = getContentLibrary(clientDomain)
const multimodalPieces = contentPieces.filter(c =>
  c.hasImages || c.hasVideos || c.hasDiagrams
)
const multimodalRate = multimodalPieces.length / contentPieces.length

Multi-modal Score = multimodalRate × 100
```

**4. Response Quality (0-100)**
```typescript
// LLM response completeness analysis
const aiResponses = getAllAIResponses(clientQueries)
const qualityScores = aiResponses.map(r =>
  assessResponseQuality(r) // 0-100 per response
)
const avgQuality = qualityScores.reduce((a, b) => a + b) / qualityScores.length

Response Quality Score = avgQuality
```

### Service Opportunities

| AI Optimization Score | Gap | Service Offering | Value |
|----------------------|-----|------------------|-------|
| **0-25** | No AI optimization | Full technical implementation | $100-200k |
| **26-50** | Basic optimization | Semantic markup + FAQ buildout | $75-150k |
| **51-75** | Good optimization | Multi-modal enhancement | $50-100k |
| **76-100** | Excellent optimization | Ongoing tuning | Included in retainer |

---

## Competitive Benchmarking

### Comparative Scoring

**For each sub-score, show:**
1. Client's score
2. Competitor scores (5-10 competitors)
3. Industry average
4. Client's ranking (#X of N brands)

**Example Visualization:**

```
Visibility Score Comparison:

Industry Average: ————————————————————————— 45

Your Brand:       ————————— 28 (#7)
Competitor A:     ——————————————————————————————— 78 (#1)
Competitor B:     ————————————————————————— 68 (#2)
Competitor C:     —————————————————————— 62 (#3)
Competitor D:     ——————————————————— 54 (#4)
Competitor E:     —————————————————— 51 (#5)

Gap to #1: 50 points
Gap to Average: 17 points
```

### Competitive Insights

**For each dimension:**
1. **Your Position:** "#7 of 10 brands"
2. **Gap to Leader:** "50 points behind Competitor A"
3. **Gap to Average:** "17 points below industry average"
4. **Opportunity:** "Reaching industry average would require closing gaps in [X, Y, Z]"

**Service Opportunity Mapping:**
- **Gap to Average:** Phases 2-3 (Strategy + Content) = $150-500k
- **Gap to Leader:** Phases 2-5 (Full engagement) = $475k-$1.45M

---

## Recommendations Engine

### Prioritization Framework

**Each recommendation includes:**
1. **Impact:** High / Medium / Low (based on score improvement potential)
2. **Effort:** High / Medium / Low (based on time and resources)
3. **Priority:** Critical / High / Medium / Low (Impact/Effort matrix)
4. **Service Offering:** Which phase addresses this recommendation
5. **Estimated Value:** Service engagement cost

### Recommendation Template

```markdown
## Recommendation: [Title]

**Current State:** [What's wrong]
**Target State:** [What success looks like]
**Gap:** [Quantified difference]

**Impact:** High (+15-25 points to overall score)
**Effort:** Medium (6-8 weeks)
**Priority:** Critical

**Service Offering:** Phase 3 - Content Production ($100-300k)

**Deliverables:**
- 50-100 AEO-optimized content pieces
- Multi-format content (articles, FAQs, product descriptions)
- Citation integration workflow
- Content optimization scoring

**Expected Outcomes:**
- Visibility Score: 28 → 55 (+27 points)
- Content Readiness: 51 → 75 (+24 points)
- Overall AEO Score: 42 → 65 (+23 points)
- Competitive Position: #7 → #3
```

### Auto-Generated Recommendations

**Based on low scores, AIQ automatically generates:**

1. **Visibility < 30:** "Increase AI visibility through targeted content strategy"
2. **Content < 40:** "Implement structured data and fill content gaps"
3. **Data Quality < 40:** "Build citation authority through backlink strategy"
4. **AI Optimization < 40:** "Deploy semantic markup and FAQ coverage"
5. **Competitive Position > #5:** "Close competitive gaps to reach top 3"

---

## White-Label Report Format

### Report Structure

**Page 1: Executive Summary**
- Overall AEO Readiness Score (large number + color)
- Status: Critical / Needs Improvement / Good / Excellent
- Competitive position (#X of N brands)
- Top 3 recommendations

**Page 2: Score Breakdown**
- 4 sub-scores with visual gauge charts
- Industry average comparison
- Trend arrows (if historical data available)

**Page 3-6: Dimension Deep Dives**
- One page per sub-score
- Component breakdown
- Competitive comparison
- Specific gaps identified

**Page 7: Competitive Landscape**
- Comparative scoring table
- Market share visualization
- Gap analysis

**Page 8-10: Recommendations**
- Prioritized action plan (top 5-10 recommendations)
- Impact/Effort matrix
- Timeline estimates
- Service offering mapping

**Page 11: Next Steps**
- Proposed engagement phases
- Timeline and investment
- Expected outcomes
- ROI projection

### Report Branding

**Accenture Song White-Label:**
- Logo on every page
- Brand colors (purple, orange, black)
- Professional design system
- Charts and visualizations
- Executive-ready formatting

**File Formats:**
- PDF (primary deliverable)
- PPTX (if client requests editable version)
- CSV (raw data export option)

---

## Methodology Transparency

### Data Sources

**Visibility Tracking:**
- Multi-LLM execution (ChatGPT, Claude, Gemini, Perplexity, etc.)
- Real queries executed daily
- Historical data preserved (2+ months minimum)

**Content Analysis:**
- Site crawling (Readability.js for text extraction)
- Schema.org detection
- Entity extraction (LLM-based)
- Robots.txt analysis

**Source Authority:**
- Moz API (Domain Authority, Page Authority)
- Ahrefs API (Domain Rating, Referring Domains)
- Backlink profile analysis

**Competitive Data:**
- Same multi-LLM tracking for 5-10 competitors
- Automated competitor identification (optional)
- Industry benchmark data (aggregated)

### Confidence Intervals

**For each score, display:**
- Point estimate (e.g., 42/100)
- Confidence interval (e.g., 38-46/100 with 95% confidence)
- Sample size (e.g., based on 100 queries over 30 days)

**Transparency Benefits:**
- Builds trust in methodology
- Manages client expectations
- Justifies premium pricing
- Differentiates from Profound's black-box

---

## Validation and Quality Control

### Consultant Review Checklist

Before delivering report:
- [ ] All scores calculated correctly (spot-check formulas)
- [ ] Competitive data accurate (verify competitor domains)
- [ ] Recommendations map to service offerings
- [ ] No data integrity issues (corruption, duplicates)
- [ ] Charts render correctly in PDF
- [ ] Branding applied consistently
- [ ] Client domain spelled correctly throughout
- [ ] Industry benchmarks appropriate for vertical

### Data Accuracy Standards

**Target:**
- < 2% error rate on citations/sources
- < 5% variance on competitive scores
- > 95% confidence in overall score

**Quality Gates:**
- Automated validation (schema checks, range validation)
- Consultant review (manual spot-checking)
- Client preview (optional feedback loop)

---

## Success Metrics

### Assessment Quality

**Target Metrics:**
- Report generation time: < 2 hours per client
- Client satisfaction: 90%+ "very satisfied" with report quality
- Data accuracy: < 2% error rate
- Recommendation relevance: 80%+ recommendations result in service proposals

### Service Generation

**Target Metrics:**
- Service opportunities identified: 3-5 per assessment
- Conversion rate: 70%+ assessments → engagements
- Average engagement value: $750k
- Upsell rate: 60%+ clients buy multiple phases

---

## Conclusion

The AEO Readiness Score framework is AIQ's core value proposition—a professional, credible, actionable diagnostic that:

1. **Generates urgency** through clear 0-100 scoring
2. **Identifies opportunities** via 4-dimensional analysis
3. **Creates competitive pressure** through benchmarking
4. **Maps to services** with specific engagement recommendations
5. **Proves value** through before/after tracking

**Key Differentiators:**
- Lighthouse-inspired (proven psychological model)
- Transparent methodology (not black-box like Profound)
- Service-oriented (each gap = engagement opportunity)
- Consultant-led (expert interpretation, not self-service)

---

**Document Status:** ✅ Service framework complete
**Owner:** Service Design Team
**Related Documents:**
- [05_DELIVERY_MODEL.md](./05_DELIVERY_MODEL.md) - How services are delivered
- [06_PRICING_VALUE.md](./06_PRICING_VALUE.md) - How to price engagements
- [03_SALES_PLAYBOOK.md](./03_SALES_PLAYBOOK.md) - How to sell using this framework
